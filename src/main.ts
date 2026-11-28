import '@fontsource-variable/geist';
import '@fontsource-variable/geist-mono';
import '@fontsource/instrument-serif/400.css';
import '@fontsource/instrument-serif/400-italic.css';
import 'lenis/dist/lenis.css';
import './estilos/base.css';
import './estilos/secoes.css';

import type { Palco } from './cena/palco';
import { anatomia } from './modulos/anatomia';
import { comparador, rastreio, simulador } from './modulos/ferramentas';
import { faq, links, microinteracoes, navegacao, statusLoja } from './modulos/interface';
import { botaoFlutuante, checklist, gsap, introHeroi, iniciarRolagem, lenis, prepararTextos, processoHorizontal, ScrollTrigger, semMovimento } from './modulos/movimento';
import { termografia } from './modulos/termografia';

history.scrollRestoration = 'manual';
scrollTo(0, 0);
document.body.classList.add('carregando');

const carregador = document.querySelector<HTMLElement>('.carregador')!;
const pct = carregador.querySelector('.carregador__pct')!;
const barra = carregador.querySelector('.carregador__barra')!;
const log = carregador.querySelectorAll('.carregador__log li');
const progresso = { v: 0, alvo: 0 };

const subir = (ate: number) => {
  progresso.alvo = Math.max(progresso.alvo, ate);
  gsap.to(progresso, {
    v: progresso.alvo,
    duration: 0.6,
    ease: 'power2.out',
    overwrite: true,
    onUpdate: () => {
      pct.textContent = String(Math.round(progresso.v)).padStart(3, '0');
      gsap.set(barra, { scaleX: progresso.v / 100 });
    },
  });
};
gsap.to(log, { opacity: 1, y: 0, duration: 0.5, stagger: 0.35, ease: 'power2.out' });
subir(18);

// three.js vem em chunk separado: o texto do herói pinta antes do WebGL existir
async function criarPalco(): Promise<Palco | null> {
  try {
    const { Palco } = await import('./cena/palco');
    subir(70);
    await document.fonts?.ready;
    return new Palco(document.querySelector<HTMLCanvasElement>('.palco')!);
  } catch (erro) {
    console.warn('WebGL indisponível, seguindo sem 3D.', erro);
    document.documentElement.classList.add('sem-webgl');
    return null;
  }
}

async function iniciar() {
  links();
  statusLoja();
  setInterval(statusLoja, 60_000);
  iniciarRolagem();
  const reveladores = prepararTextos();

  const minimo = new Promise((r) => setTimeout(r, semMovimento ? 200 : 1400));
  const limite = new Promise<null>((r) => setTimeout(() => r(null), 6000));
  document.fonts?.ready.then(() => subir(40));
  const palco = await Promise.race([criarPalco(), limite]);
  await minimo;

  navegacao();
  anatomia(palco);
  termografia();
  comparador();
  simulador();
  rastreio();
  faq();
  checklist();
  processoHorizontal();
  botaoFlutuante();
  microinteracoes();
  if (palco) gsap.ticker.add((_, dt) => palco.quadro(dt / 1000));

  subir(100);
  ScrollTrigger.refresh();
  await new Promise((r) => setTimeout(r, 650));

  gsap
    .timeline()
    .to(carregador.querySelector('.carregador__nucleo'), { opacity: 0, y: -20, duration: 0.5, ease: 'power2.in' })
    .to(carregador, { clipPath: 'inset(0 0 100% 0)', duration: 1, ease: 'expo.inOut' }, '-=0.1')
    .add(() => {
      carregador.remove();
      document.body.classList.remove('carregando');
      lenis?.start();
      introHeroi(reveladores);
    }, '-=0.45')
    .to('.palco', { opacity: 1, duration: 1.4, ease: 'power2.out' }, '-=0.6');
}

iniciar();

/* RNCWEB */
