import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import Stripe from 'stripe';
import { BRAZILIAN_BANKS, type PaymentMethodId, type PixKeyType } from '@/lib/brazilian-banks';
import { sendAppointmentNotificationEmail } from '@/lib/notifications';
import { getSupabaseAdmin } from '@/lib/supabase';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const mode = request.nextUrl.searchParams.get('mode');
    const sessionId = request.nextUrl.searchParams.get('session_id');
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

    if (mode === 'check_payment') {
      const appointmentId = request.nextUrl.searchParams.get('appointmentId') ?? '';
      if (!appointmentId) {
        return NextResponse.json({ error: 'appointmentId é obrigatório.' }, { status: 400 });
      }

      const { data: appt } = await supabase
        .from('appointments')
        .select('id, status, payment_status, external_payment_id, client_name, client_phone, scheduled_at, amount_cents, payment_method, service_id')
        .eq('id', appointmentId)
        .eq('organization_id', org.id)
        .maybeSingle();

      if (!appt) {
        return NextResponse.json({ error: 'Agendamento não encontrado.' }, { status: 404 });
      }

      if (appt.payment_status === 'paid' && appt.status === 'confirmed') {
        return NextResponse.json({
          paid: true,
          status: appt.status,
          payment_status: appt.payment_status,
        });
      }

      if (appt.external_payment_id) {
        const { data: payout } = await supabase
          .from('payout_accounts')
          .select('mercadopago_access_token')
          .eq('organization_id', org.id)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();

        const mpToken = payout?.mercadopago_access_token?.trim();
        if (mpToken) {
          try {
            const mpRes = await fetch(
              `https://api.mercadopago.com/v1/payments/${encodeURIComponent(appt.external_payment_id)}`,
              {
                headers: { Authorization: `Bearer ${mpToken}` },
                cache: 'no-store',
              }
            );
            if (mpRes.ok) {
              const mpData = (await mpRes.json()) as { status?: string };
              if (mpData.status === 'approved') {
                await supabase
                  .from('appointments')
                  .update({ payment_status: 'paid', status: 'confirmed' })
                  .eq('id', appt.id)
                  .eq('organization_id', org.id);

                const { data: serv } = appt.service_id
                  ? await supabase
                      .from('services')
                      .select('name')
                      .eq('id', appt.service_id)
                      .maybeSingle()
                  : { data: null };

                await sendAppointmentNotificationEmail({
                  notificationEmail: org.notification_email,
                  ownerUserId: org.owner_user_id,
                  organizationName: org.name,
                  slug: org.slug,
                  clientName: appt.client_name,
                  clientPhone: appt.client_phone,
                  serviceName: serv?.name ?? null,
                  scheduledAt: appt.scheduled_at,
                  amountCents: appt.amount_cents,
                  paymentMethod: appt.payment_method,
                  autoConfirmed: true,
                  origin: request.nextUrl.origin,
                });

                return NextResponse.json({
                  paid: true,
                  status: 'confirmed',
                  payment_status: 'paid',
                });
              }
            }
          } catch {
            // Keep pending if temporary network error
          }
        }
      }

      return NextResponse.json({
        paid: false,
        status: appt.status,
        payment_status: appt.payment_status,
      });
    }

    if (mode === 'public') {
      if (org.subscription_status !== 'active') {
        return NextResponse.json(
          { error: 'Esta empresa ainda não possui uma assinatura ativa.' },
          { status: 402 }
        );
      }

      const recentCutoff = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
      const [payoutRes, profRes, servRes, apptRes] = await Promise.all([
        supabase
          .from('payout_accounts')
          .select('bank_name, pix_key_type, pix_key, accepted_methods, mercadopago_access_token')
          .eq('organization_id', org.id)
          .order('created_at', { ascending: false })
          .limit(1),
        supabase
          .from('professionals')
          .select('id, name, role')
          .eq('organization_id', org.id)
          .order('created_at', { ascending: true }),
        supabase
          .from('services')
          .select('id, name, duration_minutes, price_cents')
          .eq('organization_id', org.id)
          .order('created_at', { ascending: true }),
        supabase
          .from('appointments')
          .select('scheduled_at, professional_id, service_id, status')
          .eq('organization_id', org.id)
          .neq('status', 'cancelled')
          .gte('scheduled_at', recentCutoff),
      ]);

      const serviceDurationMap = new Map<string, number>(
        (servRes.data ?? []).map((s) => [s.id, s.duration_minutes])
      );
      const defaultDuration = org.slot_interval_minutes ?? 45;
      const bookedSlots = (apptRes.data ?? []).map((a) => ({
        scheduled_at: a.scheduled_at,
        professional_id: a.professional_id,
        duration_minutes: (a.service_id && serviceDurationMap.get(a.service_id)) || defaultDuration,
      }));

      return NextResponse.json({
        organization: {
          id: org.id,
          name: org.name,
          slug: org.slug,
          segment: org.segment,
          open_hour: org.open_hour,
          close_hour: org.close_hour,
          slot_interval_minutes: org.slot_interval_minutes,
          whatsapp_phone: org.whatsapp_phone ?? null,
          deposit_percent: org.deposit_percent === 50 ? 50 : 100,
        },
        payoutAccount: payoutRes.data?.[0]
          ? {
              bank_name: payoutRes.data[0].bank_name,
              pix_key_type: payoutRes.data[0].pix_key_type,
              pix_key: payoutRes.data[0].pix_key,
              accepted_methods: payoutRes.data[0].accepted_methods,
              has_mercadopago: Boolean(payoutRes.data[0].mercadopago_access_token?.trim()),
            }
          : null,
        professionals: profRes.data ?? [],
        services: servRes.data ?? [],
        bookedSlots,
      });
    }

    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json(
        { error: 'Faça login para acessar o painel desta empresa.' },
        { status: 401 }
      );
    }

    if (org.owner_user_id !== userId) {
      return NextResponse.json(
        { error: 'Acesso negado: esta empresa pertence a outra conta.' },
        { status: 403 }
      );
    }

    let currentOrg = org;
    if (sessionId && process.env.STRIPE_SECRET_KEY && org.subscription_status !== 'active') {
      try {
        const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
        const session = await stripe.checkout.sessions.retrieve(sessionId);
        if (session.payment_status === 'paid' || session.status === 'complete') {
          const { data: updated } = await supabase
            .from('organizations')
            .update({
              subscription_status: 'active',
              stripe_customer_id: typeof session.customer === 'string' ? session.customer : null,
              stripe_subscription_id:
                typeof session.subscription === 'string' ? session.subscription : null,
            })
            .eq('id', org.id)
            .select('*')
            .single();
          if (updated) currentOrg = updated;
        }
      } catch {
        // Keep current status if session lookup fails
      }
    }

    if (currentOrg.subscription_status !== 'active') {
      return NextResponse.json(
        { error: 'Assinatura pendente. Conclua o pagamento do plano para liberar o painel.' },
        { status: 402 }
      );
    }

    const [payoutRes, profRes, servRes, apptRes] = await Promise.all([
      supabase
        .from('payout_accounts')
        .select('*')
        .eq('organization_id', currentOrg.id)
        .order('created_at', { ascending: false })
        .limit(1),
      supabase
        .from('professionals')
        .select('*')
        .eq('organization_id', currentOrg.id)
        .order('created_at', { ascending: true }),
      supabase
        .from('services')
        .select('*')
        .eq('organization_id', currentOrg.id)
        .order('created_at', { ascending: true }),
      supabase
        .from('appointments')
        .select('*')
        .eq('organization_id', currentOrg.id)
        .order('scheduled_at', { ascending: true }),
    ]);

    return NextResponse.json({
      organization: currentOrg,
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
      .select('id, name, owner_user_id, subscription_status, slot_interval_minutes, notification_email, deposit_percent')
      .eq('slug', slug)
      .single();

    if (orgError || !org) {
      return NextResponse.json({ error: 'Empresa não encontrada.' }, { status: 404 });
    }

    const body = (await request.json()) as Record<string, unknown>;
    const action = body.action as string;

    if (action === 'create_appointment') {
      if (org.subscription_status !== 'active') {
        return NextResponse.json(
          { error: 'Esta empresa ainda não possui uma assinatura ativa.' },
          { status: 402 }
        );
      }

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

      const scheduledDate = new Date(scheduledAt);
      if (Number.isNaN(scheduledDate.getTime()) || scheduledDate.getTime() <= Date.now()) {
        return NextResponse.json(
          { error: 'Não é possível agendar um horário no passado.' },
          { status: 400 }
        );
      }

      const defaultDuration = org.slot_interval_minutes ?? 45;
      const [servicesRes, profsRes, activeApptsRes] = await Promise.all([
        supabase
          .from('services')
          .select('id, name, duration_minutes, price_cents')
          .eq('organization_id', org.id),
        supabase
          .from('professionals')
          .select('id')
          .eq('organization_id', org.id)
          .order('created_at', { ascending: true }),
        supabase
          .from('appointments')
          .select('scheduled_at, professional_id, service_id')
          .eq('organization_id', org.id)
          .neq('status', 'cancelled')
          .gte('scheduled_at', new Date(scheduledDate.getTime() - 12 * 60 * 60 * 1000).toISOString())
          .lte('scheduled_at', new Date(scheduledDate.getTime() + 12 * 60 * 60 * 1000).toISOString()),
      ]);

      const serviceDurationMap = new Map<string, number>(
        (servicesRes.data ?? []).map((s) => [s.id, s.duration_minutes])
      );
      const newDurationMin = (serviceId && serviceDurationMap.get(serviceId)) || defaultDuration;
      const candStart = scheduledDate.getTime();
      const candEnd = candStart + newDurationMin * 60_000;

      const overlaps = (appt: {
        scheduled_at: string;
        service_id: string | null;
      }): boolean => {
        const apptStart = new Date(appt.scheduled_at).getTime();
        const apptDur =
          (appt.service_id && serviceDurationMap.get(appt.service_id)) || defaultDuration;
        const apptEnd = apptStart + apptDur * 60_000;
        return candStart < apptEnd && apptStart < candEnd;
      };

      const activeAppts = activeApptsRes.data ?? [];
      const profList = profsRes.data ?? [];
      let resolvedProfessionalId = professionalId;

      if (professionalId) {
        const hasConflict = activeAppts.some(
          (a) => (a.professional_id === professionalId || a.professional_id === null) && overlaps(a)
        );
        if (hasConflict) {
          return NextResponse.json(
            {
              error:
                'Este horário conflita com outro agendamento já marcado para este profissional.',
            },
            { status: 409 }
          );
        }
      } else if (profList.length > 0) {
        const freeProf = profList.find(
          (p) =>
            !activeAppts.some(
              (a) => (a.professional_id === p.id || a.professional_id === null) && overlaps(a)
            )
        );
        if (!freeProf) {
          return NextResponse.json(
            { error: 'Horário indisponível: todos os profissionais estão ocupados nesse intervalo.' },
            { status: 409 }
          );
        }
        resolvedProfessionalId = freeProf.id;
      } else if (activeAppts.some((a) => overlaps(a))) {
        return NextResponse.json(
          { error: 'Este horário já está ocupado por outro agendamento.' },
          { status: 409 }
        );
      }

      const matchedService = serviceId
        ? servicesRes.data?.find((s) => s.id === serviceId)
        : undefined;
      const totalAmountCents = matchedService?.price_cents ?? (amountCents > 0 ? amountCents : 7500);
      const depositPercent = org.deposit_percent === 50 ? 50 : 100;
      const chargeAmountCents =
        depositPercent === 50 ? Math.round(totalAmountCents * 0.5) : totalAmountCents;

      let externalPaymentId: string | null = null;
      let mercadopagoData: { paymentId: string; qrCode: string; qrCodeBase64: string } | null =
        null;

      if (paymentMethod === 'pix') {
        const { data: payout } = await supabase
          .from('payout_accounts')
          .select('mercadopago_access_token')
          .eq('organization_id', org.id)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();

        const mpToken = payout?.mercadopago_access_token?.trim();
        if (mpToken) {
          const mpRes = await fetch('https://api.mercadopago.com/v1/payments', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${mpToken}`,
              'X-Idempotency-Key': crypto.randomUUID(),
            },
            body: JSON.stringify({
              transaction_amount: Number((chargeAmountCents / 100).toFixed(2)),
              description: `Agendamento ${org.name} - ${clientName}`,
              payment_method_id: 'pix',
              payer: {
                email: `cliente+${Date.now()}@marcai.app`,
                first_name: clientName.split(' ')[0] || clientName,
              },
              notification_url: `${request.nextUrl.origin}/api/webhooks/mercadopago/${slug}`,
            }),
          });

          const mpJson = (await mpRes.json()) as {
            id?: number | string;
            message?: string;
            point_of_interaction?: {
              transaction_data?: {
                qr_code?: string;
                qr_code_base64?: string;
              };
            };
          };

          if (!mpRes.ok || !mpJson.id) {
            return NextResponse.json(
              {
                error:
                  mpJson.message ||
                  'Erro ao gerar cobrança Pix no Mercado Pago. Confira o Access Token no painel.',
              },
              { status: 400 }
            );
          }

          externalPaymentId = String(mpJson.id);
          mercadopagoData = {
            paymentId: externalPaymentId,
            qrCode: mpJson.point_of_interaction?.transaction_data?.qr_code ?? '',
            qrCodeBase64: mpJson.point_of_interaction?.transaction_data?.qr_code_base64 ?? '',
          };
        }
      }

      const { data, error } = await supabase
        .from('appointments')
        .insert({
          organization_id: org.id,
          service_id: serviceId,
          professional_id: resolvedProfessionalId,
          client_name: clientName,
          client_phone: clientPhone,
          scheduled_at: scheduledAt,
          amount_cents: chargeAmountCents,
          total_amount_cents: totalAmountCents,
          payment_method: paymentMethod,
          payment_status: 'pending',
          status: 'pending_payment',
          external_payment_id: externalPaymentId,
        })
        .select('*')
        .single();
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });

      if (!mercadopagoData) {
        const matchedServiceName = serviceId
          ? servicesRes.data?.find((s) => s.id === serviceId)?.name ?? null
          : null;
        await sendAppointmentNotificationEmail({
          notificationEmail: org.notification_email,
          ownerUserId: org.owner_user_id,
          organizationName: org.name,
          slug,
          clientName,
          clientPhone,
          serviceName: matchedServiceName,
          scheduledAt,
          amountCents: chargeAmountCents,
          paymentMethod,
          autoConfirmed: false,
          origin: request.nextUrl.origin,
        });
      }

      return NextResponse.json({ appointment: data, mercadopago: mercadopagoData });
    }

    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
    }
    if (org.owner_user_id !== userId) {
      return NextResponse.json(
        { error: 'Acesso negado: apenas o dono desta empresa pode alterá-la.' },
        { status: 403 }
      );
    }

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

    if (action === 'update_business_hours') {
      const openHour = String(body.openHour ?? '09:00');
      const closeHour = String(body.closeHour ?? '19:00');
      const slotIntervalMinutes = Number(body.slotIntervalMinutes ?? 45);
      const notificationEmail =
        typeof body.notificationEmail === 'string'
          ? body.notificationEmail.trim() || null
          : undefined;
      const whatsappPhone =
        typeof body.whatsappPhone === 'string'
          ? body.whatsappPhone.replace(/\D/g, '') || null
          : undefined;
      const depositPercent =
        body.depositPercent !== undefined
          ? Number(body.depositPercent) === 50
            ? 50
            : 100
          : undefined;

      const updatePayload: Record<string, unknown> = {
        open_hour: openHour,
        close_hour: closeHour,
        slot_interval_minutes: slotIntervalMinutes,
      };
      if (notificationEmail !== undefined) {
        updatePayload.notification_email = notificationEmail;
      }
      if (whatsappPhone !== undefined) {
        updatePayload.whatsapp_phone = whatsappPhone;
      }
      if (depositPercent !== undefined) {
        updatePayload.deposit_percent = depositPercent;
      }

      const { data, error } = await supabase
        .from('organizations')
        .update(updatePayload)
        .eq('id', org.id)
        .select('*')
        .single();
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ organization: data });
    }

    if (action === 'save_payout_account') {
      const bankCode = String(body.bankCode ?? '077');
      const bank = BRAZILIAN_BANKS.find((b) => b.code === bankCode);
      if (!bank) {
        return NextResponse.json({ error: 'Banco inválido.' }, { status: 400 });
      }
      const pixKeyType = String(body.pixKeyType ?? 'cnpj') as PixKeyType;
      const pixKey = String(body.pixKey ?? '').trim();
      const accountHolder = String(body.accountHolder ?? '').trim();
      const document = String(body.document ?? '').trim();
      const acceptedMethods = (body.acceptedMethods ?? ['pix']) as PaymentMethodId[];
      const incomingMpToken =
        typeof body.mercadopagoAccessToken === 'string'
          ? body.mercadopagoAccessToken.trim()
          : '';
      const clearMercadopago = body.clearMercadopago === true;

      if (!pixKey || !accountHolder || !document) {
        return NextResponse.json(
          { error: 'Preencha chave Pix, titular e CPF/CNPJ.' },
          { status: 400 }
        );
      }

      let finalMpToken: string | null = null;
      if (!clearMercadopago) {
        if (incomingMpToken) {
          finalMpToken = incomingMpToken;
        } else {
          const { data: prevPayout } = await supabase
            .from('payout_accounts')
            .select('mercadopago_access_token')
            .eq('organization_id', org.id)
            .order('created_at', { ascending: false })
            .limit(1)
            .maybeSingle();
          finalMpToken = prevPayout?.mercadopago_access_token ?? null;
        }
      }

      const { data, error } = await supabase
        .from('payout_accounts')
        .insert({
          organization_id: org.id,
          bank_code: bank.code,
          bank_name: bank.name,
          pix_key_type: pixKeyType,
          pix_key: pixKey,
          account_holder: accountHolder,
          document,
          accepted_methods: acceptedMethods,
          mercadopago_access_token: finalMpToken,
          is_default: true,
        })
        .select('*')
        .single();
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ payoutAccount: data });
    }

    if (action === 'update_appointment_status') {
      const appointmentId = String(body.appointmentId ?? '');
      const status = String(body.status ?? 'confirmed');
      const paymentStatus = body.paymentStatus ? String(body.paymentStatus) : undefined;
      const patch: Record<string, string> = { status };
      if (paymentStatus) patch.payment_status = paymentStatus;

      const { data, error } = await supabase
        .from('appointments')
        .update(patch)
        .eq('id', appointmentId)
        .eq('organization_id', org.id)
        .select('*')
        .single();
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ appointment: data });
    }

    if (action === 'delete_appointment') {
      const appointmentId = String(body.appointmentId ?? '');
      if (!appointmentId) {
        return NextResponse.json({ error: 'appointmentId é obrigatório.' }, { status: 400 });
      }
      const { error } = await supabase
        .from('appointments')
        .delete()
        .eq('id', appointmentId)
        .eq('organization_id', org.id);
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ deleted: true });
    }

    if (action === 'delete_professional') {
      const professionalId = String(body.professionalId ?? '');
      if (!professionalId) {
        return NextResponse.json({ error: 'professionalId é obrigatório.' }, { status: 400 });
      }
      const { error } = await supabase
        .from('professionals')
        .delete()
        .eq('id', professionalId)
        .eq('organization_id', org.id);
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ deleted: true });
    }

    if (action === 'delete_service') {
      const serviceId = String(body.serviceId ?? '');
      if (!serviceId) {
        return NextResponse.json({ error: 'serviceId é obrigatório.' }, { status: 400 });
      }
      const { error } = await supabase
        .from('services')
        .delete()
        .eq('id', serviceId)
        .eq('organization_id', org.id);
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ deleted: true });
    }

    return NextResponse.json({ error: 'Ação inválida.' }, { status: 400 });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Erro interno.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
