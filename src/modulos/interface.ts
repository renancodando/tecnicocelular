import { linkWhatsapp, negocio } from '../config/negocio';
import { gsap, ScrollTrigger } from './movimento';

const $$ = <T extends Element = HTMLElement>(s: string) => [...document.querySelectorAll<T>(s)];

export function links() {
  $$<HTMLAnchorElement>('[data-whats]').forEach((a) => {
    a.href = linkWhatsapp(a.dataset.whats!);
    a.target = '_blank';
    a.rel = 'noopener';
  });
  $$('[data-ano]').forEach((el) => (el.textContent = String(new Date().getFullYear())));
}

const nomesDia = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

// calculado no fuso da loja, não no do visitante
export function statusLoja() {
  const partes = new Intl.DateTimeFormat('en-US', { timeZone: negocio.fusoHorario, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
  const pegar = (t: string) => partes.find((p) => p.type === t)?.value ?? '';
  const dia = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(pegar('weekday'));
  const minutos = Number(pegar('hour')) * 60 + Number(pegar('minute'));
  const emMin = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3));
  const hoje = negocio.horarios.find((h) => h.dia === dia);
  const aberto = !!hoje && minutos >= emMin(hoje.abre) && minutos < emMin(hoje.fecha);

  let texto = `Aberto até ${hoje?.fecha}`;
  if (!aberto) {
    for (let i = 0; i < 7; i++) {
      const d = (dia + i) % 7;
      const h = negocio.horarios.find((x) => x.dia === d);
      if (!h || (i === 0 && minutos >= emMin(h.abre))) continue;
      texto = `Abre ${i === 0 ? 'hoje' : i === 1 ? 'amanhã' : nomesDia[d]} às ${h.abre}`;
      break;
    }
  }
  $$('[data-status]').forEach((el) => {
    el.dataset.aberto = aberto ? 'sim' : 'nao';
    const alvo = el.querySelector('[data-status-texto]');
    if (alvo) alvo.textContent = texto;
  });
  document.querySelector(`.horarios li[data-dia="${dia}"]`)?.classList.add('hoje');
}

export function navegacao() {
  const nav = document.querySelector('.nav')!;
  ScrollTrigger.create({
    start: 0,
    end: 'max',
    onUpdate: (s) => nav.classList.toggle('nav--oculta', s.direction === 1 && s.scroll() > 300),
  });
}

// prévia do render seguindo o cursor na lista de reparos (só com mouse; no toque não faz sentido)
export function previas(base: string) {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const lista = document.querySelector<HTMLElement>('.lista-servicos');
  if (!lista) return;
  const caixa = document.createElement('div');
  caixa.className = 'previa';
  caixa.innerHTML = '<img alt="" decoding="async" />';
  document.body.append(caixa);
  const img = caixa.querySelector('img')!;
  const x = gsap.quickTo(caixa, 'x', { duration: 0.7, ease: 'power3.out' });
  const y = gsap.quickTo(caixa, 'y', { duration: 0.7, ease: 'power3.out' });
  const rot = gsap.quickTo(caixa, 'rotation', { duration: 0.9, ease: 'power3.out' });
  let ultimoX = 0;
  lista.addEventListener('pointermove', (e) => {
    x(e.clientX + 32);
    y(e.clientY - 150);
    rot(gsap.utils.clamp(-8, 8, (e.clientX - ultimoX) * 0.6));
    ultimoX = e.clientX;
  });
  $$<HTMLElement>('.servico[data-previa]').forEach((a) =>
    a.addEventListener('pointerenter', () => {
      img.src = `${base}${a.dataset.previa}.webp`;
      caixa.classList.add('visivel');
    }),
  );
  lista.addEventListener('pointerleave', () => caixa.classList.remove('visivel'));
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

/* RNCWEB */
