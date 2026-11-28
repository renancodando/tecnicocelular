import { linkWhatsapp, negocio } from '../config/negocio';
import { ScrollTrigger } from './movimento';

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
