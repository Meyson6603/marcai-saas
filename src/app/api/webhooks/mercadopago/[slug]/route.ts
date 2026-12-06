import { NextRequest, NextResponse } from 'next/server';
import { sendAppointmentNotificationEmail } from '@/lib/notifications';
import { getSupabaseAdmin } from '@/lib/supabase';

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const supabase = getSupabaseAdmin();
    if (!supabase) {
      return NextResponse.json({ ok: false }, { status: 500 });
    }

    const body = (await request.json().catch(() => ({}))) as {
      type?: string;
      topic?: string;
      data?: { id?: string | number };
      id?: string | number;
    };

    const queryPaymentId = request.nextUrl.searchParams.get('data.id');
    const paymentId = body.data?.id ?? queryPaymentId ?? body.id;
    const eventType = body.type ?? body.topic ?? request.nextUrl.searchParams.get('type');

    if (!paymentId || (eventType && eventType !== 'payment')) {
      return NextResponse.json({ received: true });
    }

    const { data: org } = await supabase
      .from('organizations')
      .select('id, name, owner_user_id, notification_email')
      .eq('slug', slug)
      .maybeSingle();

    if (!org) {
      return NextResponse.json({ received: true });
    }

    const { data: payout } = await supabase
      .from('payout_accounts')
      .select('mercadopago_access_token')
      .eq('organization_id', org.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    const mpToken = payout?.mercadopago_access_token?.trim();
    if (!mpToken) {
      return NextResponse.json({ received: true });
    }

    const mpRes = await fetch(
      `https://api.mercadopago.com/v1/payments/${encodeURIComponent(String(paymentId))}`,
      {
        headers: { Authorization: `Bearer ${mpToken}` },
        cache: 'no-store',
      }
    );

    if (mpRes.ok) {
      const mpData = (await mpRes.json()) as { status?: string };
      if (mpData.status === 'approved') {
        const { data: existingAppt } = await supabase
          .from('appointments')
          .select('id, payment_status, client_name, client_phone, scheduled_at, amount_cents, payment_method, service_id')
          .eq('organization_id', org.id)
          .eq('external_payment_id', String(paymentId))
          .maybeSingle();

        if (existingAppt && existingAppt.payment_status !== 'paid') {
          await supabase
            .from('appointments')
            .update({ payment_status: 'paid', status: 'confirmed' })
            .eq('id', existingAppt.id)
            .eq('organization_id', org.id);

          const { data: serv } = existingAppt.service_id
            ? await supabase
                .from('services')
                .select('name')
                .eq('id', existingAppt.service_id)
                .maybeSingle()
            : { data: null };

          await sendAppointmentNotificationEmail({
            notificationEmail: org.notification_email,
            ownerUserId: org.owner_user_id,
            organizationName: org.name,
            slug,
            clientName: existingAppt.client_name,
            clientPhone: existingAppt.client_phone,
            serviceName: serv?.name ?? null,
            scheduledAt: existingAppt.scheduled_at,
            amountCents: existingAppt.amount_cents,
            paymentMethod: existingAppt.payment_method,
            autoConfirmed: true,
            origin: request.nextUrl.origin,
          });
        }
      }
    }

    return NextResponse.json({ received: true });
  } catch {
    return NextResponse.json({ received: true });
  }
}
