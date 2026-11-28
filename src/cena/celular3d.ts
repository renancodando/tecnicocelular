import {
  BoxGeometry,
  BufferGeometry,
  CircleGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  InstancedMesh,
  LatheGeometry,
  Material,
  Matrix4,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  RingGeometry,
  Shape,
  ShapeGeometry,
  ShaderMaterial,
  Vector2,
  Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { aleatorio, pecas } from './placa';
import {
  texturaBateria,
  texturaBlindagem,
  texturaBobina,
  texturaCalor,
  texturaLente,
  texturaPlaca,
  texturaRuido,
  texturasTela,
} from './texturas';

// medidas reais em décimos de milímetro: 70,6 × 146,6 × 8,25 mm
export const LARGURA = 0.706;
export const ALTURA = 1.466;
export const PROFUNDIDADE = 0.0825;
const RAIO = 0.118;

export interface Camada {
  nome: string;
  grupo: Group;
  zBase: number;
  zExplodido: number;
  yExplodido: number;
  materiais: Material[];
  opaco: boolean;
}

// canto "squircle" (superelipse) em vez de quarto de círculo: é o que faz a quina parecer de aparelho e não de caixinha
function contorno(w: number, h: number, r: number, cx = 0, cy = 0) {
  const s = new Shape();
  const hw = w / 2;
  const hh = h / 2;
  const cantos: [number, number, number][] = [
    [hw - r, hh - r, 0],
    [-hw + r, hh - r, Math.PI / 2],
    [-hw + r, -hh + r, Math.PI],
    [hw - r, -hh + r, Math.PI * 1.5],
  ];
  let primeiro = true;
  for (const [ox, oy, a0] of cantos) {
    for (let i = 0; i <= 14; i++) {
      const t = a0 + (i / 14) * (Math.PI / 2);
      const c = Math.cos(t);
      const sn = Math.sin(t);
      const x = cx + ox + r * Math.sign(c) * Math.abs(c) ** 0.5;
      const y = cy + oy + r * Math.sign(sn) * Math.abs(sn) ** 0.5;
      if (primeiro) s.moveTo(x, y);
      else s.lineTo(x, y);
      primeiro = false;
    }
  }
  s.closePath();
  return s;
}

function normalizarUV(geo: BufferGeometry, w: number, h: number, cx = 0, cy = 0) {
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) - cx) / w + 0.5, (pos.getY(i) - cy) / h + 0.5);
  uv.needsUpdate = true;
  return geo;
}

function lamina(w: number, h: number, r: number, espessura: number, chanfro = espessura * 0.35, furos: Shape[] = []) {
  const forma = contorno(w - chanfro * 2, h - chanfro * 2, Math.max(r - chanfro, 0.002));
  forma.holes.push(...furos);
  const geo = new ExtrudeGeometry(forma, {
    depth: Math.max(espessura - chanfro * 2, 0.0004),
    bevelEnabled: true,
    bevelThickness: chanfro,
    bevelSize: chanfro,
    bevelSegments: 4,
  });
  geo.translate(0, 0, -espessura / 2 + chanfro);
  return normalizarUV(geo, w, h);
}

function aro() {
  const parede = 0.0125;
  const chanfro = 0.011;
  const forma = contorno(LARGURA - chanfro * 2, ALTURA - chanfro * 2, RAIO - chanfro);
  forma.holes.push(contorno(LARGURA - parede * 2, ALTURA - parede * 2, RAIO - parede));
  const geo = new ExtrudeGeometry(forma, {
    depth: PROFUNDIDADE - chanfro * 2,
    bevelEnabled: true,
    bevelThickness: chanfro,
    bevelSize: chanfro,
    bevelSegments: 7,
  });
  geo.translate(0, 0, -PROFUNDIDADE / 2 + chanfro);
  return geo;
}

const ruido = texturaRuido();

const mat = {
  titanio: () =>
    new MeshPhysicalMaterial({
      color: '#aba79e',
      metalness: 1,
      roughness: 0.27,
      anisotropy: 0.75,
      anisotropyRotation: Math.PI / 2,
      clearcoat: 0.35,
      clearcoatRoughness: 0.18,
    }),
  vidroPreto: () => new MeshPhysicalMaterial({ color: '#020203', roughness: 0.02, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.01, ior: 1.52 }),
  vidroFosco: () =>
    new MeshPhysicalMaterial({
      color: '#aeaaa1',
      metalness: 0.1,
      roughness: 0.52,
      roughnessMap: ruido,
      clearcoat: 0.55,
      clearcoatRoughness: 0.32,
      sheen: 0.3,
      sheenColor: new Color('#ffffff'),
    }),
  vidroBrilho: () => new MeshPhysicalMaterial({ color: '#bdb9b0', metalness: 0.1, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.04 }),
  plastico: () => new MeshPhysicalMaterial({ color: '#2f3033', roughness: 0.62, metalness: 0 }),
  borracha: () => new MeshStandardMaterial({ color: '#070708', roughness: 0.9, metalness: 0 }),
  aluminio: () => new MeshPhysicalMaterial({ color: '#b9bcc1', metalness: 1, roughness: 0.36, roughnessMap: ruido }),
  grafite: () => new MeshStandardMaterial({ color: '#17181b', metalness: 0.45, roughness: 0.5 }),
  cobre: () => new MeshStandardMaterial({ color: '#b97a4a', metalness: 0.85, roughness: 0.34 }),
  ouro: () => new MeshStandardMaterial({ color: '#d4ad5c', metalness: 1, roughness: 0.25 }),
  chip: () => new MeshPhysicalMaterial({ color: '#141518', metalness: 0.2, roughness: 0.32, clearcoat: 0.4 }),
};

function materialTela(limpa: ReturnType<typeof texturasTela>) {
  const m = new MeshPhysicalMaterial({
    color: '#000000',
    roughness: 0.04,
    metalness: 0,
    clearcoat: 1,
    clearcoatRoughness: 0.02,
    emissive: new Color('#ffffff'),
    emissiveMap: limpa.limpa,
    emissiveIntensity: 1.15,
  });
  const uniforms = { uQuebrada: { value: limpa.quebrada }, uReparo: { value: 0 }, uLigada: { value: 0 } };
  m.userData.uniforms = uniforms;
  m.customProgramCacheKey = () => 'tela-ohm';
  // varredura do reparo: acima da linha a tela nova, abaixo a trincada, com um brilho frio passando
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D uQuebrada;\nuniform float uReparo;\nuniform float uLigada;')
      .replace(
        '#include <emissivemap_fragment>',
        `#ifdef USE_EMISSIVEMAP
          vec2 uvT = vEmissiveMapUv;
          float desce = 1.0 - uvT.y;
          float corte = smoothstep(uReparo - 0.012, uReparo, desce);
          vec3 cor = mix(texture2D(emissiveMap, uvT).rgb, texture2D(uQuebrada, uvT).rgb, corte);
          float faixa = exp(-pow((desce - uReparo) * 70.0, 2.0)) * step(0.002, uReparo) * step(uReparo, 0.995);
          cor += vec3(0.55, 0.72, 1.0) * faixa * 2.4;
          totalEmissiveRadiance *= cor * uLigada;
        #endif`,
      );
  };
  return m;
}

function materialCalor() {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    uniforms: { mapa: { value: texturaCalor() }, uTermo: { value: 0 }, uTempo: { value: 0 }, uFoco: { value: new Vector2() } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      uniform sampler2D mapa; uniform float uTermo; uniform float uTempo; uniform vec2 uFoco; varying vec2 vUv;
      void main(){
        vec3 c = texture2D(mapa, vUv).rgb;
        float d = distance(vUv * vec2(1.35, 1.0), uFoco * vec2(1.35, 1.0));
        c *= 1.0 + 0.35 * exp(-d * d * 220.0) * (0.6 + 0.4 * sin(uTempo * 4.0));
        float frente = uTermo * 1.25 - 0.1;
        float a = smoothstep(frente, frente - 0.08, vUv.x);
        float linha = exp(-pow((vUv.x - frente) * 40.0, 2.0)) * step(0.01, uTermo) * step(uTermo, 0.99);
        gl_FragColor = vec4(c * 1.6 + vec3(1.0, 0.85, 0.7) * linha, max(a * 0.94, linha));
      }`,
  });
}

export function criarCelular() {
  const raiz = new Group();
  const camadas: Camada[] = [];
  const telas = texturasTela();

  const nova = (nome: string, zBase: number, zExplodido: number, yExplodido = 0) => {
    const grupo = new Group();
    grupo.name = nome;
    grupo.position.z = zBase;
    raiz.add(grupo);
    camadas.push({ nome, grupo, zBase, zExplodido, yExplodido, materiais: [], opaco: true });
    return grupo;
  };
  const malha = (g: BufferGeometry, m: Material, pai: Object3D, x = 0, y = 0, z = 0) => {
    const o = new Mesh(g, m);
    o.position.set(x, y, z);
    pai.add(o);
    return o;
  };

  // frente: vidro + display + ilha
  const frente = nova('tela', PROFUNDIDADE / 2 - 0.0022, 0.8, 0.02);
  malha(lamina(LARGURA - 0.006, ALTURA - 0.006, RAIO - 0.003, 0.0042, 0.0018), mat.vidroPreto(), frente);
  const bisel = 0.0185;
  const tw = LARGURA - bisel * 2;
  const th = ALTURA - bisel * 2;
  const telaMat = materialTela(telas);
  malha(normalizarUV(new ShapeGeometry(contorno(tw, th, RAIO - bisel)), tw, th), telaMat, frente, 0, 0, 0.00215);
  malha(lamina(0.19, 0.054, 0.027, 0.0006, 0.0002), mat.borracha(), frente, 0, ALTURA / 2 - bisel - 0.052, 0.0023);

  // painel OLED por trás, com o flex de cobre dobrado
  const oled = nova('oled', 0.031, 0.54, 0.01);
  malha(lamina(LARGURA - 0.02, ALTURA - 0.02, RAIO - 0.01, 0.0035), mat.grafite(), oled);
  malha(new BoxGeometry(0.22, 0.1, 0.0014), mat.cobre(), oled, 0.05, -ALTURA / 2 + 0.14, -0.0026);
  malha(new BoxGeometry(0.06, 0.03, 0.004), mat.borracha(), oled, 0.13, -ALTURA / 2 + 0.2, -0.004);

  // chassi intermediário usinado, com recortes e parafusos
  const chassi = nova('chassi', 0.012, 0.28, 0);
  const furos = [contorno(0.3, 0.3, 0.06, -0.165, 0.525), contorno(0.42, 0.5, 0.05, 0.02, -0.25), contorno(0.16, 0.12, 0.03, 0.17, 0.5)];
  malha(lamina(LARGURA - 0.024, ALTURA - 0.024, RAIO - 0.012, 0.005, 0.0015, furos), mat.aluminio(), chassi);
  const parafuso = new CylinderGeometry(0.0075, 0.0075, 0.004, 16);
  const cabeca = mat.titanio();
  const pontos: [number, number][] = [[-0.29, 0.66], [0.29, 0.66], [-0.29, 0.05], [0.29, 0.05], [-0.29, -0.62], [0.29, -0.62], [0, 0.66], [0.06, 0.36]];
  for (const [x, y] of pontos) malha(parafuso, cabeca, chassi, x, y, 0.003).rotation.x = Math.PI / 2;

  // aro de titânio com linhas de antena e botões
  const estrutura = nova('aro', 0, 0, 0);
  const titanioAro = mat.titanio();
  malha(aro(), titanioAro, estrutura);
  const antena = mat.plastico();
  for (const x of [-0.21, 0.21]) {
    malha(new BoxGeometry(0.0055, 0.0135, PROFUNDIDADE * 0.82), antena, estrutura, x, ALTURA / 2 - 0.0058);
    malha(new BoxGeometry(0.0055, 0.0135, PROFUNDIDADE * 0.82), antena, estrutura, x, -ALTURA / 2 + 0.0058);
  }
  for (const s of [-1, 1]) {
    malha(new BoxGeometry(0.0135, 0.0055, PROFUNDIDADE * 0.82), antena, estrutura, s * (LARGURA / 2 - 0.0058), 0.52);
    malha(new BoxGeometry(0.0135, 0.0055, PROFUNDIDADE * 0.82), antena, estrutura, s * (LARGURA / 2 - 0.0058), -0.56);
  }
  const botoes: [number, number, number][] = [[-1, 0.43, 0.05], [-1, 0.3, 0.1], [-1, 0.17, 0.1], [1, 0.27, 0.16]];
  for (const [lado, y, alt] of botoes) malha(new RoundedBoxGeometry(0.012, alt, 0.03, 4, 0.0055), titanioAro, estrutura, lado * (LARGURA / 2 + 0.0028), y);
  const escuro = mat.borracha();
  malha(new RoundedBoxGeometry(0.092, 0.012, 0.032, 4, 0.0058), escuro, estrutura, 0, -ALTURA / 2 + 0.003);
  const furo = new CylinderGeometry(0.0046, 0.0046, 0.014, 14);
  for (let i = 0; i < 6; i++) {
    malha(furo, escuro, estrutura, -0.19 + i * 0.019, -ALTURA / 2 + 0.002);
    malha(furo, escuro, estrutura, 0.095 + i * 0.019, -ALTURA / 2 + 0.002);
  }
  for (const x of [-0.068, 0.068]) malha(new CylinderGeometry(0.0055, 0.0055, 0.012, 16), titanioAro, estrutura, x, -ALTURA / 2 + 0.0015);

  // bateria em bolsa + motor de vibração + alto-falante
  const bateria = nova('bateria', -0.008, -0.27, -0.01);
  malha(lamina(0.5, 0.74, 0.045, 0.019, 0.007), new MeshPhysicalMaterial({ map: texturaBateria(), metalness: 0.1, roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.4 }), bateria, 0.02, -0.21);
  for (const x of [-0.12, 0.14]) malha(new BoxGeometry(0.05, 0.1, 0.0008), new MeshStandardMaterial({ color: '#e9e9e6', roughness: 0.6 }), bateria, x, -0.6, 0.0098);
  malha(new BoxGeometry(0.07, 0.07, 0.0018), mat.cobre(), bateria, 0.2, 0.17, 0.006);
  malha(new RoundedBoxGeometry(0.22, 0.07, 0.016, 3, 0.004), mat.aluminio(), bateria, -0.14, -0.64);
  malha(new RoundedBoxGeometry(0.17, 0.07, 0.016, 3, 0.004), mat.grafite(), bateria, 0.17, -0.64);

  // placa lógica: PCB, CIs, blindagens, conectores e ~400 componentes SMD instanciados
  const placa = nova('placa', -0.008, -0.27, 0.02);
  const PW = 0.62;
  const PH = 0.46;
  const PY = 0.45;
  malha(lamina(PW, PH, 0.03, 0.006, 0.0015), new MeshPhysicalMaterial({ map: texturaPlaca(), metalness: 0.25, roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.3 }), placa, 0, PY);
  const paraLocal = (x: number, y: number) => [-PW / 2 + x * PW, PY + PH / 2 - y * PH] as const;
  const blindagem = new MeshPhysicalMaterial({ map: texturaBlindagem(), metalness: 0.9, roughness: 0.3, clearcoat: 0.2 });
  const chipMat = mat.chip();
  const conectorMat = mat.borracha();
  const ouroMat = mat.ouro();
  for (const p of pecas) {
    const [x, y] = paraLocal(p.x + p.w / 2, p.y + p.h / 2);
    const w = p.w * PW;
    const h = p.h * PH;
    const m = p.tipo === 'blindagem' ? blindagem : p.tipo === 'chip' ? chipMat : conectorMat;
    malha(new RoundedBoxGeometry(w, h, p.altura, 2, Math.min(0.002, p.altura / 3)), m, placa, x, y, 0.003 + p.altura / 2);
    if (p.tipo === 'conector') malha(new BoxGeometry(w * 0.8, h * 0.18, 0.0015), ouroMat, placa, x, y + h * 0.3, 0.003 + p.altura);
  }
  const rnd = aleatorio(77);
  const smd = new InstancedMesh(new BoxGeometry(1, 1, 1), new MeshStandardMaterial({ roughness: 0.45, metalness: 0.25 }), 420);
  const m4 = new Matrix4();
  const cores = ['#b9a27a', '#5b4330', '#16171a', '#a7a7a3', '#c9b58e'].map((c) => new Color(c));
  let n = 0;
  while (n < smd.count) {
    const u = rnd();
    const v = rnd();
    if (pecas.some((p) => u > p.x - 0.015 && u < p.x + p.w + 0.015 && v > p.y - 0.015 && v < p.y + p.h + 0.015)) continue;
    const [x, y] = paraLocal(u, v);
    const grande = rnd() > 0.85;
    const sx = grande ? 0.016 : 0.008;
    const sy = grande ? 0.008 : 0.0045;
    const deitado = rnd() > 0.5;
    m4.makeScale(deitado ? sx : sy, deitado ? sy : sx, grande ? 0.006 : 0.004).setPosition(x, y, 0.005);
    smd.setMatrixAt(n, m4);
    smd.setColorAt(n, cores[Math.floor(rnd() * cores.length)]);
    n++;
  }
  placa.add(smd);
  const calorMat = materialCalor();
  const pmic = pecas.find((p) => p.id === 'pmic')!;
  calorMat.uniforms.uFoco.value.set(pmic.x + pmic.w / 2, 1 - (pmic.y + pmic.h / 2));
  const camadaCalor = malha(new PlaneGeometry(PW, PH), calorMat, placa, 0, PY, 0.021);
  camadaCalor.renderOrder = 10;
  const pontoCurto = new Vector3(...paraLocal(pmic.x + pmic.w / 2, pmic.y + pmic.h / 2), 0.012);

  // módulos de câmera
  const cameras = nova('cameras', -0.022, -0.5, 0.03);
  const posLentes: [number, number][] = [[-0.233, 0.594], [-0.233, 0.456], [-0.1, 0.525]];
  for (const [x, y] of posLentes) {
    malha(new RoundedBoxGeometry(0.12, 0.12, 0.045, 3, 0.01), mat.grafite(), cameras, x, y);
    malha(new CylinderGeometry(0.044, 0.046, 0.02, 40), mat.aluminio(), cameras, x, y, 0.028).rotation.x = Math.PI / 2;
    malha(new CircleGeometry(0.036, 40), new MeshPhysicalMaterial({ map: texturaLente(), roughness: 0.05, clearcoat: 1, iridescence: 0.8, iridescenceIOR: 1.4 }), cameras, x, y, 0.0385);
    malha(new BoxGeometry(0.05, 0.08, 0.0015), mat.cobre(), cameras, x + 0.07, y - 0.02, 0.01);
  }

  // traseira de vidro fosco: platô, lentes torneadas, flash, LiDAR e bobina de indução por dentro
  const traseira = nova('traseira', -PROFUNDIDADE / 2 + 0.0022, -0.8, -0.02);
  malha(lamina(LARGURA - 0.006, ALTURA - 0.006, RAIO - 0.003, 0.0042, 0.0018), mat.vidroFosco(), traseira);
  const plato = malha(lamina(0.335, 0.335, 0.078, 0.0085, 0.0032), mat.vidroBrilho(), traseira, -0.165, 0.525, -0.0058);
  plato.renderOrder = 1;
  const perfil = [
    [0.0455, 0], [0.0545, 0], [0.0555, 0.003], [0.0555, 0.011], [0.0535, 0.0135], [0.049, 0.0145], [0.0445, 0.012], [0.0435, 0.006],
  ].map(([x, y]) => new Vector2(x, y));
  const anelGeo = new LatheGeometry(perfil, 64);
  const lenteMat = new MeshPhysicalMaterial({
    map: texturaLente(),
    roughness: 0.03,
    metalness: 0.1,
    clearcoat: 1,
    clearcoatRoughness: 0,
    iridescence: 0.85,
    iridescenceIOR: 1.38,
    iridescenceThicknessMinimum: 240,
    iridescenceThicknessMaximum: 460,
  });
  const zPlato = -0.0058 - 0.00425;
  const titanioLente = mat.titanio();
  for (const [x, y] of posLentes) {
    const anel = malha(anelGeo, titanioLente, traseira, x, y, zPlato);
    anel.rotation.x = -Math.PI / 2;
    const vidro = malha(new CircleGeometry(0.0445, 48), lenteMat, traseira, x, y, zPlato - 0.0105);
    vidro.rotation.y = Math.PI;
  }
  const flash = malha(new CircleGeometry(0.017, 32), new MeshPhysicalMaterial({ color: '#f0ead8', roughness: 0.35, emissive: new Color('#2a2619'), clearcoat: 1 }), traseira, -0.1, 0.63, zPlato - 0.0004);
  flash.rotation.y = Math.PI;
  const lidar = malha(new CircleGeometry(0.0155, 32), mat.vidroPreto(), traseira, -0.1, 0.42, zPlato - 0.0004);
  lidar.rotation.y = Math.PI;
  const bobina = malha(new CircleGeometry(0.17, 64), new MeshStandardMaterial({ map: texturaBobina(), metalness: 0.75, roughness: 0.32 }), traseira, 0, -0.05, 0.0023);
  bobina.renderOrder = 2;
  malha(new RingGeometry(0.176, 0.192, 72), mat.grafite(), traseira, 0, -0.05, 0.0024);

  for (const c of camadas) {
    const lista = new Set<Material>();
    c.grupo.traverse((o) => {
      const m = (o as Mesh).material as Material | undefined;
      if (m && !(m instanceof ShaderMaterial)) lista.add(m);
    });
    c.materiais = [...lista];
  }

  return {
    raiz,
    camadas,
    telas,
    tela: telaMat.userData.uniforms as { uReparo: { value: number }; uLigada: { value: number } },
    calor: calorMat.uniforms as { uTermo: { value: number }; uTempo: { value: number } },
    pontoCurto,
  };
}

/* RNCWEB · nenhum GLB: cada peça sai de código, então dá pra explodir, iluminar e esquentar do jeito que a história pede */
