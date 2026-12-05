'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { SignInButton, SignUpButton, useAuth } from '@clerk/nextjs';
import { Building2, ExternalLink, Lock, PlusCircle } from 'lucide-react';
import { Topbar } from '@/components/Topbar';

interface MyOrg {
  id: string;
  name: string;
  slug: string;
  segment: string;
  plan_tier: string;
  subscription_status: string;
}

export default function DashboardPage() {
  const { isLoaded, isSignedIn } = useAuth();
  const [myOrgs, setMyOrgs] = useState<MyOrg[]>([]);
  const [loadingOrgs, setLoadingOrgs] = useState(true);

  useEffect(() => {
    if (!isSignedIn) return;
    fetch('/api/my-organizations')
      .then((r) => r.json())
      .then((json) => {
        if (Array.isArray(json.organizations)) {
          setMyOrgs(json.organizations);
        }
      })
      .catch(() => {})
      .finally(() => setLoadingOrgs(false));
  }, [isSignedIn]);

  return (
    <>
      <Topbar />
      <main className="section" style={{ borderTop: 'none', paddingTop: 48 }}>
        <div className="container" style={{ maxWidth: 860 }}>
          {!isLoaded ? (
            <div className="card">Verificando sessão...</div>
          ) : !isSignedIn ? (
            <div
              className="card card--highlight"
              style={{ maxWidth: 560, margin: '0 auto', textAlign: 'center', padding: 36 }}
            >
              <Lock size={38} color="#34d399" style={{ margin: '0 auto 14px' }} />
              <h1 style={{ fontSize: '1.6rem', marginBottom: 10 }}>
                Entre ou crie sua conta para ver suas empresas
              </h1>
              <p style={{ color: 'var(--text-muted)', marginBottom: 22 }}>
                Apenas usuários autenticados com assinatura ativa podem gerenciar empresas, agendas
                e contas bancárias de recebimento.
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
          ) : loadingOrgs ? (
            <div className="card">Carregando suas empresas...</div>
          ) : (
            <section className="card card--highlight">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 16,
                  flexWrap: 'wrap',
                  marginBottom: 18,
                }}
              >
                <div>
                  <span className="pill" style={{ marginBottom: 8 }}>
                    <Building2 size={14} />
                    Área do Cliente
                  </span>
                  <h1 style={{ fontSize: '1.5rem' }}>Minhas Empresas</h1>
                </div>
                <Link href="/#planos" className="btn btn-primary">
                  <PlusCircle size={16} />
                  Adicionar Empresa
                </Link>
              </div>

              {myOrgs.length === 0 ? (
                <div
                  style={{
                    padding: 24,
                    borderRadius: 12,
                    border: '1px dashed var(--border)',
                    textAlign: 'center',
                  }}
                >
                  <p style={{ color: 'var(--text-muted)', marginBottom: 16 }}>
                    Você ainda não possui nenhuma empresa com assinatura ativa. Para adicionar sua
                    empresa e liberar o painel de agendamentos, escolha um plano e conclua o
                    pagamento.
                  </p>
                  <Link href="/#planos" className="btn btn-primary">
                    <PlusCircle size={16} />
                    Contratar Plano e Criar Empresa
                  </Link>
                </div>
              ) : (
                <div style={{ display: 'grid', gap: 12 }}>
                  {myOrgs.map((org) => (
                    <div
                      key={org.id}
                      className="bank-chip"
                      style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}
                    >
                      <div>
                        <div style={{ fontWeight: 700 }}>{org.name}</div>
                        <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                          /{org.slug} · Plano {org.plan_tier.toUpperCase()} · Ativa
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        <Link
                          href={`/${org.slug}`}
                          className="btn btn-outline"
                          style={{ padding: '8px 14px' }}
                        >
                          Site Público
                        </Link>
                        <Link
                          href={`/${org.slug}/painel`}
                          className="btn btn-primary"
                          style={{ padding: '8px 16px' }}
                        >
                          <ExternalLink size={15} />
                          Abrir Painel
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}
        </div>
      </main>
    </>
  );
}
