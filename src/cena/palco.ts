import {
  ACESFilmicToneMapping,
  BoxGeometry,
  Color,
  DirectionalLight,
  DoubleSide,
  Euler,
  Group,
  HalfFloatType,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Quaternion,
  Scene,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
  WebGLRenderTarget,
} from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ALTURA, criarCelular, type Camada } from './celular3d';

export interface Pose {
  nx: number;
  ny: number;
  altura: number;
  rx: number;
  ry: number;
  rz: number;
  fx: number;
  fy: number;
  fz: number;
  explosao: number;
  tela: number;
  reparo: number;
  termo: number;
  isolar: number;
  luz: number;
  interacao: number;
  exposicao: number;
}

const FOV = 24;
const DISTANCIA = 7;

// estúdio fotográfico de mentira: faixas de softbox que viram aqueles reflexos longos no vidro e no titânio
function estudio(renderer: WebGLRenderer) {
  const cena = new Scene();
  cena.background = new Color('#000000');
  const plano = new PlaneGeometry(1, 1);
  const luz = (w: number, h: number, pos: [number, number, number], intensidade: number, cor = '#ffffff') => {
    const m = new Mesh(plano, new MeshBasicMaterial({ color: new Color(cor).multiplyScalar(intensidade), side: DoubleSide }));
    m.scale.set(w, h, 1);
    m.position.set(...pos);
    m.lookAt(0, 0, 0);
    cena.add(m);
  };
  luz(14, 3, [0, 7, 1], 2.2);
  luz(0.7, 14, [-6, 0, 3], 3.8);
  luz(0.7, 14, [6, 0, 3], 3.8);
  luz(0.45, 14, [3.5, 0, -6], 3.2);
  luz(0.45, 14, [-3.5, 0, -6], 2, '#cfe0ff');
  luz(5, 5, [0, 1.5, 8], 0.9);
  luz(7, 9, [-8, 2, 0.5], 0.42, '#dfe6ff');
  luz(10, 1.2, [0, -6, 2], 0.5);
  const chao = new Mesh(new BoxGeometry(30, 0.1, 30), new MeshBasicMaterial({ color: '#050505' }));
  chao.position.y = -8;
  cena.add(chao);
  const pmrem = new PMREMGenerator(renderer);
  const env = pmrem.fromScene(cena, 0.015).texture;
  pmrem.dispose();
  return env;
}

const acabamento = {
  uniforms: {
    tDiffuse: { value: null },
    uTempo: { value: 0 },
    uCentro: { value: new Vector2(0.5, 0.5) },
    uAspecto: { value: 1 },
    uExposicao: { value: 0 },
  },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float uTempo; uniform vec2 uCentro; uniform float uAspecto; uniform float uExposicao;
    varying vec2 vUv;
    float ruido(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main(){
      vec2 d = vUv - 0.5;
      vec2 desvio = d * dot(d, d) * 0.01;
      vec3 c = vec3(texture2D(tDiffuse, vUv + desvio).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - desvio).b);
      vec2 q = (vUv - uCentro) * vec2(uAspecto, 1.0);
      c += vec3(0.05, 0.052, 0.058) * exp(-dot(q, q) * 2.6);
      c *= mix(0.35, 1.0, smoothstep(1.05, 0.2, length(d * vec2(uAspecto * 0.75, 1.0))));
      c *= uExposicao;
      c += (ruido(vUv * 1000.0 + fract(uTempo * 7.0) * 61.0) - 0.5) * 0.045;
      gl_FragColor = vec4(c, 1.0);
    }`,
};

export class Palco {
  readonly alvo: Pose = { nx: 0.35, ny: 0, altura: 0.7, rx: 0.1, ry: -0.5, rz: 0.06, fx: 0, fy: 0, fz: 0, explosao: 0, tela: 0, reparo: 0, termo: 0, isolar: 0, luz: 0, interacao: 1, exposicao: 1 };
  private atual: Pose = { ...this.alvo, exposicao: 0, ry: -1.4, altura: 0.6 };
  private renderer: WebGLRenderer;
  private compositor: EffectComposer;
  private final: ShaderPass;
  private cena = new Scene();
  private camera = new PerspectiveCamera(FOV, 1, 0.1, 60);
  private pivo = new Group();
  private camadas: Camada[];
  private uniTela: { uReparo: { value: number }; uLigada: { value: number } };
  private uniCalor: { uTermo: { value: number }; uTempo: { value: number } };
  private mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  private tempo = 0;
  private ativo = true;
  private visivel = true;
  private aux = new Vector3();
  private quat = new Quaternion();
  private euler = new Euler();
  private recorte: DirectionalLight;
  readonly pontoCurto: Vector3;
  readonly movel = matchMedia('(pointer: coarse)').matches;
  deslocY = 0;
  aoQuadro?: () => void;

  constructor(private canvas: HTMLCanvasElement) {
    this.renderer = new WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, this.movel ? 1.5 : 1.75));
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1;
    this.cena.background = new Color('#000000');
    this.cena.environment = estudio(this.renderer);
    this.cena.environmentIntensity = 1;

    const chave = new DirectionalLight('#ffffff', 1.4);
    chave.position.set(2, 3, 5);
    this.recorte = new DirectionalLight('#b9c8ff', 2.5);
    this.recorte.position.set(-3, 2, -4);
    this.cena.add(chave, this.recorte);

    const { raiz, camadas, telas, tela, calor, pontoCurto } = criarCelular();
    this.camadas = camadas;
    this.uniTela = tela;
    this.uniCalor = calor;
    this.pontoCurto = pontoCurto;
    this.pivo.add(raiz);
    this.cena.add(this.pivo);
    this.camera.position.set(0, 0, DISTANCIA);

    const alvoRender = new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: this.movel ? 0 : 4 });
    this.compositor = new EffectComposer(this.renderer, alvoRender);
    this.compositor.addPass(new RenderPass(this.cena, this.camera));
    if (!this.movel) this.compositor.addPass(new UnrealBloomPass(new Vector2(256, 256), 0.28, 0.5, 0.96));
    this.compositor.addPass(new OutputPass());
    this.final = new ShaderPass(acabamento);
    this.compositor.addPass(this.final);

    setInterval(() => this.visivel && telas.redesenhar(), 30_000);
    document.fonts?.ready.then(() => telas.redesenhar());

    this.redimensionar();
    new ResizeObserver(() => this.redimensionar()).observe(canvas);
    addEventListener(
      'pointermove',
      (e) => {
        this.mouse.x = (e.clientX / innerWidth) * 2 - 1;
        this.mouse.y = (e.clientY / innerHeight) * 2 - 1;
      },
      { passive: true },
    );
    document.addEventListener('visibilitychange', () => (this.visivel = !document.hidden));
    this.renderer.compile(this.cena, this.camera);
  }

  private redimensionar() {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.compositor.setPixelRatio(this.renderer.getPixelRatio());
    this.compositor.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.final.uniforms.uAspecto.value = w / h;
  }

  definirAtivo(v: boolean) {
    this.ativo = v;
  }

  quadro(dt: number) {
    if (!this.ativo || !this.visivel) return;
    this.tempo += dt;
    const k = 1 - Math.exp(-dt * 4.2);
    const a = this.atual;
    for (const chave of Object.keys(this.alvo) as (keyof Pose)[]) a[chave] = MathUtils.lerp(a[chave], this.alvo[chave], chave === 'exposicao' ? 1 - Math.exp(-dt * 1.6) : k);

    const m = this.mouse;
    m.sx = MathUtils.lerp(m.sx, m.x, 1 - Math.exp(-dt * 2.5));
    m.sy = MathUtils.lerp(m.sy, m.y, 1 - Math.exp(-dt * 2.5));

    const hVis = 2 * DISTANCIA * Math.tan(MathUtils.degToRad(FOV / 2));
    const wVis = hVis * this.camera.aspect;
    const escala = (a.altura * hVis) / ALTURA;
    const vivo = a.interacao;
    this.euler.set(
      a.rx + m.sy * 0.16 * vivo + Math.sin(this.tempo * 0.5) * 0.02 * vivo,
      a.ry + m.sx * 0.28 * vivo + Math.sin(this.tempo * 0.3) * 0.05 * vivo,
      a.rz,
    );
    this.quat.setFromEuler(this.euler);
    this.pivo.quaternion.copy(this.quat);
    this.pivo.scale.setScalar(escala);
    // posiciona o pivô de forma que o ponto focal do aparelho (fx,fy,fz) caia exatamente em (nx,ny) da tela
    this.aux.set(a.fx, a.fy, a.fz).multiplyScalar(escala).applyQuaternion(this.quat);
    this.pivo.position.set((a.nx * wVis) / 2 - this.aux.x, ((a.ny + this.deslocY) * hVis) / 2 - this.aux.y + Math.sin(this.tempo * 0.8) * 0.02 * vivo, -this.aux.z);

    this.cena.environmentRotation.y = a.luz + Math.sin(this.tempo * 0.18) * 0.25;
    this.recorte.intensity = 1.2 + a.explosao * 1.1;

    const n = this.camadas.length;
    this.camadas.forEach((c, i) => {
      const atraso = (i / (n - 1)) * 0.35;
      const e = MathUtils.smoothstep(a.explosao, atraso, atraso + 0.65);
      c.grupo.position.z = c.zBase + c.zExplodido * e;
      c.grupo.position.y = c.yExplodido * e;
      c.grupo.rotation.z = Math.sin(i * 2.3) * 0.02 * e;
      const op = c.nome === 'placa' ? 1 : 1 - a.isolar;
      c.grupo.visible = op > 0.01;
      const transparente = op < 0.999;
      for (const mat of c.materiais) {
        mat.opacity = op;
        mat.depthWrite = op > 0.6;
        if (mat.transparent !== transparente) {
          mat.transparent = transparente;
          mat.needsUpdate = true;
        }
      }
    });

    this.uniTela.uLigada.value = a.tela;
    this.uniTela.uReparo.value = a.reparo;
    this.uniCalor.uTermo.value = a.termo;
    this.uniCalor.uTempo.value = this.tempo;

    this.aux.copy(this.pivo.position).project(this.camera);
    this.final.uniforms.uCentro.value.set(this.aux.x * 0.5 + 0.5, this.aux.y * 0.5 + 0.5);
    this.final.uniforms.uTempo.value = this.tempo;
    this.final.uniforms.uExposicao.value = a.exposicao;

    this.compositor.render(dt);
    this.aoQuadro?.();
  }

  projetar(camada: string, local: Vector3) {
    const c = this.camadas.find((x) => x.nome === camada);
    if (!c) return null;
    this.aux.copy(local);
    c.grupo.localToWorld(this.aux);
    this.aux.project(this.camera);
    return { x: (this.aux.x * 0.5 + 0.5) * this.canvas.clientWidth, y: (-this.aux.y * 0.5 + 0.5) * this.canvas.clientHeight };
  }
}

// RNCWEB
