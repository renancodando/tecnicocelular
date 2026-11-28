import '@fontsource-variable/geist';
import 'lenis/dist/lenis.css';
import './estilos/base.css';
import './estilos/secoes.css';

import type { Palco } from './cena/palco';
import { historia } from './modulos/historia';
import { faq, links, navegacao, statusLoja } from './modulos/interface';
import { contadores, gsap, iniciarRolagem, lenis, revelarTitulos, ScrollTrigger, semMovimento } from './modulos/movimento';
import { depoimentos, orcamento } from './modulos/orcamento';

history.scrollRestoration = 'manual';
scrollTo(0, 0);

const carregador = document.querySelector<HTMLElement>('.carregador')!;
const linhaCarga = carregador.querySelector('.carregador__linha i')!;
const carga = { v: 0 };
const avancar = (ate: number) => gsap.to(carga, { v: ate, duration: 0.8, ease: 'power2.out', overwrite: true, onUpdate: () => gsap.set(linhaCarga, { scaleX: carga.v }) });
avancar(0.25);

// three.js vem em chunk separado: o HTML pinta antes do WebGL existir
async function criarPalco(): Promise<Palco | null> {
  try {
    const { Palco } = await import('./cena/palco');
    avancar(0.7);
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

  const minimo = new Promise((r) => setTimeout(r, semMovimento ? 100 : 900));
  const limite = new Promise<null>((r) => setTimeout(() => r(null), 8000));
  const palco = await Promise.race([criarPalco(), limite]);
  await minimo;

  const intro = historia(palco);
  revelarTitulos();
  contadores();
  orcamento();
  depoimentos();
  faq();
  navegacao();
  if (palco) gsap.ticker.add((_, dt) => palco.quadro(Math.min(dt, 50) / 1000));

  avancar(1);
  ScrollTrigger.refresh();
  await new Promise((r) => setTimeout(r, 700));

  gsap
    .timeline()
    .to(carregador.children, { opacity: 0, duration: 0.5, ease: 'power2.in' })
    .to(carregador, { opacity: 0, duration: 0.8, ease: 'power2.out' })
    .add(() => {
      carregador.remove();
      document.body.classList.remove('carregando');
      lenis?.start();
      intro?.play();
    }, '-=0.6');
}

iniciar();

/* RNCWEB */
