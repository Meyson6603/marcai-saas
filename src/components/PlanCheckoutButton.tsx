'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { SignInButton, SignUpButton, useAuth } from '@clerk/nextjs';
import { ArrowRight, CheckCircle2, Globe, Loader2, Lock, X, XCircle } from 'lucide-react';

interface PlanCheckoutButtonProps {
  planId: 'starter' | 'pro' | 'teste';
  priceId: string;
  planName: string;
  highlighted?: boolean;
}

const SEGMENTS = [
  'Barbearia',
  'Salão de Beleza',
  'Design de Unhas',
  'Estética & Sobrancelha',
  'Clínica / Saúde',
  'Outro',
];

function toSlug(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 48);
}

export function PlanCheckoutButton({
  planId,
  priceId,
  planName,
  highlighted,
}: PlanCheckoutButtonProps) {
  const { isSignedIn } = useAuth();
  const [open, setOpen] = useState(false);
  const [companyName, setCompanyName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugEdited, setSlugEdited] = useState(false);
  const [segment, setSegment] = useState(SEGMENTS[0]);
  const [checkingSlug, setCheckingSlug] = useState(false);
  const [slugAvailable, setSlugAvailable] = useState<boolean | null>(null);
  const [slugReason, setSlugReason] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !isSignedIn || !slug || slug.length < 3) {
      return;
    }

    const timer = setTimeout(async () => {
      setCheckingSlug(true);
      try {
        const res = await fetch(`/api/slug-check?slug=${encodeURIComponent(slug)}`);
        const data = await res.json();
        setSlugAvailable(Boolean(data.available));
        setSlugReason(data.reason ?? null);
      } catch {
        setSlugAvailable(null);
      } finally {
        setCheckingSlug(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [open, isSignedIn, slug]);

  const handleCompanyChange = (value: string) => {
    setCompanyName(value);
    if (!slugEdited) {
      setSlug(toSlug(value));
    }
  };

  const handleCheckout = async (event: FormEvent) => {
    event.preventDefault();
    if (!isSignedIn || !slug || slug.length < 3 || slugAvailable === false) return;

    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          planId,
          priceId,
          planName,
          companyName,
          slug,
          segment,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? 'Erro ao iniciar pagamento.');
        return;
      }
      if (data.url) {
        window.location.href = data.url;
      }
    } catch {
      setError('Não foi possível conectar ao Stripe agora.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        type="button"
        className={`btn ${highlighted ? 'btn-primary' : 'btn-outline'}`}
        style={{ width: '100%' }}
        onClick={() => setOpen(true)}
      >
        <ArrowRight size={17} />
        Assinar {planName}
      </button>

      {open && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 80,
            background: 'rgba(5, 5, 8, 0.8)',
            backdropFilter: 'blur(8px)',
            display: 'grid',
            placeItems: 'center',
            padding: 20,
          }}
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <div className="card card--highlight" style={{ width: '100%', maxWidth: 500 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div>
                <span className="pill" style={{ marginBottom: 6 }}>
                  {planName}
                </span>
                <h3 style={{ fontSize: '1.35rem' }}>
                  {isSignedIn ? 'Escolha o endereço do seu site' : 'Crie sua conta para continuar'}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Fechar"
                onClick={() => setOpen(false)}
                style={{ padding: 6, color: 'var(--text-muted)' }}
              >
                <X size={20} />
              </button>
            </div>

            {!isSignedIn ? (
              <div style={{ display: 'grid', gap: 16 }}>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.94rem' }}>
                  <Lock size={15} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                  Para garantir que sua empresa e seu slug fiquem vinculados à sua conta, entre ou
                  crie seu acesso antes de ir para o pagamento.
                </p>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <SignUpButton mode="modal">
                    <button type="button" className="btn btn-primary" style={{ flex: 1 }}>
                      Criar Conta Grátis
                    </button>
                  </SignUpButton>
                  <SignInButton mode="modal">
                    <button type="button" className="btn btn-outline" style={{ flex: 1 }}>
                      Já tenho conta (Entrar)
                    </button>
                  </SignInButton>
                </div>
              </div>
            ) : (
              <form onSubmit={handleCheckout} style={{ display: 'grid', gap: 16 }}>
                <div className="field">
                  <label htmlFor={`company-${planId}`}>Nome da Empresa</label>
                  <input
                    id={`company-${planId}`}
                    className="input"
                    placeholder="Ex: Studio Isabelle Unhas"
                    value={companyName}
                    onChange={(e) => handleCompanyChange(e.target.value)}
                    required
                  />
                </div>

                <div className="field">
                  <label htmlFor={`segment-${planId}`}>Segmento</label>
                  <select
                    id={`segment-${planId}`}
                    className="select"
                    value={segment}
                    onChange={(e) => setSegment(e.target.value)}
                  >
                    {SEGMENTS.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field">
                  <label htmlFor={`slug-${planId}`}>Seu link público (slug)</label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: '0.84rem', color: 'var(--text-dim)', whiteSpace: 'nowrap' }}>
                      <Globe size={14} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                      marcai-saas.vercel.app/
                    </span>
                    <input
                      id={`slug-${planId}`}
                      className="input"
                      placeholder="studio-isabelle"
                      value={slug}
                      onChange={(e) => {
                        setSlugEdited(true);
                        setSlug(toSlug(e.target.value));
                      }}
                      required
                    />
                  </div>
                  {slug.length >= 3 && (
                    <div style={{ fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: 6 }}>
                      {checkingSlug ? (
                        <span style={{ color: 'var(--text-muted)' }}>Verificando disponibilidade...</span>
                      ) : slugAvailable ? (
                        <span style={{ color: '#34d399', display: 'flex', alignItems: 'center', gap: 6 }}>
                          <CheckCircle2 size={15} />
                          Endereço /{slug} disponível!
                        </span>
                      ) : slugAvailable === false ? (
                        <span style={{ color: '#f87171', display: 'flex', alignItems: 'center', gap: 6 }}>
                          <XCircle size={15} />
                          {slugReason ?? 'Endereço indisponível.'}
                        </span>
                      ) : null}
                    </div>
                  )}
                </div>

                {error && <div style={{ fontSize: '0.85rem', color: '#f87171' }}>{error}</div>}

                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={loading || checkingSlug || slugAvailable === false || slug.length < 3}
                >
                  {loading ? <Loader2 size={17} /> : <ArrowRight size={17} />}
                  {loading ? 'Indo para o Stripe...' : 'Ir para Pagamento no Stripe'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
