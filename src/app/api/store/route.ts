import { NextResponse } from 'next/server';
import { getSupabaseConfig, supabaseFetch } from '@/lib/supabaseRest';
import { Category, Product, Sale, SaleItem, StockBatch, StockMovement, User } from '@/types/pos';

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
  payment_method?: 'cash' | 'online';
  total_amount: number | string;
  total_cost?: number | string;
  gross_profit?: number | string;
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
  default_unit_price?: number | string;
  unit_price: number | string;
  purchase_price: number | string;
  quantity: number;
  subtotal: number | string;
  profit?: number | string;
}

interface StockBatchRow {
  id: string;
  product_id: string;
  quantity_added: number;
  remaining_quantity: number;
  unit_purchase_cost: number | string;
  date_added: string;
  note: string | null;
}

interface StockMovementRow {
  id: string;
  product_id: string;
  movement_type: StockMovement['movementType'];
  quantity_change: number;
  unit_cost: number | string | null;
  selling_price: number | string | null;
  reference_id: string | null;
  note: string | null;
  created_at: string;
}

export async function GET() {
  if (!getSupabaseConfig()) {
    return NextResponse.json(
      { ok: false, error: 'Supabase environment variables are not configured' },
      { status: 503 }
    );
  }

  const [usersRes, categoriesRes, productsRes, salesRes, saleItemsRes, batchesRes, movementsRes] =
    await Promise.all([
      supabaseFetch<UserRow[]>('users?select=*&order=created_at.asc'),
      supabaseFetch<CategoryRow[]>('categories?select=*&order=name.asc'),
      supabaseFetch<ProductRow[]>('products?select=*&order=name.asc'),
      supabaseFetch<SaleRow[]>('sales?select=*&order=created_at.desc'),
      supabaseFetch<SaleItemRow[]>('sale_items?select=*&order=id.asc'),
      supabaseFetch<StockBatchRow[]>('stock_batches?select=*&order=date_added.asc'),
      supabaseFetch<StockMovementRow[]>('stock_movements?select=*&order=created_at.desc&limit=200'),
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
      defaultUnitPrice: row.default_unit_price != null ? Number(row.default_unit_price) : Number(row.unit_price),
      unitPrice: Number(row.unit_price),
      purchasePrice: Number(row.purchase_price),
      quantity: Number(row.quantity),
      subtotal: Number(row.subtotal),
      profit: row.profit != null ? Number(row.profit) : undefined,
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
    paymentMethod: r.payment_method ?? 'cash',
    items: itemsBySale.get(r.id) ?? [],
    totalAmount: Number(r.total_amount),
    totalCost: r.total_cost != null ? Number(r.total_cost) : undefined,
    grossProfit: r.gross_profit != null ? Number(r.gross_profit) : undefined,
    totalItems: Number(r.total_items),
    createdAt: new Date(r.created_at).toISOString(),
    isDemo: Boolean(r.is_demo),
  }));

  const stockBatches: StockBatch[] = (batchesRes.ok ? batchesRes.data ?? [] : []).map((b) => ({
    id: b.id,
    productId: b.product_id,
    quantityAdded: Number(b.quantity_added),
    remainingQuantity: Number(b.remaining_quantity),
    unitPurchaseCost: Number(b.unit_purchase_cost),
    dateAdded: new Date(b.date_added).toISOString(),
    note: b.note ?? undefined,
  }));

  const stockMovements: StockMovement[] = (movementsRes.ok ? movementsRes.data ?? [] : []).map((m) => ({
    id: m.id,
    productId: m.product_id,
    movementType: m.movement_type,
    quantityChange: Number(m.quantity_change),
    unitCost: m.unit_cost != null ? Number(m.unit_cost) : undefined,
    sellingPrice: m.selling_price != null ? Number(m.selling_price) : undefined,
    referenceId: m.reference_id ?? undefined,
    note: m.note ?? undefined,
    createdAt: new Date(m.created_at).toISOString(),
  }));

  return NextResponse.json({
    ok: true,
    data: {
      version: 2,
      users,
      categories,
      products,
      sales,
      stockBatches,
      stockMovements,
    },
  });
}
