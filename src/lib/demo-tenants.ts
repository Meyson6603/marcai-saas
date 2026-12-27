export interface DemoTenantConfig {
  slug: string;
  name: string;
  since?: string;
  tagline: string;
  address: string;
  instagram: string;
  openHour: string;
  closeHour: string;
  slotIntervalMinutes: number;
  backgroundImage: string;
  professionals: Array<{ id: string; name: string; role: string }>;
  services: Array<{ id: string; name: string; durationMinutes: number; priceCents: number }>;
}

export const DEMO_TENANTS: Record<string, DemoTenantConfig> = {
  'eduardo-barbearia': {
    slug: 'eduardo-barbearia',
    name: 'Eduardo Barbearia',
    since: 'DESDE 2016',
    tagline: 'Do tradicional ao moderno, sem perder a essência',
    address: 'Av. Genésio de Lima Brito, Q.22 - L.25 · Jardim Balneário Meia Ponte, Goiânia - GO',
    instagram: '@eduardobarbeariagyn',
    openHour: '09:00',
    closeHour: '20:00',
    slotIntervalMinutes: 30,
    backgroundImage: '/themes/eduardo-barbearia-bg.jpg',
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
};
