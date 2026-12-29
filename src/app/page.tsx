import Link from 'next/link';
import {
  Building2,
  CheckCircle2,
  CreditCard,
  Landmark,
  PlayCircle,
  QrCode,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { PlanCheckoutButton } from '@/components/PlanCheckoutButton';
import { Topbar } from '@/components/Topbar';
import { BRAZILIAN_BANKS, BRAZILIAN_PAYMENT_METHODS } from '@/lib/brazilian-banks';
import { SAAS_PLANS } from '@/lib/stripe-plans';

export default function HomePage() {
  return (
    <>
      <Topbar />
      <main>
        <section className="hero">
          <div className="container hero__grid">
            <div>
              <span className="pill">
                <Sparkles size={14} />
                SaaS B2B de Agendamento &amp; Recebimentos no Brasil
              </span>
              <h1 className="hero__title">
                Sua empresa agenda clientes e recebe direto no <span>seu banco</span>.
              </h1>
              <p className="hero__desc">
                O <strong>Marcaí</strong> centraliza agenda online, equipe, pagamentos por{' '}
                <strong>Pix, Cartão e Boleto</strong> e permite escolher em qual banco receber
                (Inter, Nubank, Itaú, Bradesco, Santander e outros).
              </p>
              <div className="hero__actions">
                <a href="#planos" className="btn btn-primary">
                  <Building2 size={18} />
                  Escolher Plano e Começar
                </a>
                <Link href="/demo/barbearia" className="btn btn-outline">
                  <PlayCircle size={18} />
                  Ver Demonstração
                </Link>
              </div>
            </div>

            <aside className="card card--highlight">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 10,
                  flexWrap: 'wrap',
                  marginBottom: 18,
                }}
              >
                <span style={{ fontWeight: 700, fontSize: '1.1rem' }}>Tudo pronto para sua agenda</span>
                <span
                  style={{
                    color: 'var(--emerald-soft)',
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    whiteSpace: 'nowrap',
                  }}
                >
                  Sistema Online
                </span>
              </div>
              <ul style={{ listStyle: 'none', display: 'grid', gap: 14, color: 'var(--text-muted)', fontSize: '0.94rem' }}>
                <li style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                  <CheckCircle2 size={18} color="#34d399" style={{ flexShrink: 0 }} />
                  <span><strong>Site exclusivo com seu link</strong> (ex: /sua-empresa)</span>
                </li>
                <li style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                  <CheckCircle2 size={18} color="#34d399" style={{ flexShrink: 0 }} />
                  <span><strong>Pix com QR Code + opção 50% de sinal</strong> direto no seu banco</span>
                </li>
                <li style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                  <CheckCircle2 size={18} color="#34d399" style={{ flexShrink: 0 }} />
                  <span><strong>Agenda inteligente sem conflitos</strong> por duração do serviço</span>
                </li>
                <li style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                  <CheckCircle2 size={18} color="#34d399" style={{ flexShrink: 0 }} />
                  <span><strong>11 Bancos BR + Chave Pix</strong> (Inter, Nubank, Itaú...)</span>
                </li>
              </ul>
            </aside>
          </div>
        </section>

        <section id="pagamentos" className="section">
          <div className="container">
            <div className="section__header">
              <span className="pill">
                <CreditCard size={14} />
                Métodos Mais Usados no Brasil
              </span>
              <h2 className="section__title">Receba como o seu cliente prefere pagar</h2>
              <p className="section__sub">
                Cada empresa cadastrada no Marcaí ativa os meios de pagamento ideais para o seu
                público com confirmação automática no agendamento.
              </p>
            </div>

            <div className="grid-2">
              {BRAZILIAN_PAYMENT_METHODS.map((method) => (
                <article key={method.id} className="card">
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 10,
                      marginBottom: 10,
                    }}
                  >
                    <h3 style={{ fontSize: '1.15rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                      {method.id === 'pix' ? <QrCode size={18} color="#34d399" style={{ flexShrink: 0 }} /> : <CreditCard size={18} color="#34d399" style={{ flexShrink: 0 }} />}
                      {method.name}
                    </h3>
                    {method.badge && (
                      <span
                        style={{
                          fontSize: '0.72rem',
                          padding: '4px 10px',
                          borderRadius: 999,
                          background: 'rgba(16, 185, 129, 0.14)',
                          color: '#34d399',
                          fontWeight: 700,
                          whiteSpace: 'nowrap',
                          flexShrink: 0,
                        }}
                      >
                        {method.badge}
                      </span>
                    )}
                  </div>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.93rem', marginBottom: 12 }}>
                    {method.subtitle}
                  </p>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-dim)' }}>
                    Liquidação: <strong style={{ color: 'var(--text)' }}>{method.settlement}</strong>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="bancos" className="section">
          <div className="container">
            <div className="section__header">
              <span className="pill">
                <Landmark size={14} />
                Escolha do Banco de Recebimento
              </span>
              <h2 className="section__title">Inter, Nubank, Itaú e os principais bancos do país</h2>
              <p className="section__sub">
                No painel da empresa, o gestor escolhe o banco onde deseja receber os repasses e
                cadastra sua chave Pix (CNPJ, CPF, e-mail, celular ou aleatória).
              </p>
            </div>

            <div className="bank-grid">
              {BRAZILIAN_BANKS.map((bank) => (
                <div key={bank.code} className="bank-chip">
                  <span className="bank-dot" style={{ background: bank.accent }} />
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.94rem' }}>{bank.shortName}</div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--text-dim)' }}>
                      Código {bank.code} · Pix 24/7
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="planos" className="section">
          <div className="container">
            <div className="section__header">
              <span className="pill">
                <ShieldCheck size={14} />
                Assinatura SaaS (Stripe BRL)
              </span>
              <h2 className="section__title">Planos simples para empresas de qualquer porte</h2>
              <p className="section__sub">
                Assinaturas recorrentes em BRL via Stripe com liberação imediata do painel e do link
                público da sua empresa.
              </p>
            </div>

            <div className="grid-2">
              {SAAS_PLANS.map((plan) => (
                <article
                  key={plan.id}
                  className={`card ${plan.highlighted ? 'card--highlight' : ''}`}
                  style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 22 }}
                >
                  <div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: 8,
                        marginBottom: 10,
                      }}
                    >
                      <h3 style={{ fontSize: '1.35rem' }}>{plan.name}</h3>
                      {plan.highlighted && (
                        <span
                          style={{
                            fontSize: '0.74rem',
                            fontWeight: 700,
                            padding: '4px 10px',
                            borderRadius: 999,
                            background: 'rgba(16, 185, 129, 0.16)',
                            color: '#34d399',
                            whiteSpace: 'nowrap',
                            flexShrink: 0,
                          }}
                        >
                          Recomendado
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: '2.2rem', fontWeight: 800, marginBottom: 8 }}>
                      R$ {plan.priceBrl}
                      <span style={{ fontSize: '0.95rem', fontWeight: 500, color: 'var(--text-muted)' }}>
                        /mês
                      </span>
                    </div>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.93rem', marginBottom: 18 }}>
                      {plan.description}
                    </p>
                    <ul style={{ listStyle: 'none', display: 'grid', gap: 10, fontSize: '0.9rem' }}>
                      {plan.features.map((feat) => (
                        <li key={feat} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                          <CheckCircle2 size={16} color="#34d399" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <PlanCheckoutButton
                    planId={plan.id}
                    priceId={plan.stripePriceId}
                    planName={plan.name}
                    highlighted={plan.highlighted}
                  />
                </article>
              ))}
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
