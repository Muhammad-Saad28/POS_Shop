import { NextResponse } from 'next/server';
import { getSupabaseConfig, supabaseFetch } from '@/lib/supabaseRest';
import { Category, Product, Sale, SaleItem, User } from '@/types/pos';

interface UserRow {
  id: string;
  full_name: string;
  username: string;
  password: string;
  role: 'admin' | 'worker';
  status: 'active' | 'inactive';
  created_at: string;
  updated_at: string;
  is_demo: boolean;
}

interface CategoryRow {
  id: string;
  name: string;
  description: string | null;
  created_at: string;
  updated_at: string;
  is_demo: boolean;
}

interface ProductRow {
  id: string;
  name: string;
  sku: string | null;
  category_id: string;
  purchase_price: number | string;
  selling_price: number | string;
  stock_quantity: number;
  low_stock_threshold: number;
  description: string | null;
  created_at: string;
  updated_at: string;
  is_demo: boolean;
}

interface SaleRow {
  id: string;
  worker_id: string;
  worker_name: string;
  total_amount: number | string;
  total_items: number;
  created_at: string;
  is_demo: boolean;
}

interface SaleItemRow {
  sale_id: string;
  product_id: string;
  product_name: string;
  product_sku: string | null;
  category_id: string | null;
  category_name: string | null;
  unit_price: number | string;
  purchase_price: number | string;
  quantity: number;
  subtotal: number | string;
}

export async function GET() {
  if (!getSupabaseConfig()) {
    return NextResponse.json(
      { ok: false, error: 'Supabase environment variables are not configured' },
      { status: 503 }
    );
  }

  const [usersRes, categoriesRes, productsRes, salesRes, saleItemsRes] =
    await Promise.all([
      supabaseFetch<UserRow[]>('users?select=*&order=created_at.asc'),
      supabaseFetch<CategoryRow[]>('categories?select=*&order=name.asc'),
      supabaseFetch<ProductRow[]>('products?select=*&order=name.asc'),
      supabaseFetch<SaleRow[]>('sales?select=*&order=created_at.desc'),
      supabaseFetch<SaleItemRow[]>('sale_items?select=*&order=id.asc'),
    ]);

  if (!usersRes.ok || !categoriesRes.ok || !productsRes.ok || !salesRes.ok || !saleItemsRes.ok) {
    return NextResponse.json(
      {
        ok: false,
        error:
          usersRes.error ||
          categoriesRes.error ||
          productsRes.error ||
          salesRes.error ||
          saleItemsRes.error ||
          'Failed to fetch store from Supabase',
      },
      { status: 500 }
    );
  }

  const itemsBySale = new Map<string, SaleItem[]>();
  for (const row of saleItemsRes.data ?? []) {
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

  const users: User[] = (usersRes.data ?? []).map((r) => ({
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

  const categories: Category[] = (categoriesRes.data ?? []).map((r) => ({
    id: r.id,
    name: r.name,
    description: r.description ?? undefined,
    createdAt: new Date(r.created_at).toISOString(),
    updatedAt: new Date(r.updated_at).toISOString(),
    isDemo: Boolean(r.is_demo),
  }));

  const products: Product[] = (productsRes.data ?? []).map((r) => ({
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

  const sales: Sale[] = (salesRes.data ?? []).map((r) => ({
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
}
