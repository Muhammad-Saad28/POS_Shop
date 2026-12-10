import { NextResponse } from 'next/server';
import { getPool } from '@/lib/db';
import { Product } from '@/types/pos';

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const pool = getPool();
  if (!pool) {
    return NextResponse.json({ ok: false, error: 'DB not configured' }, { status: 503 });
  }
  try {
    const { id } = await context.params;
    const p = (await req.json()) as Product;
    await pool.query(
      `UPDATE products
       SET name = $2, sku = $3, category_id = $4, purchase_price = $5,
           selling_price = $6, stock_quantity = $7, low_stock_threshold = $8,
           description = $9, updated_at = $10
       WHERE id = $1`,
      [
        id,
        p.name,
        p.sku ?? null,
        p.categoryId,
        p.purchasePrice,
        p.sellingPrice,
        p.stockQuantity,
        p.lowStockThreshold,
        p.description ?? null,
        p.updatedAt,
      ]
    );
    return NextResponse.json({ ok: true, data: p });
  } catch (err) {
    console.error('PATCH /api/products/[id] failed:', err);
    return NextResponse.json({ ok: false, error: 'Failed to update product' }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const pool = getPool();
  if (!pool) {
    return NextResponse.json({ ok: false, error: 'DB not configured' }, { status: 503 });
  }
  try {
    const { id } = await context.params;
    await pool.query(`DELETE FROM products WHERE id = $1`, [id]);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('DELETE /api/products/[id] failed:', err);
    return NextResponse.json({ ok: false, error: 'Failed to delete product' }, { status: 500 });
  }
}
