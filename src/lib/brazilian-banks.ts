export interface BrazilianBank {
  code: string;
  name: string;
  shortName: string;
  accent: string;
  supportsPixInstant: boolean;
}

export type PixKeyType = 'cpf' | 'cnpj' | 'email' | 'telefone' | 'aleatoria';

export type PaymentMethodId = 'pix' | 'cartao_credito' | 'cartao_debito' | 'boleto';

export interface BrazilianPaymentMethod {
  id: PaymentMethodId;
  name: string;
  subtitle: string;
  settlement: string;
  badge?: string;
}

export const BRAZILIAN_BANKS: BrazilianBank[] = [
  { code: '077', name: 'Banco Inter', shortName: 'Inter', accent: '#ff7a00', supportsPixInstant: true },
  { code: '260', name: 'Nu Pagamentos (Nubank)', shortName: 'Nubank', accent: '#820ad1', supportsPixInstant: true },
  { code: '341', name: 'Itaú Unibanco', shortName: 'Itaú', accent: '#ec7000', supportsPixInstant: true },
  { code: '237', name: 'Banco Bradesco', shortName: 'Bradesco', accent: '#cc092f', supportsPixInstant: true },
  { code: '033', name: 'Banco Santander', shortName: 'Santander', accent: '#ec0000', supportsPixInstant: true },
  { code: '001', name: 'Banco do Brasil', shortName: 'Banco do Brasil', accent: '#f9dd16', supportsPixInstant: true },
  { code: '104', name: 'Caixa Econômica Federal', shortName: 'Caixa', accent: '#005ca9', supportsPixInstant: true },
  { code: '336', name: 'Banco C6', shortName: 'C6 Bank', accent: '#a1a1aa', supportsPixInstant: true },
  { code: '380', name: 'PicPay Bank', shortName: 'PicPay', accent: '#11c76f', supportsPixInstant: true },
  { code: '323', name: 'Mercado Pago', shortName: 'Mercado Pago', accent: '#009ee3', supportsPixInstant: true },
  { code: '290', name: 'PagSeguro (PagBank)', shortName: 'PagBank', accent: '#42b883', supportsPixInstant: true },
];

export const PIX_KEY_TYPES: { id: PixKeyType; label: string; placeholder: string }[] = [
  { id: 'cnpj', label: 'CNPJ', placeholder: '00.000.000/0001-00' },
  { id: 'cpf', label: 'CPF', placeholder: '000.000.000-00' },
  { id: 'email', label: 'E-mail', placeholder: 'financeiro@suaempresa.com.br' },
  { id: 'telefone', label: 'Celular / WhatsApp', placeholder: '+55 (11) 99999-9999' },
  { id: 'aleatoria', label: 'Chave Aleatória (EVP)', placeholder: 'xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx' },
];

export const BRAZILIAN_PAYMENT_METHODS: BrazilianPaymentMethod[] = [
  {
    id: 'pix',
    name: 'Pix (QR Code & Copia e Cola)',
    subtitle: 'Aprovação instantânea 24/7 com baixa automática no agendamento.',
    settlement: 'Cai na hora no banco escolhido',
    badge: 'Mais usado no Brasil',
  },
  {
    id: 'cartao_credito',
    name: 'Cartão de Crédito (até 12x)',
    subtitle: 'Visa, Mastercard, Elo, Amex e Hipercard com link de pagamento.',
    settlement: 'D+15 ou antecipação D+1',
  },
  {
    id: 'cartao_debito',
    name: 'Cartão de Débito Online',
    subtitle: 'Pagamento rápido com autenticação do banco emissor.',
    settlement: 'D+1 útil',
  },
  {
    id: 'boleto',
    name: 'Boleto Bancário Registrado',
    subtitle: 'Ideal para pacotes mensais, planos corporativos e clínicas.',
    settlement: '1 a 2 dias úteis',
  },
];
