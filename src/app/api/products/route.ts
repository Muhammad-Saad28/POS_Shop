import { NextResponse } from 'next/server';
import { getSupabaseConfig, supabaseFetch } from '@/lib/supabaseRest';
import { Product } from '@/types/pos';

export async function POST(req: Request) {
  if (!getSupabaseConfig()) {
    return NextResponse.json({ ok: false, error: 'DB not configured' }, { status: 503 });
  }
  const p = (await req.json()) as Product;
  const res = await supabaseFetch('products', {
    method: 'POST',
    body: JSON.stringify({
      id: p.id,
      name: p.name,
      sku: p.sku ?? null,
      category_id: p.categoryId,
      purchase_price: p.purchasePrice,
      selling_price: p.sellingPrice,
      stock_quantity: p.stockQuantity,
      low_stock_threshold: p.lowStockThreshold,
      description: p.description ?? null,
      created_at: p.createdAt,
      updated_at: p.updatedAt,
      is_demo: Boolean(p.isDemo),
    }),
  });
  if (!res.ok) {
    return NextResponse.json({ ok: false, error: res.error }, { status: 500 });
  }
  return NextResponse.json({ ok: true, data: p });
}
