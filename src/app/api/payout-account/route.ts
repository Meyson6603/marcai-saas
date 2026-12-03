import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { BRAZILIAN_BANKS, type PaymentMethodId, type PixKeyType } from '@/lib/brazilian-banks';
import { normalizeSlug, RESERVED_SLUGS } from '@/lib/pix-brcode';
import { getSupabaseAdmin } from '@/lib/supabase';

interface PayoutPayload {
  organizationName: string;
  segment?: string;
  bankCode: string;
  pixKeyType: PixKeyType;
  pixKey: string;
  accountHolder: string;
  document: string;
  acceptedMethods: PaymentMethodId[];
}

export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json(
        { error: 'Faça login antes de cadastrar uma empresa.' },
        { status: 401 }
      );
    }

    const body = (await request.json()) as PayoutPayload;

    const bank = BRAZILIAN_BANKS.find((b) => b.code === body.bankCode);
    if (!bank) {
      return NextResponse.json({ error: 'Banco inválido.' }, { status: 400 });
    }

    if (!body.pixKey?.trim() || !body.accountHolder?.trim() || !body.document?.trim()) {
      return NextResponse.json(
        { error: 'Preencha chave Pix, titular e CPF/CNPJ.' },
        { status: 400 }
      );
    }

    if (!Array.isArray(body.acceptedMethods) || body.acceptedMethods.length === 0) {
      return NextResponse.json(
        { error: 'Selecione ao menos um método de pagamento.' },
        { status: 400 }
      );
    }

    const slug = normalizeSlug(body.organizationName);
    if (slug.length < 3 || RESERVED_SLUGS.has(slug)) {
      return NextResponse.json(
        { error: 'Escolha um nome de empresa válido.' },
        { status: 400 }
      );
    }

    const supabaseAdmin = getSupabaseAdmin();
    if (supabaseAdmin) {
      const { data: existing } = await supabaseAdmin
        .from('organizations')
        .select('id, owner_user_id')
        .eq('slug', slug)
        .maybeSingle();

      if (existing && existing.owner_user_id !== userId) {
        return NextResponse.json(
          { error: 'Já existe outra empresa cadastrada com este nome/slug.' },
          { status: 403 }
        );
      }

      const { data: org, error: orgError } = await supabaseAdmin
        .from('organizations')
        .upsert(
          {
            clerk_org_id: `tenant_${slug}`,
            owner_user_id: userId,
            name: body.organizationName.trim(),
            slug,
            segment: body.segment?.trim() || 'Serviços',
          },
          { onConflict: 'slug' }
        )
        .select('id, slug')
        .single();

      if (orgError) {
        return NextResponse.json({ error: orgError.message }, { status: 500 });
      }

      const { error: payoutError } = await supabaseAdmin.from('payout_accounts').insert({
        organization_id: org.id,
        bank_code: bank.code,
        bank_name: bank.name,
        pix_key_type: body.pixKeyType,
        pix_key: body.pixKey.trim(),
        account_holder: body.accountHolder.trim(),
        document: body.document.trim(),
        accepted_methods: body.acceptedMethods,
        is_default: true,
      });

      if (payoutError) {
        return NextResponse.json({ error: payoutError.message }, { status: 500 });
      }

      return NextResponse.json({
        persisted: true,
        slug: org.slug,
        organizationId: org.id,
        bankName: bank.shortName,
        message: `Conta ${bank.shortName} (Pix ${body.pixKeyType.toUpperCase()}) salva no Supabase com sucesso!`,
      });
    }

    return NextResponse.json({
      persisted: false,
      slug,
      bankName: bank.shortName,
      message: `Configuração validada para ${bank.shortName}.`,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Erro interno.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
