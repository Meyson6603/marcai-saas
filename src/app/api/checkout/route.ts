import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';

export async function POST(request: NextRequest) {
  try {
    const { priceId, planName } = (await request.json()) as {
      priceId?: string;
      planName?: string;
    };

    if (!priceId) {
      return NextResponse.json({ error: 'priceId é obrigatório.' }, { status: 400 });
    }

    const secretKey = process.env.STRIPE_SECRET_KEY;
    const origin = request.nextUrl.origin;

    if (!secretKey) {
      return NextResponse.json({
        mode: 'test_preview',
        priceId,
        planName,
        stripeAccount: 'acct_1UibyGRa5d2QEnM7',
        message: `Plano ${planName ?? priceId} pronto no Stripe (conta Marcaí - Modo Teste). Adicione STRIPE_SECRET_KEY nas variáveis de ambiente para redirecionar ao Checkout ao vivo.`,
      });
    }

    const stripe = new Stripe(secretKey);
    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${origin}/dashboard?checkout=success`,
      cancel_url: `${origin}/#planos?checkout=canceled`,
      locale: 'pt-BR',
    });

    return NextResponse.json({ url: session.url, sessionId: session.id });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Erro ao criar checkout.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
