// Roda só no build (vite.config). O HTML sai pronto e indexável, sem esperar JS.
import { marcas, multiplicadorFaixa, qualidades, servicos } from './catalogo';
import { linkWhatsapp, negocio } from './negocio';

export const moeda = (v: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }).format(v);

const dez = (v: number) => Math.round(v / 10) * 10;
const tempo = (m: number) => (m >= 120 ? `até ${Math.round(m / 60) >= 4 ? 24 : Math.round(m / 60)} h` : `${m} min`);

// quadro renderizado que ilustra cada serviço na prévia que segue o cursor
const previas: Record<string, number> = { tela: 64, bateria: 118, conector: 216, camera: 190, traseira: 176, placa: 150, agua: 138, biometria: 44, software: 216 };

const descricoes: Record<string, string> = {
  tela: 'OLED e LCD, com calibração de cor e toque.',
  bateria: 'Células novas, saúde reconhecida pelo sistema.',
  conector: 'Limpeza ultrassônica ou troca do flex.',
  camera: 'Módulo com estabilização testada.',
  traseira: 'Vidro removido a laser, sem desmontar tudo.',
  placa: 'Microssolda, reballing e troca de CI.',
  agua: 'Banho ultrassônico contra oxidação.',
  biometria: 'Face ID e leitor de digital.',
  software: 'Backup, restauração e saída de loop.',
};

export function renderServicos() {
  return servicos
    .map((s, i) => {
      const apartir = dez(s.base * multiplicadorFaixa.entrada * (s.aceitaQualidade ? qualidades.compativel.fator : 1));
      const msg = `Olá! Quero um orçamento de ${s.nome.toLowerCase()}.`;
      return `<li><a class="servico" href="${linkWhatsapp(msg)}" target="_blank" rel="noopener" data-previa="q${String(previas[s.id]).padStart(3, '0')}">
  <span class="servico__num">${String(i + 1).padStart(2, '0')}</span>
  <span class="servico__nome">${s.nome}</span>
  <span class="servico__desc">${descricoes[s.id]}</span>
  <span class="servico__tempo">${tempo(s.minutos)}</span>
  <span class="servico__preco"><small>a partir de</small> ${moeda(apartir)}</span>
  <span class="servico__seta" aria-hidden="true">→</span>
</a></li>`;
    })
    .join('\n');
}

export function renderModelos() {
  return Object.values(marcas)
    .map((m) => `<optgroup label="${m.nome}">${m.modelos.map(([nome]) => `<option${nome === 'iPhone 13' ? ' selected' : ''}>${nome}</option>`).join('')}</optgroup>`)
    .join('');
}

export function renderProblemas() {
  return servicos.map((s) => `<option value="${s.id}">${s.sintoma.charAt(0).toLowerCase() + s.sintoma.slice(1)}</option>`).join('');
}

export function renderQualidades() {
  return Object.entries(qualidades)
    .map(([id, q]) => `<option value="${id}"${id === 'premium' ? ' selected' : ''}>${q.nome.toLowerCase()}</option>`)
    .join('');
}

const depoimentos: [string, string, string][] = [
  ['Três assistências disseram que não tinha jeito. Aqui me mostraram a imagem térmica do curto e devolveram funcionando no dia seguinte.', 'Mariana T.', 'iPhone 13 · reparo de placa'],
  ['Deixei às dez, às onze estava pronto. A tela ficou idêntica à original, inclusive no brilho.', 'Carlos E.', 'Galaxy S23 FE · troca de tela'],
  ['Caiu na piscina. Fizeram o banho químico e recuperaram todas as fotos do meu filho.', 'Renata L.', 'Redmi Note 13 · oxidação'],
  ['Saúde da bateria em 100% e nenhuma mensagem de peça desconhecida. Atendimento de outro nível.', 'Pedro A.', 'iPhone 15 Pro · bateria'],
];

export function renderDepoimentos() {
  return depoimentos
    .map(
      ([texto, nome, aparelho], i) =>
        `<figure class="citacao${i === 0 ? ' ativa' : ''}" id="depo-${i}" role="tabpanel"><blockquote>${texto}</blockquote><figcaption><b>${nome}</b><span>${aparelho}</span></figcaption></figure>`,
    )
    .join('');
}

const perguntas: [string, string][] = [
  ['O diagnóstico é cobrado?', 'Não. O diagnóstico é gratuito e leva em média 20 minutos. Você só paga se aprovar o orçamento.'],
  ['Vou perder meus dados?', 'Em trocas de tela, bateria e conector, seus dados ficam intactos. Em reparos de placa ou software, fazemos backup antes sempre que o aparelho permite.'],
  ['Qual a diferença entre peça original, premium e compatível?', 'Original é a peça genuína do fabricante. Premium segue o padrão OEM, com acabamento idêntico. Compatível é a opção econômica, funcional, com pequenas diferenças de brilho. A garantia vale para as três.'],
  ['O aparelho continua resistente à água?', 'Reaplicamos a vedação adesiva em todo aparelho aberto. Ainda assim, recomendamos evitar submersão, como o próprio fabricante orienta.'],
  [`Como funciona a garantia de ${negocio.garantiaDias} dias?`, `Peça e mão de obra têm ${negocio.garantiaDias} dias de garantia, registrada na ordem de serviço com o número de série da peça instalada.`],
];

export function renderFaq() {
  return perguntas
    .map(
      ([p, r], i) => `<div class="faq__item">
  <h3><button class="faq__pergunta" aria-expanded="false" aria-controls="faq-${i}" id="faq-btn-${i}">${p}<i aria-hidden="true"></i></button></h3>
  <div class="faq__resposta" id="faq-${i}" role="region" aria-labelledby="faq-btn-${i}"><div><p>${r}</p></div></div>
</div>`,
    )
    .join('\n');
}

const dias = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

export function renderHorarios() {
  return [1, 2, 3, 4, 5, 6, 0]
    .map((d) => {
      const h = negocio.horarios.find((x) => x.dia === d);
      return `<li data-dia="${d}"><span>${dias[d]}</span><span>${h ? `${h.abre} – ${h.fecha}` : 'Fechado'}</span></li>`;
    })
    .join('');
}

export function renderJsonLd() {
  const e = negocio.endereco;
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'ElectronicsStore',
    name: negocio.nomeCompleto,
    description: negocio.descricao,
    url: negocio.url,
    telephone: `+${negocio.whatsapp}`,
    email: negocio.email,
    address: { '@type': 'PostalAddress', streetAddress: e.rua, addressLocality: e.cidade, addressRegion: e.uf, postalCode: e.cep, addressCountry: 'BR' },
    openingHoursSpecification: negocio.horarios.map((h) => ({
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: `https://schema.org/${['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][h.dia]}`,
      opens: h.abre,
      closes: h.fecha,
    })),
    priceRange: 'R$ 90 – R$ 3.000',
  };
  return `<script type="application/ld+json">${JSON.stringify(ld)}</script>`;
}

/* RNCWEB */
