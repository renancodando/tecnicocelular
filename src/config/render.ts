// Roda só no build (vite.config). O HTML sai pronto e indexável, sem esperar JS.
import { multiplicadorFaixa, qualidades, servicos } from './catalogo';
import { negocio } from './negocio';

export const moeda = (v: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }).format(v);

export const arredondar = (v: number) => Math.round(v / 10) * 10;

const tracos = (d: string) =>
  `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;

export const icones: Record<string, string> = {
  tela: tracos('<rect x="9" y="3" width="14" height="26" rx="3"/><path d="M13 10l3 4-2 2 4 5"/><path d="M14 6h4"/>'),
  bateria: tracos('<rect x="10" y="5" width="12" height="23" rx="2.5"/><path d="M14 3h4"/><path d="M17 11l-3 5h4l-3 5"/>'),
  conector: tracos('<rect x="8" y="12" width="16" height="7" rx="3.5"/><path d="M12 15.5h8"/><path d="M16 19v6"/><path d="M13 25h6"/>'),
  camera: tracos('<circle cx="16" cy="16" r="8"/><circle cx="16" cy="16" r="3.5"/><path d="M16 4v3M16 25v3M4 16h3M25 16h3"/>'),
  traseira: tracos('<rect x="9" y="3" width="14" height="26" rx="3"/><rect x="11.5" y="5.5" width="6" height="6" rx="1.5"/><path d="M14 21l6-6"/>'),
  placa: tracos('<rect x="5" y="5" width="22" height="22" rx="2"/><rect x="11" y="11" width="10" height="10" rx="1"/><path d="M14 5v6M18 5v6M14 21v6M18 21v6M5 14h6M5 18h6M21 14h6M21 18h6"/>'),
  agua: tracos('<path d="M16 4c4 6 8 10 8 15a8 8 0 0 1-16 0c0-5 4-9 8-15z"/><path d="M12.5 19.5a3.5 3.5 0 0 0 3.5 3.5"/>'),
  biometria: tracos('<path d="M9 12a7 7 0 0 1 14 0v4"/><path d="M12.5 13a3.5 3.5 0 0 1 7 0v5a6 6 0 0 1-2 4.5"/><path d="M16 13v6a3 3 0 0 1-1 2.3"/><path d="M9 16v1a10 10 0 0 0 2 6"/>'),
  software: tracos('<path d="M16 4a12 12 0 1 0 12 12"/><path d="M28 6v6h-6"/><path d="M13 13l-3 3 3 3M19 13l3 3-3 3"/>'),
};

const descricoes: Record<string, string> = {
  tela: 'Display OLED e LCD com calibração de cor e transferência de sensores.',
  bateria: 'Células ciclo zero com saúde reconhecida pelo sistema.',
  conector: 'Limpeza ultrassônica ou troca do flex de carga.',
  camera: 'Módulos com OIS testado e foco recalibrado.',
  traseira: 'Remoção a laser sem desmontar o aparelho.',
  placa: 'Microssolda, reballing e troca de CI sob microscópio.',
  agua: 'Banho ultrassônico e neutralização da oxidação.',
  biometria: 'Reparo de flood, dot projector e leitor de digital.',
  software: 'Restauração, backup e saída de loop de inicialização.',
};

export function renderServicos() {
  return servicos
    .map((s, i) => {
      const fator = s.aceitaQualidade ? qualidades.compativel.fator : 1;
      const apartir = arredondar(s.base * multiplicadorFaixa.entrada * fator);
      const tempo = s.minutos >= 120 ? `${Math.round(s.minutos / 60)} h` : `${s.minutos} min`;
      return `<article class="servico${i === 0 || i === 5 ? ' servico--largo' : ''}" data-holofote>
  <div class="servico__topo"><span class="servico__icone">${icones[s.id]}</span><span class="mono servico__num">${String(i + 1).padStart(2, '0')}</span></div>
  <h3 class="servico__titulo">${s.nome}</h3>
  <p class="servico__texto">${descricoes[s.id]}</p>
  <div class="servico__rodape mono"><span>a partir de <strong>${moeda(apartir)}</strong></span><span>~${tempo}</span></div>
</article>`;
    })
    .join('\n');
}

const depoimentos: [string, string, string][] = [
  ['Mariana T.', 'iPhone 13 · placa', 'Três assistências disseram que não tinha jeito. Aqui mostraram a imagem térmica do curto e devolveram funcionando em um dia.'],
  ['Carlos E.', 'Galaxy S23 FE · tela', 'Deixei 10h, às 11h já estava pronto. A tela ficou idêntica à original, até o brilho.'],
  ['Juliana R.', 'Moto G85 · conector', 'Explicaram tudo pelo WhatsApp com foto do antes e depois. Atendimento de outro nível.'],
  ['Pedro A.', 'iPhone 15 Pro · bateria', 'Saúde da bateria aparecendo 100% no sistema, sem aquela mensagem de peça desconhecida.'],
  ['Renata L.', 'Redmi Note 13 · água', 'Caiu na piscina. Fizeram o banho químico e recuperaram todas as fotos do meu filho.'],
  ['Thiago M.', 'Pixel 8 · câmera', 'A câmera tremia no vídeo. Trocaram o módulo e testaram comigo antes de entregar.'],
  ['Aline C.', 'iPhone 12 · traseira', 'Vidro traseiro trocado a laser, parece novo. Preço justo e garantia de verdade.'],
  ['Bruno S.', 'Galaxy A55 · software', 'Estava em loop de inicialização. Salvaram meus dados e o aparelho voltou mais rápido.'],
];

export function renderDepoimentos() {
  const cartao = ([nome, aparelho, texto]: [string, string, string]) =>
    `<figure class="depo"><div class="depo__estrelas" aria-label="5 de 5 estrelas">★★★★★</div><blockquote>${texto}</blockquote><figcaption><span class="depo__avatar" aria-hidden="true">${nome[0]}</span><span><strong>${nome}</strong><span class="mono">${aparelho}</span></span></figcaption></figure>`;
  const metade = Math.ceil(depoimentos.length / 2);
  const fileira = (itens: typeof depoimentos, reverso: boolean) => {
    const html = itens.map(cartao).join('');
    return `<div class="marquee${reverso ? ' marquee--reverso' : ''}"><div class="marquee__trilho">${html}<div class="marquee__clone" aria-hidden="true">${html}</div></div></div>`;
  };
  return fileira(depoimentos.slice(0, metade), false) + fileira(depoimentos.slice(metade), true);
}

const perguntas: [string, string][] = [
  ['O diagnóstico é cobrado?', 'Não. O diagnóstico é gratuito e leva em média 20 minutos. Só cobramos se você aprovar o orçamento.'],
  ['Vou perder meus dados?', 'Em trocas de tela, bateria e conector, seus dados ficam intactos. Em reparos de placa ou software, fazemos backup antes de qualquer intervenção sempre que o aparelho permitir.'],
  ['Qual a diferença entre peça original, premium e compatível?', 'Original é a peça genuína do fabricante. Premium segue o padrão OEM com acabamento idêntico. Compatível é a opção econômica, totalmente funcional, com pequenas diferenças de brilho ou consumo. Você escolhe e a garantia vale para as três.'],
  ['O reparo tira a resistência à água?', 'Reaplicamos a vedação adesiva original em todo aparelho aberto. Ainda assim, recomendamos evitar submersão, como o próprio fabricante orienta.'],
  [`Como funciona a garantia de ${negocio.garantiaDias} dias?`, `Toda peça e mão de obra têm ${negocio.garantiaDias} dias de garantia, registrada na sua ordem de serviço com o número de série da peça. O lacre de garantia identifica o reparo.`],
  ['Vocês buscam o aparelho?', 'Sim. Em São Paulo, fazemos coleta e entrega por motoboy com lacre e rastreio da ordem de serviço em tempo real.'],
];

export function renderFaq() {
  return perguntas
    .map(
      ([p, r], i) => `<div class="faq__item">
  <h3><button class="faq__pergunta" aria-expanded="false" aria-controls="faq-${i}" id="faq-btn-${i}"><span>${p}</span><span class="faq__mais" aria-hidden="true"></span></button></h3>
  <div class="faq__resposta" id="faq-${i}" role="region" aria-labelledby="faq-btn-${i}"><div><p>${r}</p></div></div>
</div>`,
    )
    .join('\n');
}

const testes = [
  'Touch multiponto', 'Pixels mortos', 'True Tone', 'Brilho máximo', 'Face ID', 'Digital', 'Proximidade', 'Giroscópio',
  'Acelerômetro', 'Bússola', 'Câmera frontal', 'Câmera grande-angular', 'Ultra-wide', 'Teleobjetiva', 'Flash', 'Estabilização',
  'Alto-falante superior', 'Alto-falante inferior', 'Microfones (3)', 'Vibração', 'Carga com fio', 'Carga sem fio', 'Wi-Fi', 'Bluetooth',
  'Rede 5G', 'NFC', 'GPS', 'Botões físicos', 'Consumo em repouso', 'Temperatura sob carga', 'Saúde da bateria', 'Vedação',
];

export function renderChecklist() {
  return testes.map((t, i) => `<li><span class="mono">${String(i + 1).padStart(2, '0')}</span>${t}<i aria-hidden="true"></i></li>`).join('');
}

const dias = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

export function renderHorarios() {
  return [1, 2, 3, 4, 5, 6, 0]
    .map((d) => {
      const h = negocio.horarios.find((x) => x.dia === d);
      return `<li data-dia="${d}"><span>${dias[d]}</span><span class="mono">${h ? `${h.abre} – ${h.fecha}` : 'Fechado'}</span></li>`;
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
    priceRange: 'R$ 150 – R$ 3.000',
  };
  return `<script type="application/ld+json">${JSON.stringify(ld)}</script>`;
}

/* RNCWEB */
