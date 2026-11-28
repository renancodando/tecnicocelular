import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger, SplitText);

export const semMovimento = matchMedia('(prefers-reduced-motion: reduce)').matches;
export { gsap, ScrollTrigger, SplitText };

export let lenis: Lenis | null = null;

export function iniciarRolagem() {
  if (semMovimento) return;
  lenis = new Lenis({ duration: 1.25, easing: (t) => 1 - Math.pow(1 - t, 4), anchors: { offset: 0 }, autoRaf: false });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis!.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  lenis.stop();
}

// títulos de seção: linhas sobem de dentro de uma máscara, com leve inclinação que se desfaz
export function revelarTitulos() {
  document.querySelectorAll<HTMLElement>('[data-linhas]').forEach((el) => {
    SplitText.create(el, {
      type: 'lines',
      mask: 'lines',
      linesClass: 'linha',
      autoSplit: true,
      onSplit: (self) =>
        gsap.from(self.lines, {
          yPercent: 110,
          rotate: 3,
          transformOrigin: '0% 100%',
          duration: 1.4,
          ease: 'expo.out',
          stagger: 0.1,
          scrollTrigger: semMovimento ? undefined : { trigger: el, start: 'top 85%', once: true },
        }),
    });
  });

  const itens = gsap.utils.toArray<HTMLElement>('main > .secao [data-aparecer], .lista-servicos li');
  if (semMovimento) return;
  gsap.set(itens, { y: 40, opacity: 0 });
  ScrollTrigger.batch(itens, {
    start: 'top 90%',
    once: true,
    onEnter: (lote) => gsap.to(lote, { y: 0, opacity: 1, duration: 1.2, ease: 'expo.out', stagger: 0.07 }),
  });
}

export function contadores() {
  document.querySelectorAll<HTMLElement>('[data-contar]').forEach((el) => {
    const alvo = Number(el.dataset.contar);
    const prefixo = el.dataset.prefixo ?? '';
    const sufixo = el.dataset.sufixo ?? '';
    const obj = { v: alvo === 0 ? 99 : 0 };
    const escrever = () => (el.textContent = `${prefixo}${Math.round(obj.v)}${sufixo}`);
    escrever();
    ScrollTrigger.create({
      trigger: el,
      start: 'top 88%',
      once: true,
      onEnter: () => gsap.to(obj, { v: alvo, duration: 2, ease: 'expo.out', onUpdate: escrever }),
    });
  });
}

/* RNCWEB */
