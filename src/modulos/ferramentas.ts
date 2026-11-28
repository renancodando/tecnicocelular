import { aleatorio } from '../cena/placa';
import { etapasOrdem, marcas, multiplicadorFaixa, ordensDemonstracao, qualidades, servicos, type Faixa, type Qualidade } from '../config/catalogo';
import { linkWhatsapp, negocio } from '../config/negocio';
import { gsap, ScrollTrigger, semMovimento } from './movimento';

const moeda = (v: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }).format(v);
const dez = (v: number) => Math.round(v / 10) * 10;
const escapar = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export function comparador() {
  const aparelho = document.querySelector<HTMLElement>('.comparador__aparelho');
  const controle = aparelho?.querySelector<HTMLInputElement>('.comparador__controle');
  const svg = aparelho?.querySelector('.tela-demo__trincas');
  if (!aparelho || !controle || !svg) return;

  // trinca procedural: raios irregulares saindo do impacto + anéis quebrados ligando os raios
  const rnd = aleatorio(7);
  const [ix, iy] = [210, 150];
  const raios: [number, number][][] = [];
  let d = '';
  for (let i = 0; i < 15; i++) {
    const ang = (i / 15) * Math.PI * 2 + rnd() * 0.3;
    const pts: [number, number][] = [[ix, iy]];
    let [x, y, a] = [ix, iy, ang];
    const passos = 5 + Math.floor(rnd() * 6);
    for (let s = 0; s < passos; s++) {
      a += (rnd() - 0.5) * 0.5;
      const passo = 18 + rnd() * 40;
      x += Math.cos(a) * passo;
      y += Math.sin(a) * passo * 1.4;
      pts.push([x, y]);
    }
    raios.push(pts);
    d += `M${pts.map((p) => p.map((n) => n.toFixed(1)).join(' ')).join(' L')}`;
  }
  for (const anel of [1, 2, 3]) {
    for (let i = 0; i < raios.length; i++) {
      if (rnd() > 0.7) continue;
      const a = raios[i][anel];
      const b = raios[(i + 1) % raios.length][anel];
      if (a && b) d += `M${a[0].toFixed(1)} ${a[1].toFixed(1)} L${b[0].toFixed(1)} ${b[1].toFixed(1)}`;
    }
  }
  svg.innerHTML = `<path d="${d}"/><circle cx="${ix}" cy="${iy}" r="7" fill="rgba(255,255,255,.35)"/>`;

  const aplicar = (v: number) => aparelho.style.setProperty('--corte', `${v}%`);
  controle.addEventListener('input', () => aplicar(Number(controle.value)));

  if (semMovimento) return;
  const estado = { v: 50 };
  ScrollTrigger.create({
    trigger: aparelho,
    start: 'top 70%',
    once: true,
    onEnter: () =>
      gsap
        .timeline({ onUpdate: () => ((controle.value = String(estado.v)), aplicar(estado.v)) })
        .to(estado, { v: 82, duration: 0.9, ease: 'power2.inOut' })
        .to(estado, { v: 22, duration: 1.1, ease: 'power2.inOut' })
        .to(estado, { v: 50, duration: 0.8, ease: 'power3.out' }),
  });
}

export function simulador() {
  const raiz = document.querySelector<HTMLElement>('.sim');
  if (!raiz) return;
  const q = <T extends HTMLElement = HTMLElement>(s: string) => raiz.querySelector<T>(s)!;
  const caixaMarcas = q('[data-sim-marcas]');
  const caixaModelos = q('[data-sim-modelos]');
  const caixaServicos = q('[data-sim-servicos]');
  const caixaQualidades = q('[data-sim-qualidades]');
  const etapaModelo = q<HTMLFieldSetElement>('[data-sim-etapa-modelo]');
  const etapaServico = q<HTMLFieldSetElement>('[data-sim-etapa-servico]');
  const etapaQualidade = q<HTMLFieldSetElement>('[data-sim-etapa-qualidade]');
  const nota = q('[data-sim-nota-qualidade]');
  const saidaAparelho = q('[data-sim-aparelho]');
  const saidaItens = q('[data-sim-itens]');
  const saidaTotal = q('[data-sim-total]');
  const saidaPrazo = q('[data-sim-prazo]');
  const enviar = q<HTMLAnchorElement>('[data-sim-enviar]');

  const estado = {
    marca: '',
    modelo: '',
    faixa: 'intermediario' as Faixa,
    servicos: new Set<string>(),
    qualidade: 'premium' as Qualidade,
  };
  const exibido = { min: 0, max: 0 };

  const pilula = (rotulo: string, valor: string, extra = '') =>
    `<button type="button" class="pilula" data-valor="${escapar(valor)}" aria-pressed="false">${escapar(rotulo)}${extra}</button>`;

  const marcar = (caixa: HTMLElement, valor: string, multiplo = false) =>
    caixa.querySelectorAll<HTMLButtonElement>('.pilula').forEach((b) => {
      if (multiplo) {
        if (b.dataset.valor === valor) b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true'));
      } else b.setAttribute('aria-pressed', String(b.dataset.valor === valor));
    });

  caixaMarcas.innerHTML = Object.entries(marcas).map(([id, m]) => pilula(m.nome, id)).join('');
  caixaServicos.innerHTML = servicos.map((s) => pilula(s.sintoma, s.id, `<small>${s.nome}</small>`)).join('');
  caixaQualidades.innerHTML =
    '<span class="segmentado__indicador"></span>' +
    (Object.keys(qualidades) as Qualidade[])
      .map((k) => `<button type="button" data-valor="${k}" aria-pressed="${k === estado.qualidade}">${qualidades[k].nome}</button>`)
      .join('');
  const indicador = q('.segmentado__indicador');

  const calcular = () => {
    const escolhidos = servicos.filter((s) => estado.servicos.has(s.id));
    const comQualidade = escolhidos.some((s) => s.aceitaQualidade);
    etapaQualidade.hidden = !comQualidade;
    const idx = Object.keys(qualidades).indexOf(estado.qualidade);
    indicador.style.transform = `translateX(${idx * 100}%)`;
    nota.textContent = qualidades[estado.qualidade].nota;

    saidaAparelho.textContent = estado.modelo || (estado.marca ? `${marcas[estado.marca].nome} · escolha o modelo` : 'Nenhum aparelho selecionado');
    let min = 0;
    let max = 0;
    let minutos = 0;
    saidaItens.innerHTML = escolhidos
      .map((s) => {
        const v = s.base * multiplicadorFaixa[estado.faixa] * (s.aceitaQualidade ? qualidades[estado.qualidade].fator : 1);
        const a = dez(v * 0.92);
        const b = dez(v * 1.1);
        min += a;
        max += b;
        minutos += s.minutos;
        return `<li><span>${s.nome}${s.aceitaQualidade ? ` · ${qualidades[estado.qualidade].nome}` : ''}</span><span>${moeda(a)} – ${moeda(b)}</span></li>`;
      })
      .join('');

    saidaPrazo.textContent = !minutos ? '—' : minutos >= 180 ? 'até 24 h' : minutos >= 60 ? `~${Math.floor(minutos / 60)} h${minutos % 60 ? ` ${minutos % 60} min` : ''}` : `~${minutos} min`;
    gsap.to(exibido, {
      min,
      max,
      duration: semMovimento ? 0 : 0.7,
      ease: 'power3.out',
      overwrite: true,
      onUpdate: () => (saidaTotal.textContent = exibido.max ? `${moeda(dez(exibido.min))} – ${moeda(dez(exibido.max))}` : 'R$ 0'),
    });

    const pronto = !!estado.modelo && escolhidos.length > 0;
    enviar.setAttribute('aria-disabled', String(!pronto));
    const msg = [
      'Olá! Fiz uma simulação no site:',
      '',
      `Aparelho: ${estado.modelo}`,
      `Serviços: ${escolhidos.map((s) => s.nome + (s.aceitaQualidade ? ` (${qualidades[estado.qualidade].nome})` : '')).join(', ')}`,
      `Estimativa: ${moeda(min)} – ${moeda(max)}`,
      '',
      'Posso levar para o diagnóstico gratuito?',
    ].join('\n');
    enviar.href = pronto ? linkWhatsapp(msg) : `https://wa.me/${negocio.whatsapp}`;
  };

  caixaMarcas.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('.pilula');
    if (!b) return;
    estado.marca = b.dataset.valor!;
    estado.modelo = '';
    marcar(caixaMarcas, estado.marca);
    caixaModelos.innerHTML = marcas[estado.marca].modelos.map(([nome]) => pilula(nome, nome)).join('');
    etapaModelo.disabled = false;
    gsap.from(caixaModelos.children, { y: 10, opacity: 0, duration: 0.4, stagger: 0.025, ease: 'power2.out' });
    calcular();
  });

  caixaModelos.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('.pilula');
    if (!b) return;
    estado.modelo = b.dataset.valor!;
    estado.faixa = marcas[estado.marca].modelos.find(([n]) => n === estado.modelo)![1];
    marcar(caixaModelos, estado.modelo);
    etapaServico.disabled = false;
    calcular();
  });

  caixaServicos.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('.pilula');
    if (!b) return;
    const id = b.dataset.valor!;
    estado.servicos.has(id) ? estado.servicos.delete(id) : estado.servicos.add(id);
    marcar(caixaServicos, id, true);
    calcular();
    ScrollTrigger.refresh();
  });

  caixaQualidades.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button');
    if (!b) return;
    estado.qualidade = b.dataset.valor as Qualidade;
    caixaQualidades.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    calcular();
  });

  calcular();
}

export function rastreio() {
  const form = document.querySelector<HTMLFormElement>('[data-rastreio]');
  const saida = document.querySelector<HTMLElement>('[data-rastreio-resultado]');
  if (!form || !saida) return;
  const campo = form.querySelector('input')!;

  const mostrar = (bruto: string) => {
    const codigo = bruto.trim().toUpperCase().replace(/^OHM-?/, 'OHM-');
    const os = ordensDemonstracao[codigo];
    if (!/^OHM-\d{4}$/.test(codigo)) {
      saida.innerHTML = '<p class="rastreio__vazio mono">Formato esperado: OHM-0000</p>';
      return;
    }
    if (!os) {
      saida.innerHTML = `<p class="rastreio__vazio mono">Nenhuma ordem ${escapar(codigo)} encontrada. Confira o comprovante.</p>`;
      return;
    }
    saida.innerHTML = `<div class="os__topo"><div><span class="mono">${codigo}</span><strong>${os.aparelho}</strong><span class="mono">${os.servico}</span></div><span class="mono">${os.tecnico}</span></div>
<ol class="os__linha">${etapasOrdem
      .map((nome, i) => {
        const classe = i < os.etapa ? 'feito' : i === os.etapa ? 'atual' : '';
        const marca = i < os.etapa ? 'ok' : i === os.etapa ? 'agora' : '';
        return `<li class="${classe}" style="animation-delay:${i * 0.07}s">${nome}<span class="mono">${marca}</span></li>`;
      })
      .join('')}</ol>`;
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    mostrar(campo.value);
  });
  document.querySelectorAll<HTMLButtonElement>('[data-codigo]').forEach((b) =>
    b.addEventListener('click', () => {
      campo.value = b.dataset.codigo!;
      mostrar(campo.value);
    }),
  );
}

// RNCWEB
