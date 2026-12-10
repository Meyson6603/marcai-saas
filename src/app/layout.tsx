import type { Metadata } from 'next';
import { ClerkProvider } from '@clerk/nextjs';
import { Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-sans',
});

export const metadata: Metadata = {
  metadataBase: new URL('https://marcai-saas.vercel.app'),
  title: 'Marcaí | SaaS de Agendamento & Pagamentos para Empresas no Brasil',
  description:
    'Plataforma multi-tenant para barbearias, clínicas e estúdios agendarem clientes com Pix, Cartão, Boleto e recebimento direto no banco escolhido.',
  openGraph: {
    title: 'Marcaí | Agendamento Online & Pix Direto no Seu Banco',
    description:
      'Tenha seu site exclusivo de agendamentos com Pix, sinal de 50% ou 100% e painel completo para sua equipe.',
    url: 'https://marcai-saas.vercel.app',
    siteName: 'Marcaí',
    locale: 'pt_BR',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Marcaí | Agendamento Online & Pix Direto no Seu Banco',
    description:
      'Tenha seu site exclusivo de agendamentos com Pix, sinal de 50% ou 100% e painel completo para sua equipe.',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const publishableKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;

  const content = (
    <html lang="pt-BR" className={plusJakarta.variable}>
      <body>{children}</body>
    </html>
  );

  if (!publishableKey) {
    return content;
  }

  return <ClerkProvider publishableKey={publishableKey}>{content}</ClerkProvider>;
}
