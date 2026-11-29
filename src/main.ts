import '@fontsource-variable/geist';
import 'lenis/dist/lenis.css';
import './estilos/base.css';
import './estilos/secoes.css';

import { historia } from './modulos/historia';
import { faq, links, navegacao, previas, statusLoja } from './modulos/interface';
import { contadores, gsap, iniciarRolagem, lenis, revelarTitulos, ScrollTrigger, semMovimento } from './modulos/movimento';
import { depoimentos, orcamento } from './modulos/orcamento';
import { Sequencia } from './modulos/sequencia';
import { telaViva } from './modulos/telaViva';

const QUADROS = 409;

history.scrollRestoration = 'manual';
scrollTo(0, 0);

const carregador = document.querySelector<HTMLElement>('.carregador')!;
const linhaCarga = carregador.querySelector('.carregador__linha i')!;
const carga = { v: 0 };
const avancar = (ate: number) =>
  gsap.to(carga, { v: ate, duration: 0.6, ease: 'power2.out', overwrite: true, onUpdate: () => gsap.set(linhaCarga, { scaleX: carga.v }) });

// celular e telas pequenas recebem a sequência de 720 px; desktop com tela grande, a de 1080
const pequeno = innerWidth <= 860 || Math.min(innerWidth, innerHeight) * Math.min(devicePixelRatio, 2) < 900;
const base = `/quadros/${pequeno ? 'p' : 'g'}/`;

async function iniciar() {
  links();
  statusLoja();
  setInterval(statusLoja, 60_000);
  iniciarRolagem();

  // no celular só os quadros pares descem: metade do peso, e a fusão entre vizinhos esconde a diferença
  const seq = new Sequencia(document.querySelector<HTMLCanvasElement>('.palco')!, QUADROS, base, pequeno ? 2 : 1);
  telaViva(seq);
  const minimo = new Promise((r) => setTimeout(r, semMovimento ? 100 : 900));
  const limite = new Promise((r) => setTimeout(r, 9000));
  await Promise.race([Promise.all([seq.carregar((p) => avancar(p * 0.95)), seq.carregarAnc('/quadros/ancoras.json')]), limite]);
  await minimo;

  const intro = historia(seq);
  revelarTitulos();
  contadores();
  orcamento();
  depoimentos();
  faq();
  navegacao();
  previas(base);
  gsap.ticker.add((_, dt) => seq.quadro(Math.min(dt, 64) / 1000));

  avancar(1);
  ScrollTrigger.refresh();
  await new Promise((r) => setTimeout(r, 500));

  gsap
    .timeline()
    .to(carregador.children, { opacity: 0, duration: 0.45, ease: 'power2.in' })
    .to(carregador, { opacity: 0, duration: 0.7, ease: 'power2.out' })
    .add(() => {
      carregador.remove();
      document.body.classList.remove('carregando');
      lenis?.start();
      intro?.play();
    }, '-=0.5');
}

iniciar();

/* RNCWEB */
