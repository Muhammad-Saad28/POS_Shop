import { NextResponse } from 'next/server';
import { getSupabaseConfig, supabaseFetch } from '@/lib/supabaseRest';
import { StockBatch, StockMovement } from '@/types/pos';

export async function POST(req: Request) {
  if (!getSupabaseConfig()) {
    return NextResponse.json({ ok: false, error: 'DB not configured' }, { status: 503 });
  }

  try {
    const body = (await req.json()) as {
      batch: StockBatch;
      movement: StockMovement;
      newStockQuantity: number;
      newPurchasePrice: number;
    };

    const { batch, movement, newStockQuantity, newPurchasePrice } = body;

    const batchRes = await supabaseFetch('stock_batches', {
      method: 'POST',
      body: JSON.stringify({
        id: batch.id,
        product_id: batch.productId,
        quantity_added: batch.quantityAdded,
        remaining_quantity: batch.remainingQuantity,
        unit_purchase_cost: batch.unitPurchaseCost,
        date_added: batch.dateAdded,
        note: batch.note ?? null,
      }),
    });

    if (!batchRes.ok) {
      return NextResponse.json({ ok: false, error: batchRes.error }, { status: 500 });
    }

    await supabaseFetch('stock_movements', {
      method: 'POST',
      body: JSON.stringify({
        id: movement.id,
        product_id: movement.productId,
        movement_type: movement.movementType,
        quantity_change: movement.quantityChange,
        unit_cost: movement.unitCost ?? null,
        selling_price: movement.sellingPrice ?? null,
        reference_id: movement.referenceId ?? null,
        note: movement.note ?? null,
        created_at: movement.createdAt,
      }),
    });

    await supabaseFetch(`products?id=eq.${encodeURIComponent(batch.productId)}`, {
      method: 'PATCH',
      body: JSON.stringify({
        stock_quantity: newStockQuantity,
        purchase_price: newPurchasePrice,
        updated_at: new Date().toISOString(),
      }),
    });

    return NextResponse.json({ ok: true, data: batch });
  } catch (err) {
    console.error('POST /api/inventory/batches failed:', err);
    return NextResponse.json(
      { ok: false, error: 'Failed to add stock batch' },
      { status: 500 }
    );
  }
}
