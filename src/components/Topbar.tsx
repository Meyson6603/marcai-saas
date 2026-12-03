'use client';

import Link from 'next/link';
import { CalendarCheck2, LayoutDashboard } from 'lucide-react';
import { SignedIn, SignedOut, SignInButton, UserButton } from '@clerk/nextjs';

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
          <a href="#pagamentos">Pagamentos BR</a>
          <a href="#bancos">Bancos Parceiros</a>
          <a href="#planos">Planos SaaS</a>
        </nav>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Link href="/dashboard" className="btn btn-outline">
            <LayoutDashboard size={16} />
            Painel da Empresa
          </Link>

          {hasClerk && (
            <>
              <SignedOut>
                <SignInButton mode="modal">
                  <button type="button" className="btn btn-primary">
                    Entrar
                  </button>
                </SignInButton>
              </SignedOut>
              <SignedIn>
                <UserButton />
              </SignedIn>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
