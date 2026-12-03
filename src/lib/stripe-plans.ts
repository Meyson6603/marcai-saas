export interface SaasPlan {
  id: 'starter' | 'pro';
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
    stripeProductId: 'prod_Vk6NQmC82ZniJe',
    stripePriceId: 'price_1UicBORa5d2QEnM7dL9oReko',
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
    stripeProductId: 'prod_Vk6OU70Bz8lbA9',
    stripePriceId: 'price_1UicBVRa5d2QEnM7wU3tI1kH',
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
];
