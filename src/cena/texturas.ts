import { CanvasTexture, SRGBColorSpace } from 'three';
import { desenharPlaca, fonteMono, fonteSans } from './placa';

export { chips } from './placa';
// RNCWEB

function criarTextura(canvas: HTMLCanvasElement, srgb = true) {
  const t = new CanvasTexture(canvas);
  if (srgb) t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function novoCanvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!] as const;
}

export function texturaPlaca() {
  const [c, ctx] = novoCanvas(1024, 820);
  desenharPlaca(ctx, c.width, c.height);
  return criarTextura(c);
}

export function texturaBateria() {
  const [c, ctx] = novoCanvas(512, 900);
  const g = ctx.createLinearGradient(0, 0, 512, 900);
  g.addColorStop(0, '#1d1f23');
  g.addColorStop(0.5, '#121316');
  g.addColorStop(1, '#1a1c20');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 900);
  ctx.fillStyle = '#e9e8e3';
  ctx.beginPath();
  ctx.roundRect(48, 140, 416, 560, 14);
  ctx.fill();
  ctx.fillStyle = '#121316';
  ctx.font = `700 64px ${fonteSans}`;
  ctx.fillText('OHM', 84, 230);
  ctx.font = `500 26px ${fonteMono}`;
  ctx.fillText('CELL · Li-ion Polymer', 84, 280);
  ctx.fillStyle = '#3046ff';
  ctx.fillRect(84, 312, 344, 6);
  ctx.fillStyle = '#121316';
  const linhas = ['3,88 V   4.422 mAh', '17,15 Wh  ·  Tipo 616', 'Ciclos: 0   Saúde: 100%', 'Nº 26K11-OHM-0042'];
  ctx.font = `400 24px ${fonteMono}`;
  linhas.forEach((l, i) => ctx.fillText(l, 84, 372 + i * 44));
  for (let i = 0; i < 46; i++) {
    const largura = [2, 3, 5][i % 3];
    ctx.fillRect(84 + i * 7.4, 580, largura, 80);
  }
  ctx.strokeStyle = '#121316';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(400, 640);
  ctx.lineTo(430, 590);
  ctx.lineTo(460, 640);
  ctx.closePath();
  ctx.stroke();
  ctx.fillStyle = '#c9a24a';
  ctx.fillRect(200, 40, 112, 60);
  return criarTextura(c);
}

function desenharTela(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const agora = new Date();
  const hora = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' }).format(agora);
  const data = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }).format(agora);

  ctx.fillStyle = '#05061a';
  ctx.fillRect(0, 0, w, h);
  ctx.filter = 'blur(90px)';
  const orbes: [number, number, number, string][] = [
    [0.2, 0.25, 0.55, '#3046ff'],
    [0.85, 0.5, 0.5, '#7a5cff'],
    [0.3, 0.85, 0.6, '#0f9bff'],
    [0.75, 0.1, 0.35, '#c7d0ff'],
  ];
  for (const [x, y, r, cor] of orbes) {
    ctx.fillStyle = cor;
    ctx.beginPath();
    ctx.arc(x * w, y * h, r * w, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.filter = 'none';

  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.font = `600 ${w * 0.042}px ${fonteSans}`;
  ctx.fillText(hora, w * 0.1, h * 0.042);
  for (let i = 0; i < 4; i++) ctx.fillRect(w * (0.7 + i * 0.022), h * (0.036 - i * 0.004), w * 0.014, h * (0.008 + i * 0.004));
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = w * 0.004;
  ctx.beginPath();
  ctx.roundRect(w * 0.81, h * 0.024, w * 0.085, h * 0.02, w * 0.008);
  ctx.stroke();
  ctx.fillRect(w * 0.818, h * 0.028, w * 0.06, h * 0.012);

  ctx.textAlign = 'center';
  ctx.font = `500 ${w * 0.05}px ${fonteSans}`;
  ctx.fillStyle = 'rgba(255,255,255,0.78)';
  ctx.fillText(data.charAt(0).toUpperCase() + data.slice(1), w / 2, h * 0.15);
  ctx.font = `200 ${w * 0.27}px ${fonteSans}`;
  ctx.fillStyle = 'rgba(255,255,255,0.96)';
  ctx.fillText(hora, w / 2, h * 0.31);
  ctx.textAlign = 'left';

  const cx = w * 0.06;
  const cy = h * 0.66;
  const cw = w * 0.88;
  const ch = h * 0.12;
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath();
  ctx.roundRect(cx, cy, cw, ch, w * 0.06);
  ctx.fill();
  ctx.fillStyle = '#3046ff';
  ctx.beginPath();
  ctx.roundRect(cx + w * 0.04, cy + ch * 0.22, w * 0.11, w * 0.11, w * 0.025);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = `700 ${w * 0.04}px ${fonteSans}`;
  ctx.fillText('Ω', cx + w * 0.075, cy + ch * 0.52);
  ctx.font = `600 ${w * 0.042}px ${fonteSans}`;
  ctx.fillText('OHM · Reparo concluído', cx + w * 0.19, cy + ch * 0.38);
  ctx.font = `400 ${w * 0.036}px ${fonteSans}`;
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.fillText('Passou nos 32 testes. Pode retirar.', cx + w * 0.19, cy + ch * 0.68);

  for (const x of [0.17, 0.83]) {
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.arc(w * x, h * 0.9, w * 0.07, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.roundRect(w * 0.33, h * 0.975, w * 0.34, h * 0.005, h * 0.003);
  ctx.fill();
}

export function texturaTela() {
  const [c, ctx] = novoCanvas(720, 1500);
  const textura = criarTextura(c);
  const redesenhar = () => {
    desenharTela(ctx, c.width, c.height);
    textura.needsUpdate = true;
  };
  redesenhar();
  return { textura, redesenhar };
}

export function texturaRotuloChip(rotulo: string) {
  const [c, ctx] = novoCanvas(128, 128);
  ctx.fillStyle = '#1b1c20';
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = 'rgba(225,227,230,0.75)';
  ctx.font = `600 26px ${fonteMono}`;
  ctx.fillText(rotulo, 14, 46);
  ctx.font = `400 15px ${fonteMono}`;
  ctx.fillStyle = 'rgba(225,227,230,0.4)';
  ctx.fillText('2611·TW', 14, 72);
  ctx.beginPath();
  ctx.arc(20, 104, 5, 0, Math.PI * 2);
  ctx.fill();
  return criarTextura(c);
}
