import {
  ACESFilmicToneMapping,
  Color,
  DirectionalLight,
  Group,
  MathUtils,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ALTURA, criarCelular, type Camada } from './celular3d';

export interface Pose {
  nx: number;
  ny: number;
  altura: number;
  rx: number;
  ry: number;
  rz: number;
  explosao: number;
  foco: number;
  destaque: number;
  interacao: number;
}

const FOV = 26;
const DISTANCIA = 6;

export class Palco {
  readonly alvo: Pose = { nx: 0.4, ny: 0, altura: 0.6, rx: 0.1, ry: -0.4, rz: 0.04, explosao: 0, foco: 0, destaque: 0, interacao: 1 };
  private atual: Pose = { ...this.alvo, altura: 0.2, ry: -2.6, rx: 0.5 };
  private renderer: WebGLRenderer;
  private cena = new Scene();
  private camera = new PerspectiveCamera(FOV, 1, 0.1, 50);
  private pivo = new Group();
  private camadas: Camada[];
  private mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  private tempo = 0;
  private ativo = true;
  private visivel = true;
  private rimLuz: DirectionalLight;
  private temp = new Vector3();
  private passos: number[][] = [];
  deslocY = 0;
  aoQuadro?: () => void;

  constructor(private canvas: HTMLCanvasElement) {
    const movel = matchMedia('(pointer: coarse)').matches;
    this.renderer = new WebGLRenderer({ canvas, antialias: window.devicePixelRatio < 2, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, movel ? 1.6 : 1.8));
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;

    const pmrem = new PMREMGenerator(this.renderer);
    this.cena.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.cena.environmentIntensity = 0.9;
    pmrem.dispose();

    const chave = new DirectionalLight('#ffffff', 2.2);
    chave.position.set(3, 4, 5);
    this.rimLuz = new DirectionalLight(new Color('#3046ff'), 0);
    this.rimLuz.position.set(-4, 2, -3);
    this.cena.add(chave, this.rimLuz);

    const { raiz, camadas, telaViva } = criarCelular();
    this.camadas = camadas;
    this.passos = camadas.map((_, i) => [i]);
    this.pivo.add(raiz);
    this.cena.add(this.pivo);
    this.camera.position.set(0, 0, DISTANCIA);

    setInterval(() => this.visivel && telaViva.redesenhar(), 20_000);
    document.fonts?.ready.then(() => telaViva.redesenhar());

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
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  definirPassos(nomes: string[][]) {
    this.passos = nomes.map((grupo) => grupo.map((n) => this.camadas.findIndex((c) => c.nome === n)));
  }

  definirAtivo(valor: boolean) {
    this.ativo = valor;
  }

  get alturaVisivel() {
    return 2 * DISTANCIA * Math.tan(MathUtils.degToRad(FOV / 2));
  }

  quadro(dt: number) {
    if (!this.ativo || !this.visivel) return;
    this.tempo += dt;
    const k = 1 - Math.exp(-dt * 5.5);
    const a = this.atual;
    for (const chave of Object.keys(this.alvo) as (keyof Pose)[]) a[chave] = MathUtils.lerp(a[chave], this.alvo[chave], k);

    const m = this.mouse;
    m.sx = MathUtils.lerp(m.sx, m.x, 1 - Math.exp(-dt * 3));
    m.sy = MathUtils.lerp(m.sy, m.y, 1 - Math.exp(-dt * 3));

    const hVis = this.alturaVisivel;
    const wVis = hVis * this.camera.aspect;
    const escala = (a.altura * hVis) / ALTURA;
    const flutua = Math.sin(this.tempo * 0.9) * 0.025 * (1 - a.explosao);

    this.pivo.position.set((a.nx * wVis) / 2, ((a.ny + this.deslocY) * hVis) / 2 + flutua, 0);
    this.pivo.scale.setScalar(escala);
    this.pivo.rotation.set(
      a.rx + m.sy * 0.22 * a.interacao,
      a.ry + m.sx * 0.35 * a.interacao + Math.sin(this.tempo * 0.35) * 0.06 * a.interacao,
      a.rz,
    );

    this.rimLuz.intensity = a.destaque * 7;
    this.cena.environmentIntensity = 0.9 + a.destaque * 0.75;

    this.camadas.forEach((c, i) => {
      let peso = 0;
      this.passos.forEach((grupo, s) => grupo.includes(i) && (peso += Math.max(0, 1 - Math.abs(a.foco - s))));
      c.grupo.position.z = c.zBase + c.zExplodido * 1.2 * a.explosao + peso * a.destaque * 0.06 * Math.sign(c.zExplodido || 1);
      c.grupo.position.y = Math.sin(i * 1.7) * 0.05 * a.explosao;
      const opacidade = 1 - a.destaque * (1 - peso) * 0.58;
      for (const mat of c.materiais) {
        mat.opacity = opacidade;
        mat.depthWrite = opacidade > 0.6;
      }
    });

    this.renderer.render(this.cena, this.camera);
    this.aoQuadro?.();
  }

  projetar(passo: number) {
    const c = this.camadas[this.passos[passo]?.[0] ?? -1];
    if (!c) return null;
    this.temp.copy(c.ancora);
    c.grupo.localToWorld(this.temp);
    this.temp.project(this.camera);
    return {
      x: (this.temp.x * 0.5 + 0.5) * this.canvas.clientWidth,
      y: (-this.temp.y * 0.5 + 0.5) * this.canvas.clientHeight,
    };
  }

}

// RNCWEB
