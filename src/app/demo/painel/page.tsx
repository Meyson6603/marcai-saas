'use client';

import { Suspense, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  BellRing,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  Landmark,
  Palette,
  Plus,
  Save,
  Scissors,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react';
import { Topbar } from '@/components/Topbar';
import {
  BRAZILIAN_BANKS,
  BRAZILIAN_PAYMENT_METHODS,
  PIX_KEY_TYPES,
  type PaymentMethodId,
  type PixKeyType,
} from '@/lib/brazilian-banks';
import { getDemoTenant } from '@/lib/demo-tenants';

interface DemoAppointment {
  id: string;
  clientName: string;
  clientPhone: string;
  serviceName: string;
  profName: string;
  dateTimeLabel: string;
  amountCents: number;
  totalAmountCents: number;
  paymentMethod: string;
  paymentStatus: 'pending' | 'paid' | 'unpaid';
  status: 'pending_payment' | 'confirmed' | 'completed' | 'cancelled';
}

function DemoPainelContent() {
  const searchParams = useSearchParams();
  const nichoParam = searchParams.get('nicho') || 'barbearia';
  const nomeParam = searchParams.get('nome');
  const demo = getDemoTenant(nichoParam, nomeParam) ?? getDemoTenant('barbearia')!;

  const [activeTab, setActiveTab] = useState<'agenda' | 'profissionais' | 'servicos' | 'banco'>(
    'agenda'
  );
  const [feedback, setFeedback] = useState<string | null>(null);

  const [professionals, setProfessionals] = useState(demo.professionals);
  const [services, setServices] = useState(demo.services);
  const [appointments, setAppointments] = useState<DemoAppointment[]>([
    {
      id: 'appt-1',
      clientName: 'Lucas Martins',
      clientPhone: '(62) 99912-3456',
      serviceName: demo.services[0]?.name ?? 'Atendimento Principal',
      profName: demo.professionals[0]?.name ?? 'Profissional 1',
      dateTimeLabel: 'Hoje · 15:00',
      amountCents: Math.round((demo.services[0]?.priceCents ?? 4500) * 0.5),
      totalAmountCents: demo.services[0]?.priceCents ?? 4500,
      paymentMethod: 'PIX',
      paymentStatus: 'pending',
      status: 'pending_payment',
    },
    {
      id: 'appt-2',
      clientName: 'Mariana Oliveira',
      clientPhone: '(62) 99844-1122',
      serviceName: demo.services[1]?.name ?? 'Serviço Especial',
      profName: demo.professionals[1]?.name ?? demo.professionals[0]?.name ?? 'Equipe',
      dateTimeLabel: 'Hoje · 16:30',
      amountCents: demo.services[1]?.priceCents ?? 3500,
      totalAmountCents: demo.services[1]?.priceCents ?? 3500,
      paymentMethod: 'PIX',
      paymentStatus: 'paid',
      status: 'confirmed',
    },
  ]);

  const [profName, setProfName] = useState('');
  const [profRole, setProfRole] = useState('');
  const [servName, setServName] = useState('');
  const [servDuration, setServDuration] = useState('45');
  const [servPrice, setServPrice] = useState('50');
  const [openHour, setOpenHour] = useState(demo.openHour);
  const [closeHour, setCloseHour] = useState(demo.closeHour);
  const [slotInterval, setSlotInterval] = useState(String(demo.slotIntervalMinutes));
  const [depositPercent, setDepositPercent] = useState<'50' | '100'>('50');
  const [whatsappPhone, setWhatsappPhone] = useState('(62) 99999-9999');

  const [bankCode, setBankCode] = useState('077');
  const [pixKeyType, setPixKeyType] = useState<PixKeyType>('telefone');
  const [pixKey, setPixKey] = useState('(62) 99999-9999');
  const [acceptedMethods, setAcceptedMethods] = useState<PaymentMethodId[]>([
    'pix',
    'cartao_credito',
  ]);

  const showToast = (msg: string) => {
    setFeedback(msg);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAddProf = (e: FormEvent) => {
    e.preventDefault();
    if (!profName.trim()) return;
    setProfessionals((prev) => [
      ...prev,
      {
        id: `demo-prof-${Date.now()}`,
        name: profName.trim(),
        role: profRole.trim() || 'Especialista',
      },
    ]);
    setProfName('');
    setProfRole('');
    showToast('Profissional adicionado na simulação!');
  };

  const handleAddService = (e: FormEvent) => {
    e.preventDefault();
    if (!servName.trim() || Number(servPrice) <= 0) return;
    setServices((prev) => [
      ...prev,
      {
        id: `demo-srv-${Date.now()}`,
        name: servName.trim(),
        durationMinutes: Number(servDuration) || 45,
        priceCents: Math.round(Number(servPrice) * 100),
      },
    ]);
    setServName('');
    showToast('Serviço adicionado na simulação!');
  };

  const handleSaveSettings = (e: FormEvent) => {
    e.preventDefault();
    showToast('Horários, cobrança (50%/100%) e WhatsApp atualizados na simulação!');
  };

  const handleSaveBank = (e: FormEvent) => {
    e.preventDefault();
    const bankName = BRAZILIAN_BANKS.find((b) => b.code === bankCode)?.shortName ?? 'Banco';
    showToast(`Recebimento via ${bankName} salvo na simulação!`);
  };

  const toggleMethod = (id: PaymentMethodId) => {
    setAcceptedMethods((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const clientDemoHref = `/demo/${encodeURIComponent(demo.slug)}${
    nomeParam ? `?nome=${encodeURIComponent(nomeParam)}` : ''
  }`;

  return (
    <>
      <Topbar />
      <main className="section" style={{ borderTop: 'none', paddingTop: 28 }}>
        <div className="container" style={{ display: 'grid', gap: 20 }}>
          <div
            className="card"
            style={{
              padding: '14px 18px',
              borderColor: 'var(--border-accent)',
              background: 'rgba(16, 185, 129, 0.08)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 12,
            }}
          >
            <div style={{ fontSize: '0.88rem' }}>
              <strong style={{ color: '#34d399' }}>Painel Administrativo (Modo Demonstração):</strong>{' '}
              teste todas as funções como se fosse o dono da empresa.
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <Link
                href={clientDemoHref}
                className="btn btn-outline"
                style={{ padding: '8px 14px', fontSize: '0.84rem' }}
              >
                <ExternalLink size={15} />
                Ver Site do Cliente
              </Link>
              <Link
                href="/#planos"
                className="btn btn-primary"
                style={{ padding: '8px 14px', fontSize: '0.84rem' }}
              >
                <Sparkles size={15} />
                Assinar e Criar Meu Site
              </Link>
            </div>
          </div>

          <div
            className="card card--highlight"
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 18,
            }}
          >
            <div>
              <span className="pill" style={{ marginBottom: 8 }}>
                Plano PRO · {demo.nicheLabel}
              </span>
              <h1 style={{ fontSize: '1.85rem', fontWeight: 800 }}>{demo.name}</h1>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: 4 }}>
                Link público do seu negócio: <strong>marcai-saas.vercel.app/{demo.slug}</strong>
              </p>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() =>
                  showToast('Alertas sonoros e notificações em tempo real ativos no painel oficial!')
                }
              >
                <BellRing size={16} color="#34d399" />
                Notificações Ativas
              </button>
              <a
                href={`https://wa.me/5562999831654?text=${encodeURIComponent(
                  `Olá! Testei o Painel Demo do Marcaí (${demo.name}) e quero personalizar e ativar meu site!`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-outline"
              >
                <Palette size={16} color="#34d399" />
                Requisitar Arte do Site
              </a>
            </div>
          </div>

          {feedback && <div className="status-banner">{feedback}</div>}

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <button
              type="button"
              className={`btn ${activeTab === 'agenda' ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setActiveTab('agenda')}
            >
              <Calendar size={16} />
              Agendamentos ({appointments.length})
            </button>
            <button
              type="button"
              className={`btn ${activeTab === 'profissionais' ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setActiveTab('profissionais')}
            >
              <Users size={16} />
              Profissionais ({professionals.length})
            </button>
            <button
              type="button"
              className={`btn ${activeTab === 'servicos' ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setActiveTab('servicos')}
            >
              <Scissors size={16} />
              Serviços &amp; Horários ({services.length})
            </button>
            <button
              type="button"
              className={`btn ${activeTab === 'banco' ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setActiveTab('banco')}
            >
              <Landmark size={16} />
              Banco &amp; Recebimentos
            </button>
          </div>

          {activeTab === 'agenda' && (
            <section className="card">
              <h2 style={{ fontSize: '1.25rem', marginBottom: 16 }}>Agendamentos dos Clientes</h2>
              {appointments.length === 0 ? (
                <p style={{ color: 'var(--text-muted)' }}>Nenhum agendamento na simulação.</p>
              ) : (
                <div style={{ display: 'grid', gap: 12 }}>
                  {appointments.map((appt) => (
                    <div
                      key={appt.id}
                      className="bank-chip"
                      style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}
                    >
                      <div>
                        <div style={{ fontWeight: 700 }}>
                          {appt.clientName} · {appt.clientPhone}
                        </div>
                        <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                          {appt.dateTimeLabel} · {appt.serviceName} com {appt.profName} ·{' '}
                          {appt.totalAmountCents > appt.amountCents ? (
                            <>
                              Sinal R$ {(appt.amountCents / 100).toFixed(2)} de R${' '}
                              {(appt.totalAmountCents / 100).toFixed(2)} (falta R${' '}
                              {((appt.totalAmountCents - appt.amountCents) / 100).toFixed(2)} no
                              local)
                            </>
                          ) : (
                            <>R$ {(appt.amountCents / 100).toFixed(2)}</>
                          )}{' '}
                          ({appt.paymentMethod})
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                        <span className="pill" style={{ marginBottom: 0 }}>
                          {appt.status === 'cancelled'
                            ? 'Não Pago · Cancelado'
                            : appt.paymentStatus === 'paid'
                              ? appt.status === 'completed'
                                ? 'Pago · Concluído'
                                : 'Pago · Confirmado'
                              : 'Aguardando confirmação do Pix'}
                        </span>
                        {appt.paymentStatus !== 'paid' && appt.status !== 'cancelled' && (
                          <button
                            type="button"
                            className="btn btn-primary"
                            style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                            onClick={() => {
                              setAppointments((prev) =>
                                prev.map((a) =>
                                  a.id === appt.id
                                    ? { ...a, paymentStatus: 'paid', status: 'confirmed' }
                                    : a
                                )
                              );
                              showToast(`Pix de ${appt.clientName} confirmado!`);
                            }}
                          >
                            Confirmar Pix Recebido
                          </button>
                        )}
                        {appt.status !== 'cancelled' && (
                          <button
                            type="button"
                            className="btn btn-outline"
                            style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                            onClick={() => {
                              setAppointments((prev) =>
                                prev.map((a) =>
                                  a.id === appt.id
                                    ? { ...a, paymentStatus: 'unpaid', status: 'cancelled' }
                                    : a
                                )
                              );
                              showToast(`Agendamento de ${appt.clientName} marcado como Não Pago.`);
                            }}
                          >
                            Não Pago
                          </button>
                        )}
                        {appt.paymentStatus === 'paid' &&
                          appt.status !== 'completed' &&
                          appt.status !== 'cancelled' && (
                            <button
                              type="button"
                              className="btn btn-outline"
                              style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                              onClick={() => {
                                setAppointments((prev) =>
                                  prev.map((a) =>
                                    a.id === appt.id ? { ...a, status: 'completed' } : a
                                  )
                                );
                                showToast(`Atendimento de ${appt.clientName} concluído!`);
                              }}
                            >
                              Concluir
                            </button>
                          )}
                        <button
                          type="button"
                          className="btn btn-outline"
                          title="Excluir agendamento"
                          style={{ padding: '6px 10px', color: '#fca5a5' }}
                          onClick={() => {
                            setAppointments((prev) => prev.filter((a) => a.id !== appt.id));
                            showToast(`Agendamento de ${appt.clientName} removido.`);
                          }}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {activeTab === 'profissionais' && (
            <section className="grid-2">
              <form onSubmit={handleAddProf} className="card" style={{ display: 'grid', gap: 16 }}>
                <h2 style={{ fontSize: '1.2rem' }}>Cadastrar Profissional</h2>
                <div className="field">
                  <label htmlFor="demo-prof-name">Nome completo</label>
                  <input
                    id="demo-prof-name"
                    className="input"
                    placeholder="Ex: Gabriel Santos"
                    value={profName}
                    onChange={(e) => setProfName(e.target.value)}
                    required
                  />
                </div>
                <div className="field">
                  <label htmlFor="demo-prof-role">Especialidade</label>
                  <input
                    id="demo-prof-role"
                    className="input"
                    placeholder="Ex: Barbeiro / Nail Designer"
                    value={profRole}
                    onChange={(e) => setProfRole(e.target.value)}
                  />
                </div>
                <button type="submit" className="btn btn-primary">
                  <Plus size={16} />
                  Adicionar Profissional
                </button>
              </form>

              <div className="card">
                <h2 style={{ fontSize: '1.2rem', marginBottom: 14 }}>Equipe Cadastrada</h2>
                <div style={{ display: 'grid', gap: 10 }}>
                  {professionals.map((prof) => (
                    <div
                      key={prof.id}
                      className="bank-chip"
                      style={{ justifyContent: 'space-between' }}
                    >
                      <div>
                        <div style={{ fontWeight: 700 }}>{prof.name}</div>
                        <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                          {prof.role}
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn btn-outline"
                        style={{ padding: '6px 10px', color: '#fca5a5' }}
                        onClick={() => {
                          setProfessionals((prev) => prev.filter((p) => p.id !== prof.id));
                          showToast(`${prof.name} removido da simulação.`);
                        }}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}

          {activeTab === 'servicos' && (
            <div style={{ display: 'grid', gap: 24 }}>
              <section className="grid-2">
                <form
                  onSubmit={handleAddService}
                  className="card"
                  style={{ display: 'grid', gap: 16 }}
                >
                  <h2 style={{ fontSize: '1.2rem' }}>Cadastrar Serviço</h2>
                  <div className="field">
                    <label htmlFor="demo-serv-name">Nome do Serviço</label>
                    <input
                      id="demo-serv-name"
                      className="input"
                      placeholder="Ex: Corte + Hidratação"
                      value={servName}
                      onChange={(e) => setServName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="grid-2">
                    <div className="field">
                      <label htmlFor="demo-serv-dur">Duração (min)</label>
                      <input
                        id="demo-serv-dur"
                        type="number"
                        className="input"
                        value={servDuration}
                        onChange={(e) => setServDuration(e.target.value)}
                        required
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="demo-serv-price">Valor (R$)</label>
                      <input
                        id="demo-serv-price"
                        type="number"
                        step="0.01"
                        className="input"
                        value={servPrice}
                        onChange={(e) => setServPrice(e.target.value)}
                        required
                      />
                    </div>
                  </div>
                  <button type="submit" className="btn btn-primary">
                    <Plus size={16} />
                    Adicionar Serviço
                  </button>
                </form>

                <div className="card">
                  <h2 style={{ fontSize: '1.2rem', marginBottom: 14 }}>Serviços Ativos</h2>
                  <div style={{ display: 'grid', gap: 10 }}>
                    {services.map((serv) => (
                      <div
                        key={serv.id}
                        className="bank-chip"
                        style={{ justifyContent: 'space-between' }}
                      >
                        <div>
                          <div style={{ fontWeight: 700 }}>{serv.name}</div>
                          <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                            {serv.durationMinutes} min
                          </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <strong style={{ color: 'var(--emerald-soft)' }}>
                            R$ {(serv.priceCents / 100).toFixed(2)}
                          </strong>
                          <button
                            type="button"
                            className="btn btn-outline"
                            style={{ padding: '6px 10px', color: '#fca5a5' }}
                            onClick={() => {
                              setServices((prev) => prev.filter((s) => s.id !== serv.id));
                              showToast(`${serv.name} removido da simulação.`);
                            }}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </section>

              <form onSubmit={handleSaveSettings} className="card" style={{ display: 'grid', gap: 16 }}>
                <h2 style={{ fontSize: '1.2rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Clock size={18} color="#34d399" />
                  Horários &amp; Regras de Cobrança
                </h2>
                <div className="grid-3">
                  <div className="field">
                    <label htmlFor="demo-open">Abertura</label>
                    <input
                      id="demo-open"
                      type="time"
                      className="input"
                      value={openHour}
                      onChange={(e) => setOpenHour(e.target.value)}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="demo-close">Fechamento</label>
                    <input
                      id="demo-close"
                      type="time"
                      className="input"
                      value={closeHour}
                      onChange={(e) => setCloseHour(e.target.value)}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="demo-interval">Intervalo (min)</label>
                    <select
                      id="demo-interval"
                      className="select"
                      value={slotInterval}
                      onChange={(e) => setSlotInterval(e.target.value)}
                    >
                      <option value="30">30 minutos</option>
                      <option value="45">45 minutos</option>
                      <option value="60">60 minutos</option>
                    </select>
                  </div>
                </div>
                <div className="grid-2">
                  <div className="field">
                    <label htmlFor="demo-deposit">Regra de Cobrança no Agendamento</label>
                    <select
                      id="demo-deposit"
                      className="select"
                      value={depositPercent}
                      onChange={(e) => setDepositPercent(e.target.value === '50' ? '50' : '100')}
                    >
                      <option value="50">50% de sinal no site + 50% presencialmente</option>
                      <option value="100">100% no site (valor integral antecipado)</option>
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="demo-wpp">WhatsApp para Comprovantes</label>
                    <input
                      id="demo-wpp"
                      className="input"
                      value={whatsappPhone}
                      onChange={(e) => setWhatsappPhone(e.target.value)}
                    />
                  </div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button type="submit" className="btn btn-primary">
                    <Save size={16} />
                    Salvar Configurações
                  </button>
                </div>
              </form>
            </div>
          )}

          {activeTab === 'banco' && (
            <form onSubmit={handleSaveBank} className="card" style={{ display: 'grid', gap: 20 }}>
              <h2 style={{ fontSize: '1.2rem' }}>Banco para Receber Direto dos Clientes</h2>
              <div className="bank-grid">
                {BRAZILIAN_BANKS.map((bank) => (
                  <button
                    key={bank.code}
                    type="button"
                    className={`bank-chip ${bank.code === bankCode ? 'bank-chip--active' : ''}`}
                    onClick={() => setBankCode(bank.code)}
                  >
                    <span className="bank-dot" style={{ background: bank.accent }} />
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>{bank.shortName}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>
                        Cód. {bank.code}
                      </div>
                    </div>
                  </button>
                ))}
              </div>

              <div className="grid-2">
                <div className="field">
                  <label htmlFor="demo-pix-type">Tipo de Chave Pix</label>
                  <select
                    id="demo-pix-type"
                    className="select"
                    value={pixKeyType}
                    onChange={(e) => setPixKeyType(e.target.value as PixKeyType)}
                  >
                    {PIX_KEY_TYPES.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="demo-pix-key">Chave Pix</label>
                  <input
                    id="demo-pix-key"
                    className="input"
                    value={pixKey}
                    onChange={(e) => setPixKey(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid-2">
                {BRAZILIAN_PAYMENT_METHODS.map((method) => {
                  const checked = acceptedMethods.includes(method.id);
                  return (
                    <button
                      key={method.id}
                      type="button"
                      onClick={() => toggleMethod(method.id)}
                      className={`bank-chip ${checked ? 'bank-chip--active' : ''}`}
                      style={{ justifyContent: 'space-between' }}
                    >
                      <span>{method.name}</span>
                      <CheckCircle2 size={18} color={checked ? '#34d399' : '#52525b'} />
                    </button>
                  );
                })}
              </div>

              <div
                style={{
                  padding: 16,
                  borderRadius: 12,
                  border: '1px solid var(--border-accent)',
                  background: 'rgba(16, 185, 129, 0.06)',
                  fontSize: '0.88rem',
                  color: 'var(--text-muted)',
                }}
              >
                <strong style={{ color: '#34d399' }}>Baixa Automática Opcional:</strong> no painel
                oficial você também pode conectar seu token do <strong>Mercado Pago</strong> para
                confirmar os agendamentos via Pix sozinho em segundos.
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button type="submit" className="btn btn-primary">
                  <Save size={16} />
                  Salvar Banco &amp; Pagamentos
                </button>
              </div>
            </form>
          )}
        </div>
      </main>
    </>
  );
}

export default function DemoPainelPage() {
  return (
    <Suspense fallback={<div className="container section">Carregando painel de demonstração...</div>}>
      <DemoPainelContent />
    </Suspense>
  );
}
