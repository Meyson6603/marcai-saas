import { clerkClient } from '@clerk/nextjs/server';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function resolveRecipientEmail(
  notificationEmail: string | null | undefined,
  ownerUserId: string
): Promise<string | null> {
  if (notificationEmail?.trim()) {
    return notificationEmail.trim();
  }
  try {
    const client = await clerkClient();
    const user = await client.users.getUser(ownerUserId);
    const primary = user.emailAddresses.find((e) => e.id === user.primaryEmailAddressId);
    return primary?.emailAddress ?? user.emailAddresses[0]?.emailAddress ?? null;
  } catch {
    return null;
  }
}

export async function sendAppointmentNotificationEmail(params: {
  notificationEmail?: string | null;
  ownerUserId: string;
  organizationName: string;
  slug: string;
  clientName: string;
  clientPhone: string;
  serviceName?: string | null;
  scheduledAt: string;
  amountCents: number;
  paymentMethod: string;
  autoConfirmed: boolean;
  origin: string;
}): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) return;

  const to = await resolveRecipientEmail(params.notificationEmail, params.ownerUserId);
  if (!to) return;

  const from =
    process.env.RESEND_FROM_EMAIL?.trim() || 'Marcaí <onboarding@resend.dev>';
  const formattedDate = new Date(params.scheduledAt).toLocaleString('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    dateStyle: 'short',
    timeStyle: 'short',
  });
  const formattedAmount = `R$ ${(params.amountCents / 100).toFixed(2).replace('.', ',')}`;
  const panelUrl = `${params.origin}/${params.slug}/painel`;

  const subject = params.autoConfirmed
    ? `Pix confirmado! Novo agendamento em ${params.organizationName}`
    : `Novo agendamento aguardando confirmação - ${params.organizationName}`;

  const statusText = params.autoConfirmed
    ? 'Pagamento Pix confirmado automaticamente'
    : 'Aguardando você conferir o recebimento e confirmar no painel';

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; background: #0f1115; color: #f4f4f5; padding: 28px; border-radius: 12px; border: 1px solid #27272a;">
      <p style="margin: 0 0 8px; color: #34d399; font-weight: 700; font-size: 13px;">MARCAÍ · NOVO AGENDAMENTO</p>
      <h2 style="margin: 0 0 16px; font-size: 20px; color: #ffffff;">${escapeHtml(params.organizationName)}</h2>
      <p style="margin: 0 0 18px; color: #a1a1aa; font-size: 14px;">${escapeHtml(statusText)}</p>
      <div style="background: #18181b; padding: 16px; border-radius: 10px; border: 1px solid #27272a; margin-bottom: 20px;">
        <p style="margin: 6px 0; font-size: 14px;"><strong>Cliente:</strong> ${escapeHtml(params.clientName)}</p>
        <p style="margin: 6px 0; font-size: 14px;"><strong>WhatsApp:</strong> ${escapeHtml(params.clientPhone)}</p>
        <p style="margin: 6px 0; font-size: 14px;"><strong>Serviço:</strong> ${escapeHtml(params.serviceName || 'Atendimento Padrão')}</p>
        <p style="margin: 6px 0; font-size: 14px;"><strong>Data/Hora:</strong> ${escapeHtml(formattedDate)}</p>
        <p style="margin: 6px 0; font-size: 14px;"><strong>Valor:</strong> ${escapeHtml(formattedAmount)} (${escapeHtml(params.paymentMethod.toUpperCase())})</p>
      </div>
      <a href="${escapeHtml(panelUrl)}" style="display: inline-block; background: #10b981; color: #052e16; font-weight: 700; text-decoration: none; padding: 12px 20px; border-radius: 8px; font-size: 14px;">
        Abrir Painel da Empresa
      </a>
    </div>
  `;

  try {
    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [to],
        subject,
        html,
      }),
    });
  } catch {
    // Do not block booking flow if email delivery fails
  }
}
