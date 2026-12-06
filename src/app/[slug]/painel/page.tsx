'use client';

import { Suspense, useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import { SignInButton, useAuth } from '@clerk/nextjs';
import {
  Bell,
  BellRing,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Landmark,
  Lock,
  Palette,
  Plus,
  Save,
  Scissors,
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

interface TenantData {
  organization: {
    id: string;
    name: string;
    slug: string;
    segment: string;
    plan_tier: string;
    subscription_status: string;
    open_hour: string;
    close_hour: string;
    slot_interval_minutes: number;
    notification_email?: string | null;
    whatsapp_phone?: string | null;
    deposit_percent?: number;
  };
  payoutAccount: {
    bank_code: string;
    bank_name: string;
    pix_key_type: PixKeyType;
    pix_key: string;
    account_holder: string;
    document: string;
    accepted_methods: PaymentMethodId[];
    mercadopago_access_token?: string | null;
  } | null;
  professionals: Array<{ id: string; name: string; role: string | null }>;
  services: Array<{
    id: string;
    name: string;
    duration_minutes: number;
    price_cents: number;
  }>;
  appointments: Array<{
    id: string;
    client_name: string;
    client_phone: string;
    scheduled_at: string;
    amount_cents: number;
    payment_method: string;
    payment_status: string;
    status: string;
    total_amount_cents?: number | null;
    service_id: string | null;
    professional_id: string | null;
  }>;
}

function TenantPainelContent() {
  const { isLoaded, isSignedIn } = useAuth();
  const params = useParams<{ slug: string }>();
  const searchParams = useSearchParams();
  const slug = params.slug;
  const sessionId = searchParams.get('session_id');
  const checkoutSuccess = searchParams.get('checkout') === 'success';

  const [data, setData] = useState<TenantData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'agenda' | 'profissionais' | 'servicos' | 'banco'>('agenda');
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [profName, setProfName] = useState('');
  const [profRole, setProfRole] = useState('');
  const [servName, setServName] = useState('');
  const [servDuration, setServDuration] = useState('45');
  const [servPrice, setServPrice] = useState('75');
  const [openHour, setOpenHour] = useState('09:00');
  const [closeHour, setCloseHour] = useState('19:00');
  const [slotInterval, setSlotInterval] = useState('45');
  const [notificationEmail, setNotificationEmail] = useState('');
  const [whatsappPhone, setWhatsappPhone] = useState('');
  const [depositPercent, setDepositPercent] = useState<'100' | '50'>('100');
  const [notifEnabled, setNotifEnabled] = useState(
    () => typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted'
  );
  const knownApptIdsRef = useRef<Set<string> | null>(null);

  const [bankCode, setBankCode] = useState('077');
  const [pixKeyType, setPixKeyType] = useState<PixKeyType>('cnpj');
  const [pixKey, setPixKey] = useState('');
  const [accountHolder, setAccountHolder] = useState('');
  const [document, setDocument] = useState('');
  const [acceptedMethods, setAcceptedMethods] = useState<PaymentMethodId[]>(['pix', 'cartao_credito']);
  const [mpToken, setMpToken] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const playNotificationChime = () => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      osc.frequency.setValueAtTime(1174.66, ctx.currentTime + 0.12);
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.4);
    } catch {
      // Ignore audio restrictions
    }
  };

  const applyTenantData = useCallback((json: TenantData, syncForm = true) => {
    const incomingIds = new Set(json.appointments.map((a) => a.id));
    if (knownApptIdsRef.current === null) {
      knownApptIdsRef.current = incomingIds;
    } else {
      const newOnes = json.appointments.filter((a) => !knownApptIdsRef.current?.has(a.id));
      if (newOnes.length > 0) {
        knownApptIdsRef.current = incomingIds;
        const latest = newOnes[newOnes.length - 1];
        setFeedback(`Novo agendamento recebido de ${latest.client_name}! Confira abaixo.`);
        playNotificationChime();
        if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
          new Notification(`Novo agendamento · ${json.organization.name}`, {
            body: `${latest.client_name} (${latest.client_phone}) — R$ ${(latest.amount_cents / 100).toFixed(2).replace('.', ',')}`,
          });
        }
      } else {
        knownApptIdsRef.current = incomingIds;
      }
    }

    setData(json);
    if (!syncForm) return;
    setOpenHour(json.organization.open_hour ?? '09:00');
    setCloseHour(json.organization.close_hour ?? '19:00');
    setSlotInterval(String(json.organization.slot_interval_minutes ?? 45));
    setNotificationEmail(json.organization.notification_email ?? '');
    setWhatsappPhone(json.organization.whatsapp_phone ?? '');
    setDepositPercent(json.organization.deposit_percent === 50 ? '50' : '100');
    if (json.payoutAccount) {
      setBankCode(json.payoutAccount.bank_code);
      setPixKeyType(json.payoutAccount.pix_key_type);
      setPixKey(json.payoutAccount.pix_key);
      setAccountHolder(json.payoutAccount.account_holder);
      setDocument(json.payoutAccount.document);
      setAcceptedMethods(json.payoutAccount.accepted_methods);
    }
  }, []);

  const loadTenant = useCallback(
    async (syncForm = true) => {
      const res = await fetch(`/api/tenants/${slug}`);
      const json = await res.json();
      if (res.ok) applyTenantData(json, syncForm);
    },
    [slug, applyTenantData]
  );

  useEffect(() => {
    if (!isLoaded || !isSignedIn) {
      return;
    }

    let active = true;
    const url = sessionId
      ? `/api/tenants/${slug}?session_id=${encodeURIComponent(sessionId)}`
      : `/api/tenants/${slug}`;

    fetch(url)
      .then((res) => res.json().then((json) => ({ ok: res.ok, json })))
      .then(({ ok, json }) => {
        if (!active) return;
        if (!ok) {
          setError(json.error ?? 'Empresa não encontrada.');
          return;
        }
        applyTenantData(json);
      })
      .catch(() => {
        if (active) setError('Falha ao carregar painel.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isLoaded, isSignedIn, slug, sessionId, applyTenantData]);

  useEffect(() => {
    if (!isLoaded || !isSignedIn || !data) return;
    const interval = setInterval(() => {
      loadTenant(false);
    }, 10000);
    return () => clearInterval(interval);
  }, [isLoaded, isSignedIn, data, loadTenant]);

  const handleEnableNotifications = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setFeedback('Seu navegador não suporta notificações nativas, mas o painel atualiza automaticamente.');
      return;
    }
    const perm = await Notification.requestPermission();
    setNotifEnabled(perm === 'granted');
    if (perm === 'granted') {
      playNotificationChime();
      setFeedback('Notificações ativadas! Você receberá alertas quando entrar um novo agendamento.');
    } else {
      setFeedback('Permissão de notificação negada no navegador. Libere nas configurações do site.');
    }
  };

  const handleCopyPublicLink = () => {
    navigator.clipboard.writeText(`${window.location.origin}/${slug}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const showSavedFeedback = (message: string) => {
    setFeedback(message);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAddProfessional = async (e: FormEvent) => {
    e.preventDefault();
    if (!profName.trim()) return;
    setSubmitting(true);
    setFeedback(null);
    const res = await fetch(`/api/tenants/${slug}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'add_professional', name: profName, role: profRole }),
    });
    setSubmitting(false);
    if (res.ok) {
      setProfName('');
      setProfRole('');
      showSavedFeedback('Profissional cadastrado com sucesso!');
      await loadTenant();
    }
  };

  const handleAddService = async (e: FormEvent) => {
    e.preventDefault();
    if (!servName.trim()) return;
    setSubmitting(true);
    setFeedback(null);
    const res = await fetch(`/api/tenants/${slug}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'add_service',
        name: servName,
        durationMinutes: Number(servDuration),
        priceReais: Number(servPrice),
      }),
    });
    setSubmitting(false);
    if (res.ok) {
      setServName('');
      showSavedFeedback('Serviço cadastrado com sucesso!');
      await loadTenant();
    }
  };

  const handleSaveHours = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    const res = await fetch(`/api/tenants/${slug}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'update_business_hours',
        openHour,
        closeHour,
        slotIntervalMinutes: Number(slotInterval),
        notificationEmail,
        whatsappPhone,
        depositPercent: Number(depositPercent),
      }),
    });
    setSubmitting(false);
    if (res.ok) {
      showSavedFeedback('Horários de funcionamento atualizados com sucesso!');
      await loadTenant();
    }
  };

  const handleSaveBank = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    const res = await fetch(`/api/tenants/${slug}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'save_payout_account',
        bankCode,
        pixKeyType,
        pixKey,
        accountHolder,
        document,
        acceptedMethods,
        mercadopagoAccessToken: mpToken,
      }),
    });
    setSubmitting(false);
    if (res.ok) {
      setMpToken('');
      showSavedFeedback('Banco e meios de pagamento salvos com sucesso!');
      await loadTenant();
    }
  };

  const handleUpdateAppointment = async (
    appointmentId: string,
    status: string,
    paymentStatus?: string
  ) => {
    const res = await fetch(`/api/tenants/${slug}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'update_appointment_status',
        appointmentId,
        status,
        paymentStatus,
      }),
    });
    if (res.ok) {
      showSavedFeedback(
        paymentStatus === 'paid'
          ? 'Pagamento confirmado e horário liberado!'
          : 'Status do agendamento atualizado!'
      );
      await loadTenant();
    }
  };

  const handleDeleteItem = async (
    action: 'delete_appointment' | 'delete_professional' | 'delete_service',
    idField: 'appointmentId' | 'professionalId' | 'serviceId',
    id: string,
    label: string
  ) => {
    if (!window.confirm(`Deseja excluir ${label}? Esta ação não pode ser desfeita.`)) return;
    const res = await fetch(`/api/tenants/${slug}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, [idField]: id }),
    });
    if (res.ok) {
      showSavedFeedback(`${label} excluído com sucesso!`);
      await loadTenant(false);
    }
  };

  const toggleMethod = (id: PaymentMethodId) => {
    setAcceptedMethods((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <>
      <Topbar />
      <main className="section" style={{ borderTop: 'none', paddingTop: 36 }}>
        <div className="container">
          {checkoutSuccess && (
            <div className="status-banner" style={{ marginBottom: 20 }}>
              <strong>Assinatura confirmada no Stripe!</strong> Sua empresa já está ativa. Cadastre
              abaixo seus profissionais, horários, serviços e o banco onde vai receber dos clientes.
            </div>
          )}

          {!isLoaded ? (
            <div className="card">Verificando autenticação...</div>
          ) : !isSignedIn ? (
            <div className="card card--highlight" style={{ maxWidth: 520, margin: '0 auto', textAlign: 'center', padding: 36 }}>
              <Lock size={38} color="#34d399" style={{ margin: '0 auto 14px' }} />
              <h1 style={{ fontSize: '1.5rem', marginBottom: 10 }}>Acesso Restrito</h1>
              <p style={{ color: 'var(--text-muted)', marginBottom: 20 }}>
                Faça login com a conta proprietária de <strong>/{slug}</strong> para acessar o
                painel de gestão.
              </p>
              <SignInButton mode="modal">
                <button type="button" className="btn btn-primary">
                  Entrar na Minha Conta
                </button>
              </SignInButton>
            </div>
          ) : loading ? (
            <div className="card">Carregando painel da empresa...</div>
          ) : error || !data ? (
            <div className="card">
              <h1 style={{ fontSize: '1.4rem', marginBottom: 10 }}>Empresa não encontrada</h1>
              <p style={{ color: 'var(--text-muted)', marginBottom: 18 }}>{error}</p>
              <Link href="/#planos" className="btn btn-primary">
                Escolher Plano e Criar Site
              </Link>
            </div>
          ) : (
            <>
              <div
                className="card card--highlight"
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 20,
                  marginBottom: 24,
                }}
              >
                <div>
                  <span className="pill" style={{ marginBottom: 8 }}>
                    Plano {data.organization.plan_tier.toUpperCase()} · {data.organization.segment}
                  </span>
                  <h1 style={{ fontSize: '1.85rem', fontWeight: 800 }}>
                    {data.organization.name}
                  </h1>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: 4 }}>
                    Seu site público: <strong>marcai-saas.vercel.app/{data.organization.slug}</strong>
                  </p>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                  <a
                    href={`https://wa.me/5562999831654?text=${encodeURIComponent(
                      `Olá! Gostaria de requisitar uma arte personalizada para o meu site no Marcaí.\n\n*Empresa:* ${data.organization.name}\n*Link:* marcai-saas.vercel.app/${data.organization.slug}\n*Plano:* ${data.organization.plan_tier.toUpperCase()}\n\n*Minha ideia para o site:*\n- Cores principais: (ex: cor branca, detalhes dourados)\n- Imagem de plano de fundo / Logo: (vou enviar aqui em seguida)\n- Estilo desejado: (ex: minimalista, elegante)\n- Observações extras: `
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-outline"
                  >
                    <Palette size={16} color="#34d399" />
                    Requisitar Arte do Site
                  </a>
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={handleEnableNotifications}
                  >
                    {notifEnabled ? <BellRing size={16} color="#34d399" /> : <Bell size={16} />}
                    {notifEnabled ? 'Notificações Ativas' : 'Ativar Notificações'}
                  </button>
                  <button type="button" className="btn btn-outline" onClick={handleCopyPublicLink}>
                    {copied ? <Check size={16} color="#34d399" /> : <Copy size={16} />}
                    {copied ? 'Link Copiado!' : 'Copiar Link Público'}
                  </button>
                  <Link href={`/${data.organization.slug}`} className="btn btn-primary">
                    <ExternalLink size={16} />
                    Abrir Site Público
                  </Link>
                </div>
              </div>

              {feedback && (
                <div className="status-banner" style={{ marginBottom: 20 }}>
                  {feedback}
                </div>
              )}

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 24 }}>
                <button
                  type="button"
                  className={`btn ${activeTab === 'agenda' ? 'btn-primary' : 'btn-outline'}`}
                  onClick={() => setActiveTab('agenda')}
                >
                  <Calendar size={16} />
                  Agendamentos ({data.appointments.length})
                </button>
                <button
                  type="button"
                  className={`btn ${activeTab === 'profissionais' ? 'btn-primary' : 'btn-outline'}`}
                  onClick={() => setActiveTab('profissionais')}
                >
                  <Users size={16} />
                  Profissionais ({data.professionals.length})
                </button>
                <button
                  type="button"
                  className={`btn ${activeTab === 'servicos' ? 'btn-primary' : 'btn-outline'}`}
                  onClick={() => setActiveTab('servicos')}
                >
                  <Scissors size={16} />
                  Serviços &amp; Horários ({data.services.length})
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
                  {data.appointments.length === 0 ? (
                    <p style={{ color: 'var(--text-muted)' }}>
                      Nenhum agendamento ainda. Cadastre profissionais, serviços e seu banco, e
                      envie o link <code>/{data.organization.slug}</code> para seus clientes.
                    </p>
                  ) : (
                    <div style={{ display: 'grid', gap: 12 }}>
                      {data.appointments.map((appt) => {
                        const serv = data.services.find((s) => s.id === appt.service_id);
                        const prof = data.professionals.find((p) => p.id === appt.professional_id);
                        return (
                          <div
                            key={appt.id}
                            className="bank-chip"
                            style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}
                          >
                            <div>
                              <div style={{ fontWeight: 700 }}>
                                {appt.client_name} · {appt.client_phone}
                              </div>
                              <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                                {new Date(appt.scheduled_at).toLocaleString('pt-BR')} ·{' '}
                                {serv?.name ?? 'Atendimento'} com {prof?.name ?? 'Equipe'} ·{' '}
                                {appt.total_amount_cents && appt.total_amount_cents > appt.amount_cents ? (
                                  <>
                                    Sinal R$ {(appt.amount_cents / 100).toFixed(2)} de R${' '}
                                    {(appt.total_amount_cents / 100).toFixed(2)} (falta R${' '}
                                    {((appt.total_amount_cents - appt.amount_cents) / 100).toFixed(2)}{' '}
                                    no local)
                                  </>
                                ) : (
                                  <>R$ {(appt.amount_cents / 100).toFixed(2)}</>
                                )}{' '}
                                ({appt.payment_method.toUpperCase()})
                              </div>
                            </div>
                            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                              <span className="pill" style={{ marginBottom: 0 }}>
                                {appt.status === 'cancelled'
                                  ? appt.payment_status === 'unpaid'
                                    ? 'Não Pago · Cancelado'
                                    : 'Cancelado'
                                  : appt.payment_status === 'paid'
                                    ? appt.status === 'completed'
                                      ? 'Pago · Concluído'
                                      : 'Pago · Confirmado'
                                    : 'Aguardando confirmação do Pix'}
                              </span>
                              {appt.payment_status !== 'paid' && appt.status !== 'cancelled' && (
                                <button
                                  type="button"
                                  className="btn btn-primary"
                                  style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                                  onClick={() =>
                                    handleUpdateAppointment(appt.id, 'confirmed', 'paid')
                                  }
                                >
                                  Confirmar Pix Recebido
                                </button>
                              )}
                              {appt.status !== 'cancelled' && (
                                <button
                                  type="button"
                                  className="btn btn-outline"
                                  style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                                  onClick={() =>
                                    handleUpdateAppointment(appt.id, 'cancelled', 'unpaid')
                                  }
                                >
                                  Não Pago
                                </button>
                              )}
                              {appt.payment_status === 'paid' && appt.status !== 'completed' && appt.status !== 'cancelled' && (
                                <button
                                  type="button"
                                  className="btn btn-outline"
                                  style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                                  onClick={() => handleUpdateAppointment(appt.id, 'completed')}
                                >
                                  Concluir
                                </button>
                              )}
                              <button
                                type="button"
                                className="btn btn-outline"
                                title="Excluir agendamento"
                                style={{ padding: '6px 10px', color: '#fca5a5' }}
                                onClick={() =>
                                  handleDeleteItem(
                                    'delete_appointment',
                                    'appointmentId',
                                    appt.id,
                                    `o agendamento de ${appt.client_name}`
                                  )
                                }
                              >
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              )}

              {activeTab === 'profissionais' && (
                <section className="grid-2">
                  <form onSubmit={handleAddProfessional} className="card" style={{ display: 'grid', gap: 16 }}>
                    <h2 style={{ fontSize: '1.2rem' }}>Cadastrar Profissional</h2>
                    <div className="field">
                      <label htmlFor="prof-name">Nome completo</label>
                      <input
                        id="prof-name"
                        className="input"
                        placeholder="Ex: Isabelle Cristina"
                        value={profName}
                        onChange={(e) => setProfName(e.target.value)}
                        required
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="prof-role">Especialidade</label>
                      <input
                        id="prof-role"
                        className="input"
                        placeholder="Ex: Nail Designer / Barbeiro"
                        value={profRole}
                        onChange={(e) => setProfRole(e.target.value)}
                      />
                    </div>
                    <button type="submit" className="btn btn-primary" disabled={submitting}>
                      <Plus size={16} />
                      Adicionar Profissional
                    </button>
                  </form>

                  <div className="card">
                    <h2 style={{ fontSize: '1.2rem', marginBottom: 14 }}>Equipe Cadastrada</h2>
                    {data.professionals.length === 0 ? (
                      <p style={{ color: 'var(--text-muted)' }}>Nenhum profissional cadastrado.</p>
                    ) : (
                      <div style={{ display: 'grid', gap: 10 }}>
                        {data.professionals.map((prof) => (
                          <div
                            key={prof.id}
                            className="bank-chip"
                            style={{ justifyContent: 'space-between' }}
                          >
                            <div>
                              <div style={{ fontWeight: 700 }}>{prof.name}</div>
                              <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                                {prof.role ?? 'Especialista'}
                              </div>
                            </div>
                            <button
                              type="button"
                              className="btn btn-outline"
                              title="Excluir profissional"
                              style={{ padding: '6px 10px', color: '#fca5a5' }}
                              onClick={() =>
                                handleDeleteItem(
                                  'delete_professional',
                                  'professionalId',
                                  prof.id,
                                  `o profissional ${prof.name}`
                                )
                              }
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </section>
              )}

              {activeTab === 'servicos' && (
                <div style={{ display: 'grid', gap: 24 }}>
                  <section className="grid-2">
                    <form onSubmit={handleAddService} className="card" style={{ display: 'grid', gap: 16 }}>
                      <h2 style={{ fontSize: '1.2rem' }}>Cadastrar Serviço</h2>
                      <div className="field">
                        <label htmlFor="serv-name">Nome do Serviço</label>
                        <input
                          id="serv-name"
                          className="input"
                          placeholder="Ex: Alongamento em Gel / Corte + Barba"
                          value={servName}
                          onChange={(e) => setServName(e.target.value)}
                          required
                        />
                      </div>
                      <div className="grid-2">
                        <div className="field">
                          <label htmlFor="serv-duration">Duração (min)</label>
                          <input
                            id="serv-duration"
                            type="number"
                            className="input"
                            value={servDuration}
                            onChange={(e) => setServDuration(e.target.value)}
                            required
                          />
                        </div>
                        <div className="field">
                          <label htmlFor="serv-price">Valor (R$)</label>
                          <input
                            id="serv-price"
                            type="number"
                            step="0.01"
                            className="input"
                            value={servPrice}
                            onChange={(e) => setServPrice(e.target.value)}
                            required
                          />
                        </div>
                      </div>
                      <button type="submit" className="btn btn-primary" disabled={submitting}>
                        <Plus size={16} />
                        Adicionar Serviço
                      </button>
                    </form>

                    <div className="card">
                      <h2 style={{ fontSize: '1.2rem', marginBottom: 14 }}>Serviços Ativos</h2>
                      {data.services.length === 0 ? (
                        <p style={{ color: 'var(--text-muted)' }}>Nenhum serviço cadastrado.</p>
                      ) : (
                        <div style={{ display: 'grid', gap: 10 }}>
                          {data.services.map((serv) => (
                            <div key={serv.id} className="bank-chip" style={{ justifyContent: 'space-between' }}>
                              <div>
                                <div style={{ fontWeight: 700 }}>{serv.name}</div>
                                <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                                  {serv.duration_minutes} min
                                </div>
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                <strong style={{ color: 'var(--emerald-soft)' }}>
                                  R$ {(serv.price_cents / 100).toFixed(2)}
                                </strong>
                                <button
                                  type="button"
                                  className="btn btn-outline"
                                  title="Excluir serviço"
                                  style={{ padding: '6px 10px', color: '#fca5a5' }}
                                  onClick={() =>
                                    handleDeleteItem(
                                      'delete_service',
                                      'serviceId',
                                      serv.id,
                                      `o serviço ${serv.name}`
                                    )
                                  }
                                >
                                  <Trash2 size={15} />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </section>

                  <form onSubmit={handleSaveHours} className="card" style={{ display: 'grid', gap: 16 }}>
                    <h2 style={{ fontSize: '1.2rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Clock size={18} color="#34d399" />
                      Horários de Atendimento
                    </h2>
                    <div className="grid-3">
                      <div className="field">
                        <label htmlFor="open-hour">Abertura</label>
                        <input
                          id="open-hour"
                          type="time"
                          className="input"
                          value={openHour}
                          onChange={(e) => setOpenHour(e.target.value)}
                        />
                      </div>
                      <div className="field">
                        <label htmlFor="close-hour">Fechamento</label>
                        <input
                          id="close-hour"
                          type="time"
                          className="input"
                          value={closeHour}
                          onChange={(e) => setCloseHour(e.target.value)}
                        />
                      </div>
                      <div className="field">
                        <label htmlFor="slot-int">Intervalo dos horários (min)</label>
                        <select
                          id="slot-int"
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
                    <div className="field">
                      <label htmlFor="deposit-percent">Regra de Cobrança no Agendamento</label>
                      <select
                        id="deposit-percent"
                        className="select"
                        value={depositPercent}
                        onChange={(e) => setDepositPercent(e.target.value === '50' ? '50' : '100')}
                      >
                        <option value="100">100% no site (valor integral antecipado)</option>
                        <option value="50">
                          50% de sinal no site + 50% pessoalmente no atendimento
                        </option>
                      </select>
                    </div>
                    <div className="field">
                      <label htmlFor="whatsapp-phone">
                        WhatsApp da Empresa (para clientes enviarem comprovante do Pix)
                      </label>
                      <input
                        id="whatsapp-phone"
                        type="tel"
                        className="input"
                        placeholder="Ex: (62) 99999-9999"
                        value={whatsappPhone}
                        onChange={(e) => setWhatsappPhone(e.target.value)}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="notif-email">
                        E-mail para receber avisos de novos agendamentos (opcional)
                      </label>
                      <input
                        id="notif-email"
                        type="email"
                        className="input"
                        placeholder="Deixe em branco para usar o e-mail da sua conta"
                        value={notificationEmail}
                        onChange={(e) => setNotificationEmail(e.target.value)}
                      />
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                      <button type="submit" className="btn btn-primary" disabled={submitting}>
                        <Save size={16} />
                        Salvar Horários
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {activeTab === 'banco' && (
                <form onSubmit={handleSaveBank} className="card" style={{ display: 'grid', gap: 20 }}>
                  <h2 style={{ fontSize: '1.2rem' }}>Banco para Receber dos Clientes</h2>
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
                      <label htmlFor="b-pix-type">Tipo de Chave Pix</label>
                      <select
                        id="b-pix-type"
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
                      <label htmlFor="b-pix-key">Chave Pix</label>
                      <input
                        id="b-pix-key"
                        className="input"
                        value={pixKey}
                        onChange={(e) => setPixKey(e.target.value)}
                        required
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="b-holder">Titular</label>
                      <input
                        id="b-holder"
                        className="input"
                        value={accountHolder}
                        onChange={(e) => setAccountHolder(e.target.value)}
                        required
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="b-doc">CPF ou CNPJ</label>
                      <input
                        id="b-doc"
                        className="input"
                        value={document}
                        onChange={(e) => setDocument(e.target.value)}
                        required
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
                      padding: 18,
                      borderRadius: 12,
                      border: '1px solid var(--border)',
                      background: 'rgba(16, 185, 129, 0.04)',
                      display: 'grid',
                      gap: 12,
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 10,
                        flexWrap: 'wrap',
                      }}
                    >
                      <h3 style={{ fontSize: '1.02rem' }}>
                        Baixa 100% Automática via Mercado Pago (Opcional)
                      </h3>
                      {data.payoutAccount?.mercadopago_access_token && (
                        <span className="pill" style={{ marginBottom: 0 }}>
                          <CheckCircle2 size={14} color="#34d399" />
                          Conectado (Baixa Automática Ativa)
                        </span>
                      )}
                    </div>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.86rem' }}>
                      Para confirmar agendamentos via Pix sozinho em segundos (sem precisar conferir
                      no app do banco): acesse{' '}
                      <strong>mercadopago.com.br/developers/panel/app</strong>, crie/abra sua
                      aplicação, vá em <strong>Credenciais de produção</strong> e cole o{' '}
                      <strong>Access Token</strong> abaixo.
                    </p>
                    <div className="field">
                      <label htmlFor="b-mp-token">
                        Access Token de Produção do Mercado Pago{' '}
                        {data.payoutAccount?.mercadopago_access_token
                          ? '(já configurado — preencha apenas para substituir)'
                          : '(opcional)'}
                      </label>
                      <input
                        id="b-mp-token"
                        type="password"
                        className="input"
                        placeholder={
                          data.payoutAccount?.mercadopago_access_token
                            ? 'APP_USR-... (salvo com segurança)'
                            : 'APP_USR-...'
                        }
                        value={mpToken}
                        onChange={(e) => setMpToken(e.target.value)}
                      />
                    </div>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                    <button type="submit" className="btn btn-primary" disabled={submitting}>
                      <Save size={16} />
                      Salvar Banco &amp; Pagamentos
                    </button>
                  </div>
                </form>
              )}
            </>
          )}
        </div>
      </main>
    </>
  );
}

export default function TenantPainelPage() {
  return (
    <Suspense fallback={<div className="container section">Carregando painel...</div>}>
      <TenantPainelContent />
    </Suspense>
  );
}
