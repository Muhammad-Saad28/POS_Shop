import { NextResponse } from 'next/server';
import { getPool } from '@/lib/db';
import { Sale } from '@/types/pos';

export async function POST(req: Request) {
  const pool = getPool();
  if (!pool) {
    return NextResponse.json({ ok: false, error: 'DB not configured' }, { status: 503 });
  }

  const client = await pool.connect();
  try {
    const sale = (await req.json()) as Sale;
    await client.query('BEGIN');

    await client.query(
      `INSERT INTO sales (id, worker_id, worker_name, total_amount, total_items, created_at, is_demo)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        sale.id,
        sale.workerId,
        sale.workerName,
        sale.totalAmount,
        sale.totalItems,
        sale.createdAt,
        Boolean(sale.isDemo),
      ]
    );

    for (const item of sale.items) {
      await client.query(
        `INSERT INTO sale_items (
          sale_id, product_id, product_name, product_sku, category_id, category_name,
          unit_price, purchase_price, quantity, subtotal
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
        [
          sale.id,
          item.productId,
          item.productName,
          item.productSku ?? null,
          item.categoryId ?? null,
          item.categoryName ?? null,
          item.unitPrice,
          item.purchasePrice,
          item.quantity,
          item.subtotal,
        ]
      );

      await client.query(
        `UPDATE products
         SET stock_quantity = GREATEST(0, stock_quantity - $2), updated_at = NOW()
         WHERE id = $1`,
        [item.productId, item.quantity]
      );
    }

    await client.query('COMMIT');
    return NextResponse.json({ ok: true, data: sale });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('POST /api/sales failed:', err);
    return NextResponse.json({ ok: false, error: 'Failed to record sale' }, { status: 500 });
  } finally {
    client.release();
  }
}
