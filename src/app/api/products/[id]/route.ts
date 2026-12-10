import { NextResponse } from 'next/server';
import { getSupabaseConfig, supabaseFetch } from '@/lib/supabaseRest';
import { Product } from '@/types/pos';

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!getSupabaseConfig()) {
    return NextResponse.json({ ok: false, error: 'DB not configured' }, { status: 503 });
  }
  const { id } = await context.params;
  const p = (await req.json()) as Product;
  const res = await supabaseFetch(`products?id=eq.${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify({
      name: p.name,
      sku: p.sku ?? null,
      category_id: p.categoryId,
      purchase_price: p.purchasePrice,
      selling_price: p.sellingPrice,
      stock_quantity: p.stockQuantity,
      low_stock_threshold: p.lowStockThreshold,
      description: p.description ?? null,
      updated_at: p.updatedAt,
    }),
  });
  if (!res.ok) {
    return NextResponse.json({ ok: false, error: res.error }, { status: 500 });
  }
  return NextResponse.json({ ok: true, data: p });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  if (!getSupabaseConfig()) {
    return NextResponse.json({ ok: false, error: 'DB not configured' }, { status: 503 });
  }
  const { id } = await context.params;
  const res = await supabaseFetch(`products?id=eq.${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  if (!res.ok) {
    return NextResponse.json({ ok: false, error: res.error }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
