import type { Palco, Pose } from '../cena/palco';
import { gsap, ScrollTrigger } from './movimento';

type PoseParcial = Partial<Pose>;

const rotulos = ['Vidro + OLED 6,1"', 'Chassi em titânio', 'Bateria · 4.422 mAh', 'Placa lógica · 6 CIs', 'Câmeras 48 MP', ''];
const limites = [2.1, 3.1, 4.1, 5.1, 6.2];
const TOTAL = 7.2;

const poses: Record<'desktop' | 'movel', Record<'heroi' | 'aberto' | 'fechado', PoseParcial>> = {
  desktop: {
    heroi: { nx: 0.43, ny: -0.03, altura: 0.68, rx: 0.12, ry: -0.5, rz: 0.07, explosao: 0, destaque: 0, foco: 0, interacao: 1 },
    aberto: { nx: 0.28, ny: 0.02, altura: 0.38, rx: 0.36, ry: 1.12, rz: -0.28, explosao: 1, destaque: 1, foco: 0, interacao: 0.2 },
    fechado: { nx: 0.3, ny: 0, altura: 0.64, rx: 0.08, ry: Math.PI + 0.55, rz: 0.05, explosao: 0, destaque: 0, interacao: 0.5 },
  },
  movel: {
    heroi: { nx: 0.04, ny: 0.4, altura: 0.3, rx: 0.14, ry: -0.42, rz: 0.06, explosao: 0, destaque: 0, foco: 0, interacao: 0.6 },
    aberto: { nx: 0.02, ny: 0.4, altura: 0.2, rx: 0.42, ry: 1.05, rz: -0.36, explosao: 1, destaque: 1, foco: 0, interacao: 0.1 },
    fechado: { nx: 0, ny: 0.36, altura: 0.34, rx: 0.08, ry: Math.PI + 0.55, rz: 0.05, explosao: 0, destaque: 0, interacao: 0.3 },
  },
};

export function anatomia(palco: Palco | null) {
  const secao = document.querySelector<HTMLElement>('.anatomia')!;
  const heroi = document.querySelector<HTMLElement>('.heroi')!;
  const passos = [...secao.querySelectorAll<HTMLElement>('.passo')];
  const contador = secao.querySelector('[data-anatomia-contador]')!;
  const progresso = secao.querySelector<HTMLElement>('.anatomia__progresso i')!;
  const etiqueta = document.querySelector<HTMLElement>('.etiqueta-3d')!;
  const textoEtiqueta = etiqueta.querySelector('span')!;
  const raiz = document.documentElement;
  const movel = matchMedia('(max-width: 860px)');

  palco?.definirPassos([['tela', 'oled'], ['chassi', 'aro'], ['bateria'], ['placa'], ['cameras', 'traseira'], []]);

  let passoAtual = -1;
  let u = 0;
  let inicioAnatomia = 0;
  let linha: gsap.core.Timeline | null = null;

  const ativarPasso = (p: number) => {
    if (p === passoAtual) return;
    passoAtual = p;
    passos.forEach((el, i) => el.classList.toggle('ativo', i === p));
    contador.textContent = String(p + 1).padStart(2, '0');
    textoEtiqueta.textContent = rotulos[p];
  };
  ativarPasso(0);

  const mm = gsap.matchMedia();
  mm.add({ desktop: '(min-width: 861px)', movel: '(max-width: 860px)' }, (ctx) => {
    const p = poses[ctx.conditions!.desktop ? 'desktop' : 'movel'];
    if (!palco) return;
    gsap.set(palco.alvo, p.heroi);
    linha = gsap.timeline({ paused: true, defaults: { ease: 'power2.inOut' } });
    linha.to(palco.alvo, { ...p.aberto, duration: 1 }, 0);
    for (let i = 1; i <= 4; i++) linha.to(palco.alvo, { foco: i, duration: 0.45 }, limites[i - 1] - 0.2);
    linha
      .to(palco.alvo, { ...p.fechado, duration: 0.8 }, limites[4] - 0.3)
      .to(palco.alvo, { duration: TOTAL - linha.duration() }, linha.duration());
    linha.time(u);
    return () => linha?.revert();
  });

  const medir = () => (inicioAnatomia = secao.getBoundingClientRect().top + scrollY);
  ScrollTrigger.addEventListener('refresh', medir);
  medir();

  ScrollTrigger.create({
    trigger: heroi,
    start: 'top top',
    endTrigger: secao,
    end: 'bottom bottom',
    onUpdate: (st) => {
      const y = st.scroll();
      const fimFixo = st.end;
      u = y < inicioAnatomia
        ? gsap.utils.clamp(0, 1, (y - st.start) / Math.max(1, inicioAnatomia - st.start))
        : 1 + gsap.utils.clamp(0, 1, (y - inicioAnatomia) / Math.max(1, fimFixo - inicioAnatomia)) * (TOTAL - 1);
      linha?.time(u);
      // no celular o aparelho sobe colado no conteúdo, some pelo topo e cai de volta já desmontado
      if (palco) palco.deslocY = movel.matches && u < 1 ? ((2 * (y - st.start)) / innerHeight) * (1 - gsap.utils.clamp(0, 1, (u - 0.45) / 0.55) ** 2 * (3 - 2 * gsap.utils.clamp(0, 1, (u - 0.45) / 0.55))) : 0;
      const tema = u > 0.55 ? 'escuro' : 'claro';
      if (raiz.dataset.tema !== tema) raiz.dataset.tema = tema;
      ativarPasso(limites.filter((l) => u >= l).length);
      gsap.set(progresso, { scaleX: Math.max(0, (u - 1) / (TOTAL - 1)) });
    },
    onToggle: (st) => palco?.definirAtivo(st.isActive || st.progress < 0.01),
    onLeave: () => etiqueta.classList.remove('visivel'),
  });

  if (!palco) return;
  const moverX = gsap.quickSetter(etiqueta, 'x', 'px');
  const moverY = gsap.quickSetter(etiqueta, 'y', 'px');
  palco.aoQuadro = () => {
    const mostrar = u > 1.05 && u < limites[4] - 0.25;
    etiqueta.classList.toggle('visivel', mostrar);
    if (!mostrar) return;
    const pos = palco.projetar(passoAtual);
    if (!pos) return;
    const esquerda = pos.x > innerWidth - 240;
    etiqueta.classList.toggle('esquerda', esquerda);
    moverX(esquerda ? pos.x - etiqueta.offsetWidth + 6 : pos.x - 6);
    moverY(pos.y - 6);
  };
}

// RNCWEB · a cena só conhece "u"; o DOM só conhece o passo. Ninguém pisa no pé de ninguém.
