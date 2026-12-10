import { NextResponse } from 'next/server';
import { getSupabaseConfig, supabaseFetch } from '@/lib/supabaseRest';
import { Sale } from '@/types/pos';

export async function POST(req: Request) {
  if (!getSupabaseConfig()) {
    return NextResponse.json({ ok: false, error: 'DB not configured' }, { status: 503 });
  }

  const sale = (await req.json()) as Sale;

  const saleRes = await supabaseFetch('sales', {
    method: 'POST',
    body: JSON.stringify({
      id: sale.id,
      worker_id: sale.workerId,
      worker_name: sale.workerName,
      total_amount: sale.totalAmount,
      total_items: sale.totalItems,
      created_at: sale.createdAt,
      is_demo: Boolean(sale.isDemo),
    }),
  });

  if (!saleRes.ok) {
    return NextResponse.json({ ok: false, error: saleRes.error }, { status: 500 });
  }

  if (sale.items.length > 0) {
    const itemsRes = await supabaseFetch('sale_items', {
      method: 'POST',
      body: JSON.stringify(
        sale.items.map((item) => ({
          sale_id: sale.id,
          product_id: item.productId,
          product_name: item.productName,
          product_sku: item.productSku ?? null,
          category_id: item.categoryId ?? null,
          category_name: item.categoryName ?? null,
          unit_price: item.unitPrice,
          purchase_price: item.purchasePrice,
          quantity: item.quantity,
          subtotal: item.subtotal,
        }))
      ),
    });

    if (!itemsRes.ok) {
      return NextResponse.json({ ok: false, error: itemsRes.error }, { status: 500 });
    }

    for (const item of sale.items) {
      const prodRes = await supabaseFetch<Array<{ stock_quantity: number }>>(
        `products?select=stock_quantity&id=eq.${encodeURIComponent(item.productId)}&limit=1`
      );
      const currentStock = prodRes.data?.[0]?.stock_quantity;
      if (typeof currentStock === 'number') {
        await supabaseFetch(`products?id=eq.${encodeURIComponent(item.productId)}`, {
          method: 'PATCH',
          body: JSON.stringify({
            stock_quantity: Math.max(0, currentStock - item.quantity),
            updated_at: new Date().toISOString(),
          }),
        });
      }
    }
  }

  return NextResponse.json({ ok: true, data: sale });
}
