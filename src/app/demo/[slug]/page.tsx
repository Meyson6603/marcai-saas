'use client';

import { Suspense, useEffect, useMemo, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import {
  Check,
  CheckCircle2,
  Copy,
  LayoutDashboard,
  MapPin,
  MessageCircle,
  QrCode,
  Scissors,
  Sparkles,
} from 'lucide-react';
import QRCode from 'qrcode';
import { Topbar } from '@/components/Topbar';
import { getDemoTenant, type DemoAccentTheme } from '@/lib/demo-tenants';
import { generatePixCopyPaste } from '@/lib/pix-brcode';

const ACCENT_PALETTES: Record<
  DemoAccentTheme,
  {
    primary: string;
    primaryBg: string;
    primaryText: string;
    pillBg: string;
    pillBorder: string;
    pillText: string;
    cardBorder: string;
    slotBg: string;
    overlayBg: string;
  }
> = {
  gold: {
    primary: '#facc15',
    primaryBg: 'linear-gradient(135deg, #d4af37, #b45309)',
    primaryText: '#09090b',
    pillBg: 'rgba(212, 175, 55, 0.14)',
    pillBorder: 'rgba(212, 175, 55, 0.45)',
    pillText: '#fde68a',
    cardBorder: 'rgba(212, 175, 55, 0.38)',
    slotBg: 'rgba(212, 175, 55, 0.16)',
    overlayBg: 'linear-gradient(180deg, rgba(9, 9, 11, 0.72), rgba(9, 9, 11, 0.92))',
  },
  rose: {
    primary: '#f472b6',
    primaryBg: 'linear-gradient(135deg, #ec4899, #db2777)',
    primaryText: '#ffffff',
    pillBg: 'rgba(236, 72, 153, 0.18)',
    pillBorder: 'rgba(244, 114, 182, 0.45)',
    pillText: '#fbcfe8',
    cardBorder: 'rgba(244, 114, 182, 0.36)',
    slotBg: 'rgba(236, 72, 153, 0.18)',
    overlayBg: 'linear-gradient(180deg, rgba(28, 10, 22, 0.62), rgba(18, 6, 14, 0.86))',
  },
  emerald: {
    primary: '#34d399',
    primaryBg: 'linear-gradient(135deg, #10b981, #059669)',
    primaryText: '#052e16',
    pillBg: 'rgba(16, 185, 129, 0.14)',
    pillBorder: 'rgba(52, 211, 153, 0.42)',
    pillText: '#a7f3d0',
    cardBorder: 'rgba(52, 211, 153, 0.35)',
    slotBg: 'rgba(16, 185, 129, 0.16)',
    overlayBg: 'linear-gradient(180deg, rgba(9, 9, 11, 0.82), rgba(5, 46, 22, 0.88))',
  },
};

function buildTimeSlots(openHour: string, closeHour: string, intervalMinutes: number): string[] {
  const [oh, om] = openHour.split(':').map(Number);
  const [ch, cm] = closeHour.split(':').map(Number);
  const start = (oh || 9) * 60 + (om || 0);
  const end = (ch || 20) * 60 + (cm || 0);
  const step = Math.max(15, intervalMinutes || 30);

  const slots: string[] = [];
  for (let mins = start; mins < end; mins += step) {
    const hh = Math.floor(mins / 60).toString().padStart(2, '0');
    const mm = (mins % 60).toString().padStart(2, '0');
    slots.push(`${hh}:${mm}`);
  }
  return slots;
}

function getLocalTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function BarberCrestLogo({ since }: { since?: string }) {
  return (
    <div
      style={{
        width: 84,
        height: 84,
        borderRadius: '50%',
        background: '#ffffff',
        color: '#09090b',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        border: '3px solid #d4af37',
        boxShadow: '0 10px 28px rgba(0,0,0,0.45)',
        flexShrink: 0,
      }}
    >
      <span style={{ fontSize: '0.52rem', fontWeight: 800, letterSpacing: '0.08em' }}>
        BARBEARIA
      </span>
      <svg width="38" height="32" viewBox="0 0 64 52" fill="none" aria-hidden="true">
        <path d="M20 20C20 12 24 8 32 8C40 8 44 12 44 20H20Z" fill="#09090b" />
        <rect x="14" y="19" width="36" height="4" rx="2" fill="#09090b" />
        <path
          d="M15 33C19 37 26 35 32 30C38 35 45 37 49 33C46 40 38 41 32 35C26 41 18 40 15 33Z"
          fill="#09090b"
        />
      </svg>
      <span style={{ fontSize: '0.48rem', fontWeight: 800, letterSpacing: '0.08em' }}>
        {since ?? 'DESDE 2016'}
      </span>
    </div>
  );
}

function DemoTenantContent() {
  const params = useParams<{ slug: string }>();
  const searchParams = useSearchParams();
  const slug = params.slug;
  const customName = searchParams.get('nome');
  const demo = getDemoTenant(slug, customName);

  const todayIso = useMemo(() => getLocalTodayIso(), []);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [serviceId, setServiceId] = useState(demo?.services[0]?.id ?? '');
  const [professionalId, setProfessionalId] = useState(demo?.professionals[0]?.id ?? '');
  const [date, setDate] = useState(() => getLocalTodayIso());
  const [time, setTime] = useState('');
  const [paymentMode, setPaymentMode] = useState<'50' | '100'>('50');
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [step, setStep] = useState<'form' | 'pix' | 'confirmed'>('form');
  const [copiedPix, setCopiedPix] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [simulatedBookings, setSimulatedBookings] = useState<
    Array<{ startMs: number; durationMin: number; professionalId: string }>
  >([]);

  const selectedService = demo?.services.find((s) => s.id === serviceId) ?? demo?.services[0];
  const totalAmountCents = selectedService?.priceCents ?? 4500;
  const chargeAmountCents =
    paymentMode === '50' ? Math.round(totalAmountCents * 0.5) : totalAmountCents;
  const remainingAmountCents = totalAmountCents - chargeAmountCents;
  const durationMin = selectedService?.durationMinutes ?? 45;

  const timeSlots = useMemo(() => {
    if (!demo) return [];
    const allSlots = buildTimeSlots(demo.openHour, demo.closeHour, demo.slotIntervalMinutes);
    return allSlots.filter((slot) => {
      const candStart = new Date(`${date}T${slot}:00`).getTime();
      if (candStart <= nowMs) return false;
      const candEnd = candStart + durationMin * 60_000;
      return !simulatedBookings.some((b) => {
        if (professionalId && b.professionalId !== professionalId) return false;
        const bEnd = b.startMs + b.durationMin * 60_000;
        return candStart < bEnd && b.startMs < candEnd;
      });
    });
  }, [demo, date, nowMs, durationMin, simulatedBookings, professionalId]);

  const effectiveTime = timeSlots.includes(time) ? time : (timeSlots[0] ?? '');

  const pixPayload = useMemo(() => {
    if (!demo) return '';
    return generatePixCopyPaste({
      pixKey: '+5562999999999',
      pixKeyType: 'telefone',
      merchantName: demo.name,
      amountCents: chargeAmountCents,
      txid: '***',
    });
  }, [demo, chargeAmountCents]);

  useEffect(() => {
    if (!pixPayload) return;
    let active = true;
    QRCode.toDataURL(pixPayload, { width: 210, margin: 1 })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [pixPayload]);

  if (!demo) {
    return (
      <>
        <Topbar />
        <main className="section" style={{ borderTop: 'none' }}>
          <div className="container" style={{ maxWidth: 680 }}>
            <div className="card">
              <h1 style={{ fontSize: '1.5rem', marginBottom: 10 }}>Demonstração não encontrada</h1>
              <p style={{ color: 'var(--text-muted)', marginBottom: 18 }}>
                Nenhuma página de demonstração configurada para <strong>/demo/{slug}</strong>.
              </p>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <Link href="/demo/barbearia" className="btn btn-primary">
                  Demo Barbearia
                </Link>
                <Link href="/demo/salao" className="btn btn-outline">
                  Demo Salão
                </Link>
                <Link href="/demo/unhas" className="btn btn-outline">
                  Demo Unhas
                </Link>
                <Link href="/demo/painel" className="btn btn-outline">
                  Painel Administrativo
                </Link>
              </div>
            </div>
          </div>
        </main>
      </>
    );
  }

  const palette = ACCENT_PALETTES[demo.accentTheme];
  const selectedProf = demo.professionals.find((p) => p.id === professionalId);
  const painelDemoHref = `/demo/painel?nicho=${encodeURIComponent(slug)}${
    customName ? `&nome=${encodeURIComponent(customName)}` : ''
  }`;

  const handleContinueToPix = (e: FormEvent) => {
    e.preventDefault();
    if (!effectiveTime) return;
    setStep('pix');
  };

  const handleSimulateConfirmation = () => {
    const startMs = new Date(`${date}T${effectiveTime}:00`).getTime();
    setSimulatedBookings((prev) => [
      ...prev,
      {
        startMs,
        durationMin,
        professionalId: professionalId || demo.professionals[0].id,
      },
    ]);
    setStep('confirmed');
  };

  return (
    <>
      <Topbar />
      <main
        className="section"
        style={{
          borderTop: 'none',
          paddingTop: 28,
          minHeight: 'calc(100vh - 72px)',
          backgroundImage: demo.backgroundImage
            ? `${palette.overlayBg}, url('${demo.backgroundImage}')`
            : palette.overlayBg,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundAttachment: 'fixed',
        }}
      >
        <div className="container" style={{ maxWidth: 740, display: 'grid', gap: 18 }}>
          <div
            className="card"
            style={{
              padding: '14px 18px',
              background: 'rgba(17, 17, 21, 0.92)',
              borderColor: palette.cardBorder,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 12,
            }}
          >
            <div style={{ fontSize: '0.86rem', color: '#e4e4e7' }}>
              <strong style={{ color: palette.primary }}>Modo Demonstração ({demo.nicheLabel}):</strong>{' '}
              prévia interativa para <strong>{demo.name}</strong>.
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <Link
                href={painelDemoHref}
                className="btn btn-outline"
                style={{ padding: '8px 12px', fontSize: '0.82rem' }}
              >
                <LayoutDashboard size={15} />
                Ver Painel Admin
              </Link>
              <a
                href={`https://wa.me/5562999831654?text=${encodeURIComponent(
                  `Olá! Vi a demonstração da ${demo.name} no Marcaí e quero ativar meu site oficial!`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary"
                style={{
                  padding: '8px 14px',
                  fontSize: '0.82rem',
                  background: palette.primaryBg,
                  color: palette.primaryText,
                }}
              >
                <Sparkles size={15} />
                Ativar Meu Site
              </a>
            </div>
          </div>

          {step === 'confirmed' ? (
            <div
              className="card"
              style={{
                textAlign: 'center',
                padding: 36,
                background: 'rgba(17, 17, 21, 0.9)',
                borderColor: palette.cardBorder,
                backdropFilter: 'blur(14px)',
              }}
            >
              <CheckCircle2 size={46} color={palette.primary} style={{ margin: '0 auto 14px' }} />
              <h1 style={{ fontSize: '1.75rem', marginBottom: 8 }}>
                Agendamento Simulado com Sucesso!
              </h1>
              <p style={{ color: 'var(--text-muted)', marginBottom: 22 }}>
                {clientName || 'Cliente'}, seu horário em <strong>{demo.name}</strong> com{' '}
                <strong>{selectedProf?.name ?? demo.professionals[0]?.name}</strong> foi reservado
                para <strong>{date.split('-').reverse().join('/')}</strong> às{' '}
                <strong>{effectiveTime}</strong> ({selectedService?.name}).
              </p>
              <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => {
                    setStep('form');
                    setClientName('');
                    setClientPhone('');
                  }}
                >
                  Testar Outro Horário
                </button>
                <Link
                  href={painelDemoHref}
                  className="btn btn-primary"
                  style={{
                    background: palette.primaryBg,
                    color: palette.primaryText,
                  }}
                >
                  <LayoutDashboard size={16} />
                  Ver como aparece no Painel
                </Link>
                <a
                  href={`https://wa.me/5562999831654?text=${encodeURIComponent(
                    `Olá! Gostei da prévia da ${demo.name} no Marcaí e quero contratar!`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-outline"
                >
                  <MessageCircle size={16} />
                  Falar com Consultor
                </a>
              </div>
            </div>
          ) : step === 'pix' ? (
            <div
              className="card"
              style={{
                display: 'grid',
                gap: 18,
                background: 'rgba(17, 17, 21, 0.9)',
                borderColor: palette.cardBorder,
                backdropFilter: 'blur(14px)',
              }}
            >
              <div>
                <span
                  className="pill"
                  style={{
                    background: palette.pillBg,
                    borderColor: palette.pillBorder,
                    color: palette.pillText,
                  }}
                >
                  <QrCode size={14} />
                  Prévia Pix · {demo.name}
                </span>
                <h1 style={{ fontSize: '1.55rem' }}>
                  Pix de demonstração: R$ {(chargeAmountCents / 100).toFixed(2).replace('.', ',')}
                </h1>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                  No site oficial, o cliente escaneia o QR Code abaixo e o valor cai direto na conta
                  da <strong>{demo.name}</strong>.
                </p>
              </div>

              {qrDataUrl && (
                <div style={{ display: 'flex', justifyContent: 'center' }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={qrDataUrl}
                    alt="QR Code Pix Demonstração"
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

              <button
                type="button"
                className="btn btn-outline"
                onClick={() => {
                  navigator.clipboard.writeText(pixPayload);
                  setCopiedPix(true);
                  setTimeout(() => setCopiedPix(false), 2000);
                }}
              >
                {copiedPix ? <Check size={16} color={palette.primary} /> : <Copy size={16} />}
                {copiedPix ? 'Código Pix Copiado!' : 'Copiar Código Pix (Exemplo)'}
              </button>

              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button type="button" className="btn btn-outline" onClick={() => setStep('form')}>
                  Voltar
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{
                    flex: 1,
                    background: palette.primaryBg,
                    color: palette.primaryText,
                  }}
                  onClick={handleSimulateConfirmation}
                >
                  Simular Pix Confirmado
                </button>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleContinueToPix}
              className="card"
              style={{
                display: 'grid',
                gap: 20,
                background: 'rgba(17, 17, 21, 0.88)',
                borderColor: palette.cardBorder,
                backdropFilter: 'blur(14px)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 18,
                  flexWrap: 'wrap',
                  paddingBottom: 16,
                  borderBottom: '1px solid rgba(255,255,255,0.1)',
                }}
              >
                {slug === 'eduardo-barbearia' && <BarberCrestLogo since={demo.since} />}
                <div style={{ flex: 1, minWidth: 220 }}>
                  <span
                    className="pill"
                    style={{
                      marginBottom: 8,
                      background: palette.pillBg,
                      borderColor: palette.pillBorder,
                      color: palette.pillText,
                    }}
                  >
                    <Scissors size={14} />
                    {demo.instagram} · {demo.openHour} às {demo.closeHour}
                  </span>
                  <h1 style={{ fontSize: '1.85rem', fontWeight: 800 }}>{demo.name}</h1>
                  <p style={{ color: '#e4e4e7', fontSize: '0.94rem', marginTop: 2 }}>
                    {demo.tagline}
                  </p>
                  <p
                    style={{
                      color: 'var(--text-muted)',
                      fontSize: '0.82rem',
                      marginTop: 6,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                    }}
                  >
                    <MapPin size={14} color={palette.primary} style={{ flexShrink: 0 }} />
                    {demo.address}
                  </p>
                </div>
              </div>

              <div className="field">
                <label htmlFor="demo-service">Escolha o Serviço</label>
                <select
                  id="demo-service"
                  className="select"
                  value={serviceId}
                  onChange={(e) => setServiceId(e.target.value)}
                >
                  {demo.services.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.durationMinutes} min) — R${' '}
                      {(s.priceCents / 100).toFixed(2).replace('.', ',')}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid-2">
                <div className="field">
                  <label htmlFor="demo-prof">Profissional</label>
                  <select
                    id="demo-prof"
                    className="select"
                    value={professionalId}
                    onChange={(e) => setProfessionalId(e.target.value)}
                  >
                    {demo.professionals.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.role})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field">
                  <label htmlFor="demo-date">Data</label>
                  <input
                    id="demo-date"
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
                <label>Horário disponível (bloqueia automaticamente a duração do serviço)</label>
                {timeSlots.length === 0 ? (
                  <div style={{ fontSize: '0.88rem', color: '#fbbf24' }}>
                    Não há mais horários disponíveis para hoje. Selecione outro dia.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {timeSlots.map((slot) => {
                      const active = effectiveTime === slot;
                      return (
                        <button
                          key={slot}
                          type="button"
                          onClick={() => setTime(slot)}
                          className="bank-chip"
                          style={{
                            padding: '8px 14px',
                            borderColor: active ? palette.primary : undefined,
                            background: active ? palette.slotBg : undefined,
                          }}
                        >
                          <strong>{slot}</strong>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="field">
                <label htmlFor="demo-pay-mode">Modelo de Pagamento (configurável pela empresa)</label>
                <select
                  id="demo-pay-mode"
                  className="select"
                  value={paymentMode}
                  onChange={(e) => setPaymentMode(e.target.value === '100' ? '100' : '50')}
                >
                  <option value="50">50% de sinal no site + 50% presencialmente</option>
                  <option value="100">100% antecipado no site via Pix</option>
                </select>
              </div>

              {paymentMode === '50' && (
                <div
                  style={{
                    padding: '12px 14px',
                    borderRadius: 10,
                    background: palette.pillBg,
                    border: `1px solid ${palette.pillBorder}`,
                    fontSize: '0.88rem',
                  }}
                >
                  <strong>Sinal 50% + 50%:</strong> Total R${' '}
                  {(totalAmountCents / 100).toFixed(2).replace('.', ',')} ·{' '}
                  <strong style={{ color: palette.primary }}>
                    Pagar agora: R$ {(chargeAmountCents / 100).toFixed(2).replace('.', ',')}
                  </strong>{' '}
                  · Restante no local: R${' '}
                  {(remainingAmountCents / 100).toFixed(2).replace('.', ',')}
                </div>
              )}

              <div className="grid-2">
                <div className="field">
                  <label htmlFor="demo-name">Seu Nome</label>
                  <input
                    id="demo-name"
                    className="input"
                    placeholder="Ex: João Pedro"
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    required
                  />
                </div>
                <div className="field">
                  <label htmlFor="demo-phone">WhatsApp</label>
                  <input
                    id="demo-phone"
                    className="input"
                    placeholder="(62) 99999-9999"
                    value={clientPhone}
                    onChange={(e) => setClientPhone(e.target.value)}
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                disabled={timeSlots.length === 0}
                style={{
                  background: palette.primaryBg,
                  color: palette.primaryText,
                }}
              >
                Simular Agendamento · Pix R${' '}
                {(chargeAmountCents / 100).toFixed(2).replace('.', ',')}
              </button>
            </form>
          )}
        </div>
      </main>
    </>
  );
}

export default function DemoTenantPage() {
  return (
    <Suspense fallback={<div className="container section">Carregando demonstração...</div>}>
      <DemoTenantContent />
    </Suspense>
  );
}
