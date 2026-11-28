import { CanvasTexture, LinearFilter, RepeatWrapping, SRGBColorSpace, type Texture } from 'three';
import { aleatorio, desenharCalor, desenharPlaca } from './placa';

const sans = '"Geist Variable", system-ui, sans-serif';

function tela(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!] as const;
}

function textura(canvas: HTMLCanvasElement, cor = true, repetir = false): Texture {
  const t = new CanvasTexture(canvas);
  if (cor) t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  if (repetir) t.wrapS = t.wrapT = RepeatWrapping;
  return t;
}

let granuladoCache: HTMLCanvasElement | null = null;
function granulado() {
  if (granuladoCache) return granuladoCache;
  const [c, ctx] = tela(128, 128);
  const img = ctx.createImageData(128, 128);
  const rnd = aleatorio(3);
  for (let i = 0; i < img.data.length; i += 4) {
    img.data[i] = img.data[i + 1] = img.data[i + 2] = rnd() * 255;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return (granuladoCache = c);
}

// papel de parede: aurora escura em tons de titânio e azul frio. Nada de gradiente arco-íris de template.
function desenharTelaBase(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = '#04050a';
  ctx.fillRect(0, 0, w, h);
  ctx.filter = `blur(${w * 0.09}px)`;
  const manchas: [number, number, number, string][] = [
    [0.15, 0.62, 0.55, 'rgba(46,64,140,0.95)'],
    [0.95, 0.42, 0.5, 'rgba(120,112,150,0.75)'],
    [0.5, 1.02, 0.6, 'rgba(26,98,170,0.9)'],
    [0.7, 0.75, 0.32, 'rgba(210,200,190,0.55)'],
    [0.2, 0.15, 0.35, 'rgba(70,80,120,0.6)'],
  ];
  for (const [x, y, r, cor] of manchas) {
    ctx.fillStyle = cor;
    ctx.beginPath();
    ctx.ellipse(x * w, y * h, r * w, r * w * 0.8, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.filter = 'none';
  ctx.save();
  ctx.globalAlpha = 0.06;
  ctx.globalCompositeOperation = 'overlay';
  ctx.fillStyle = ctx.createPattern(granulado(), 'repeat')!;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();

  const agora = new Date();
  const hora = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' }).format(agora);
  const data = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }).format(agora);
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.font = `600 ${w * 0.04}px ${sans}`;
  ctx.fillText(hora, w * 0.09, h * 0.046);
  for (let i = 0; i < 4; i++) ctx.fillRect(w * (0.72 + i * 0.02), h * (0.04 - i * 0.004), w * 0.012, h * (0.007 + i * 0.004));
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.lineWidth = w * 0.003;
  ctx.beginPath();
  ctx.roundRect(w * 0.82, h * 0.028, w * 0.08, h * 0.018, w * 0.008);
  ctx.stroke();
  ctx.fillRect(w * 0.826, h * 0.032, w * 0.058, h * 0.01);

  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,255,255,0.72)';
  ctx.font = `500 ${w * 0.048}px ${sans}`;
  ctx.fillText(data.charAt(0).toUpperCase() + data.slice(1), w / 2, h * 0.145);
  ctx.fillStyle = 'rgba(255,255,255,0.94)';
  ctx.font = `600 ${w * 0.25}px ${sans}`;
  ctx.fillText(hora, w / 2, h * 0.29);
  ctx.textAlign = 'left';

  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  for (const x of [0.17, 0.83]) {
    ctx.beginPath();
    ctx.arc(w * x, h * 0.915, w * 0.068, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.beginPath();
  ctx.roundRect(w * 0.34, h * 0.978, w * 0.32, h * 0.004, h * 0.002);
  ctx.fill();
}

function desenharTrincas(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const rnd = aleatorio(11);
  const [ix, iy] = [w * 0.68, h * 0.64];

  // OLED vazando: mancha preta com borda roxa, como painel de verdade depois do impacto
  const mancha = ctx.createRadialGradient(ix, iy, 0, ix, iy, w * 0.42);
  mancha.addColorStop(0, 'rgba(0,0,0,1)');
  mancha.addColorStop(0.55, 'rgba(0,0,0,0.96)');
  mancha.addColorStop(0.75, 'rgba(70,0,110,0.6)');
  mancha.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = mancha;
  ctx.beginPath();
  ctx.ellipse(ix, iy + h * 0.04, w * 0.42, h * 0.16, -0.3, 0, Math.PI * 2);
  ctx.fill();

  for (const [x, cor, larg] of [[0.31, '#29ff6a', 0.006], [0.315, '#9dffb8', 0.0015], [0.86, '#ff2bd6', 0.004]] as const) {
    ctx.fillStyle = cor;
    ctx.fillRect(w * x, 0, w * larg, h);
  }
  for (let i = 0; i < 7; i++) {
    ctx.fillStyle = `rgba(${rnd() > 0.5 ? '255,255,255' : '80,255,200'},${0.06 + rnd() * 0.1})`;
    ctx.fillRect(0, h * (0.05 + rnd() * 0.3), w, h * (0.002 + rnd() * 0.006));
  }

  const raios: [number, number][][] = [];
  for (let i = 0; i < 22; i++) {
    const ang = (i / 22) * Math.PI * 2 + rnd() * 0.25;
    const pts: [number, number][] = [[ix, iy]];
    let [x, y, a] = [ix, iy, ang];
    while (x > -50 && x < w + 50 && y > -50 && y < h + 50 && pts.length < 18) {
      a += (rnd() - 0.5) * 0.45;
      const passo = w * (0.03 + rnd() * 0.08);
      x += Math.cos(a) * passo;
      y += Math.sin(a) * passo;
      pts.push([x, y]);
    }
    raios.push(pts);
  }
  const tracar = (pts: [number, number][], largura: number, cor: string) => {
    ctx.strokeStyle = cor;
    ctx.lineWidth = largura;
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
  };
  for (const r of raios) {
    tracar(r, w * 0.006, 'rgba(0,0,0,0.55)');
    tracar(r, w * 0.0022, 'rgba(235,240,255,0.9)');
  }
  for (const anel of [1, 2, 3, 5]) {
    for (let i = 0; i < raios.length; i++) {
      if (rnd() > 0.65) continue;
      const a = raios[i][anel];
      const b = raios[(i + 1) % raios.length][anel];
      if (!a || !b) continue;
      const meio: [number, number] = [(a[0] + b[0]) / 2 + (rnd() - 0.5) * w * 0.03, (a[1] + b[1]) / 2 + (rnd() - 0.5) * w * 0.03];
      tracar([a, meio, b], w * 0.0016, 'rgba(225,232,255,0.75)');
    }
  }
  const brilho = ctx.createRadialGradient(ix, iy, 0, ix, iy, w * 0.09);
  brilho.addColorStop(0, 'rgba(255,255,255,0.75)');
  brilho.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = brilho;
  ctx.beginPath();
  ctx.arc(ix, iy, w * 0.09, 0, Math.PI * 2);
  ctx.fill();
}

export function texturasTela() {
  const W = 760;
  const H = 1580;
  const [cLimpa, ctxLimpa] = tela(W, H);
  const [cQuebrada, ctxQuebrada] = tela(W, H);
  const limpa = textura(cLimpa);
  const quebrada = textura(cQuebrada);
  const redesenhar = () => {
    desenharTelaBase(ctxLimpa, W, H);
    ctxQuebrada.drawImage(cLimpa, 0, 0);
    desenharTrincas(ctxQuebrada, W, H);
    limpa.needsUpdate = true;
    quebrada.needsUpdate = true;
  };
  redesenhar();
  return { limpa, quebrada, redesenhar };
}

export function texturaPlaca() {
  const [c, ctx] = tela(1200, 920);
  desenharPlaca(ctx, c.width, c.height);
  return textura(c);
}

export function texturaCalor() {
  const [c, ctx] = tela(240, 184);
  desenharCalor(ctx, c.width, c.height);
  const t = textura(c);
  t.minFilter = LinearFilter;
  return t;
}

export function texturaBateria() {
  const [c, ctx] = tela(640, 1100);
  ctx.fillStyle = '#121315';
  ctx.fillRect(0, 0, 640, 1100);
  const brilho = ctx.createLinearGradient(0, 0, 640, 1100);
  brilho.addColorStop(0, 'rgba(255,255,255,0.05)');
  brilho.addColorStop(0.5, 'rgba(255,255,255,0)');
  brilho.addColorStop(1, 'rgba(255,255,255,0.04)');
  ctx.fillStyle = brilho;
  ctx.fillRect(0, 0, 640, 1100);
  ctx.fillStyle = 'rgba(235,235,232,0.92)';
  ctx.font = `600 54px ${sans}`;
  ctx.fillText('Li-ion Polymer', 70, 220);
  ctx.font = `400 30px ${sans}`;
  ctx.fillStyle = 'rgba(235,235,232,0.6)';
  ['3,87 V  ·  3.274 mAh  ·  12,7 Wh', 'Nº de série 26K11-0042-OHM', 'Ciclos 0  ·  Saúde 100%'].forEach((l, i) => ctx.fillText(l, 70, 290 + i * 48));
  ctx.strokeStyle = 'rgba(235,235,232,0.25)';
  ctx.lineWidth = 2;
  ctx.strokeRect(70, 480, 500, 1);
  ctx.font = `400 22px ${sans}`;
  ctx.fillStyle = 'rgba(235,235,232,0.4)';
  const aviso = 'Não perfure, não aqueça acima de 60 °C, não descarte em lixo comum.';
  ctx.fillText(aviso, 70, 530);
  for (let i = 0; i < 52; i++) ctx.fillRect(70 + i * 9, 900, [2, 3, 5][i % 3], 90);
  return textura(c);
}

export function texturaBobina() {
  const [c, ctx] = tela(512, 512);
  ctx.clearRect(0, 0, 512, 512);
  for (let r = 250; r > 60; r -= 3.2) {
    ctx.strokeStyle = r % 2 > 1 ? '#c27a45' : '#9b5a2f';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(256, 256, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#1a1b1e';
  ctx.beginPath();
  ctx.arc(256, 256, 60, 0, Math.PI * 2);
  ctx.fill();
  return textura(c);
}

export function texturaLente() {
  const [c, ctx] = tela(256, 256);
  const g = ctx.createRadialGradient(128, 128, 4, 128, 128, 128);
  g.addColorStop(0, '#020205');
  g.addColorStop(0.35, '#07091a');
  g.addColorStop(0.62, '#0d0f19');
  g.addColorStop(0.8, '#1b1d26');
  g.addColorStop(1, '#050507');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  for (const [r, a] of [[46, 0.5], [74, 0.35], [98, 0.25], [118, 0.4]]) {
    ctx.strokeStyle = `rgba(120,130,170,${a})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(128, 128, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(140,160,255,0.35)';
  ctx.beginPath();
  ctx.ellipse(104, 100, 16, 8, -0.6, 0, Math.PI * 2);
  ctx.fill();
  return textura(c);
}

export function texturaBlindagem() {
  const [c, ctx] = tela(256, 256);
  ctx.fillStyle = '#bdbab3';
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = '#8e8b85';
  for (let y = 14; y < 256; y += 16) for (let x = 14 + ((y / 16) % 2) * 8; x < 256; x += 16) ctx.fillRect(x, y, 4, 4);
  return textura(c, true, true);
}

export function texturaRuido(semente = 5, intensidade = 26, base = 200) {
  const [c, ctx] = tela(256, 256);
  const img = ctx.createImageData(256, 256);
  const rnd = aleatorio(semente);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = base + (rnd() - 0.5) * intensidade;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const t = textura(c, false, true);
  t.repeat.set(6, 12);
  return t;
}

/* RNCWEB */
