import { NextResponse } from 'next/server';
import { getPool } from '@/lib/db';
import { Product } from '@/types/pos';

export async function POST(req: Request) {
  const pool = getPool();
  if (!pool) {
    return NextResponse.json({ ok: false, error: 'DB not configured' }, { status: 503 });
  }
  try {
    const p = (await req.json()) as Product;
    await pool.query(
      `INSERT INTO products (
        id, name, sku, category_id, purchase_price, selling_price,
        stock_quantity, low_stock_threshold, description, created_at, updated_at, is_demo
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
      [
        p.id,
        p.name,
        p.sku ?? null,
        p.categoryId,
        p.purchasePrice,
        p.sellingPrice,
        p.stockQuantity,
        p.lowStockThreshold,
        p.description ?? null,
        p.createdAt,
        p.updatedAt,
        Boolean(p.isDemo),
      ]
    );
    return NextResponse.json({ ok: true, data: p });
  } catch (err) {
    console.error('POST /api/products failed:', err);
    return NextResponse.json({ ok: false, error: 'Failed to create product' }, { status: 500 });
  }
}
