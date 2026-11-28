// Tudo que muda de cliente pra cliente mora aqui. Troca, builda, entrega.

export interface Horario {
  dia: number;
  abre: string;
  fecha: string;
}

export const negocio = {
  nome: 'OHM',
  nomeCompleto: 'OHM Laboratório Mobile',
  slogan: 'Laboratório de reparo de celulares em São Paulo',
  descricao:
    'Laboratório de reparo de celulares com microssolda, termografia e peças rastreáveis. Troca de tela, bateria e reparo em placa com diagnóstico gratuito e garantia de 90 dias.',
  url: 'https://ohm-laboratorio.vercel.app',
  whatsapp: '5511999999999',
  telefoneVisivel: '(11) 99999-9999',
  email: 'contato@ohmlab.com.br',
  instagram: 'ohm.lab',
  endereco: {
    rua: 'Rua dos Pinheiros, 1200',
    bairro: 'Pinheiros',
    cidade: 'São Paulo',
    uf: 'SP',
    cep: '05422-001',
    mapa: 'https://maps.google.com/?q=Rua+dos+Pinheiros+1200+Sao+Paulo',
  },
  fusoHorario: 'America/Sao_Paulo',
  horarios: [
    { dia: 1, abre: '09:00', fecha: '19:00' },
    { dia: 2, abre: '09:00', fecha: '19:00' },
    { dia: 3, abre: '09:00', fecha: '19:00' },
    { dia: 4, abre: '09:00', fecha: '19:00' },
    { dia: 5, abre: '09:00', fecha: '19:00' },
    { dia: 6, abre: '10:00', fecha: '15:00' },
  ] satisfies Horario[],
  garantiaDias: 90,
  numeros: {
    reparos: 14820,
    aprovacao: 98.6,
    minutosMedios: 42,
    anos: 11,
  },
} as const;

export const linkWhatsapp = (mensagem: string) =>
  `https://wa.me/${negocio.whatsapp}?text=${encodeURIComponent(mensagem)}`;

/* RNCWEB */
