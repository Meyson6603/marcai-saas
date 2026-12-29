export type DemoAccentTheme = 'gold' | 'rose' | 'emerald';

export interface DemoTenantConfig {
  slug: string;
  nicheLabel: string;
  name: string;
  since?: string;
  tagline: string;
  address: string;
  instagram: string;
  openHour: string;
  closeHour: string;
  slotIntervalMinutes: number;
  backgroundImage?: string;
  accentTheme: DemoAccentTheme;
  professionals: Array<{ id: string; name: string; role: string }>;
  services: Array<{ id: string; name: string; durationMinutes: number; priceCents: number }>;
}

export const DEMO_TENANTS: Record<string, DemoTenantConfig> = {
  'eduardo-barbearia': {
    slug: 'eduardo-barbearia',
    nicheLabel: 'Barbearia',
    name: 'Eduardo Barbearia',
    since: 'DESDE 2016',
    tagline: 'Do tradicional ao moderno, sem perder a essência',
    address: 'Av. Genésio de Lima Brito, Q.22 - L.25 · Jardim Balneário Meia Ponte, Goiânia - GO',
    instagram: '@eduardobarbeariagyn',
    openHour: '09:00',
    closeHour: '20:00',
    slotIntervalMinutes: 30,
    backgroundImage: '/themes/eduardo-barbearia-bg.jpg',
    accentTheme: 'gold',
    professionals: [
      { id: 'prof-eduardo', name: 'Eduardo', role: 'Barbeiro Principal · Fundador' },
      { id: 'prof-equipe', name: 'Equipe Eduardo Barbearia', role: 'Corte & Barba Tradicional' },
    ],
    services: [
      { id: 'srv-corte', name: 'Corte Tradicional / Degradê', durationMinutes: 45, priceCents: 4500 },
      { id: 'srv-barba', name: 'Barba na Navalha & Toalha Quente', durationMinutes: 30, priceCents: 3500 },
      { id: 'srv-combo', name: 'Combo Corte + Barba', durationMinutes: 75, priceCents: 7000 },
      { id: 'srv-sobrancelha', name: 'Acabamento & Sobrancelha', durationMinutes: 15, priceCents: 1500 },
    ],
  },
  barbearia: {
    slug: 'barbearia',
    nicheLabel: 'Barbearia',
    name: 'Barbearia Modelo',
    tagline: 'Agendamento rápido, estilo impecável e zero fila de espera',
    address: 'Atendimento com hora marcada · Pagamento via Pix',
    instagram: 'Agenda Online 24h',
    openHour: '09:00',
    closeHour: '20:00',
    slotIntervalMinutes: 30,
    backgroundImage: '/themes/eduardo-barbearia-bg.jpg',
    accentTheme: 'gold',
    professionals: [
      { id: 'prof-1', name: 'Lucas Ferreira', role: 'Barbeiro Visagista' },
      { id: 'prof-2', name: 'Rafael Costa', role: 'Corte & Barba Clássica' },
    ],
    services: [
      { id: 'srv-corte', name: 'Corte Degradê / Social', durationMinutes: 45, priceCents: 4500 },
      { id: 'srv-barba', name: 'Barba Completa na Navalha', durationMinutes: 30, priceCents: 3500 },
      { id: 'srv-combo', name: 'Combo Corte + Barba + Sobrancelha', durationMinutes: 75, priceCents: 7500 },
      { id: 'srv-acabamento', name: 'Pezinho & Acabamento', durationMinutes: 15, priceCents: 2000 },
    ],
  },
  salao: {
    slug: 'salao',
    nicheLabel: 'Salão de Beleza',
    name: 'Salão & Beleza Modelo',
    tagline: 'Realce sua beleza com praticidade e horário reservado',
    address: 'Atendimento personalizado · Confirmação via Pix',
    instagram: 'Agenda Online 24h',
    openHour: '09:00',
    closeHour: '19:00',
    slotIntervalMinutes: 30,
    backgroundImage: '/themes/studios-isabelle-bg.jpg',
    accentTheme: 'rose',
    professionals: [
      { id: 'prof-1', name: 'Camila Andrade', role: 'Hair Stylist & Coloração' },
      { id: 'prof-2', name: 'Juliana Souza', role: 'Escova, Hidratação & Penteados' },
    ],
    services: [
      { id: 'srv-corte', name: 'Corte Feminino + Finalização', durationMinutes: 60, priceCents: 9000 },
      { id: 'srv-escova', name: 'Escova Modelada + Hidratação', durationMinutes: 45, priceCents: 7500 },
      { id: 'srv-mechas', name: 'Mechas / Iluminado', durationMinutes: 150, priceCents: 28000 },
      { id: 'srv-selagem', name: 'Selagem / Alinhamento Térmico', durationMinutes: 90, priceCents: 16000 },
    ],
  },
  unhas: {
    slug: 'unhas',
    nicheLabel: 'Studio de Unhas',
    name: 'Studio Nail Design',
    tagline: 'Unhas impecáveis com horário garantido e zero espera',
    address: 'Atendimento exclusivo · Reserva com Pix',
    instagram: 'Agenda Online 24h',
    openHour: '09:00',
    closeHour: '19:00',
    slotIntervalMinutes: 30,
    backgroundImage: '/themes/studios-isabelle-bg.jpg',
    accentTheme: 'rose',
    professionals: [
      { id: 'prof-1', name: 'Mariana Lima', role: 'Nail Designer · Fibra e Gel' },
      { id: 'prof-2', name: 'Beatriz Alves', role: 'Manicure, Pedicure & Spa dos Pés' },
    ],
    services: [
      { id: 'srv-alongamento', name: 'Alongamento em Fibra de Vidro', durationMinutes: 120, priceCents: 15000 },
      { id: 'srv-manutencao', name: 'Manutenção de Gel', durationMinutes: 90, priceCents: 11000 },
      { id: 'srv-esmalte-gel', name: 'Esmaltação em Gel', durationMinutes: 60, priceCents: 7500 },
      { id: 'srv-pe-mao', name: 'Manicure + Pedicure Tradicional', durationMinutes: 60, priceCents: 6500 },
    ],
  },
  estetica: {
    slug: 'estetica',
    nicheLabel: 'Clínica & Estética',
    name: 'Clínica Estética Modelo',
    tagline: 'Cuidados faciais, corporais e bem-estar com agenda inteligente',
    address: 'Atendimento com hora marcada · Pix automático',
    instagram: 'Agenda Online 24h',
    openHour: '08:30',
    closeHour: '19:00',
    slotIntervalMinutes: 30,
    accentTheme: 'emerald',
    professionals: [
      { id: 'prof-1', name: 'Dra. Larissa Mendes', role: 'Esteticista & Biomedicina' },
      { id: 'prof-2', name: 'Fernanda Rocha', role: 'Design de Sobrancelhas & Lash' },
    ],
    services: [
      { id: 'srv-limpeza', name: 'Limpeza de Pele Profunda', durationMinutes: 60, priceCents: 13000 },
      { id: 'srv-drenagem', name: 'Drenagem Linfática Corporal', durationMinutes: 60, priceCents: 11000 },
      { id: 'srv-sobrancelha', name: 'Design de Sobrancelhas + Henna', durationMinutes: 45, priceCents: 6500 },
      { id: 'srv-lash', name: 'Lash Lifting', durationMinutes: 60, priceCents: 12000 },
    ],
  },
};

export function getDemoTenant(slug: string, customName?: string | null): DemoTenantConfig | null {
  const base = DEMO_TENANTS[slug];
  if (!base) return null;
  const trimmed = customName?.trim();
  if (!trimmed) return base;
  return {
    ...base,
    name: trimmed,
  };
}
