import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const supabase = getSupabaseAdmin();
    if (!supabase) {
      return NextResponse.json(
        { error: 'SUPABASE_SERVICE_ROLE_KEY não configurada.' },
        { status: 500 }
      );
    }

    const { data: org, error: orgError } = await supabase
      .from('organizations')
      .select('*')
      .eq('slug', slug)
      .single();

    if (orgError || !org) {
      return NextResponse.json({ error: 'Empresa não encontrada.' }, { status: 404 });
    }

    const [payoutRes, profRes, servRes, apptRes] = await Promise.all([
      supabase
        .from('payout_accounts')
        .select('*')
        .eq('organization_id', org.id)
        .order('created_at', { ascending: false })
        .limit(1),
      supabase
        .from('professionals')
        .select('*')
        .eq('organization_id', org.id)
        .order('created_at', { ascending: true }),
      supabase
        .from('services')
        .select('*')
        .eq('organization_id', org.id)
        .order('created_at', { ascending: true }),
      supabase
        .from('appointments')
        .select('*')
        .eq('organization_id', org.id)
        .order('scheduled_at', { ascending: true }),
    ]);

    return NextResponse.json({
      organization: org,
      payoutAccount: payoutRes.data?.[0] ?? null,
      professionals: profRes.data ?? [],
      services: servRes.data ?? [],
      appointments: apptRes.data ?? [],
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Erro ao carregar empresa.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const supabase = getSupabaseAdmin();
    if (!supabase) {
      return NextResponse.json(
        { error: 'SUPABASE_SERVICE_ROLE_KEY não configurada.' },
        { status: 500 }
      );
    }

    const { data: org, error: orgError } = await supabase
      .from('organizations')
      .select('id')
      .eq('slug', slug)
      .single();

    if (orgError || !org) {
      return NextResponse.json({ error: 'Empresa não encontrada.' }, { status: 404 });
    }

    const body = (await request.json()) as Record<string, unknown>;
    const action = body.action as string;

    if (action === 'add_professional') {
      const name = String(body.name ?? '').trim();
      const role = String(body.role ?? '').trim() || 'Especialista';
      if (!name) {
        return NextResponse.json({ error: 'Nome do profissional é obrigatório.' }, { status: 400 });
      }
      const { data, error } = await supabase
        .from('professionals')
        .insert({ organization_id: org.id, name, role })
        .select('*')
        .single();
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ professional: data });
    }

    if (action === 'add_service') {
      const name = String(body.name ?? '').trim();
      const description = String(body.description ?? '').trim();
      const durationMinutes = Number(body.durationMinutes ?? 45);
      const priceReais = Number(body.priceReais ?? 0);
      if (!name || priceReais <= 0) {
        return NextResponse.json({ error: 'Informe nome e valor do serviço.' }, { status: 400 });
      }
      const { data, error } = await supabase
        .from('services')
        .insert({
          organization_id: org.id,
          name,
          description: description || null,
          duration_minutes: durationMinutes,
          price_cents: Math.round(priceReais * 100),
        })
        .select('*')
        .single();
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ service: data });
    }

    if (action === 'create_appointment') {
      const serviceId = body.serviceId ? String(body.serviceId) : null;
      const professionalId = body.professionalId ? String(body.professionalId) : null;
      const clientName = String(body.clientName ?? '').trim();
      const clientPhone = String(body.clientPhone ?? '').trim();
      const scheduledAt = String(body.scheduledAt ?? '');
      const amountCents = Number(body.amountCents ?? 0);
      const paymentMethod = String(body.paymentMethod ?? 'pix');

      if (!clientName || !clientPhone || !scheduledAt) {
        return NextResponse.json(
          { error: 'Preencha nome, WhatsApp e horário.' },
          { status: 400 }
        );
      }

      const { data, error } = await supabase
        .from('appointments')
        .insert({
          organization_id: org.id,
          service_id: serviceId,
          professional_id: professionalId,
          client_name: clientName,
          client_phone: clientPhone,
          scheduled_at: scheduledAt,
          amount_cents: amountCents,
          payment_method: paymentMethod,
          payment_status: paymentMethod === 'pix' ? 'paid' : 'pending',
          status: 'confirmed',
        })
        .select('*')
        .single();
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ appointment: data });
    }

    if (action === 'update_appointment_status') {
      const appointmentId = String(body.appointmentId ?? '');
      const status = String(body.status ?? 'confirmed');
      const { data, error } = await supabase
        .from('appointments')
        .update({ status })
        .eq('id', appointmentId)
        .eq('organization_id', org.id)
        .select('*')
        .single();
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ appointment: data });
    }

    return NextResponse.json({ error: 'Ação inválida.' }, { status: 400 });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Erro interno.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
