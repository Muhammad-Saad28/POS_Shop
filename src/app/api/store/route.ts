import { NextResponse } from 'next/server';
import { getPool } from '@/lib/db';
import { Category, Product, Sale, SaleItem, User } from '@/types/pos';

export async function GET() {
  const pool = getPool();
  if (!pool) {
    return NextResponse.json(
      { ok: false, error: 'DATABASE_URL is not configured' },
      { status: 503 }
    );
  }

  try {
    const [usersRes, categoriesRes, productsRes, salesRes, saleItemsRes] =
      await Promise.all([
        pool.query(
          `SELECT id, full_name, username, password, role, status, created_at, updated_at, is_demo
           FROM users
           ORDER BY created_at ASC`
        ),
        pool.query(
          `SELECT id, name, description, created_at, updated_at, is_demo
           FROM categories
           ORDER BY name ASC`
        ),
        pool.query(
          `SELECT id, name, sku, category_id, purchase_price, selling_price, stock_quantity,
                  low_stock_threshold, description, created_at, updated_at, is_demo
           FROM products
           ORDER BY name ASC`
        ),
        pool.query(
          `SELECT id, worker_id, worker_name, total_amount, total_items, created_at, is_demo
           FROM sales
           ORDER BY created_at DESC`
        ),
        pool.query(
          `SELECT sale_id, product_id, product_name, product_sku, category_id, category_name,
                  unit_price, purchase_price, quantity, subtotal
           FROM sale_items
           ORDER BY id ASC`
        ),
      ]);

    const itemsBySale = new Map<string, SaleItem[]>();
    for (const row of saleItemsRes.rows) {
      const list = itemsBySale.get(row.sale_id) ?? [];
      list.push({
        productId: row.product_id,
        productName: row.product_name,
        productSku: row.product_sku ?? undefined,
        categoryId: row.category_id ?? undefined,
        categoryName: row.category_name ?? undefined,
        unitPrice: Number(row.unit_price),
        purchasePrice: Number(row.purchase_price),
        quantity: Number(row.quantity),
        subtotal: Number(row.subtotal),
      });
      itemsBySale.set(row.sale_id, list);
    }

    const users: User[] = usersRes.rows.map((r) => ({
      id: r.id,
      fullName: r.full_name,
      username: r.username,
      password: r.password,
      role: r.role,
      status: r.status,
      createdAt: new Date(r.created_at).toISOString(),
      updatedAt: new Date(r.updated_at).toISOString(),
      isDemo: Boolean(r.is_demo),
    }));

    const categories: Category[] = categoriesRes.rows.map((r) => ({
      id: r.id,
      name: r.name,
      description: r.description ?? undefined,
      createdAt: new Date(r.created_at).toISOString(),
      updatedAt: new Date(r.updated_at).toISOString(),
      isDemo: Boolean(r.is_demo),
    }));

    const products: Product[] = productsRes.rows.map((r) => ({
      id: r.id,
      name: r.name,
      sku: r.sku ?? undefined,
      categoryId: r.category_id,
      purchasePrice: Number(r.purchase_price),
      sellingPrice: Number(r.selling_price),
      stockQuantity: Number(r.stock_quantity),
      lowStockThreshold: Number(r.low_stock_threshold),
      description: r.description ?? undefined,
      createdAt: new Date(r.created_at).toISOString(),
      updatedAt: new Date(r.updated_at).toISOString(),
      isDemo: Boolean(r.is_demo),
    }));

    const sales: Sale[] = salesRes.rows.map((r) => ({
      id: r.id,
      workerId: r.worker_id,
      workerName: r.worker_name,
      items: itemsBySale.get(r.id) ?? [],
      totalAmount: Number(r.total_amount),
      totalItems: Number(r.total_items),
      createdAt: new Date(r.created_at).toISOString(),
      isDemo: Boolean(r.is_demo),
    }));

    return NextResponse.json({
      ok: true,
      data: {
        version: 1,
        users,
        categories,
        products,
        sales,
      },
    });
  } catch (err) {
    console.error('GET /api/store failed:', err);
    return NextResponse.json(
      { ok: false, error: 'Failed to load store from database' },
      { status: 500 }
    );
  }
}
