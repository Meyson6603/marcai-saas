import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import Stripe from 'stripe';
import { normalizeSlug, RESERVED_SLUGS } from '@/lib/pix-brcode';
import { SAAS_PLANS } from '@/lib/stripe-plans';
import { getSupabaseAdmin } from '@/lib/supabase';

interface CheckoutBody {
  priceId?: string;
  planId?: string;
  planName?: string;
  companyName?: string;
  slug?: string;
  segment?: string;
}

export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json(
        { error: 'Você precisa estar logado para contratar um plano.' },
        { status: 401 }
      );
    }

    const body = (await request.json()) as CheckoutBody;
    const priceId = body.priceId;
    if (!priceId) {
      return NextResponse.json({ error: 'priceId é obrigatório.' }, { status: 400 });
    }

    const slug = normalizeSlug(body.slug ?? body.companyName ?? '');
    if (slug.length < 3 || RESERVED_SLUGS.has(slug)) {
      return NextResponse.json(
        { error: 'Escolha um slug válido com pelo menos 3 caracteres.' },
        { status: 400 }
      );
    }

    const companyName = (body.companyName ?? '').trim() || slug;
    const segment = (body.segment ?? '').trim() || 'barbearia';
    const matchedPlan = SAAS_PLANS.find(
      (plan) => plan.id === body.planId || plan.stripePriceId === priceId
    );
    const planTier =
      matchedPlan?.id ??
      (body.planId === 'pro' ? 'pro' : body.planId === 'teste' ? 'teste' : 'starter');

    const supabase = getSupabaseAdmin();
    if (supabase) {
      const { data: existing } = await supabase
        .from('organizations')
        .select('id, owner_user_id, subscription_status')
        .eq('slug', slug)
        .maybeSingle();

      if (
        existing &&
        existing.owner_user_id !== userId &&
        existing.subscription_status === 'active'
      ) {
        return NextResponse.json(
          { error: 'Este slug já está em uso por outra empresa.' },
          { status: 409 }
        );
      }

      const { error: upsertError } = await supabase.from('organizations').upsert(
        {
          clerk_org_id: `tenant_${slug}`,
          owner_user_id: userId,
          name: companyName,
          slug,
          segment,
          plan_tier: planTier,
          subscription_status: 'pending_payment',
        },
        { onConflict: 'slug' }
      );

      if (upsertError) {
        return NextResponse.json({ error: upsertError.message }, { status: 500 });
      }
    }

    const secretKey = process.env.STRIPE_SECRET_KEY;
    const origin = request.nextUrl.origin;

    if (!secretKey) {
      return NextResponse.json({
        url: matchedPlan?.testPaymentLink || `${origin}/${slug}/painel?checkout=success`,
      });
    }

    const stripe = new Stripe(secretKey);
    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      line_items: [
        matchedPlan
          ? {
              price_data: {
                currency: 'brl',
                product_data: {
                  name: matchedPlan.name,
                  description: matchedPlan.description,
                },
                unit_amount: matchedPlan.priceCents,
                recurring: { interval: 'month' },
              },
              quantity: 1,
            }
          : { price: priceId, quantity: 1 },
      ],
      metadata: {
        slug,
        companyName,
        planTier,
        ownerUserId: userId,
      },
      success_url: `${origin}/${slug}/painel?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/#planos`,
      locale: 'pt-BR',
    });

    return NextResponse.json({ url: session.url, sessionId: session.id, slug });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Erro ao criar checkout.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
