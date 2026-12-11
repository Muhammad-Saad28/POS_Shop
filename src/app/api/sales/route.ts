import { NextResponse } from 'next/server';
import { getSupabaseConfig, supabaseFetch } from '@/lib/supabaseRest';
import { Sale } from '@/types/pos';

interface BatchRow {
  id: string;
  remaining_quantity: number;
  unit_purchase_cost: number | string;
}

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
      payment_method: sale.paymentMethod ?? 'cash',
      total_amount: sale.totalAmount,
      total_cost: sale.totalCost ?? 0,
      gross_profit: sale.grossProfit ?? 0,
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
          default_unit_price: item.defaultUnitPrice ?? item.unitPrice,
          unit_price: item.unitPrice,
          purchase_price: item.purchasePrice,
          quantity: item.quantity,
          subtotal: item.subtotal,
          profit: item.profit ?? Number((item.subtotal - item.purchasePrice * item.quantity).toFixed(2)),
        }))
      ),
    });

    if (!itemsRes.ok) {
      return NextResponse.json({ ok: false, error: itemsRes.error }, { status: 500 });
    }

    for (const item of sale.items) {
      // 1. Deduct product stock_quantity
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

      // 2. FIFO deduction on stock_batches
      const batchesRes = await supabaseFetch<BatchRow[]>(
        `stock_batches?select=id,remaining_quantity,unit_purchase_cost&product_id=eq.${encodeURIComponent(
          item.productId
        )}&remaining_quantity=gt.0&order=date_added.asc`
      );
      let remainingToDeduct = item.quantity;
      for (const batch of batchesRes.data ?? []) {
        if (remainingToDeduct <= 0) break;
        const take = Math.min(batch.remaining_quantity, remainingToDeduct);
        const nextRem = batch.remaining_quantity - take;
        remainingToDeduct -= take;
        await supabaseFetch(`stock_batches?id=eq.${encodeURIComponent(batch.id)}`, {
          method: 'PATCH',
          body: JSON.stringify({ remaining_quantity: nextRem }),
        });
      }

      // 3. Record stock_movement
      await supabaseFetch('stock_movements', {
        method: 'POST',
        body: JSON.stringify({
          id: `mov-${sale.id}-${item.productId}-${Date.now()}`,
          product_id: item.productId,
          movement_type: 'stock_sold',
          quantity_change: -item.quantity,
          unit_cost: item.purchasePrice,
          selling_price: item.unitPrice,
          reference_id: sale.id,
          note: `Sold via ${sale.paymentMethod ?? 'cash'}`,
          created_at: sale.createdAt,
        }),
      });
    }
  }

  return NextResponse.json({ ok: true, data: sale });
}
