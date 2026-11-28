// RNCWEB · desenho da placa em canvas puro, sem three: a termografia usa isso sem puxar o WebGL junto

export const aleatorio = (semente: number) => () => {
  semente |= 0;
  semente = (semente + 0x6d2b79f5) | 0;
  let t = Math.imul(semente ^ (semente >>> 15), 1 | semente);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

export interface Chip {
  id: string;
  rotulo: string;
  x: number;
  y: number;
  w: number;
  h: number;
  calor: number;
}

// Coordenadas normalizadas: a mesma placa serve pro 3D e pra termografia, então o curto bate nos dois.
export const chips: Chip[] = [
  { id: 'soc', rotulo: 'A-SOC', x: 0.36, y: 0.26, w: 0.22, h: 0.26, calor: 0.5 },
  { id: 'nand', rotulo: 'NAND', x: 0.08, y: 0.22, w: 0.17, h: 0.24, calor: 0.28 },
  { id: 'pmic', rotulo: 'PMIC', x: 0.7, y: 0.58, w: 0.12, h: 0.14, calor: 1 },
  { id: 'rf', rotulo: 'RF', x: 0.12, y: 0.66, w: 0.13, h: 0.12, calor: 0.22 },
  { id: 'wlan', rotulo: 'WLAN', x: 0.42, y: 0.68, w: 0.11, h: 0.11, calor: 0.26 },
  { id: 'carga', rotulo: 'U2', x: 0.74, y: 0.22, w: 0.09, h: 0.1, calor: 0.34 },
];

export const fonteMono = '"Geist Mono Variable", ui-monospace, monospace';
export const fonteSans = '"Geist Variable", system-ui, sans-serif';

function retanguloArredondado(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

export function desenharPlaca(ctx: CanvasRenderingContext2D, w: number, h: number, comChips = true) {
  const rnd = aleatorio(42);
  const u = Math.min(w, h);

  const fundo = ctx.createLinearGradient(0, 0, w, h);
  fundo.addColorStop(0, '#0d1714');
  fundo.addColorStop(1, '#08100e');
  ctx.fillStyle = fundo;
  ctx.fillRect(0, 0, w, h);

  ctx.globalAlpha = 0.05;
  for (let i = 0; i < 1800; i++) {
    ctx.fillStyle = rnd() > 0.5 ? '#2a4a40' : '#000';
    ctx.fillRect(rnd() * w, rnd() * h, 1.5, 1.5);
  }
  ctx.globalAlpha = 1;

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = 0; i < 140; i++) {
    const largura = rnd() > 0.85 ? u * 0.006 : u * 0.0022;
    ctx.strokeStyle = rnd() > 0.92 ? 'rgba(201,162,74,0.55)' : 'rgba(40,78,66,0.9)';
    ctx.lineWidth = largura;
    let x = rnd() * w;
    let y = rnd() * h;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < 4; s++) {
      const passo = (0.04 + rnd() * 0.16) * u;
      const dir = Math.floor(rnd() * 8) * (Math.PI / 4);
      x += Math.cos(dir) * passo;
      y += Math.sin(dir) * passo;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.fillStyle = '#c9a24a';
    ctx.beginPath();
    ctx.arc(x, y, largura * 1.6, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = 0; i < 90; i++) {
    const x = rnd() * w;
    const y = rnd() * h;
    ctx.fillStyle = '#c9a24a';
    ctx.beginPath();
    ctx.arc(x, y, u * 0.006, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#05080a';
    ctx.beginPath();
    ctx.arc(x, y, u * 0.0025, 0, Math.PI * 2);
    ctx.fill();
  }

  const cores = ['#b49a72', '#8b6a48', '#2b2b2b', '#c7b08a'];
  for (const c of chips) {
    for (let i = 0; i < 26; i++) {
      const ang = rnd() * Math.PI * 2;
      const raio = 0.6 + rnd() * 0.5;
      const cx = (c.x + c.w / 2 + Math.cos(ang) * c.w * raio) * w;
      const cy = (c.y + c.h / 2 + Math.sin(ang) * c.h * raio) * h;
      const horizontal = rnd() > 0.5;
      const pw = u * (horizontal ? 0.014 : 0.008);
      const ph = u * (horizontal ? 0.008 : 0.014);
      ctx.fillStyle = '#d9c189';
      ctx.fillRect(cx - pw / 2, cy - ph / 2, pw, ph);
      ctx.fillStyle = cores[Math.floor(rnd() * cores.length)];
      ctx.fillRect(cx - pw * 0.3, cy - ph * 0.3, pw * 0.6, ph * 0.6);
    }
  }

  ctx.fillStyle = 'rgba(230,232,226,0.55)';
  ctx.font = `500 ${u * 0.018}px ${fonteMono}`;
  for (let i = 0; i < 34; i++) {
    const prefixo = ['C', 'R', 'L', 'U', 'Q', 'FL', 'J'][Math.floor(rnd() * 7)];
    ctx.fillText(`${prefixo}${1000 + Math.floor(rnd() * 8999)}`, rnd() * w, rnd() * h);
  }

  for (const [px, py] of [[0.03, 0.05], [0.97, 0.05], [0.03, 0.95], [0.97, 0.95]]) {
    ctx.strokeStyle = '#c9a24a';
    ctx.lineWidth = u * 0.008;
    ctx.beginPath();
    ctx.arc(px * w, py * h, u * 0.016, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.fillStyle = '#c9a24a';
  for (let i = 0; i < 14; i++) ctx.fillRect(w * 0.9, h * (0.4 + i * 0.022), w * 0.06, h * 0.011);

  if (!comChips) return;
  for (const c of chips) {
    const x = c.x * w;
    const y = c.y * h;
    const cw = c.w * w;
    const ch = c.h * h;
    ctx.fillStyle = '#c9a24a';
    ctx.fillRect(x - u * 0.006, y - u * 0.006, cw + u * 0.012, ch + u * 0.012);
    const corpo = ctx.createLinearGradient(x, y, x + cw, y + ch);
    corpo.addColorStop(0, '#26282c');
    corpo.addColorStop(1, '#141518');
    ctx.fillStyle = corpo;
    retanguloArredondado(ctx, x, y, cw, ch, u * 0.006);
    ctx.fill();
    ctx.fillStyle = 'rgba(220,222,226,0.7)';
    ctx.font = `600 ${Math.min(cw, ch) * 0.2}px ${fonteMono}`;
    ctx.fillText(c.rotulo, x + cw * 0.1, y + ch * 0.32);
    ctx.font = `400 ${Math.min(cw, ch) * 0.11}px ${fonteMono}`;
    ctx.fillStyle = 'rgba(220,222,226,0.4)';
    ctx.fillText('2611·TW', x + cw * 0.1, y + ch * 0.55);
    ctx.beginPath();
    ctx.arc(x + cw * 0.14, y + ch * 0.8, Math.min(cw, ch) * 0.05, 0, Math.PI * 2);
    ctx.fill();
  }
}
