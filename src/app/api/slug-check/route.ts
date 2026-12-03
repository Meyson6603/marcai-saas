import { NextRequest, NextResponse } from 'next/server';
import { normalizeSlug, RESERVED_SLUGS } from '@/lib/pix-brcode';
import { getSupabaseAdmin } from '@/lib/supabase';

export async function GET(request: NextRequest) {
  const rawSlug = request.nextUrl.searchParams.get('slug') ?? '';
  const slug = normalizeSlug(rawSlug);

  if (slug.length < 3) {
    return NextResponse.json({
      available: false,
      slug,
      reason: 'O slug deve ter pelo menos 3 caracteres.',
    });
  }

  if (RESERVED_SLUGS.has(slug)) {
    return NextResponse.json({
      available: false,
      slug,
      reason: 'Este endereço é reservado pelo sistema.',
    });
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json({ available: true, slug });
  }

  const { data } = await supabase
    .from('organizations')
    .select('id, subscription_status')
    .eq('slug', slug)
    .maybeSingle();

  if (data && data.subscription_status === 'active') {
    return NextResponse.json({
      available: false,
      slug,
      reason: 'Este slug já está em uso por outra empresa.',
    });
  }

  return NextResponse.json({ available: true, slug });
}
