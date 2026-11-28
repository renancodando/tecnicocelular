import { linkWhatsapp, negocio } from '../config/negocio';
import { gsap, lenis, ScrollTrigger } from './movimento';

const $ = <T extends Element = HTMLElement>(s: string, raiz: ParentNode = document) => raiz.querySelector<T>(s);
const $$ = <T extends Element = HTMLElement>(s: string, raiz: ParentNode = document) => [...raiz.querySelectorAll<T>(s)];

export function links() {
  $$<HTMLAnchorElement>('[data-whats]').forEach((a) => {
    a.href = linkWhatsapp(a.dataset.whats!);
    a.target = '_blank';
    a.rel = 'noopener';
  });
  const ano = $('[data-ano]');
  if (ano) ano.textContent = String(new Date().getFullYear());
  const agora = new Date();
  const hora = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' }).format(agora);
  const data = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }).format(agora);
  $$('[data-hora]').forEach((el) => (el.textContent = hora));
  $$('[data-data]').forEach((el) => (el.textContent = data));
}

const nomesDia = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

// horário calculado no fuso da loja, não no do visitante — quem abre o site em Lisboa não pode ver "aberto" às 3h
export function statusLoja() {
  const partes = new Intl.DateTimeFormat('en-US', {
    timeZone: negocio.fusoHorario,
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date());
  const pegar = (t: string) => partes.find((p) => p.type === t)?.value ?? '';
  const dia = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(pegar('weekday'));
  const minutos = Number(pegar('hour')) * 60 + Number(pegar('minute'));
  const emMin = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3));

  const hoje = negocio.horarios.find((h) => h.dia === dia);
  const aberto = !!hoje && minutos >= emMin(hoje.abre) && minutos < emMin(hoje.fecha);
  let texto: string;
  if (aberto) {
    texto = `Bancada aberta · fecha às ${hoje!.fecha}`;
  } else {
    let proximo = '';
    for (let i = 0; i < 7; i++) {
      const d = (dia + i) % 7;
      const h = negocio.horarios.find((x) => x.dia === d);
      if (!h || (i === 0 && minutos >= emMin(h.abre))) continue;
      proximo = `${i === 0 ? 'hoje' : i === 1 ? 'amanhã' : nomesDia[d]} às ${h.abre}`;
      break;
    }
    texto = `Fechado agora · abre ${proximo}`;
  }
  $$('[data-status]').forEach((el) => {
    el.dataset.aberto = aberto ? 'sim' : 'nao';
    const alvo = $('[data-status-texto]', el);
    if (alvo) alvo.textContent = el.classList.contains('selo--mini') ? (aberto ? 'aberto' : 'fechado') : texto;
  });
  const cta = $('.nav__cta');
  if (cta) cta.dataset.aberto = aberto ? 'sim' : 'nao';
  $(`.horarios li[data-dia="${dia}"]`)?.classList.add('hoje');
}

export function navegacao() {
  const nav = $('.nav')!;
  const botao = $<HTMLButtonElement>('.nav__menu')!;
  const menu = $('#menu-movel')!;

  ScrollTrigger.create({
    start: 0,
    end: 'max',
    onUpdate: (s) => {
      const menuAberto = botao.getAttribute('aria-expanded') === 'true';
      nav.classList.toggle('nav--oculta', !menuAberto && s.direction === 1 && s.scroll() > 420);
    },
  });

  $$<HTMLElement>('section[data-tema], footer[data-tema]').forEach((s) =>
    ScrollTrigger.create({
      trigger: s,
      start: 'top 44px',
      end: 'bottom 44px',
      onToggle: (st) => st.isActive && (nav.dataset.tema = s.dataset.tema),
    }),
  );

  $$<HTMLAnchorElement>('.nav__links a').forEach((a) => {
    const alvo = $(a.getAttribute('href')!);
    if (!alvo) return;
    ScrollTrigger.create({
      trigger: alvo,
      start: 'top 50%',
      end: 'bottom 50%',
      onToggle: (st) => a.setAttribute('aria-current', String(st.isActive)),
    });
  });

  let temaAntes = nav.dataset.tema;
  const alternar = (abrir: boolean) => {
    botao.setAttribute('aria-expanded', String(abrir));
    botao.setAttribute('aria-label', abrir ? 'Fechar menu' : 'Abrir menu');
    if (abrir) temaAntes = nav.dataset.tema;
    nav.dataset.tema = abrir ? 'escuro' : temaAntes;
    if (abrir) {
      menu.hidden = false;
      requestAnimationFrame(() => menu.classList.add('aberto'));
      $$('nav a', menu).forEach((a, i) => (a.style.transitionDelay = `${0.12 + i * 0.05}s`));
      lenis?.stop();
    } else {
      menu.classList.remove('aberto');
      lenis?.start();
      setTimeout(() => botao.getAttribute('aria-expanded') === 'false' && (menu.hidden = true), 800);
    }
  };
  botao.addEventListener('click', () => alternar(botao.getAttribute('aria-expanded') !== 'true'));
  $$('a', menu).forEach((a) => a.addEventListener('click', () => alternar(false)));
  addEventListener('keydown', (e) => e.key === 'Escape' && botao.getAttribute('aria-expanded') === 'true' && alternar(false));
}

export function faq() {
  $$<HTMLButtonElement>('.faq__pergunta').forEach((b) =>
    b.addEventListener('click', () => {
      const item = b.closest('.faq__item')!;
      const abrir = !item.classList.contains('aberto');
      item.classList.toggle('aberto', abrir);
      b.setAttribute('aria-expanded', String(abrir));
      setTimeout(() => ScrollTrigger.refresh(), 650);
    }),
  );
}

export function microinteracoes() {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;

  $$('[data-holofote]').forEach((el) =>
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${e.clientX - r.left}px`);
      el.style.setProperty('--my', `${e.clientY - r.top}px`);
    }),
  );

  $$('[data-magnetico]').forEach((el) => {
    const x = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'power3.out' });
    const y = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'power3.out' });
    el.addEventListener('pointerenter', (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--px', `${e.clientX - r.left}px`);
      el.style.setProperty('--py', `${e.clientY - r.top}px`);
    });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      x((e.clientX - r.left - r.width / 2) * 0.22);
      y((e.clientY - r.top - r.height / 2) * 0.32);
    });
    el.addEventListener('pointerleave', () => {
      x(0);
      y(0);
    });
  });
}

/* RNCWEB */
