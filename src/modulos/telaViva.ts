import type { Sequencia } from './sequencia';

// RNCWEB · a tela do render sai sem relógio; aqui a hora, a data e a bateria reais do visitante
// são desenhadas num SVG do tamanho do display (1179 × 2556) e projetadas em perspectiva nos 4 cantos exportados do Blender.

const LARGURA = 1179;
const ALTURA = 2556;

// homografia retângulo → quadrilátero, resolvida por eliminação de Gauss (8 incógnitas)
function homografia(destino: [number, number][]) {
  const origem: [number, number][] = [[0, 0], [LARGURA, 0], [LARGURA, ALTURA], [0, ALTURA]];
  const A: number[][] = [];
  const b: number[] = [];
  origem.forEach(([x, y], i) => {
    const [X, Y] = destino[i];
    A.push([x, y, 1, 0, 0, 0, -x * X, -y * X]);
    b.push(X);
    A.push([0, 0, 0, x, y, 1, -x * Y, -y * Y]);
    b.push(Y);
  });
  for (let c = 0; c < 8; c++) {
    let piv = c;
    for (let l = c + 1; l < 8; l++) if (Math.abs(A[l][c]) > Math.abs(A[piv][c])) piv = l;
    [A[c], A[piv]] = [A[piv], A[c]];
    [b[c], b[piv]] = [b[piv], b[c]];
    for (let l = 0; l < 8; l++) {
      if (l === c) continue;
      const f = A[l][c] / A[c][c];
      for (let k = c; k < 8; k++) A[l][k] -= f * A[c][k];
      b[l] -= f * b[c];
    }
  }
  const [a, bb, cc, d, e, f, g, h] = b.map((v, i) => v / A[i][i]);
  return `matrix3d(${a},${d},0,${g},${bb},${e},0,${h},0,0,1,0,${cc},${f},0,1)`;
}

export function telaViva(seq: Sequencia) {
  const el = document.createElement('div');
  el.className = 'tela-viva';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `<svg viewBox="0 0 ${LARGURA} ${ALTURA}" width="${LARGURA}" height="${ALTURA}">
    <defs>
      <clipPath id="tv-cheio"><rect class="tv-corte" x="961" y="57.5" width="96.7" height="40.9"/></clipPath>
      <clipPath id="tv-vazio"><rect class="tv-corte-vazio" x="961" y="57.5" width="0" height="40.9"/></clipPath>
    </defs>
    <text class="tv-status" x="118" y="102">--:--</text>
    <rect x="961" y="57.5" width="96.7" height="40.9" rx="11" fill="rgba(255,255,255,.32)"/>
    <rect x="1061" y="70" width="5" height="16" rx="2" fill="rgba(255,255,255,.4)"/>
    <rect class="tv-carga" x="961" y="57.5" width="96.7" height="40.9" rx="11" fill="#fff" clip-path="url(#tv-cheio)"/>
    <text class="tv-pct" x="1009" y="90" text-anchor="middle" fill="#000" clip-path="url(#tv-cheio)"></text>
    <text class="tv-pct" x="1009" y="90" text-anchor="middle" fill="#fff" clip-path="url(#tv-vazio)"></text>
    <text class="tv-data" x="589.5" y="358" text-anchor="middle"></text>
    <text class="tv-hora" x="589.5" y="716" text-anchor="middle">--:--</text>
  </svg>`;
  document.querySelector('.palco')!.after(el);
  const q = <T extends Element>(s: string) => el.querySelector<T>(s)!;
  const status = q<SVGTextElement>('.tv-status');
  const hora = q<SVGTextElement>('.tv-hora');
  const data = q<SVGTextElement>('.tv-data');
  const pcts = el.querySelectorAll<SVGTextElement>('.tv-pct');
  const carga = q<SVGRectElement>('.tv-carga');
  const corte = q<SVGRectElement>('.tv-corte');
  const corteVazio = q<SVGRectElement>('.tv-corte-vazio');

  const fmtHora = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const fmtData = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  let ultimo = '';
  const relogio = () => {
    const agora = new Date();
    const h = fmtHora.format(agora);
    if (h === ultimo) return;
    ultimo = h;
    status.textContent = h;
    hora.textContent = h;
    const d = fmtData.format(agora);
    data.textContent = d.charAt(0).toUpperCase() + d.slice(1);
  };
  relogio();
  setInterval(relogio, 1000);

  // Battery Status API não pede permissão; onde não existe (Safari, Firefox) fica só o ícone cheio, sem número inventado
  type Bateria = EventTarget & { level: number; charging: boolean };
  const nav = navigator as Navigator & { getBattery?: () => Promise<Bateria> };
  nav
    .getBattery?.()
    .then((bat) => {
      // número vazado dentro do ícone, como no iPhone: preto sobre a parte cheia, branco sobre a vazia
      const atualizar = () => {
        const largura = 96.7 * Math.max(0.06, bat.level);
        corte.setAttribute('width', String(largura));
        corteVazio.setAttribute('x', String(961 + largura));
        corteVazio.setAttribute('width', String(96.7 - largura));
        carga.setAttribute('fill', bat.charging ? '#34c759' : bat.level <= 0.2 ? '#ff3b30' : '#fff');
        pcts.forEach((t) => (t.textContent = String(Math.round(bat.level * 100))));
      };
      atualizar();
      bat.addEventListener('levelchange', atualizar);
      bat.addEventListener('chargingchange', atualizar);
    })
    .catch(() => {});

  seq.ouvintes.push(() => {
    const tv = seq.valor('tv');
    const cantos = tv > 0.01 ? seq.cantosTela() : null;
    if (!cantos) {
      el.style.visibility = 'hidden';
      return;
    }
    const escala = Math.hypot(cantos[1][0] - cantos[0][0], cantos[1][1] - cantos[0][1]) / LARGURA;
    const sigma = (seq.valor('tb') * seq.caixa.s) / 2.4 + 0.35;
    el.style.visibility = 'visible';
    el.style.opacity = String(Math.min(1, tv));
    el.style.transform = homografia(cantos);
    el.style.filter = `blur(${(sigma / Math.max(escala, 0.01)).toFixed(2)}px)`;
  });
}
