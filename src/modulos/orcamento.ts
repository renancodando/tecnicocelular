import { marcas, multiplicadorFaixa, qualidades, servicos, type Faixa, type Qualidade } from '../config/catalogo';
import { linkWhatsapp } from '../config/negocio';
import { gsap, ScrollTrigger, semMovimento } from './movimento';

const moeda = (v: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }).format(v);
const dez = (v: number) => Math.round(v / 10) * 10;
const faixaDe = (modelo: string): Faixa => {
  for (const m of Object.values(marcas)) for (const [nome, f] of m.modelos) if (nome === modelo) return f;
  return 'intermediario';
};

// odômetro: cada dígito é uma fita 0–9 que rola até a posição. Troca de formato reconstrói, troca de valor só rola.
function odometro(el: HTMLElement, texto: string) {
  el.setAttribute('aria-label', texto);
  const forma = texto.replace(/\d/g, '0');
  if (el.dataset.forma !== forma) {
    el.dataset.forma = forma;
    el.innerHTML = [...texto]
      .map((c) =>
        /\d/.test(c)
          ? `<span class="odo__col" aria-hidden="true"><span class="odo__fita">${'0123456789'.split('').map((d) => `<span>${d}</span>`).join('')}</span></span>`
          : `<span aria-hidden="true">${c === ' ' ? '&nbsp;' : c}</span>`,
      )
      .join('');
    el.getBoundingClientRect();
  }
  const fitas = el.querySelectorAll<HTMLElement>('.odo__fita');
  [...texto.replace(/\D/g, '')].forEach((d, i) => {
    const f = fitas[i];
    f.style.transitionDelay = `${i * 0.045}s`;
    f.style.transform = `translateY(${-Number(d)}em)`;
  });
}

export function orcamento() {
  const form = document.querySelector<HTMLFormElement>('[data-orcamento]');
  if (!form) return;
  const modelo = form.querySelector<HTMLSelectElement>('[name="modelo"]')!;
  const servico = form.querySelector<HTMLSelectElement>('[name="servico"]')!;
  const qualidade = form.querySelector<HTMLSelectElement>('[name="qualidade"]')!;
  const blocoQualidade = form.querySelector<HTMLElement>('.frase__qualidade')!;
  const valor = document.querySelector<HTMLElement>('[data-odometro]')!;
  const prazo = document.querySelector<HTMLElement>('[data-prazo]')!;
  const agendar = document.querySelector<HTMLAnchorElement>('[data-agendar]')!;
  const nota = document.querySelector<HTMLElement>('[data-nota-qualidade]')!;

  // o select ajusta a largura ao texto escolhido, senão a frase fica com buracos
  const medidor = document.createElement('span');
  medidor.style.cssText = 'position:fixed;left:0;top:0;visibility:hidden;white-space:pre;pointer-events:none;';
  form.append(medidor);
  const ajustar = (s: HTMLSelectElement) => {
    medidor.textContent = s.selectedOptions[0]?.textContent ?? '';
    s.style.width = `calc(${medidor.offsetWidth}px + 1.1em)`;
  };

  const calcular = (rolar = true) => {
    const s = servicos.find((x) => x.id === servico.value)!;
    const q = qualidade.value as Qualidade;
    blocoQualidade.hidden = !s.aceitaQualidade;
    const v = s.base * multiplicadorFaixa[faixaDe(modelo.value)] * (s.aceitaQualidade ? qualidades[q].fator : 1);
    const min = dez(v * 0.92);
    const max = dez(v * 1.1);
    const texto = `${moeda(min)} – ${moeda(max)}`;
    odometro(valor, rolar ? texto : texto.replace(/\d/g, '0'));
    prazo.textContent = s.minutos >= 180 ? 'até 24 h' : s.minutos >= 60 ? `${Math.floor(s.minutos / 60)} h${s.minutos % 60 ? ` ${s.minutos % 60} min` : ''}` : `${s.minutos} min`;
    nota.textContent = s.aceitaQualidade ? `Peça ${qualidades[q].nome.toLowerCase()}: ${qualidades[q].nota}` : 'Valor final confirmado no diagnóstico gratuito.';
    const peca = s.aceitaQualidade ? `, peça ${qualidades[q].nome.toLowerCase()}` : '';
    agendar.href = linkWhatsapp(`Olá! Fiz o orçamento no site: ${modelo.value}, ${s.nome.toLowerCase()}${peca}. Estimativa de ${moeda(min)} a ${moeda(max)}. Quando posso levar?`);
    [modelo, servico, qualidade].forEach(ajustar);
  };

  form.addEventListener('change', () => calcular());
  document.fonts?.ready.then(() => [modelo, servico, qualidade].forEach(ajustar));
  calcular(semMovimento);
  ScrollTrigger.create({ trigger: form, start: 'top 75%', once: true, onEnter: () => calcular() });
}

export function depoimentos() {
  const palco = document.querySelector<HTMLElement>('[data-depoimentos]');
  const nav = document.querySelector<HTMLElement>('.depoimento__nav');
  if (!palco || !nav) return;
  const itens = [...palco.querySelectorAll<HTMLElement>('.citacao')];
  let atual = 0;
  let timer = null as gsap.core.Tween | null;

  nav.innerHTML = itens.map((_, i) => `<button role="tab" aria-controls="depo-${i}" aria-label="Depoimento ${i + 1}"><i></i></button>`).join('');
  const botoes = [...nav.querySelectorAll<HTMLButtonElement>('button')];

  const mostrar = (i: number, imediato = false) => {
    const sai = itens[atual];
    const entra = itens[i];
    botoes.forEach((b, k) => {
      b.setAttribute('aria-selected', String(k === i));
      gsap.set(b.querySelector('i'), { scaleX: k < i ? 1 : 0 });
    });
    if (sai !== entra) {
      gsap.to(sai, { autoAlpha: 0, y: -16, filter: 'blur(8px)', duration: 0.6, ease: 'power2.in' });
      sai.classList.remove('ativa');
    }
    entra.classList.add('ativa');
    gsap.fromTo(entra, { autoAlpha: 0, y: 24, filter: 'blur(10px)' }, { autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: imediato ? 0 : 1, delay: imediato || sai === entra ? 0 : 0.45, ease: 'expo.out' });
    atual = i;
    timer?.kill();
    timer = gsap.fromTo(botoes[i].querySelector('i'), { scaleX: 0 }, { scaleX: 1, duration: 7, ease: 'none', onComplete: () => mostrar((atual + 1) % itens.length) });
  };

  botoes.forEach((b, i) => b.addEventListener('click', () => mostrar(i)));
  mostrar(0, true);
  timer?.pause();
  ScrollTrigger.create({ trigger: palco, start: 'top 80%', end: 'bottom 20%', onToggle: (st) => (st.isActive ? timer?.resume() : timer?.pause()) });
}

/* RNCWEB */
