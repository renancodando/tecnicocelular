import { Vector3 } from 'three';
import type { Palco, Pose } from '../cena/palco';
import { gsap, ScrollTrigger, semMovimento, SplitText } from './movimento';

const TOTAL = 10;
const PI = Math.PI;
const PLACA = { fx: 0, fy: 0.47, fz: -0.278 };
const LENTES = { fx: -0.165, fy: 0.525, fz: -0.05 };
const ZERO = { fx: 0, fy: 0, fz: 0 };

type Cena = Record<'heroi' | 'tela' | 'aberto' | 'placa' | 'montado' | 'lentes' | 'fim', Partial<Pose>>;

const poses: Record<'desktop' | 'movel', Cena> = {
  desktop: {
    heroi: { nx: 0.34, ny: 0.03, altura: 0.74, rx: 0.16, ry: -0.72, rz: 0.08, ...ZERO, explosao: 0, tela: 0, reparo: 0, termo: 0, isolar: 0, interacao: 1 },
    tela: { nx: 0.26, ny: 0, altura: 0.86, rx: 0.03, ry: -0.16, rz: 0, interacao: 0.35 },
    aberto: { nx: 0.14, ny: 0.07, altura: 0.5, rx: 0.32, ry: 1.05, rz: -0.3, explosao: 1, interacao: 0.12 },
    placa: { nx: -0.3, ny: 0, altura: 1.75, rx: 0.42, ry: 0.32, rz: -0.06, ...PLACA, isolar: 1, interacao: 0.1 },
    montado: { nx: 0.24, ny: 0, altura: 0.8, rx: 0.08, ry: PI + 0.45, rz: 0.04, ...ZERO, explosao: 0, isolar: 0, tela: 0, interacao: 0.2 },
    lentes: { nx: 0.6, ny: 0.06, altura: 1.75, rx: 0.2, ry: PI + 0.34, rz: -0.04, ...LENTES, interacao: 0.12 },
    fim: { nx: 0.3, ny: 0.02, altura: 0.8, rx: 0.1, ry: 2 * PI - 0.5, rz: 0.05, ...ZERO, tela: 1, interacao: 0.6 },
  },
  movel: {
    heroi: { nx: 0, ny: 0.3, altura: 0.5, rx: 0.12, ry: -0.45, rz: 0.06, ...ZERO, explosao: 0, tela: 0, reparo: 0, termo: 0, isolar: 0, interacao: 0.5 },
    tela: { nx: 0, ny: 0.3, altura: 0.56, rx: 0.03, ry: -0.12, rz: 0, interacao: 0.2 },
    aberto: { nx: 0.02, ny: 0.34, altura: 0.3, rx: 0.34, ry: 1.05, rz: -0.32, explosao: 1, interacao: 0.1 },
    placa: { nx: 0, ny: 0.32, altura: 1.2, rx: 0.42, ry: 0.3, rz: -0.06, ...PLACA, isolar: 1, interacao: 0.05 },
    montado: { nx: 0, ny: 0.3, altura: 0.52, rx: 0.08, ry: PI + 0.45, rz: 0.04, ...ZERO, explosao: 0, isolar: 0, tela: 0, interacao: 0.15 },
    lentes: { nx: 0, ny: 0.32, altura: 1.9, rx: 0.2, ry: PI + 0.34, rz: -0.04, ...LENTES, interacao: 0.1 },
    fim: { nx: 0, ny: 0.3, altura: 0.5, rx: 0.1, ry: 2 * PI - 0.5, rz: 0.05, ...ZERO, tela: 1, interacao: 0.4 },
  },
};

const ancoras: Record<string, [string, Vector3]> = {
  tela: ['tela', new Vector3(0.28, 0.22, 0.003)],
  bateria: ['bateria', new Vector3(0.22, -0.12, 0.01)],
  placa: ['placa', new Vector3(0.26, 0.6, 0.02)],
  cameras: ['cameras', new Vector3(-0.17, 0.64, 0.03)],
  bobina: ['traseira', new Vector3(0.1, -0.14, 0.003)],
};

const palavrasDe = (cap: HTMLElement) => [...cap.querySelectorAll<HTMLElement>('.palavra')];

function entrar(tl: gsap.core.Timeline, cap: HTMLElement, t: number) {
  tl.set(cap, { autoAlpha: 1 }, t);
  tl.fromTo(
    palavrasDe(cap),
    { opacity: 0, yPercent: 55, filter: 'blur(14px)' },
    { opacity: 1, yPercent: 0, filter: 'blur(0px)', duration: 0.36, stagger: 0.008, ease: 'power3.out' },
    t,
  );
  const extras = cap.querySelectorAll('[data-aparecer]');
  if (extras.length) tl.fromTo(extras, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.3, ease: 'power3.out' }, t + 0.22);
}

function sair(tl: gsap.core.Timeline, cap: HTMLElement, t: number) {
  tl.fromTo(
    palavrasDe(cap),
    { opacity: 1, yPercent: 0, filter: 'blur(0px)' },
    { opacity: 0, yPercent: -40, filter: 'blur(12px)', duration: 0.3, stagger: 0.005, ease: 'power2.in', immediateRender: false },
    t,
  );
  const extras = cap.querySelectorAll('[data-aparecer]');
  if (extras.length) tl.fromTo(extras, { opacity: 1, y: 0 }, { opacity: 0, y: -20, duration: 0.22, immediateRender: false }, t);
  tl.set(cap, { autoAlpha: 0 }, t + 0.34);
}

export function historia(palco: Palco | null) {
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
    const p = poses[ctx.conditions!.desktop ? 'desktop' : 'movel'];
    linha = gsap.timeline({ paused: true, defaults: { ease: 'power2.inOut' } });

    if (palco) {
      gsap.set(palco.alvo, p.heroi);
      const a = palco.alvo;
      linha
        .to(a, { ...p.tela, duration: 0.9 }, 0.55)
        .to(a, { tela: 1, duration: 0.3, ease: 'power1.out' }, 1.15)
        .to(a, { reparo: 1, duration: 0.85, ease: 'none' }, 2.05)
        .to(a, { ...p.aberto, duration: 1.05 }, 3.0)
        .to(a, { ...p.placa, duration: 0.95 }, 5.25)
        .to(a, { termo: 1, duration: 0.75, ease: 'none' }, 6.15)
        .to(a, { termo: 0, duration: 0.3 }, 7.35)
        .to(a, { ...p.montado, duration: 1.0 }, 7.55)
        .to(a, { ...p.lentes, duration: 0.85 }, 8.45)
        .to(a, { ...p.fim, duration: 0.7 }, 9.25)
        .fromTo(a, { luz: 0 }, { luz: PI * 1.6, duration: TOTAL, ease: 'none' }, 0);
    }

    linha.fromTo(caps.heroi.querySelectorAll('.palavra, [data-aparecer]'), { opacity: 1, yPercent: 0, filter: 'blur(0px)' }, { opacity: 0, yPercent: -30, filter: 'blur(12px)', duration: 0.35, stagger: 0.006, ease: 'power2.in', immediateRender: false }, 0.18);
    linha.set(caps.heroi, { autoAlpha: 0 }, 0.6);
    if (rolar) linha.to(rolar, { opacity: 0, duration: 0.15 }, 0.05);

    entrar(linha, caps.tela, 1.35);
    sair(linha, caps.tela, 2.9);
    entrar(linha, caps.anatomia, 3.85);
    sair(linha, caps.anatomia, 5.05);
    entrar(linha, caps.termo, 6.3);
    sair(linha, caps.termo, 7.4);
    entrar(linha, caps.final, 8.75);

    const ordem = ['tela', 'bateria', 'placa', 'cameras', 'bobina'];
    ordem.forEach((nome, i) => {
      const m = marcadores[nome];
      linha!.fromTo(m, { autoAlpha: 0, '--traco': 0 }, { autoAlpha: 1, '--traco': 1, duration: 0.25, ease: 'power2.out' }, 3.95 + i * 0.12);
      linha!.to(m, { autoAlpha: 0, duration: 0.2 }, 5.05);
    });
    linha.fromTo(marcadores.curto, { autoAlpha: 0, '--traco': 0 }, { autoAlpha: 1, '--traco': 1, duration: 0.25 }, 6.75).to(marcadores.curto, { autoAlpha: 0, duration: 0.2 }, 7.35);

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
      if (barra) gsap.set(barra, { scaleX: st.progress });
    },
  });

  ScrollTrigger.create({
    trigger: secao,
    start: 'top top',
    end: 'bottom top',
    onToggle: (st) => palco?.definirAtivo(st.isActive || st.progress === 0),
    onLeave: () => nav.classList.add('nav--vidro'),
    onEnterBack: () => nav.classList.remove('nav--vidro'),
  });

  if (!palco) return;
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
    const [camada, local] = nome === 'curto' ? ['placa', palco.pontoCurto] : ancoras[nome];
    return { nome, el, g, caminho, ponto, camada, local, y: 0, px: 0 };
  });
  const desktop = matchMedia('(min-width: 861px)');

  // callouts técnicos: no desktop os rótulos alinham numa coluna à direita sem se atropelar; no celular ficam colados no ponto
  palco.aoQuadro = () => {
    const ativos: typeof itens = [];
    for (const it of itens) {
      const vis = it.el.style.visibility === 'inherit' || it.el.style.visibility === 'visible';
      const mostrar = vis && it.el.offsetParent !== null;
      it.g.style.display = mostrar ? '' : 'none';
      if (!mostrar) continue;
      const pos = palco.projetar(it.camada, it.local);
      if (!pos) continue;
      it.ponto.setAttribute('cx', String(pos.x));
      it.ponto.setAttribute('cy', String(pos.y));
      it.g.style.opacity = it.el.style.opacity || '1';
      it.caminho.style.strokeDashoffset = String(1 - Number(it.el.style.getPropertyValue('--traco') || 1));
      it.y = pos.y;
      it.px = pos.x;
      ativos.push(it);
    }
    const coluna = desktop.matches ? innerWidth - Math.max(innerWidth * 0.05, (innerWidth - 1240) / 2) - 200 : 0;
    let ultimo = -Infinity;
    for (const it of ativos.sort((a, b) => a.y - b.y)) {
      const px = it.px;
      const py = it.y;
      if (desktop.matches && it.nome !== 'curto') {
        const y = Math.max(py, ultimo + 62);
        ultimo = y;
        it.el.classList.remove('esquerda');
        it.el.style.transform = `translate3d(${coluna}px, ${y - 11}px, 0)`;
        it.caminho.setAttribute('d', `M${px} ${py} L${coluna - 56} ${y} L${coluna - 14} ${y}`);
      } else {
        const esquerda = it.nome === 'curto' ? desktop.matches || px > innerWidth * 0.5 : px > innerWidth * 0.5;
        const dx = esquerda ? -34 : 34;
        it.el.classList.toggle('esquerda', esquerda);
        const x = esquerda ? px + dx - 10 - it.el.offsetWidth : px + dx + 10;
        it.el.style.transform = `translate3d(${x}px, ${py - 11}px, 0)`;
        it.caminho.setAttribute('d', `M${px} ${py} L${px + dx} ${py}`);
      }
    }
  };

  if (semMovimento) return;
  const intro = gsap.timeline({ paused: true, delay: 0.2 });
  intro
    .fromTo(caps.heroi.querySelectorAll('.palavra'), { opacity: 0, yPercent: 60, filter: 'blur(16px)' }, { opacity: 1, yPercent: 0, filter: 'blur(0px)', duration: 1.4, stagger: 0.035, ease: 'expo.out' })
    .fromTo(caps.heroi.querySelectorAll('[data-aparecer]'), { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 1.2, ease: 'expo.out' }, 0.7)
    .fromTo('.nav', { opacity: 0, y: -20 }, { opacity: 1, y: 0, duration: 1.2, ease: 'expo.out', clearProps: 'transform' }, 0.4)
    .fromTo('.rolar', { opacity: 0 }, { opacity: 1, duration: 1 }, 1.2);
  gsap.set(caps.heroi.querySelectorAll('.palavra, [data-aparecer]'), { opacity: 0 });
  gsap.set('.nav', { opacity: 0 });
  return intro;
}

// RNCWEB · a timeline é tempo de roteiro, não de relógio: 1 unidade = 1 tela de rolagem
