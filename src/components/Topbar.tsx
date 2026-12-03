'use client';

import Link from 'next/link';
import { CalendarCheck2, LayoutDashboard } from 'lucide-react';
import { SignInButton, SignUpButton, UserButton, useAuth } from '@clerk/nextjs';

function ClerkAuthControls() {
  const { isSignedIn } = useAuth();

  if (isSignedIn) {
    return <UserButton />;
  }

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <SignInButton mode="modal">
        <button type="button" className="btn btn-outline" style={{ padding: '10px 16px' }}>
          Entrar
        </button>
      </SignInButton>
      <SignUpButton mode="modal">
        <button type="button" className="btn btn-primary" style={{ padding: '10px 16px' }}>
          Criar Conta
        </button>
      </SignUpButton>
    </div>
  );
}

export function Topbar() {
  const hasClerk = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);

  return (
    <header className="topbar">
      <div className="container topbar__inner">
        <Link href="/" className="brand">
          <span className="brand__badge">
            <CalendarCheck2 size={20} />
          </span>
          <span>Marcaí</span>
        </Link>

        <nav className="nav" aria-label="Navegação principal">
          <Link href="/#pagamentos">Pagamentos BR</Link>
          <Link href="/#bancos">Bancos Parceiros</Link>
          <Link href="/#planos">Planos SaaS</Link>
        </nav>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Link href="/dashboard" className="btn btn-outline" style={{ padding: '10px 16px' }}>
            <LayoutDashboard size={16} />
            Painel
          </Link>

          {hasClerk && <ClerkAuthControls />}
        </div>
      </div>
    </header>
  );
}
