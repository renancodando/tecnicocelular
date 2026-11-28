// RNCWEB — tabela base do simulador. Preço final = base × faixa do aparelho × qualidade da peça.

export type Faixa = 'entrada' | 'intermediario' | 'premium' | 'topo';
export type Qualidade = 'original' | 'premium' | 'compativel';

export interface Servico {
  id: string;
  nome: string;
  sintoma: string;
  base: number;
  minutos: number;
  aceitaQualidade: boolean;
}

export const multiplicadorFaixa: Record<Faixa, number> = {
  entrada: 0.62,
  intermediario: 1,
  premium: 1.85,
  topo: 3.1,
};

export const qualidades: Record<Qualidade, { nome: string; fator: number; nota: string }> = {
  original: { nome: 'Original', fator: 1, nota: 'Peça genuína do fabricante, com número de série.' },
  premium: { nome: 'Premium', fator: 0.74, nota: 'Padrão OEM, mesmo brilho e toque. Ótimo custo.' },
  compativel: { nome: 'Compatível', fator: 0.52, nota: 'Funcional e econômica. Brilho levemente menor.' },
};

export const servicos: Servico[] = [
  { id: 'tela', nome: 'Troca de tela', sintoma: 'Tela trincada ou manchada', base: 540, minutos: 40, aceitaQualidade: true },
  { id: 'bateria', nome: 'Troca de bateria', sintoma: 'Bateria não dura o dia', base: 260, minutos: 30, aceitaQualidade: true },
  { id: 'conector', nome: 'Conector de carga', sintoma: 'Não carrega / mau contato', base: 210, minutos: 45, aceitaQualidade: false },
  { id: 'camera', nome: 'Câmera traseira', sintoma: 'Câmera tremendo ou embaçada', base: 380, minutos: 50, aceitaQualidade: true },
  { id: 'traseira', nome: 'Vidro traseiro', sintoma: 'Traseira quebrada', base: 320, minutos: 90, aceitaQualidade: false },
  { id: 'placa', nome: 'Reparo em placa', sintoma: 'Não liga / reinicia sozinho', base: 480, minutos: 240, aceitaQualidade: false },
  { id: 'agua', nome: 'Banho químico', sintoma: 'Caiu na água', base: 290, minutos: 180, aceitaQualidade: false },
  { id: 'biometria', nome: 'Face ID / digital', sintoma: 'Biometria parou', base: 450, minutos: 120, aceitaQualidade: false },
  { id: 'software', nome: 'Software', sintoma: 'Travando ou em loop', base: 150, minutos: 60, aceitaQualidade: false },
];

export const marcas: Record<string, { nome: string; modelos: [string, Faixa][] }> = {
  apple: {
    nome: 'Apple',
    modelos: [
      ['iPhone 16 Pro Max', 'topo'],
      ['iPhone 16 Pro', 'topo'],
      ['iPhone 16', 'premium'],
      ['iPhone 15 Pro Max', 'topo'],
      ['iPhone 15 Pro', 'topo'],
      ['iPhone 15', 'premium'],
      ['iPhone 14', 'premium'],
      ['iPhone 13', 'intermediario'],
      ['iPhone 12', 'intermediario'],
      ['iPhone 11', 'intermediario'],
      ['iPhone SE', 'entrada'],
    ],
  },
  samsung: {
    nome: 'Samsung',
    modelos: [
      ['Galaxy S25 Ultra', 'topo'],
      ['Galaxy Z Flip6', 'topo'],
      ['Galaxy S24', 'premium'],
      ['Galaxy S23 FE', 'intermediario'],
      ['Galaxy A55', 'intermediario'],
      ['Galaxy A35', 'intermediario'],
      ['Galaxy A15', 'entrada'],
    ],
  },
  motorola: {
    nome: 'Motorola',
    modelos: [
      ['Edge 50 Pro', 'premium'],
      ['Edge 40 Neo', 'intermediario'],
      ['Moto G85', 'intermediario'],
      ['Moto G54', 'entrada'],
      ['Moto G24', 'entrada'],
    ],
  },
  xiaomi: {
    nome: 'Xiaomi',
    modelos: [
      ['Xiaomi 14T', 'premium'],
      ['Poco X6 Pro', 'intermediario'],
      ['Redmi Note 13 Pro', 'intermediario'],
      ['Redmi Note 13', 'entrada'],
      ['Redmi 13C', 'entrada'],
    ],
  },
  google: {
    nome: 'Google',
    modelos: [
      ['Pixel 9 Pro', 'topo'],
      ['Pixel 8', 'premium'],
    ],
  },
};

export const ordensDemonstracao: Record<string, { aparelho: string; servico: string; etapa: number; tecnico: string }> = {
  'OHM-4821': { aparelho: 'iPhone 14', servico: 'Troca de tela', etapa: 3, tecnico: 'Bancada 02' },
  'OHM-3307': { aparelho: 'Galaxy S24', servico: 'Conector de carga', etapa: 5, tecnico: 'Bancada 04' },
  'OHM-1150': { aparelho: 'Moto G85', servico: 'Reparo em placa', etapa: 1, tecnico: 'Bancada 01' },
};

export const etapasOrdem = ['Recebido', 'Diagnóstico', 'Orçamento aprovado', 'Em reparo', 'Testes de qualidade', 'Pronto para retirada'];
