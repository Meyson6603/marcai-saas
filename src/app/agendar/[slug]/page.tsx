'use client';

import { Suspense, useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { CalendarCheck2, CheckCircle2, Landmark } from 'lucide-react';
import { Topbar } from '@/components/Topbar';

interface PublicTenantData {
  organization: { id: string; name: string; slug: string };
  payoutAccount: {
    bank_name: string;
    pix_key_type: string;
    pix_key: string;
    accepted_methods: string[];
  } | null;
  professionals: Array<{ id: string; name: string; role: string | null }>;
  services: Array<{ id: string; name: string; duration_minutes: number; price_cents: number }>;
}

const SLOTS = ['09:30', '10:30', '11:30', '14:00', '15:30', '17:00', '18:30'];

function PublicBookingContent() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug;

  const [tenant, setTenant] = useState<PublicTenantData | null>(null);
  const [loading, setLoading] = useState(true);
  const [serviceId, setServiceId] = useState('');
  const [professionalId, setProfessionalId] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [time, setTime] = useState(SLOTS[1]);
  const [paymentMethod, setPaymentMethod] = useState('pix');
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetch(`/api/tenants/${slug}`)
      .then((res) => res.json())
      .then((json) => {
        if (json.organization) {
          setTenant(json);
          if (json.services?.[0]) setServiceId(json.services[0].id);
          if (json.professionals?.[0]) setProfessionalId(json.professionals[0].id);
          if (json.payoutAccount?.accepted_methods?.[0]) {
            setPaymentMethod(json.payoutAccount.accepted_methods[0]);
          }
        }
      })
      .finally(() => setLoading(false));
  }, [slug]);

  const selectedService = tenant?.services.find((s) => s.id === serviceId);

  const handleBook = async (e: FormEvent) => {
    e.preventDefault();
    if (!tenant) return;
    setSubmitting(true);
    const scheduledAt = new Date(`${date}T${time}:00-03:00`).toISOString();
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
        amountCents: selectedService?.price_cents ?? 7500,
        paymentMethod,
      }),
    });
    setSubmitting(false);
    if (res.ok) {
      setConfirmed(true);
    }
  };

  return (
    <>
      <Topbar />
      <main className="section" style={{ borderTop: 'none', paddingTop: 48 }}>
        <div className="container" style={{ maxWidth: 720 }}>
          {loading ? (
            <div className="card">Carregando agenda...</div>
          ) : !tenant ? (
            <div className="card">Empresa não encontrada.</div>
          ) : confirmed ? (
            <div className="card card--highlight" style={{ textAlign: 'center', padding: 36 }}>
              <CheckCircle2 size={46} color="#34d399" style={{ margin: '0 auto 14px' }} />
              <h1 style={{ fontSize: '1.7rem', marginBottom: 8 }}>Agendamento Confirmado!</h1>
              <p style={{ color: 'var(--text-muted)', marginBottom: 20 }}>
                {clientName}, seu horário em <strong>{tenant.organization.name}</strong> foi salvo
                para {date.split('-').reverse().join('/')} às {time}.
              </p>
              {paymentMethod === 'pix' && tenant.payoutAccount && (
                <div className="status-banner" style={{ marginBottom: 20, textAlign: 'left' }}>
                  <strong>Pagamento via Pix ({tenant.payoutAccount.bank_name}):</strong>
                  <div>
                    Chave ({tenant.payoutAccount.pix_key_type.toUpperCase()}):{' '}
                    <code>{tenant.payoutAccount.pix_key}</code>
                  </div>
                </div>
              )}
              <Link href={`/app/${slug}`} className="btn btn-primary">
                Ver na Agenda da Empresa
              </Link>
            </div>
          ) : (
            <form onSubmit={handleBook} className="card" style={{ display: 'grid', gap: 18 }}>
              <div>
                <span className="pill">
                  <CalendarCheck2 size={14} />
                  Agendamento Online
                </span>
                <h1 style={{ fontSize: '1.7rem' }}>{tenant.organization.name}</h1>
                {tenant.payoutAccount && (
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginTop: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Landmark size={15} color="#34d399" />
                    Recebimento via {tenant.payoutAccount.bank_name}
                  </p>
                )}
              </div>

              <div className="field">
                <label htmlFor="pub-service">Serviço</label>
                <select
                  id="pub-service"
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
                  <label htmlFor="pub-prof">Profissional</label>
                  <select
                    id="pub-prof"
                    className="select"
                    value={professionalId}
                    onChange={(e) => setProfessionalId(e.target.value)}
                  >
                    {tenant.professionals.length === 0 ? (
                      <option value="">Qualquer profissional disponível</option>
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
                  <label htmlFor="pub-date">Data</label>
                  <input
                    id="pub-date"
                    type="date"
                    className="input"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="field">
                <label>Horário</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {SLOTS.map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      className={`bank-chip ${time === slot ? 'bank-chip--active' : ''}`}
                      style={{ padding: '8px 14px' }}
                      onClick={() => setTime(slot)}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              </div>

              <div className="field">
                <label htmlFor="pub-pay">Forma de Pagamento</label>
                <select
                  id="pub-pay"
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
                  <label htmlFor="pub-name">Seu Nome</label>
                  <input
                    id="pub-name"
                    className="input"
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    required
                  />
                </div>
                <div className="field">
                  <label htmlFor="pub-phone">WhatsApp</label>
                  <input
                    id="pub-phone"
                    className="input"
                    value={clientPhone}
                    onChange={(e) => setClientPhone(e.target.value)}
                    required
                  />
                </div>
              </div>

              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? 'Confirmando...' : 'Confirmar Agendamento'}
              </button>
            </form>
          )}
        </div>
      </main>
    </>
  );
}

export default function PublicBookingPage() {
  return (
    <Suspense fallback={<div className="container section">Carregando agenda...</div>}>
      <PublicBookingContent />
    </Suspense>
  );
}
