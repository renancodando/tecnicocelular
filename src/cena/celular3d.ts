import {
  BoxGeometry,
  BufferGeometry,
  CylinderGeometry,
  Color,
  ExtrudeGeometry,
  Group,
  Material,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Shape,
  ShapeGeometry,
  Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { chips, texturaBateria, texturaPlaca, texturaRotuloChip, texturaTela } from './texturas';

export const LARGURA = 0.72;
export const ALTURA = 1.5;
const PROFUNDIDADE = 0.082;
const RAIO = 0.115;

export interface Camada {
  nome: string;
  grupo: Group;
  zBase: number;
  zExplodido: number;
  materiais: MeshStandardMaterial[];
  ancora: Vector3;
}

function contorno(w: number, h: number, r: number) {
  const s = new Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

function normalizarUV(geo: BufferGeometry, w: number, h: number) {
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / w + 0.5, pos.getY(i) / h + 0.5);
  uv.needsUpdate = true;
  return geo;
}

function placa(w: number, h: number, r: number, espessura: number, chanfro = espessura * 0.35) {
  const geo = new ExtrudeGeometry(contorno(w - chanfro * 2, h - chanfro * 2, Math.max(r - chanfro, 0.001)), {
    depth: Math.max(espessura - chanfro * 2, 0.0005),
    bevelEnabled: true,
    bevelThickness: chanfro,
    bevelSize: chanfro,
    bevelSegments: 3,
    curveSegments: 20,
  });
  geo.translate(0, 0, -espessura / 2 + chanfro);
  return normalizarUV(geo, w, h);
}

function aro(w: number, h: number, r: number, parede: number, profundidade: number) {
  const chanfro = 0.009;
  const externo = contorno(w - chanfro * 2, h - chanfro * 2, r - chanfro);
  externo.holes.push(contorno(w - parede * 2, h - parede * 2, r - parede));
  const geo = new ExtrudeGeometry(externo, {
    depth: profundidade - chanfro * 2,
    bevelEnabled: true,
    bevelThickness: chanfro,
    bevelSize: chanfro,
    bevelSegments: 5,
    curveSegments: 28,
  });
  geo.translate(0, 0, -profundidade / 2 + chanfro);
  return geo;
}

const fisico = (p: ConstructorParameters<typeof MeshPhysicalMaterial>[0]) =>
  new MeshPhysicalMaterial({ transparent: true, ...p });

export function criarCelular() {
  const raiz = new Group();
  const camadas: Camada[] = [];
  const telaViva = texturaTela();

  const titanio = fisico({ color: '#8f9399', metalness: 1, roughness: 0.3, clearcoat: 0.4, clearcoatRoughness: 0.25 });
  const aluminio = fisico({ color: '#a9adb3', metalness: 0.9, roughness: 0.42 });
  const vidroPreto = fisico({ color: '#050506', metalness: 0, roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.02 });
  const vidroFosco = fisico({ color: '#2a2f39', metalness: 0.2, roughness: 0.36, clearcoat: 0.8, clearcoatRoughness: 0.32 });
  const borracha = fisico({ color: '#0c0d0f', metalness: 0, roughness: 0.85 });
  const lenteVidro = fisico({
    color: '#05070d',
    metalness: 0.2,
    roughness: 0.02,
    clearcoat: 1,
    iridescence: 0.7,
    iridescenceIOR: 1.45,
    iridescenceThicknessMinimum: 260,
    iridescenceThicknessMaximum: 420,
  });

  const nova = (nome: string, zBase: number, zExplodido: number, ancora: [number, number, number]) => {
    const grupo = new Group();
    grupo.name = nome;
    grupo.position.z = zBase;
    raiz.add(grupo);
    const camada: Camada = { nome, grupo, zBase, zExplodido, materiais: [], ancora: new Vector3(...ancora) };
    camadas.push(camada);
    return grupo;
  };

  const materialTela = fisico({
    map: telaViva.textura,
    emissiveMap: telaViva.textura,
    emissive: new Color('#ffffff'),
    emissiveIntensity: 0.95,
    roughness: 0.12,
    metalness: 0,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
  });
  const frente = nova('tela', PROFUNDIDADE / 2 - 0.004, 0.74, [LARGURA / 2, ALTURA * 0.32, 0]);
  frente.add(new Mesh(placa(LARGURA - 0.008, ALTURA - 0.008, RAIO - 0.004, 0.006), vidroPreto));
  const bisel = 0.022;
  const telaGeo = normalizarUV(new ShapeGeometry(contorno(LARGURA - bisel * 2, ALTURA - bisel * 2, RAIO - bisel), 24), LARGURA - bisel * 2, ALTURA - bisel * 2);
  const tela = new Mesh(telaGeo, materialTela);
  tela.position.z = 0.0032;
  frente.add(tela);
  const ilha = new Mesh(placa(0.2, 0.056, 0.028, 0.001, 0.0002), borracha);
  ilha.position.set(0, ALTURA / 2 - bisel - 0.055, 0.0036);
  frente.add(ilha);

  const oledMat = fisico({ color: '#121418', metalness: 0.5, roughness: 0.35 });
  const flexMat = fisico({ color: '#b5651d', metalness: 0.3, roughness: 0.4 });
  const oled = nova('oled', 0.028, 0.5, [LARGURA / 2, ALTURA * 0.1, 0]);
  oled.add(new Mesh(placa(LARGURA - 0.03, ALTURA - 0.03, RAIO - 0.015, 0.004), oledMat));
  const flex = new Mesh(new BoxGeometry(0.14, 0.2, 0.002), flexMat);
  flex.position.set(0.12, -0.55, -0.004);
  oled.add(flex);

  const chassi = nova('chassi', 0.012, 0.26, [LARGURA / 2, 0, 0]);
  chassi.add(new Mesh(placa(LARGURA - 0.026, ALTURA - 0.026, RAIO - 0.013, 0.006), aluminio));

  const estrutura = nova('aro', 0, 0, [LARGURA / 2, ALTURA * 0.4, 0]);
  estrutura.add(new Mesh(aro(LARGURA, ALTURA, RAIO, 0.014, PROFUNDIDADE), titanio));
  const botoes: [number, number, number][] = [
    [-1, 0.36, 0.06],
    [-1, 0.22, 0.12],
    [-1, 0.06, 0.12],
    [1, 0.16, 0.2],
  ];
  for (const [lado, y, alt] of botoes) {
    const b = new Mesh(new RoundedBoxGeometry(0.014, alt, 0.026, 3, 0.006), titanio);
    b.position.set(lado * (LARGURA / 2 + 0.003), y, 0);
    estrutura.add(b);
  }
  for (let i = 0; i < 6; i++) {
    const furo = new Mesh(new CylinderGeometry(0.006, 0.006, 0.01, 12), borracha);
    furo.position.set(-0.2 + i * 0.018 + (i > 2 ? 0.32 : 0), -ALTURA / 2, 0);
    estrutura.add(furo);
  }
  const usb = new Mesh(new RoundedBoxGeometry(0.1, 0.02, 0.03, 3, 0.009), borracha);
  usb.position.set(0, -ALTURA / 2, 0);
  estrutura.add(usb);

  const bateriaMat = fisico({ map: texturaBateria(), metalness: 0.2, roughness: 0.55 });
  const bateria = nova('bateria', -0.006, -0.22, [0.22, -0.2, 0]);
  const corpoBateria = new Mesh(placa(0.46, 0.8, 0.035, 0.016), bateriaMat);
  corpoBateria.position.set(0, -0.26, 0);
  bateria.add(corpoBateria);

  const pcbMat = fisico({ map: texturaPlaca(), metalness: 0.35, roughness: 0.5 });
  const placaLogica = nova('placa', -0.006, -0.38, [0.31, 0.52, 0]);
  const pcb = new Mesh(placa(0.62, 0.5, 0.04, 0.008), pcbMat);
  pcb.position.set(0, 0.43, 0);
  placaLogica.add(pcb);
  for (const c of chips) {
    const mat = fisico({ map: texturaRotuloChip(c.rotulo), metalness: 0.3, roughness: 0.38 });
    const chip = new Mesh(new RoundedBoxGeometry(c.w * 0.62, c.h * 0.5, 0.012, 2, 0.002), mat);
    chip.position.set(-0.31 + (c.x + c.w / 2) * 0.62, 0.43 + 0.25 - (c.y + c.h / 2) * 0.5, 0.009);
    placaLogica.add(chip);
  }
  const blindagem = new Mesh(new RoundedBoxGeometry(0.16, 0.12, 0.01, 2, 0.003), aluminio);
  blindagem.position.set(0.17, 0.27, 0.008);
  placaLogica.add(blindagem);

  const modMat = fisico({ color: '#1a1c20', metalness: 0.6, roughness: 0.35 });
  const camerasInternas = nova('cameras', -0.02, -0.56, [-0.05, 0.55, 0]);
  const posLentes: [number, number][] = [
    [-0.24, 0.6],
    [-0.24, 0.46],
    [-0.1, 0.53],
  ];
  for (const [x, y] of posLentes) {
    const m = new Mesh(new RoundedBoxGeometry(0.11, 0.11, 0.05, 3, 0.012), modMat);
    m.position.set(x, y, 0);
    camerasInternas.add(m);
    const l = new Mesh(new CylinderGeometry(0.036, 0.036, 0.012, 32), lenteVidro);
    l.rotation.x = Math.PI / 2;
    l.position.set(x, y, 0.028);
    camerasInternas.add(l);
  }

  const traseira = nova('traseira', -PROFUNDIDADE / 2 + 0.004, -0.76, [LARGURA / 2, -ALTURA * 0.2, 0]);
  traseira.add(new Mesh(placa(LARGURA - 0.008, ALTURA - 0.008, RAIO - 0.004, 0.006), vidroFosco));
  const plato = new Mesh(placa(0.31, 0.31, 0.07, 0.01, 0.004), vidroFosco);
  plato.position.set(-0.17, 0.53, -0.007);
  traseira.add(plato);
  const lentes: [number, number][] = [
    [-0.235, 0.6],
    [-0.235, 0.46],
    [-0.105, 0.53],
  ];
  for (const [x, y] of lentes) {
    const anel = new Mesh(new CylinderGeometry(0.052, 0.054, 0.016, 40), titanio);
    anel.rotation.x = Math.PI / 2;
    anel.position.set(x, y, -0.016);
    traseira.add(anel);
    const vidro = new Mesh(new CylinderGeometry(0.042, 0.042, 0.004, 40), lenteVidro);
    vidro.rotation.x = Math.PI / 2;
    vidro.position.set(x, y, -0.0245);
    traseira.add(vidro);
  }
  const flash = new Mesh(new CylinderGeometry(0.016, 0.016, 0.004, 24), fisico({ color: '#f3efe2', roughness: 0.3, emissive: new Color('#3a372c') }));
  flash.rotation.x = Math.PI / 2;
  flash.position.set(-0.08, 0.63, -0.013);
  traseira.add(flash);
  const lidar = new Mesh(new CylinderGeometry(0.014, 0.014, 0.004, 24), borracha);
  lidar.rotation.x = Math.PI / 2;
  lidar.position.set(-0.08, 0.43, -0.013);
  traseira.add(lidar);

  // material compartilhado entre camadas quebra o destaque: apagar o aro apagaria a lente junto. Clona por camada.
  for (const camada of camadas) {
    const clones = new Map<Material, MeshStandardMaterial>();
    camada.grupo.traverse((o) => {
      const m = o as Mesh;
      if (!m.isMesh) return;
      const original = m.material as MeshStandardMaterial;
      if (!clones.has(original)) clones.set(original, original.clone());
      m.material = clones.get(original)!;
    });
    camada.materiais = [...clones.values()];
  }

  return { raiz, camadas, telaViva };
}

/* RNCWEB · modelagem procedural, zero GLB pra baixar */
