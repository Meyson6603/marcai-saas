'use client';

import { Suspense, useCallback, useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  Calendar,
  Check,
  Copy,
  ExternalLink,
  Landmark,
  Plus,
  Scissors,
  Users,
} from 'lucide-react';
import { Topbar } from '@/components/Topbar';

interface TenantData {
  organization: {
    id: string;
    name: string;
    slug: string;
    plan_tier: string;
    subscription_status: string;
  };
  payoutAccount: {
    bank_code: string;
    bank_name: string;
    pix_key_type: string;
    pix_key: string;
    accepted_methods: string[];
  } | null;
  professionals: Array<{ id: string; name: string; role: string | null }>;
  services: Array<{
    id: string;
    name: string;
    description: string | null;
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
    service_id: string | null;
    professional_id: string | null;
  }>;
}

function TenantWorkspaceContent() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug;

  const [data, setData] = useState<TenantData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'agenda' | 'profissionais' | 'servicos'>('agenda');
  const [copied, setCopied] = useState(false);

  const [profName, setProfName] = useState('');
  const [profRole, setProfRole] = useState('');
  const [servName, setServName] = useState('');
  const [servDuration, setServDuration] = useState('45');
  const [servPrice, setServPrice] = useState('75');
  const [submitting, setSubmitting] = useState(false);

  const loadTenant = useCallback(async () => {
    try {
      const res = await fetch(`/api/tenants/${slug}`);
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? 'Empresa não encontrada.');
        return;
      }
      setData(json);
    } catch {
      setError('Falha ao carregar painel da empresa.');
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    let active = true;
    fetch(`/api/tenants/${slug}`)
      .then((res) => res.json().then((json) => ({ ok: res.ok, json })))
      .then(({ ok, json }) => {
        if (!active) return;
        if (!ok) {
          setError(json.error ?? 'Empresa não encontrada.');
          return;
        }
        setData(json);
      })
      .catch(() => {
        if (active) setError('Falha ao carregar painel da empresa.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  const handleCopyBookingLink = () => {
    const url = `${window.location.origin}/agendar/${slug}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleAddProfessional = async (e: FormEvent) => {
    e.preventDefault();
    if (!profName.trim()) return;
    setSubmitting(true);
    await fetch(`/api/tenants/${slug}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'add_professional', name: profName, role: profRole }),
    });
    setProfName('');
    setProfRole('');
    setSubmitting(false);
    await loadTenant();
  };

  const handleAddService = async (e: FormEvent) => {
    e.preventDefault();
    if (!servName.trim()) return;
    setSubmitting(true);
    await fetch(`/api/tenants/${slug}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'add_service',
        name: servName,
        durationMinutes: Number(servDuration),
        priceReais: Number(servPrice),
      }),
    });
    setServName('');
    setSubmitting(false);
    await loadTenant();
  };

  const handleUpdateStatus = async (appointmentId: string, status: string) => {
    await fetch(`/api/tenants/${slug}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'update_appointment_status', appointmentId, status }),
    });
    await loadTenant();
  };

  return (
    <>
      <Topbar />
      <main className="section" style={{ borderTop: 'none', paddingTop: 42 }}>
        <div className="container">
          {loading ? (
            <div className="card">Carregando painel da empresa...</div>
          ) : error || !data ? (
            <div className="card">
              <h1 style={{ fontSize: '1.4rem', marginBottom: 10 }}>Empresa não encontrada</h1>
              <p style={{ color: 'var(--text-muted)', marginBottom: 18 }}>{error}</p>
              <Link href="/dashboard" className="btn btn-primary">
                Configurar Empresa no Dashboard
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
                  marginBottom: 28,
                }}
              >
                <div>
                  <span className="pill" style={{ marginBottom: 10 }}>
                    Workspace: /app/{data.organization.slug}
                  </span>
                  <h1 style={{ fontSize: '1.9rem', fontWeight: 800 }}>
                    {data.organization.name}
                  </h1>
                  {data.payoutAccount && (
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem', marginTop: 6, display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Landmark size={16} color="#34d399" />
                      Recebimento: <strong>{data.payoutAccount.bank_name}</strong> · Pix ({data.payoutAccount.pix_key_type.toUpperCase()}): {data.payoutAccount.pix_key}
                    </p>
                  )}
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                  <button type="button" className="btn btn-outline" onClick={handleCopyBookingLink}>
                    {copied ? <Check size={16} color="#34d399" /> : <Copy size={16} />}
                    {copied ? 'Link Copiado!' : 'Copiar Link Público'}
                  </button>
                  <Link href={`/agendar/${data.organization.slug}`} className="btn btn-primary">
                    <ExternalLink size={16} />
                    Abrir Página do Cliente
                  </Link>
                </div>
              </div>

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
                  Serviços ({data.services.length})
                </button>
              </div>

              {activeTab === 'agenda' && (
                <section className="card">
                  <h2 style={{ fontSize: '1.25rem', marginBottom: 16 }}>Agenda de Clientes</h2>
                  {data.appointments.length === 0 ? (
                    <p style={{ color: 'var(--text-muted)' }}>
                      Nenhum agendamento ainda. Cadastre pelo menos 1 serviço e 1 profissional e
                      compartilhe o link <code>/agendar/{data.organization.slug}</code> com seus
                      clientes.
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
                                {serv?.name ?? 'Serviço'} com {prof?.name ?? 'Equipe'} · R${' '}
                                {(appt.amount_cents / 100).toFixed(2)} ({appt.payment_method.toUpperCase()})
                              </div>
                            </div>
                            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                              <span className="pill" style={{ marginBottom: 0 }}>
                                {appt.status}
                              </span>
                              {appt.status !== 'completed' && (
                                <button
                                  type="button"
                                  className="btn btn-outline"
                                  style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                                  onClick={() => handleUpdateStatus(appt.id, 'completed')}
                                >
                                  Concluir
                                </button>
                              )}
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
                        placeholder="Ex: Rafael Mendes"
                        value={profName}
                        onChange={(e) => setProfName(e.target.value)}
                        required
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="prof-role">Especialidade / Cargo</label>
                      <input
                        id="prof-role"
                        className="input"
                        placeholder="Ex: Mestre Barbeiro / Visagista"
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
                      <p style={{ color: 'var(--text-muted)' }}>Nenhum profissional cadastrado ainda.</p>
                    ) : (
                      <div style={{ display: 'grid', gap: 10 }}>
                        {data.professionals.map((prof) => (
                          <div key={prof.id} className="bank-chip">
                            <div>
                              <div style={{ fontWeight: 700 }}>{prof.name}</div>
                              <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                                {prof.role ?? 'Especialista'}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </section>
              )}

              {activeTab === 'servicos' && (
                <section className="grid-2">
                  <form onSubmit={handleAddService} className="card" style={{ display: 'grid', gap: 16 }}>
                    <h2 style={{ fontSize: '1.2rem' }}>Cadastrar Serviço</h2>
                    <div className="field">
                      <label htmlFor="serv-name">Nome do Serviço</label>
                      <input
                        id="serv-name"
                        className="input"
                        placeholder="Ex: Corte Assinatura + Barba"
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
                    <h2 style={{ fontSize: '1.2rem', marginBottom: 14 }}>Catálogo de Serviços</h2>
                    {data.services.length === 0 ? (
                      <p style={{ color: 'var(--text-muted)' }}>Nenhum serviço cadastrado ainda.</p>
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
                            <strong style={{ color: 'var(--emerald-soft)' }}>
                              R$ {(serv.price_cents / 100).toFixed(2)}
                            </strong>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </section>
              )}
            </>
          )}
        </div>
      </main>
    </>
  );
}

export default function TenantWorkspacePage() {
  return (
    <Suspense fallback={<div className="container section">Carregando painel...</div>}>
      <TenantWorkspaceContent />
    </Suspense>
  );
}
