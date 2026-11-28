import { chips, desenharPlaca } from '../cena/placa';

// paleta "ironbow", a mesma das câmeras térmicas de bancada
const paleta: [number, number, number, number][] = [
  [0, 7, 0, 26],
  [0.2, 42, 10, 110],
  [0.4, 143, 19, 156],
  [0.6, 226, 65, 28],
  [0.78, 255, 152, 0],
  [0.92, 255, 233, 77],
  [1, 255, 255, 255],
];

function cor(t: number): [number, number, number] {
  for (let i = 1; i < paleta.length; i++) {
    const [p1, r1, g1, b1] = paleta[i];
    if (t <= p1) {
      const [p0, r0, g0, b0] = paleta[i - 1];
      const k = (t - p0) / (p1 - p0);
      return [r0 + (r1 - r0) * k, g0 + (g1 - g0) * k, b0 + (b1 - b0) * k];
    }
  }
  return [255, 255, 255];
}

const curto = chips.find((c) => c.id === 'pmic')!;
const soc = chips.find((c) => c.id === 'soc')!;

function calor(x: number, y: number, tempo: number) {
  let v = 0.1 + 0.03 * Math.sin(x * 9 + y * 7);
  for (const c of chips) {
    const dx = (x - (c.x + c.w / 2)) / (c.w * 0.95);
    const dy = (y - (c.y + c.h / 2)) / (c.h * 0.95);
    const pulso = c === curto ? 1 + Math.sin(tempo * 3.2) * 0.04 : 1;
    v += c.calor * pulso * Math.exp(-(dx * dx + dy * dy));
  }
  return Math.min(1, v);
}

const temperatura = (v: number) => 27 + v * 55;
const graus = (v: number) => `${temperatura(v).toFixed(1).replace('.', ',')} °C`;

export function termografia() {
  const visor = document.querySelector<HTMLElement>('.termo__visor');
  const canvas = document.querySelector<HTMLCanvasElement>('.termo__canvas');
  if (!visor || !canvas) return;
  const ctx = canvas.getContext('2d')!;
  const saidaPonto = document.querySelector('[data-termo-ponto]')!;
  const saidaMax = document.querySelector('[data-termo-max]')!;
  const saidaStatus = document.querySelector('[data-termo-status]')!;
  const caixaStatus = saidaStatus.closest('div')!;
  const relogio = document.querySelector('[data-termo-relogio]')!;
  const alternar = document.querySelector<HTMLButtonElement>('[data-termo-alternar]')!;

  const placa = document.createElement('canvas');
  const termo = document.createElement('canvas');
  const baixa = document.createElement('canvas');
  baixa.width = 160;
  baixa.height = 128;
  const ctxBaixa = baixa.getContext('2d')!;
  const dadosBaixa = ctxBaixa.createImageData(baixa.width, baixa.height);

  let w = 0;
  let h = 0;
  let dpr = 1;
  let tempo = 0;
  let ultimoTermo = -1;
  let visivel = false;
  let completo = false;
  let ponteiroDentro = false;
  const lente = { x: 0.5, y: 0.5, ax: 0.5, ay: 0.5 };
  let achouUmaVez = false;

  const redimensionar = () => {
    const r = visor.getBoundingClientRect();
    dpr = Math.min(devicePixelRatio, 2);
    w = Math.round(r.width * dpr);
    h = Math.round(r.height * dpr);
    if (!w || !h) return;
    for (const c of [canvas, placa, termo]) {
      c.width = w;
      c.height = h;
    }
    desenharPlaca(placa.getContext('2d')!, w, h);
    ultimoTermo = -1;
  };

  const gerarTermo = () => {
    const d = dadosBaixa.data;
    for (let j = 0; j < baixa.height; j++) {
      for (let i = 0; i < baixa.width; i++) {
        const [r, g, b] = cor(calor(i / baixa.width, j / baixa.height, tempo));
        const k = (j * baixa.width + i) * 4;
        d[k] = r;
        d[k + 1] = g;
        d[k + 2] = b;
        d[k + 3] = 255;
      }
    }
    ctxBaixa.putImageData(dadosBaixa, 0, 0);
    const t = termo.getContext('2d')!;
    t.imageSmoothingQuality = 'high';
    t.drawImage(baixa, 0, 0, w, h);
    t.globalAlpha = 0.16;
    t.globalCompositeOperation = 'luminosity';
    t.drawImage(placa, 0, 0);
    t.globalAlpha = 1;
    t.globalCompositeOperation = 'source-over';
  };

  const atualizarLeitura = () => {
    const v = calor(lente.ax, lente.ay, tempo);
    let max = 0;
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) max = Math.max(max, calor(lente.ax + i * 0.035, lente.ay + j * 0.035, tempo));
    if (completo) max = calor(curto.x + curto.w / 2, curto.y + curto.h / 2, tempo);
    saidaPonto.textContent = completo ? '—' : graus(v);
    saidaMax.textContent = graus(max);
    const naLente = Math.hypot(lente.ax - (curto.x + curto.w / 2), (lente.ay - (curto.y + curto.h / 2)) * (h / w)) < 0.09;
    const achou = completo || naLente;
    if (achou && ponteiroDentro) achouUmaVez = true;
    caixaStatus.classList.toggle('achou', achou);
    const noSoc = Math.hypot(lente.ax - (soc.x + soc.w / 2), lente.ay - (soc.y + soc.h / 2)) < 0.12;
    saidaStatus.textContent = achou
      ? `Curto localizado: CI de energia (PMIC) a ${graus(calor(curto.x + curto.w / 2, curto.y + curto.h / 2, tempo))}`
      : noSoc
        ? 'Processador em carga normal. Continue procurando.'
        : achouUmaVez
          ? 'Anomalia já registrada no laudo.'
          : 'Procurando anomalia…';
  };

  const desenhar = () => {
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(completo ? termo : placa, 0, 0);
    const lx = lente.ax * w;
    const ly = lente.ay * h;
    const raio = Math.min(w, h) * 0.18;
    if (!completo) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(lx, ly, raio, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(termo, 0, 0);
      ctx.restore();
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 1.5 * dpr;
      ctx.beginPath();
      ctx.arc(lx, ly, raio, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        ctx.moveTo(lx + a * raio * 0.12, ly + b * raio * 0.12);
        ctx.lineTo(lx + a * raio * 0.3, ly + b * raio * 0.3);
      }
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.font = `500 ${12 * dpr}px "Geist Mono Variable", monospace`;
      ctx.fillText(graus(calor(lente.ax, lente.ay, tempo)), lx + raio * 0.72, ly - raio * 0.78);
    } else {
      const cx = (curto.x + curto.w / 2) * w;
      const cy = (curto.y + curto.h / 2) * h;
      const r = Math.min(w, h) * (0.07 + Math.sin(tempo * 3) * 0.006);
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.5 * dpr;
      ctx.strokeRect(cx - r, cy - r, r * 2, r * 2);
      ctx.fillStyle = '#fff';
      ctx.font = `500 ${12 * dpr}px "Geist Mono Variable", monospace`;
      ctx.fillText('PMIC · CURTO', cx - r, cy - r - 8 * dpr);
    }
  };

  let anterior = performance.now();
  const loop = (agora: number) => {
    if (!visivel) return;
    const dt = Math.min(0.05, (agora - anterior) / 1000);
    anterior = agora;
    tempo += dt;
    if (!ponteiroDentro) {
      lente.x = 0.5 + Math.sin(tempo * 0.55) * 0.32;
      lente.y = 0.5 + Math.sin(tempo * 0.85 + 1) * 0.26;
    }
    const k = 1 - Math.exp(-dt * 12);
    lente.ax += (lente.x - lente.ax) * k;
    lente.ay += (lente.y - lente.ay) * k;
    if (tempo - ultimoTermo > 0.12 || ultimoTermo < 0) {
      gerarTermo();
      ultimoTermo = tempo;
      atualizarLeitura();
      relogio.textContent = new Date().toLocaleTimeString('pt-BR');
    }
    desenhar();
    requestAnimationFrame(loop);
  };

  const mover = (e: PointerEvent) => {
    const r = visor.getBoundingClientRect();
    lente.x = (e.clientX - r.left) / r.width;
    lente.y = (e.clientY - r.top) / r.height;
    ponteiroDentro = true;
  };
  visor.addEventListener('pointermove', mover);
  visor.addEventListener('pointerdown', mover);
  visor.addEventListener('pointerleave', () => (ponteiroDentro = false));
  visor.addEventListener('pointercancel', () => (ponteiroDentro = false));

  alternar.addEventListener('click', () => {
    completo = !completo;
    alternar.setAttribute('aria-pressed', String(completo));
    alternar.textContent = completo ? 'Voltar para a lente' : 'Ver placa inteira em térmico';
  });

  new ResizeObserver(redimensionar).observe(visor);
  new IntersectionObserver(([e]) => {
    const antes = visivel;
    visivel = e.isIntersecting;
    if (visivel && !antes) {
      anterior = performance.now();
      requestAnimationFrame(loop);
    }
  }).observe(visor);
  document.fonts?.ready.then(redimensionar);
}

/* RNCWEB */
