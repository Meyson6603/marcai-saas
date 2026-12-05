export interface SaasPlan {
  id: 'starter' | 'pro' | 'teste';
  name: string;
  priceBrl: number;
  priceCents: number;
  stripeProductId: string;
  stripePriceId: string;
  testPaymentLink: string;
  description: string;
  features: string[];
  highlighted?: boolean;
}

export const SAAS_PLANS: SaasPlan[] = [
  {
    id: 'starter',
    name: 'Marcaí Starter',
    priceBrl: 49,
    priceCents: 4900,
    stripeProductId: 'prod_Vk78VVYPbkfAZx',
    stripePriceId: 'price_1UicuLDlM9N4cE7uSVwdb2MB',
    testPaymentLink: 'https://buy.stripe.com/test_9B600lcoE8wk5cL3478IU00',
    description: 'Para autônomos e pequenas equipes que querem agenda online e recebimento via Pix.',
    features: [
      'Até 2 profissionais cadastrados',
      'Link público de agendamento 24h',
      'Recebimento via Pix (Inter, Nubank, Itaú e +8 bancos)',
      'Lembretes automáticos para clientes',
    ],
  },
  {
    id: 'pro',
    name: 'Marcaí Pro',
    priceBrl: 99,
    priceCents: 9900,
    stripeProductId: 'prod_Vk78sEjHeG2aG5',
    stripePriceId: 'price_1UicuSDlM9N4cE7urnHyHTnf',
    testPaymentLink: 'https://buy.stripe.com/test_5kQ4gBewM3c0dJhgUX8IU01',
    description: 'Para barbearias, clínicas e estúdios em crescimento com múltiplos métodos de pagamento.',
    highlighted: true,
    features: [
      'Profissionais e serviços ilimitados',
      'Pix + Cartão até 12x + Boleto registrado',
      'Escolha livre do banco de recebimento e chave Pix',
      'Painel multi-tenant com controle de equipe (Clerk)',
    ],
  },
  {
    id: 'teste',
    name: 'Marcaí Teste (Produção)',
    priceBrl: 1,
    priceCents: 100,
    stripeProductId: 'prod_marcai_teste',
    stripePriceId: 'price_marcai_teste_1brl',
    testPaymentLink: '',
    description: 'Plano de validação em produção (R$ 1,00/mês) com todos os recursos liberados para teste real.',
    features: [
      'Cobrança real de R$ 1,00/mês via Stripe',
      'Liberação imediata do painel e link público',
      'Cadastro livre de profissionais, serviços e valores',
      'Recebimento direto via Pix configurado no painel',
    ],
  },
];
