'use client';

import { Suspense, useEffect, useMemo, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  CalendarCheck2,
  Check,
  CheckCircle2,
  Copy,
  Landmark,
  MessageCircle,
  QrCode,
} from 'lucide-react';
import { Topbar } from '@/components/Topbar';
import { generatePixCopyPaste } from '@/lib/pix-brcode';
import QRCode from 'qrcode';

interface PublicTenant {
  organization: {
    id: string;
    name: string;
    slug: string;
    segment: string;
    open_hour: string;
    close_hour: string;
    slot_interval_minutes: number;
    whatsapp_phone?: string | null;
    deposit_percent?: number;
  };
  payoutAccount: {
    bank_name: string;
    pix_key_type: string;
    pix_key: string;
    accepted_methods: string[];
    has_mercadopago?: boolean;
  } | null;
  professionals: Array<{ id: string; name: string; role: string | null }>;
  services: Array<{ id: string; name: string; duration_minutes: number; price_cents: number }>;
  bookedSlots?: Array<{
    scheduled_at: string;
    professional_id: string | null;
    duration_minutes: number;
  }>;
}

function buildTimeSlots(openHour: string, closeHour: string, intervalMinutes: number): string[] {
  const [oh, om] = openHour.split(':').map(Number);
  const [ch, cm] = closeHour.split(':').map(Number);
  const start = (oh || 9) * 60 + (om || 0);
  const end = (ch || 19) * 60 + (cm || 0);
  const step = Math.max(15, intervalMinutes || 45);

  const slots: string[] = [];
  for (let mins = start; mins < end; mins += step) {
    const hh = Math.floor(mins / 60).toString().padStart(2, '0');
    const mm = (mins % 60).toString().padStart(2, '0');
    slots.push(`${hh}:${mm}`);
  }
  return slots.length > 0 ? slots : ['09:00', '10:00', '11:00', '14:00', '15:00', '16:00'];
}

function getLocalTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function PublicSlugBookingContent() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug;
  const todayIso = useMemo(() => getLocalTodayIso(), []);

  const [tenant, setTenant] = useState<PublicTenant | null>(null);
  const [loading, setLoading] = useState(true);
  const [serviceId, setServiceId] = useState('');
  const [professionalId, setProfessionalId] = useState('');
  const [date, setDate] = useState(() => getLocalTodayIso());
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [time, setTime] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('pix');
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [step, setStep] = useState<'form' | 'pix_payment' | 'confirmed'>('form');
  const [copiedPix, setCopiedPix] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [mpPix, setMpPix] = useState<{
    appointmentId: string;
    qrCode: string;
    qrCodeBase64: string;
  } | null>(null);
  const [autoConfirmed, setAutoConfirmed] = useState(false);
  const [checkingPayment, setCheckingPayment] = useState(false);
  const [bookedProfId, setBookedProfId] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/tenants/${slug}?mode=public`)
      .then((res) => res.json())
      .then((json) => {
        if (json.organization) {
          setTenant(json);
          if (json.services?.[0]) setServiceId(json.services[0].id);
          if (json.professionals?.[0]) setProfessionalId(json.professionals[0].id);
          if (json.payoutAccount?.accepted_methods?.[0]) {
            setPaymentMethod(json.payoutAccount.accepted_methods[0]);
          }
          const slots = buildTimeSlots(
            json.organization.open_hour ?? '09:00',
            json.organization.close_hour ?? '19:00',
            json.organization.slot_interval_minutes ?? 45
          );
          if (slots[0]) setTime(slots[0]);
        }
      })
      .finally(() => setLoading(false));
  }, [slug]);

  const selectedService = tenant?.services.find((s) => s.id === serviceId);
  const totalAmountCents = selectedService?.price_cents ?? 7500;
  const depositPercent = tenant?.organization.deposit_percent === 50 ? 50 : 100;
  const amountCents =
    depositPercent === 50 ? Math.round(totalAmountCents * 0.5) : totalAmountCents;
  const remainingAmountCents = totalAmountCents - amountCents;
  const selectedDurationMin =
    selectedService?.duration_minutes ?? tenant?.organization.slot_interval_minutes ?? 45;

  const timeSlots = useMemo(() => {
    const allSlots = tenant
      ? buildTimeSlots(
          tenant.organization.open_hour ?? '09:00',
          tenant.organization.close_hour ?? '19:00',
          tenant.organization.slot_interval_minutes ?? 45
        )
      : ['09:00', '10:00', '11:00', '14:00'];

    const booked = tenant?.bookedSlots ?? [];
    const profs = tenant?.professionals ?? [];

    return allSlots.filter((slot) => {
      const slotDate = new Date(`${date}T${slot}:00`);
      const candStart = slotDate.getTime();
      if (candStart <= nowMs) return false;
      const candEnd = candStart + selectedDurationMin * 60_000;

      const overlaps = (b: { scheduled_at: string; duration_minutes: number }) => {
        const bStart = new Date(b.scheduled_at).getTime();
        const bEnd = bStart + b.duration_minutes * 60_000;
        return candStart < bEnd && bStart < candEnd;
      };

      if (professionalId) {
        return !booked.some(
          (b) => (b.professional_id === professionalId || b.professional_id === null) && overlaps(b)
        );
      }

      if (profs.length > 0) {
        return profs.some(
          (p) =>
            !booked.some(
              (b) => (b.professional_id === p.id || b.professional_id === null) && overlaps(b)
            )
        );
      }

      return !booked.some((b) => overlaps(b));
    });
  }, [tenant, date, nowMs, professionalId, selectedDurationMin]);

  const effectiveTime = timeSlots.includes(time) ? time : (timeSlots[0] ?? '');

  const pixPayload = useMemo(() => {
    if (!tenant?.payoutAccount?.pix_key) return '';
    return generatePixCopyPaste({
      pixKey: tenant.payoutAccount.pix_key,
      pixKeyType: tenant.payoutAccount.pix_key_type,
      merchantName: tenant.organization.name,
      amountCents,
      txid: '***',
    });
  }, [tenant, amountCents]);

  const [staticQrDataUrl, setStaticQrDataUrl] = useState<string>('');

  useEffect(() => {
    if (!pixPayload) return;
    let active = true;
    QRCode.toDataURL(pixPayload, { width: 220, margin: 1 })
      .then((url) => {
        if (active) setStaticQrDataUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [pixPayload]);

  const finalizeBooking = async (goToAutoPix = false) => {
    if (!tenant || !effectiveTime) return;
    setSubmitting(true);
    setBookingError(null);
    const scheduledAt = new Date(`${date}T${effectiveTime}:00-03:00`).toISOString();
    const res = await fetch(`/api/tenants/${slug}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'create_appointment',
        serviceId: serviceId || null,
        professionalId: professionalId || null,
        clientName,
        clientPhone,
        scheduledAt,
        amountCents,
        paymentMethod,
      }),
    });
    const json = await res.json();
    setSubmitting(false);
    if (!res.ok) {
      setBookingError(json.error ?? 'Não foi possível registrar o agendamento.');
      return;
    }

    setBookedProfId(json.appointment?.professional_id ?? (professionalId || null));

    if (goToAutoPix && json.mercadopago?.qrCode && json.appointment?.id) {
      setMpPix({
        appointmentId: json.appointment.id,
        qrCode: json.mercadopago.qrCode,
        qrCodeBase64: json.mercadopago.qrCodeBase64 ?? '',
      });
      setAutoConfirmed(false);
      setStep('pix_payment');
      return;
    }

    setAutoConfirmed(false);
    setStep('confirmed');
  };

  const checkMpPaymentNow = async (appointmentId: string) => {
    setCheckingPayment(true);
    setBookingError(null);
    try {
      const res = await fetch(
        `/api/tenants/${slug}?mode=check_payment&appointmentId=${encodeURIComponent(appointmentId)}`
      );
      const json = await res.json();
      if (json.paid) {
        setAutoConfirmed(true);
        setStep('confirmed');
      } else {
        setBookingError(
          'Pagamento ainda não identificado pelo Mercado Pago. Aguarde alguns segundos após transferir.'
        );
      }
    } catch {
      setBookingError('Falha ao consultar status do Pix.');
    } finally {
      setCheckingPayment(false);
    }
  };

  useEffect(() => {
    if (step !== 'pix_payment' || !mpPix?.appointmentId) return;
    const timer = setInterval(async () => {
      try {
        const res = await fetch(
          `/api/tenants/${slug}?mode=check_payment&appointmentId=${encodeURIComponent(mpPix.appointmentId)}`
        );
        const json = await res.json();
        if (json.paid) {
          setAutoConfirmed(true);
          setStep('confirmed');
        }
      } catch {
        // Retry on next interval
      }
    }, 3000);

    return () => clearInterval(timer);
  }, [step, mpPix, slug]);

  const handleSubmitForm = async (e: FormEvent) => {
    e.preventDefault();
    if (!effectiveTime) {
      setBookingError('Escolha uma data com horários futuros disponíveis.');
      return;
    }
    setBookingError(null);
    if (paymentMethod === 'pix' && tenant?.payoutAccount?.has_mercadopago) {
      await finalizeBooking(true);
      return;
    }
    if (paymentMethod === 'pix' && tenant?.payoutAccount?.pix_key) {
      setMpPix(null);
      setStep('pix_payment');
      return;
    }
    await finalizeBooking(false);
  };

  const isSalonTheme = slug === 'studios-isabelle';

  return (
    <>
      <Topbar />
      <main
        className={isSalonTheme ? 'section salon-theme-isabelle' : 'section'}
        style={{ borderTop: 'none', paddingTop: 44 }}
      >
        <div className="container" style={{ maxWidth: 720 }}>
          {loading ? (
            <div className="card">Carregando site da empresa...</div>
          ) : !tenant ? (
            <div className="card">
              <h1 style={{ fontSize: '1.5rem', marginBottom: 10 }}>Página não encontrada</h1>
              <p style={{ color: 'var(--text-muted)', marginBottom: 18 }}>
                Nenhuma empresa cadastrada com o endereço <strong>/{slug}</strong>.
              </p>
              <Link href="/#planos" className="btn btn-primary">
                Criar Meu Site no Marcaí
              </Link>
            </div>
          ) : step === 'confirmed' ? (
            <div className="card card--highlight" style={{ textAlign: 'center', padding: 36 }}>
              <CheckCircle2
                size={46}
                color={autoConfirmed ? '#34d399' : '#fbbf24'}
                style={{ margin: '0 auto 14px' }}
              />
              <h1 style={{ fontSize: '1.75rem', marginBottom: 8 }}>
                {autoConfirmed
                  ? 'Pagamento Aprovado · Horário Confirmado!'
                  : 'Solicitação de Agendamento Enviada!'}
              </h1>
              <p style={{ color: 'var(--text-muted)', marginBottom: 22 }}>
                {autoConfirmed ? (
                  <>
                    {clientName}, seu Pix foi confirmado automaticamente! Seu horário em{' '}
                    <strong>{tenant.organization.name}</strong> está garantido para{' '}
                    <strong>{date.split('-').reverse().join('/')}</strong> às{' '}
                    <strong>{effectiveTime}</strong>.
                  </>
                ) : (
                  <>
                    {clientName}, sua pré-reserva em <strong>{tenant.organization.name}</strong> foi
                    registrada para <strong>{date.split('-').reverse().join('/')}</strong> às{' '}
                    <strong>{effectiveTime}</strong> e está{' '}
                    <strong>aguardando a confirmação do pagamento pela empresa</strong>.
                  </>
                )}
              </p>
              <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
                {tenant.organization.whatsapp_phone && (() => {
                  const rawDigits = tenant.organization.whatsapp_phone.replace(/\D/g, '');
                  const fullPhone =
                    rawDigits.length === 10 || rawDigits.length === 11 ? `55${rawDigits}` : rawDigits;
                  const resolvedProf = tenant.professionals.find(
                    (p) => p.id === (bookedProfId ?? professionalId)
                  );
                  const profText = resolvedProf ? ` com ${resolvedProf.name}` : '';
                  const valueText =
                    depositPercent === 50
                      ? `Sinal 50%: R$ ${(amountCents / 100).toFixed(2).replace('.', ',')} de R$ ${(totalAmountCents / 100).toFixed(2).replace('.', ',')} — restante R$ ${(remainingAmountCents / 100).toFixed(2).replace('.', ',')} no local`
                      : `R$ ${(amountCents / 100).toFixed(2).replace('.', ',')}`;
                  const msg = encodeURIComponent(
                    `Olá! Acabei de agendar ${selectedService?.name ?? 'Atendimento'}${profText} em ${tenant.organization.name} para ${date.split('-').reverse().join('/')} às ${effectiveTime} (${valueText}). Meu nome é ${clientName}.${autoConfirmed ? '' : ' Segue o comprovante do Pix!'}`
                  );
                  return (
                    <a
                      href={`https://wa.me/${fullPhone}?text=${msg}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-primary"
                    >
                      <MessageCircle size={16} />
                      {autoConfirmed
                        ? 'Avisar no WhatsApp da Empresa'
                        : 'Enviar Comprovante no WhatsApp'}
                    </a>
                  );
                })()}
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => {
                    setStep('form');
                    setMpPix(null);
                    setAutoConfirmed(false);
                    setClientName('');
                    setClientPhone('');
                    fetch(`/api/tenants/${slug}?mode=public`)
                      .then((r) => r.json())
                      .then((json) => {
                        if (json.organization) setTenant(json);
                      })
                      .catch(() => {});
                  }}
                >
                  Fazer Novo Agendamento
                </button>
              </div>
            </div>
          ) : step === 'pix_payment' ? (
            <div className="card card--highlight" style={{ display: 'grid', gap: 18 }}>
              <div>
                <span className="pill">
                  <QrCode size={14} />
                  {mpPix
                    ? 'Pix Automático · Mercado Pago'
                    : `Pagamento via Pix · ${tenant.payoutAccount?.bank_name}`}
                </span>
                <h1 style={{ fontSize: '1.55rem' }}>
                  Pague R$ {(amountCents / 100).toFixed(2)} via Pix
                </h1>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem' }}>
                  {mpPix ? (
                    <>
                      Escaneie o QR Code ou copie o código Pix abaixo. Assim que o pagamento for
                      concluído no seu banco, esta tela confirma o horário{' '}
                      <strong>automaticamente</strong> em poucos segundos.
                    </>
                  ) : (
                    <>
                      Escaneie o QR Code ou copie o código Pix abaixo e pague no aplicativo do seu
                      banco. O valor vai direto para <strong>{tenant.organization.name}</strong>. O
                      horário será confirmado após a empresa conferir o recebimento no banco.
                    </>
                  )}
                </p>
              </div>

              {(mpPix?.qrCodeBase64 || (!mpPix && staticQrDataUrl)) && (
                <div style={{ display: 'flex', justifyContent: 'center' }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={
                      mpPix?.qrCodeBase64
                        ? `data:image/png;base64,${mpPix.qrCodeBase64}`
                        : staticQrDataUrl
                    }
                    alt="QR Code Pix"
                    style={{
                      width: 210,
                      height: 210,
                      borderRadius: 12,
                      background: '#fff',
                      padding: 10,
                    }}
                  />
                </div>
              )}

              <div
                style={{
                  padding: 14,
                  borderRadius: 10,
                  background: '#0b0b0e',
                  border: '1px solid var(--border)',
                  fontFamily: 'monospace',
                  fontSize: '0.78rem',
                  wordBreak: 'break-all',
                  color: 'var(--emerald-soft)',
                }}
              >
                {mpPix ? mpPix.qrCode : pixPayload}
              </div>

              <button
                type="button"
                className="btn btn-outline"
                onClick={() => {
                  navigator.clipboard.writeText(mpPix ? mpPix.qrCode : pixPayload);
                  setCopiedPix(true);
                  setTimeout(() => setCopiedPix(false), 2000);
                }}
              >
                {copiedPix ? <Check size={16} color="#34d399" /> : <Copy size={16} />}
                {copiedPix ? 'Código Pix Copiado!' : 'Copiar Código Pix (Copia e Cola)'}
              </button>

              {bookingError && (
                <div
                  style={{
                    padding: '10px 14px',
                    borderRadius: 10,
                    background: 'rgba(239, 68, 68, 0.12)',
                    border: '1px solid rgba(239, 68, 68, 0.35)',
                    color: '#fca5a5',
                    fontSize: '0.88rem',
                  }}
                >
                  {bookingError}
                </div>
              )}

              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => {
                    setStep('form');
                    setMpPix(null);
                  }}
                >
                  Voltar
                </button>
                {mpPix ? (
                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{ flex: 1 }}
                    disabled={checkingPayment}
                    onClick={() => checkMpPaymentNow(mpPix.appointmentId)}
                  >
                    {checkingPayment
                      ? 'Verificando no Mercado Pago...'
                      : 'Já paguei — Verificar Agora'}
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{ flex: 1 }}
                    disabled={submitting}
                    onClick={() => finalizeBooking(false)}
                  >
                    {submitting ? 'Enviando...' : 'Já fiz o Pix — Enviar para Confirmação'}
                  </button>
                )}
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmitForm} className="card" style={{ display: 'grid', gap: 18 }}>
              <div>
                <span className="pill">
                  <CalendarCheck2 size={14} />
                  {tenant.organization.segment} · Horário {tenant.organization.open_hour} às{' '}
                  {tenant.organization.close_hour}
                </span>
                <h1 style={{ fontSize: '1.8rem' }}>{tenant.organization.name}</h1>
                {tenant.payoutAccount && (
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginTop: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Landmark size={15} color="#34d399" />
                    Recebimento direto via {tenant.payoutAccount.bank_name}
                  </p>
                )}
              </div>

              <div className="field">
                <label htmlFor="s-service">Serviço</label>
                <select
                  id="s-service"
                  className="select"
                  value={serviceId}
                  onChange={(e) => setServiceId(e.target.value)}
                >
                  {tenant.services.length === 0 ? (
                    <option value="">Atendimento Padrão — R$ 75,00</option>
                  ) : (
                    tenant.services.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} — R$ {(s.price_cents / 100).toFixed(2)} ({s.duration_minutes} min)
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div className="grid-2">
                <div className="field">
                  <label htmlFor="s-prof">Profissional</label>
                  <select
                    id="s-prof"
                    className="select"
                    value={professionalId}
                    onChange={(e) => setProfessionalId(e.target.value)}
                  >
                    {tenant.professionals.length === 0 ? (
                      <option value="">Primeiro profissional disponível</option>
                    ) : (
                      tenant.professionals.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div className="field">
                  <label htmlFor="s-date">Data</label>
                  <input
                    id="s-date"
                    type="date"
                    className="input"
                    min={todayIso}
                    value={date}
                    onChange={(e) => {
                      setDate(e.target.value);
                      setNowMs(Date.now());
                    }}
                    required
                  />
                </div>
              </div>

              <div className="field">
                <label>Horário disponível</label>
                {timeSlots.length === 0 ? (
                  <div style={{ color: '#fbbf24', fontSize: '0.88rem' }}>
                    Não há mais horários disponíveis para esta data. Selecione outro dia.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {timeSlots.map((slot) => (
                      <button
                        key={slot}
                        type="button"
                        className={`bank-chip ${effectiveTime === slot ? 'bank-chip--active' : ''}`}
                        style={{ padding: '8px 14px' }}
                        onClick={() => setTime(slot)}
                      >
                        {slot}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="field">
                <label htmlFor="s-pay">Forma de Pagamento para Confirmar</label>
                <select
                  id="s-pay"
                  className="select"
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                >
                  {(tenant.payoutAccount?.accepted_methods ?? ['pix', 'cartao_credito', 'boleto']).map(
                    (method) => (
                      <option key={method} value={method}>
                        {method.replace('_', ' ').toUpperCase()}
                      </option>
                    )
                  )}
                </select>
              </div>

              <div className="grid-2">
                <div className="field">
                  <label htmlFor="s-name">Seu Nome</label>
                  <input
                    id="s-name"
                    className="input"
                    placeholder="Ex: Maria Clara"
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    required
                  />
                </div>
                <div className="field">
                  <label htmlFor="s-phone">WhatsApp</label>
                  <input
                    id="s-phone"
                    className="input"
                    placeholder="(11) 99999-9999"
                    value={clientPhone}
                    onChange={(e) => setClientPhone(e.target.value)}
                    required
                  />
                </div>
              </div>

              {bookingError && (
                <div style={{ color: '#f87171', fontSize: '0.88rem' }}>{bookingError}</div>
              )}

              {depositPercent === 50 && (
                <div
                  style={{
                    padding: '12px 14px',
                    borderRadius: 10,
                    background: 'rgba(16, 185, 129, 0.08)',
                    border: '1px solid rgba(16, 185, 129, 0.28)',
                    fontSize: '0.88rem',
                    color: 'var(--text)',
                  }}
                >
                  <strong>Pagamento dividido (50% + 50%):</strong> Total R${' '}
                  {(totalAmountCents / 100).toFixed(2).replace('.', ',')} ·{' '}
                  <strong style={{ color: '#34d399' }}>
                    Sinal agora: R$ {(amountCents / 100).toFixed(2).replace('.', ',')}
                  </strong>{' '}
                  · Restante no local: R${' '}
                  {(remainingAmountCents / 100).toFixed(2).replace('.', ',')}
                </div>
              )}

              <button
                type="submit"
                className="btn btn-primary"
                disabled={submitting || timeSlots.length === 0}
              >
                {paymentMethod === 'pix' && tenant.payoutAccount?.pix_key
                  ? depositPercent === 50
                    ? `Pagar Sinal R$ ${(amountCents / 100).toFixed(2)} (50%) via Pix`
                    : `Pagar R$ ${(amountCents / 100).toFixed(2)} via Pix e Agendar`
                  : `Confirmar Agendamento · R$ ${(amountCents / 100).toFixed(2)}`}
              </button>
            </form>
          )}
        </div>
      </main>
    </>
  );
}

export default function PublicSlugBookingPage() {
  return (
    <Suspense fallback={<div className="container section">Carregando agenda...</div>}>
      <PublicSlugBookingContent />
    </Suspense>
  );
}
