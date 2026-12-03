'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { SignInButton, SignUpButton, useAuth } from '@clerk/nextjs';
import {
  Building2,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  Landmark,
  Lock,
  QrCode,
  Save,
} from 'lucide-react';
import { Topbar } from '@/components/Topbar';
import {
  BRAZILIAN_BANKS,
  BRAZILIAN_PAYMENT_METHODS,
  PIX_KEY_TYPES,
  type PaymentMethodId,
  type PixKeyType,
} from '@/lib/brazilian-banks';

interface MyOrg {
  id: string;
  name: string;
  slug: string;
  segment: string;
  plan_tier: string;
  subscription_status: string;
}

export default function DashboardPage() {
  const router = useRouter();
  const { isLoaded, isSignedIn } = useAuth();
  const [myOrgs, setMyOrgs] = useState<MyOrg[]>([]);

  const [organizationName, setOrganizationName] = useState('');
  const [segment, setSegment] = useState('Design de Unhas');
  const [selectedBankCode, setSelectedBankCode] = useState('077');
  const [pixKeyType, setPixKeyType] = useState<PixKeyType>('cnpj');
  const [pixKey, setPixKey] = useState('');
  const [accountHolder, setAccountHolder] = useState('');
  const [document, setDocument] = useState('');
  const [acceptedMethods, setAcceptedMethods] = useState<PaymentMethodId[]>([
    'pix',
    'cartao_credito',
    'boleto',
  ]);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isSignedIn) return;
    fetch('/api/my-organizations')
      .then((r) => r.json())
      .then((json) => {
        if (Array.isArray(json.organizations)) {
          setMyOrgs(json.organizations);
        }
      })
      .catch(() => {});
  }, [isSignedIn]);

  const selectedBank =
    BRAZILIAN_BANKS.find((bank) => bank.code === selectedBankCode) ?? BRAZILIAN_BANKS[0];
  const selectedPixMeta =
    PIX_KEY_TYPES.find((item) => item.id === pixKeyType) ?? PIX_KEY_TYPES[0];

  const toggleMethod = (id: PaymentMethodId) => {
    setAcceptedMethods((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSave = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setStatusMessage(null);
    setErrorMessage(null);

    try {
      const response = await fetch('/api/payout-account', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          organizationName,
          segment,
          bankCode: selectedBankCode,
          pixKeyType,
          pixKey,
          accountHolder,
          document,
          acceptedMethods,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setErrorMessage(data.error ?? 'Erro ao salvar configuração.');
        return;
      }
      setStatusMessage(data.message);
      if (data.persisted && data.slug) {
        router.push(`/${data.slug}/painel`);
      }
    } catch {
      setErrorMessage('Falha de rede ao salvar conta de recebimento.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Topbar />
      <main className="section" style={{ borderTop: 'none', paddingTop: 48 }}>
        <div className="container">
          {!isLoaded ? (
            <div className="card">Verificando sessão...</div>
          ) : !isSignedIn ? (
            <div className="card card--highlight" style={{ maxWidth: 560, margin: '0 auto', textAlign: 'center', padding: 36 }}>
              <Lock size={38} color="#34d399" style={{ margin: '0 auto 14px' }} />
              <h1 style={{ fontSize: '1.6rem', marginBottom: 10 }}>
                Entre ou crie sua conta para acessar o painel
              </h1>
              <p style={{ color: 'var(--text-muted)', marginBottom: 22 }}>
                Apenas usuários autenticados podem criar empresas, gerenciar agendas e configurar
                contas bancárias de recebimento.
              </p>
              <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
                <SignUpButton mode="modal">
                  <button type="button" className="btn btn-primary">
                    Criar Conta Grátis
                  </button>
                </SignUpButton>
                <SignInButton mode="modal">
                  <button type="button" className="btn btn-outline">
                    Entrar
                  </button>
                </SignInButton>
              </div>
            </div>
          ) : (
            <>
              {myOrgs.length > 0 && (
                <section className="card card--highlight" style={{ marginBottom: 28 }}>
                  <h2 style={{ fontSize: '1.2rem', marginBottom: 14 }}>Minhas Empresas</h2>
                  <div style={{ display: 'grid', gap: 12 }}>
                    {myOrgs.map((org) => (
                      <div
                        key={org.id}
                        className="bank-chip"
                        style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}
                      >
                        <div>
                          <div style={{ fontWeight: 700 }}>{org.name}</div>
                          <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                            /{org.slug} · Plano {org.plan_tier.toUpperCase()} · {org.subscription_status}
                          </div>
                        </div>
                        <Link href={`/${org.slug}/painel`} className="btn btn-primary" style={{ padding: '8px 16px' }}>
                          <ExternalLink size={15} />
                          Abrir Painel
                        </Link>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              <div className="section__header">
                <span className="pill">
                  <Building2 size={14} />
                  Cadastrar Nova Empresa · Recebimentos BR
                </span>
                <h1 className="section__title">Configure seu banco e métodos de pagamento</h1>
                <p className="section__sub">
                  Escolha em qual banco deseja receber os pagamentos dos agendamentos (Inter,
                  Nubank, Itaú, Bradesco, Santander e outros) e ative Pix, Cartão ou Boleto.
                </p>
              </div>

              <form onSubmit={handleSave} style={{ display: 'grid', gap: 28 }}>
                <section className="card">
                  <h2 style={{ fontSize: '1.2rem', marginBottom: 18, display: 'flex', alignItems: 'center', gap: 10 }}>
                    <Landmark size={19} color="#34d399" />
                    1. Escolha o banco para receber os pagamentos
                  </h2>

                  <div className="grid-2" style={{ marginBottom: 20 }}>
                    <div className="field">
                      <label htmlFor="org-name">Nome da Empresa / Estabelecimento</label>
                      <input
                        id="org-name"
                        className="input"
                        placeholder="Ex: Studio Isabelle Unhas"
                        value={organizationName}
                        onChange={(e) => setOrganizationName(e.target.value)}
                        required
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="org-segment">Segmento</label>
                      <select
                        id="org-segment"
                        className="select"
                        value={segment}
                        onChange={(e) => setSegment(e.target.value)}
                      >
                        <option value="Design de Unhas">Design de Unhas</option>
                        <option value="Salão de Beleza">Salão de Beleza</option>
                        <option value="Barbearia">Barbearia</option>
                        <option value="Estética & Sobrancelha">Estética &amp; Sobrancelha</option>
                        <option value="Clínica / Saúde">Clínica / Saúde</option>
                        <option value="Outro">Outro</option>
                      </select>
                    </div>
                  </div>

                  <div className="bank-grid">
                    {BRAZILIAN_BANKS.map((bank) => {
                      const active = bank.code === selectedBankCode;
                      return (
                        <button
                          key={bank.code}
                          type="button"
                          className={`bank-chip ${active ? 'bank-chip--active' : ''}`}
                          onClick={() => setSelectedBankCode(bank.code)}
                        >
                          <span className="bank-dot" style={{ background: bank.accent }} />
                          <div>
                            <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>{bank.shortName}</div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>
                              Cód. {bank.code}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>

                <section className="card">
                  <h2 style={{ fontSize: '1.2rem', marginBottom: 18, display: 'flex', alignItems: 'center', gap: 10 }}>
                    <QrCode size={19} color="#34d399" />
                    2. Dados da Chave Pix no {selectedBank.shortName}
                  </h2>

                  <div className="grid-2">
                    <div className="field">
                      <label htmlFor="pix-type">Tipo de Chave Pix</label>
                      <select
                        id="pix-type"
                        className="select"
                        value={pixKeyType}
                        onChange={(e) => setPixKeyType(e.target.value as PixKeyType)}
                      >
                        {PIX_KEY_TYPES.map((type) => (
                          <option key={type.id} value={type.id}>
                            {type.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="field">
                      <label htmlFor="pix-key">Chave Pix</label>
                      <input
                        id="pix-key"
                        className="input"
                        placeholder={selectedPixMeta.placeholder}
                        value={pixKey}
                        onChange={(e) => setPixKey(e.target.value)}
                        required
                      />
                    </div>

                    <div className="field">
                      <label htmlFor="account-holder">Titular da Conta</label>
                      <input
                        id="account-holder"
                        className="input"
                        placeholder="Nome completo ou Razão Social"
                        value={accountHolder}
                        onChange={(e) => setAccountHolder(e.target.value)}
                        required
                      />
                    </div>

                    <div className="field">
                      <label htmlFor="document">CPF ou CNPJ</label>
                      <input
                        id="document"
                        className="input"
                        placeholder="000.000.000-00"
                        value={document}
                        onChange={(e) => setDocument(e.target.value)}
                        required
                      />
                    </div>
                  </div>
                </section>

                <section className="card">
                  <h2 style={{ fontSize: '1.2rem', marginBottom: 18, display: 'flex', alignItems: 'center', gap: 10 }}>
                    <CreditCard size={19} color="#34d399" />
                    3. Métodos aceitos no agendamento dos clientes
                  </h2>

                  <div className="grid-2">
                    {BRAZILIAN_PAYMENT_METHODS.map((method) => {
                      const checked = acceptedMethods.includes(method.id);
                      return (
                        <button
                          key={method.id}
                          type="button"
                          onClick={() => toggleMethod(method.id)}
                          className={`bank-chip ${checked ? 'bank-chip--active' : ''}`}
                          style={{ justifyContent: 'space-between', alignItems: 'flex-start', padding: 18 }}
                        >
                          <div>
                            <div style={{ fontWeight: 700, marginBottom: 4 }}>{method.name}</div>
                            <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                              {method.subtitle}
                            </div>
                          </div>
                          <CheckCircle2
                            size={20}
                            color={checked ? '#34d399' : '#52525b'}
                            style={{ flexShrink: 0, marginTop: 2 }}
                          />
                        </button>
                      );
                    })}
                  </div>
                </section>

                {statusMessage && <div className="status-banner">{statusMessage}</div>}
                {errorMessage && (
                  <div
                    className="status-banner"
                    style={{ borderColor: '#ef4444', color: '#fca5a5', background: 'rgba(239,68,68,0.1)' }}
                  >
                    {errorMessage}
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button type="submit" className="btn btn-primary" disabled={saving}>
                    <Save size={18} />
                    {saving ? 'Salvando...' : `Salvar Recebimento no ${selectedBank.shortName}`}
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </main>
    </>
  );
}
