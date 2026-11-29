import { gsap, ScrollTrigger, semMovimento, SplitText } from './movimento';
import type { Sequencia } from './sequencia';

const TOTAL = 12;
// roteiro de rolagem → quadro renderizado. Os trechos lentos (reparo, vista explodida, termografia) ganham mais tela.
const MAPA: [number, number][] = [
  [0, 0], [0.9, 24], [1.7, 48], [3.3, 100], [4.3, 136], [5.4, 152], [6.1, 180], [7.4, 216], [8, 240], [8.6, 264], [9.6, 312], [10.6, 348], [12, 408],
];

function quadroDe(u: number) {
  for (let i = 1; i < MAPA.length; i++) {
    const [u1, q1] = MAPA[i];
    if (u <= u1) {
      const [u0, q0] = MAPA[i - 1];
      return q0 + ((u - u0) / (u1 - u0)) * (q1 - q0);
    }
  }
  return MAPA[MAPA.length - 1][1];
}

const palavrasDe = (cap: HTMLElement) => [...cap.querySelectorAll<HTMLElement>('.palavra')];

function entrar(tl: gsap.core.Timeline, cap: HTMLElement, t: number) {
  tl.set(cap, { autoAlpha: 1 }, t);
  tl.fromTo(palavrasDe(cap), { opacity: 0, yPercent: 55, filter: 'blur(14px)' }, { opacity: 1, yPercent: 0, filter: 'blur(0px)', duration: 0.36, stagger: 0.008, ease: 'power3.out' }, t);
  const extras = cap.querySelectorAll('[data-aparecer]');
  if (extras.length) tl.fromTo(extras, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.3, ease: 'power3.out' }, t + 0.22);
}

function sair(tl: gsap.core.Timeline, cap: HTMLElement, t: number) {
  tl.fromTo(palavrasDe(cap), { opacity: 1, yPercent: 0, filter: 'blur(0px)' }, { opacity: 0, yPercent: -40, filter: 'blur(12px)', duration: 0.3, stagger: 0.005, ease: 'power2.in', immediateRender: false }, t);
  const extras = cap.querySelectorAll('[data-aparecer]');
  if (extras.length) tl.fromTo(extras, { opacity: 1, y: 0 }, { opacity: 0, y: -20, duration: 0.22, immediateRender: false }, t);
  tl.set(cap, { autoAlpha: 0 }, t + 0.34);
}

export function historia(seq: Sequencia | null) {
  const secao = document.querySelector<HTMLElement>('.historia')!;
  const caps = Object.fromEntries([...secao.querySelectorAll<HTMLElement>('[data-cap]')].map((c) => [c.dataset.cap!, c]));
  const marcadores = Object.fromEntries([...secao.querySelectorAll<HTMLElement>('[data-marcador]')].map((m) => [m.dataset.marcador!, m]));
  const barra = secao.querySelector('.historia__barra i');
  const rolar = secao.querySelector('.rolar');
  const nav = document.querySelector('.nav')!;

  secao.querySelectorAll<HTMLElement>('[data-palavras]').forEach((el) => SplitText.create(el, { type: 'words', wordsClass: 'palavra' }));

  let u = 0;
  let linha: gsap.core.Timeline | null = null;

  const mm = gsap.matchMedia();
  mm.add({ desktop: '(min-width: 861px)', movel: '(max-width: 860px)' }, (ctx) => {
    const desktop = !!ctx.conditions!.desktop;
    linha = gsap.timeline({ paused: true, defaults: { ease: 'power2.inOut' } });
    if (seq) {
      const e = seq.enquadre;
      if (desktop) {
        gsap.set(e, { cx: 0.66, cy: 0.5, escala: 1 });
        // na termografia o texto vai para a direita, então o aparelho desliza para a esquerda
        linha
          .to(e, { cx: 0.62, duration: 1 }, 0.9)
          .to(e, { cx: 0.55, escala: 0.86, duration: 0.5 }, 3.8)
          .to(e, { cx: 0.36, escala: 1, duration: 0.6 }, 5.45)
          .to(e, { cx: 0.62, duration: 0.6 }, 7.45);
      } else {
        gsap.set(e, { cx: 0.5, cy: 0.37, escala: 1 });
      }
    }

    linha.fromTo(caps.heroi.querySelectorAll('.palavra, [data-aparecer]'), { opacity: 1, yPercent: 0, filter: 'blur(0px)' }, { opacity: 0, yPercent: -30, filter: 'blur(12px)', duration: 0.35, stagger: 0.006, ease: 'power2.in', immediateRender: false }, 0.2);
    linha.set(caps.heroi, { autoAlpha: 0 }, 0.62);
    if (rolar) linha.to(rolar, { opacity: 0, duration: 0.15 }, 0.05);

    entrar(linha, caps.tela, 1.75);
    sair(linha, caps.tela, 3.2);
    entrar(linha, caps.anatomia, 4.3);
    sair(linha, caps.anatomia, 5.35);
    entrar(linha, caps.termo, 6.2);
    sair(linha, caps.termo, 7.3);
    entrar(linha, caps.final, 9.7);

    ['tela', 'bateria', 'placa', 'cameras', 'bobina'].forEach((nome, i) => {
      linha!.fromTo(marcadores[nome], { autoAlpha: 0, '--traco': 0 }, { autoAlpha: 1, '--traco': 1, duration: 0.25, ease: 'power2.out' }, 4.4 + i * 0.1);
      linha!.to(marcadores[nome], { autoAlpha: 0, duration: 0.2 }, 5.35);
    });
    linha.fromTo(marcadores.curto, { autoAlpha: 0, '--traco': 0 }, { autoAlpha: 1, '--traco': 1, duration: 0.25 }, 6.6).to(marcadores.curto, { autoAlpha: 0, duration: 0.2 }, 7.3);
    linha.set({}, {}, TOTAL);

    linha.time(u);
    return () => linha?.revert();
  });

  ScrollTrigger.create({
    trigger: secao,
    start: 'top top',
    end: 'bottom bottom',
    onUpdate: (st) => {
      u = st.progress * TOTAL;
      linha?.time(u);
      seq?.irPara(quadroDe(u));
      if (barra) gsap.set(barra, { scaleX: st.progress });
    },
  });

  ScrollTrigger.create({
    trigger: secao,
    start: 'top top',
    end: 'bottom top',
    onLeave: () => nav.classList.add('nav--vidro'),
    onEnterBack: () => nav.classList.remove('nav--vidro'),
  });

  if (seq) callouts(secao, marcadores, seq);

  if (semMovimento) return null;
  const intro = gsap.timeline({ paused: true, delay: 0.1 });
  intro
    .fromTo('.palco', { opacity: 0, scale: 1.04 }, { opacity: 1, scale: 1, duration: 2.4, ease: 'power2.out' })
    .fromTo(caps.heroi.querySelectorAll('.palavra'), { opacity: 0, yPercent: 60, filter: 'blur(16px)' }, { opacity: 1, yPercent: 0, filter: 'blur(0px)', duration: 1.4, stagger: 0.035, ease: 'expo.out' }, 0.3)
    .fromTo(caps.heroi.querySelectorAll('[data-aparecer]'), { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 1.2, ease: 'expo.out' }, 1)
    .fromTo('.nav', { opacity: 0, y: -20 }, { opacity: 1, y: 0, duration: 1.2, ease: 'expo.out', clearProps: 'transform' }, 0.7)
    .fromTo('.rolar', { opacity: 0 }, { opacity: 1, duration: 1 }, 1.5);
  gsap.set([...caps.heroi.querySelectorAll('.palavra, [data-aparecer]'), '.nav', '.palco'], { opacity: 0 });
  return intro;
}

// callouts técnicos: pontos vêm projetados do Blender quadro a quadro; no desktop os rótulos alinham numa coluna
function callouts(secao: HTMLElement, marcadores: Record<string, HTMLElement>, seq: Sequencia) {
  const svg = secao.querySelector<SVGSVGElement>('.marcadores-svg')!;
  const NS = 'http://www.w3.org/2000/svg';
  const itens = Object.entries(marcadores).map(([nome, el]) => {
    const g = document.createElementNS(NS, 'g');
    if (nome === 'curto') g.classList.add('quente');
    const caminho = document.createElementNS(NS, 'path');
    caminho.setAttribute('pathLength', '1');
    caminho.style.strokeDasharray = '1';
    const ponto = document.createElementNS(NS, 'circle');
    ponto.setAttribute('r', nome === 'curto' ? '5' : '3.5');
    g.append(caminho, ponto);
    svg.append(g);
    return { nome, el, g, caminho, ponto, x: 0, y: 0 };
  });
  const desktop = matchMedia('(min-width: 861px)');

  seq.ouvintes.push(() => {
    const ativos: typeof itens = [];
    for (const it of itens) {
      const vis = it.el.style.visibility === 'inherit' || it.el.style.visibility === 'visible';
      const mostrar = vis && it.el.offsetParent !== null;
      it.g.style.display = mostrar ? '' : 'none';
      if (!mostrar) continue;
      const p = seq.ponto(it.nome);
      if (!p) continue;
      it.x = p.x;
      it.y = p.y;
      it.ponto.setAttribute('cx', String(p.x));
      it.ponto.setAttribute('cy', String(p.y));
      it.g.style.opacity = it.el.style.opacity || '1';
      it.caminho.style.strokeDashoffset = String(1 - Number(it.el.style.getPropertyValue('--traco') || 1));
      ativos.push(it);
    }
    const coluna = innerWidth - Math.max(innerWidth * 0.05, (innerWidth - 1240) / 2) - 190;
    let ultimo = -Infinity;
    for (const it of ativos.sort((a, b) => a.y - b.y)) {
      if (desktop.matches && it.nome !== 'curto') {
        const y = Math.max(it.y, ultimo + 62);
        ultimo = y;
        it.el.classList.remove('esquerda');
        it.el.style.transform = `translate3d(${coluna}px, ${y - 11}px, 0)`;
        it.caminho.setAttribute('d', `M${it.x} ${it.y} L${coluna - 56} ${y} L${coluna - 14} ${y}`);
      } else {
        const esquerda = it.x > innerWidth * 0.5;
        const dx = esquerda ? -34 : 34;
        it.el.classList.toggle('esquerda', esquerda);
        const x = esquerda ? it.x + dx - 10 - it.el.offsetWidth : it.x + dx + 10;
        it.el.style.transform = `translate3d(${x}px, ${it.y - 11}px, 0)`;
        it.caminho.setAttribute('d', `M${it.x} ${it.y} L${it.x + dx} ${it.y}`);
      }
    }
  });
}

// RNCWEB · a timeline é tempo de roteiro, não de relógio: 1 unidade = 1 tela de rolagem
