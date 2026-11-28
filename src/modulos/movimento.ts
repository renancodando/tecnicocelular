import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger, SplitText);

export const semMovimento = matchMedia('(prefers-reduced-motion: reduce)').matches;
export { gsap, ScrollTrigger };

export let lenis: Lenis | null = null;

export function iniciarRolagem() {
  if (semMovimento) return;
  lenis = new Lenis({ duration: 1.1, easing: (t) => 1 - Math.pow(1 - t, 4), anchors: { offset: -84 }, autoRaf: false });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis!.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  lenis.stop();
}

export function prepararTextos() {
  const reveladores: gsap.core.Tween[] = [];
  document.querySelectorAll<HTMLElement>('[data-dividir]').forEach((el) => {
    const doHeroi = !!el.closest('.heroi');
    SplitText.create(el, {
      type: 'lines',
      mask: 'lines',
      autoSplit: true,
      onSplit(self) {
        const t = gsap.from(self.lines, {
          yPercent: 115,
          rotate: 2,
          duration: 1.2,
          ease: 'expo.out',
          stagger: 0.09,
          paused: doHeroi,
          scrollTrigger: doHeroi || semMovimento ? undefined : { trigger: el, start: 'top 86%', once: true },
        });
        if (doHeroi) reveladores.push(t);
        return t;
      },
    });
  });

  const surgir = gsap.utils.toArray<HTMLElement>('[data-surgir]').filter((el) => !el.closest('.heroi'));
  if (!semMovimento) {
    gsap.set(surgir, { y: 36, opacity: 0 });
    ScrollTrigger.batch(surgir, {
      start: 'top 90%',
      once: true,
      onEnter: (lote) => gsap.to(lote, { y: 0, opacity: 1, duration: 1.1, ease: 'power3.out', stagger: 0.1 }),
    });
  }
  return reveladores;
}

export function contar(el: HTMLElement, atraso = 0) {
  const alvo = Number(el.dataset.contar);
  const casas = Number(el.dataset.casas ?? 0);
  const sufixo = el.dataset.sufixo ?? '';
  const fmt = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });
  const obj = { v: 0 };
  gsap.to(obj, {
    v: alvo,
    duration: 2.2,
    delay: atraso,
    ease: 'expo.out',
    onUpdate: () => (el.textContent = fmt.format(obj.v) + sufixo),
  });
}

export function introHeroi(reveladores: gsap.core.Tween[]) {
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
  reveladores.forEach((r, i) => tl.add(r.play(), i * 0.1));
  tl.from('.heroi .selo', { y: 20, opacity: 0, duration: 1 }, 0)
    .from('.heroi [data-surgir]', { y: 30, opacity: 0, duration: 1.2, stagger: 0.12 }, 0.35)
    .from('.nav', { top: -90, duration: 1.2, clearProps: 'top' }, 0.1)
    .from('.metricas > div, .rolar', { y: 24, opacity: 0, duration: 1, stagger: 0.08 }, 0.6)
    .from('.heroi__mira', { scale: 0, opacity: 0, duration: 1, stagger: 0.1 }, 0.8);
  document.querySelectorAll<HTMLElement>('[data-contar]').forEach((el, i) => contar(el, 0.7 + i * 0.08));

  if (!semMovimento) {
    gsap.to('.heroi__texto', {
      yPercent: -18,
      opacity: 0,
      ease: 'none',
      scrollTrigger: { trigger: '.heroi', start: 'top top', end: 'bottom 20%', scrub: true },
    });
  }
}

export function checklist() {
  const itens = gsap.utils.toArray<HTMLElement>('.checklist__lista li');
  const contador = document.querySelector<HTMLElement>('[data-checklist-contador]');
  ScrollTrigger.create({
    trigger: '.checklist',
    start: 'top 72%',
    once: true,
    onEnter: () =>
      itens.forEach((li, i) =>
        gsap.delayedCall(i * (semMovimento ? 0 : 0.07), () => {
          li.classList.add('ok');
          if (contador) contador.textContent = String(i + 1).padStart(2, '0');
        }),
      ),
  });
}

export function processoHorizontal() {
  const secao = document.querySelector<HTMLElement>('.processo');
  const lista = document.querySelector<HTMLElement>('.processo__lista');
  const barra = document.querySelector<HTMLElement>('.processo__barra i');
  if (!secao || !lista) return;
  const mm = gsap.matchMedia();
  mm.add('(min-width: 861px)', () => {
    const distancia = () => Math.max(0, lista.scrollWidth - innerWidth);
    const ajustar = () => (secao.style.height = `${distancia() + innerHeight}px`);
    ajustar();
    ScrollTrigger.addEventListener('refreshInit', ajustar);
    const tl = gsap.timeline({
      scrollTrigger: { trigger: secao, start: 'top top', end: 'bottom bottom', scrub: true, invalidateOnRefresh: true },
    });
    tl.to(lista, { x: () => -distancia(), ease: 'none' }, 0).to(barra, { scaleX: 1, ease: 'none' }, 0);
    return () => {
      ScrollTrigger.removeEventListener('refreshInit', ajustar);
      secao.style.height = '';
    };
  });
}

export function botaoFlutuante() {
  const fab = document.querySelector('.fab');
  ScrollTrigger.create({
    trigger: '.heroi',
    start: 'bottom 60%',
    endTrigger: '.contato',
    end: 'top 40%',
    onToggle: (s) => fab?.classList.toggle('visivel', s.isActive),
  });
}

// RNCWEB
