// RNCWEB · desenho da placa lógica em canvas puro. O 3D usa as mesmas coordenadas, então o calor cai no chip certo.

export const aleatorio = (semente: number) => () => {
  semente |= 0;
  semente = (semente + 0x6d2b79f5) | 0;
  let t = Math.imul(semente ^ (semente >>> 15), 1 | semente);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

export interface Peca {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  altura: number;
  calor: number;
  tipo: 'chip' | 'blindagem' | 'conector';
}

export const pecas: Peca[] = [
  { id: 'soc', tipo: 'chip', x: 0.38, y: 0.3, w: 0.21, h: 0.25, altura: 0.012, calor: 0.48 },
  { id: 'nand', tipo: 'chip', x: 0.13, y: 0.28, w: 0.17, h: 0.21, altura: 0.009, calor: 0.26 },
  { id: 'pmic', tipo: 'chip', x: 0.66, y: 0.57, w: 0.11, h: 0.12, altura: 0.007, calor: 1 },
  { id: 'carga', tipo: 'chip', x: 0.77, y: 0.26, w: 0.08, h: 0.09, altura: 0.006, calor: 0.3 },
  { id: 'audio', tipo: 'chip', x: 0.45, y: 0.66, w: 0.09, h: 0.09, altura: 0.006, calor: 0.2 },
  { id: 'rf', tipo: 'blindagem', x: 0.04, y: 0.62, w: 0.3, h: 0.3, altura: 0.014, calor: 0.22 },
  { id: 'wlan', tipo: 'blindagem', x: 0.6, y: 0.05, w: 0.32, h: 0.15, altura: 0.012, calor: 0.18 },
  { id: 'bat', tipo: 'conector', x: 0.86, y: 0.48, w: 0.09, h: 0.17, altura: 0.01, calor: 0.12 },
  { id: 'tela', tipo: 'conector', x: 0.04, y: 0.05, w: 0.15, h: 0.1, altura: 0.01, calor: 0.1 },
  { id: 'cam', tipo: 'conector', x: 0.3, y: 0.06, w: 0.13, h: 0.08, altura: 0.01, calor: 0.1 },
];

export function desenharPlaca(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const rnd = aleatorio(42);
  const u = Math.min(w, h);
  const fundo = ctx.createLinearGradient(0, 0, w, h);
  fundo.addColorStop(0, '#10201b');
  fundo.addColorStop(1, '#0a1512');
  ctx.fillStyle = fundo;
  ctx.fillRect(0, 0, w, h);

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = 0; i < 220; i++) {
    const fino = rnd() > 0.15;
    ctx.strokeStyle = fino ? 'rgba(48,92,76,0.85)' : 'rgba(64,118,98,0.9)';
    ctx.lineWidth = u * (fino ? 0.0018 : 0.005);
    let x = rnd() * w;
    let y = rnd() * h;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < 3 + Math.floor(rnd() * 3); s++) {
      const passo = (0.03 + rnd() * 0.12) * u;
      const dir = Math.floor(rnd() * 8) * (Math.PI / 4);
      x += Math.cos(dir) * passo;
      y += Math.sin(dir) * passo;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  for (let i = 0; i < 260; i++) {
    const x = rnd() * w;
    const y = rnd() * h;
    ctx.fillStyle = '#b8954a';
    ctx.beginPath();
    ctx.arc(x, y, u * 0.0042, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#061009';
    ctx.beginPath();
    ctx.arc(x, y, u * 0.0018, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const p of pecas) {
    const pad = u * 0.006;
    ctx.fillStyle = p.tipo === 'blindagem' ? '#8d8a83' : '#b8954a';
    ctx.fillRect(p.x * w - pad, p.y * h - pad, p.w * w + pad * 2, p.h * h + pad * 2);
  }

  ctx.fillStyle = 'rgba(225,228,222,0.6)';
  ctx.font = `500 ${u * 0.016}px ui-monospace, monospace`;
  for (let i = 0; i < 48; i++) {
    const prefixo = ['C', 'R', 'L', 'U', 'Q', 'FL', 'J', 'TP'][Math.floor(rnd() * 8)];
    ctx.fillText(`${prefixo}${1000 + Math.floor(rnd() * 8999)}`, rnd() * w, rnd() * h);
  }
}

// mapa de calor em escala 0..1, pintado com a paleta "ironbow" das câmeras térmicas de bancada
const paleta: [number, number, number, number][] = [
  [0, 4, 0, 18],
  [0.18, 34, 8, 96],
  [0.38, 128, 18, 150],
  [0.58, 222, 60, 30],
  [0.76, 255, 148, 0],
  [0.9, 255, 230, 80],
  [1, 255, 255, 240],
];

export function corTermica(t: number): [number, number, number] {
  for (let i = 1; i < paleta.length; i++) {
    const [p1, r1, g1, b1] = paleta[i];
    if (t <= p1) {
      const [p0, r0, g0, b0] = paleta[i - 1];
      const k = (t - p0) / (p1 - p0);
      return [r0 + (r1 - r0) * k, g0 + (g1 - g0) * k, b0 + (b1 - b0) * k];
    }
  }
  return [255, 255, 240];
}

export function calor(x: number, y: number) {
  let v = 0.08 + 0.025 * Math.sin(x * 11 + y * 7);
  for (const p of pecas) {
    const dx = (x - (p.x + p.w / 2)) / (p.w * 0.9);
    const dy = (y - (p.y + p.h / 2)) / (p.h * 0.9);
    v += p.calor * Math.exp(-(dx * dx + dy * dy));
  }
  return Math.min(1, v);
}

export function desenharCalor(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const img = ctx.createImageData(w, h);
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const [r, g, b] = corTermica(calor(i / w, j / h));
      const k = (j * w + i) * 4;
      img.data[k] = r;
      img.data[k + 1] = g;
      img.data[k + 2] = b;
      img.data[k + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
}
