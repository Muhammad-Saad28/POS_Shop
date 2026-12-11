'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Edit3,
  Package,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { RouteGuard } from '@/components/auth/RouteGuard';
import { EmptyState } from '@/components/ui/EmptyState';
import { Modal } from '@/components/ui/Modal';
import { StockBadge } from '@/components/ui/StatusBadge';
import { usePos } from '@/context/PosContext';
import { formatCurrency } from '@/lib/format';
import { Product, ProductInput } from '@/types/pos';

type StockFilter = 'all' | 'in_stock' | 'low_stock' | 'out_of_stock';

interface ProductFormState {
  name: string;
  sku: string;
  categoryId: string;
  purchasePrice: string;
  sellingPrice: string;
  stockQuantity: string;
  lowStockThreshold: string;
  description: string;
}

const emptyForm = (defaultCategoryId: string): ProductFormState => ({
  name: '',
  sku: '',
  categoryId: defaultCategoryId,
  purchasePrice: '',
  sellingPrice: '',
  stockQuantity: '0',
  lowStockThreshold: '5',
  description: '',
});

export default function InventoryPage() {
  const {
    store,
    createProduct,
    updateProduct,
    deleteProduct,
    getCategoryName,
  } = usePos();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [stockFilter, setStockFilter] = useState<StockFilter>('all');

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [form, setForm] = useState<ProductFormState>(() =>
    emptyForm(store.categories[0]?.id ?? '')
  );
  const [formError, setFormError] = useState<string | null>(null);

  const [productToDelete, setProductToDelete] = useState<Product | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();
    return store.products.filter((p) => {
      if (categoryFilter !== 'all' && p.categoryId !== categoryFilter) {
        return false;
      }

      if (stockFilter === 'in_stock' && p.stockQuantity <= p.lowStockThreshold) {
        return false;
      }
      if (
        stockFilter === 'low_stock' &&
        (p.stockQuantity <= 0 || p.stockQuantity > p.lowStockThreshold)
      ) {
        return false;
      }
      if (stockFilter === 'out_of_stock' && p.stockQuantity !== 0) {
        return false;
      }

      if (query) {
        const matchName = p.name.toLowerCase().includes(query);
        const matchSku = p.sku?.toLowerCase().includes(query) ?? false;
        const matchDesc = p.description?.toLowerCase().includes(query) ?? false;
        if (!matchName && !matchSku && !matchDesc) return false;
      }

      return true;
    });
  }, [store.products, search, categoryFilter, stockFilter]);

  const openCreateModal = () => {
    setEditingProduct(null);
    setForm(emptyForm(store.categories[0]?.id ?? ''));
    setFormError(null);
    setFormModalOpen(true);
  };

  const openEditModal = (product: Product) => {
    setEditingProduct(product);
    setForm({
      name: product.name,
      sku: product.sku ?? '',
      categoryId: product.categoryId,
      purchasePrice: String(product.purchasePrice),
      sellingPrice: String(product.sellingPrice),
      stockQuantity: String(product.stockQuantity),
      lowStockThreshold: String(product.lowStockThreshold),
      description: product.description ?? '',
    });
    setFormError(null);
    setFormModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const payload: ProductInput = {
      name: form.name,
      sku: form.sku || undefined,
      categoryId: form.categoryId,
      purchasePrice: Number(form.purchasePrice),
      sellingPrice: Number(form.sellingPrice),
      stockQuantity: Number(form.stockQuantity),
      lowStockThreshold: Number(form.lowStockThreshold),
      description: form.description || undefined,
    };

    const res = editingProduct
      ? updateProduct(editingProduct.id, payload)
      : createProduct(payload);

    if (!res.ok) {
      setFormError(res.error ?? 'Failed to save product.');
      return;
    }

    setFormModalOpen(false);
    showToast(
      editingProduct
        ? `Updated "${payload.name.trim()}"`
        : `Added "${payload.name.trim()}" to inventory`
    );
  };

  const totalStockSummary = useMemo(() => {
    let totalUnits = 0;
    let totalPurchaseValue = 0;
    let totalSellingValue = 0;
    for (const p of store.products) {
      totalUnits += p.stockQuantity;
      totalPurchaseValue += p.stockQuantity * p.purchasePrice;
      totalSellingValue += p.stockQuantity * p.sellingPrice;
    }
    return {
      totalUnits,
      totalPurchaseValue: Number(totalPurchaseValue.toFixed(2)),
      totalSellingValue: Number(totalSellingValue.toFixed(2)),
    };
  }, [store.products]);

  const handleConfirmDelete = () => {
    if (!productToDelete) return;
    const res = deleteProduct(productToDelete.id);
    if (res.ok) {
      showToast(`Deleted "${productToDelete.name}" from inventory`);
    }
    setProductToDelete(null);
  };

  return (
    <RouteGuard allowedRole="admin">
    <div className="space-y-5">
      {/* Header & Add Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white">
            Product Inventory ({store.products.length})
          </h2>
          <p className="text-sm text-[#929EAF]">
            Manage stock levels, pricing, SKUs, and low-stock thresholds.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          disabled={store.categories.length === 0}
          className="glass-btn-primary inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl disabled:opacity-50 text-sm font-semibold cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>Add Product</span>
        </button>
      </div>

      {toast && (
        <div className="rounded-xl bg-green-50 border border-green-200 px-4 py-3 flex items-center gap-2.5 text-sm text-green-800 font-medium">
          <CheckCircle2 className="h-4 w-4 text-[#16A34A] shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Stock Valuation Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="glass-card rounded-2xl p-4 border-t-4 border-t-[#009A9F]">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
            Total Stock Value (Cost)
          </p>
          <p className="mt-1.5 text-xl font-bold text-[#172337]">
            {formatCurrency(totalStockSummary.totalPurchaseValue)}
          </p>
          <p className="text-xs text-[#64748B] mt-0.5">
            Sum of stock qty × unit purchase price
          </p>
        </div>
        <div className="glass-card rounded-2xl p-4 border-t-4 border-t-[#16A34A]">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
            Total Retail Value (Selling)
          </p>
          <p className="mt-1.5 text-xl font-bold text-[#172337]">
            {formatCurrency(totalStockSummary.totalSellingValue)}
          </p>
          <p className="text-xs text-[#64748B] mt-0.5">
            Sum of stock qty × unit selling price
          </p>
        </div>
        <div className="glass-card rounded-2xl p-4 border-t-4 border-t-[#08777D]">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
            Total Units in Stock
          </p>
          <p className="mt-1.5 text-xl font-bold text-[#172337]">
            {totalStockSummary.totalUnits.toLocaleString('en-PK')} units
          </p>
          <p className="text-xs text-[#64748B] mt-0.5">
            Across {store.products.length} product(s)
          </p>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="glass-card rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-12 gap-3">
        <div className="sm:col-span-6 relative">
          <Search className="h-4 w-4 text-slate-800 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by product name, SKU, or description..."
            className="w-full rounded-xl glass-input pl-10 pr-4 py-2 text-sm"
          />
        </div>

        <div className="sm:col-span-3">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
            className="w-full rounded-xl glass-input px-3.5 py-2 text-sm"
          >
            <option value="all">All Categories</option>
            {store.categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-3">
          <select
            value={stockFilter}
            onChange={(e) => setStockFilter(e.target.value as StockFilter)}
            aria-label="Filter by stock status"
            className="w-full rounded-xl glass-input px-3.5 py-2 text-sm"
          >
            <option value="all">All Stock Levels</option>
            <option value="in_stock">In Stock</option>
            <option value="low_stock">Low Stock</option>
            <option value="out_of_stock">Out of Stock</option>
          </select>
        </div>
      </div>

      {/* Product Table */}
      <div className="glass-card rounded-2xl overflow-hidden">
        {filteredProducts.length === 0 ? (
          <EmptyState
            icon={Package}
            title="No matching products"
            description="Try adjusting your search query or filters, or add a new product."
            action={
              <button
                type="button"
                onClick={openCreateModal}
                className="glass-btn-primary px-4 py-2 rounded-xl text-sm font-medium cursor-pointer"
              >
                Add Product
              </button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-900/5 border-b border-slate-300/60 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">
                <tr>
                  <th className="px-5 py-3.5">Product</th>
                  <th className="px-5 py-3.5">Category</th>
                  <th className="px-5 py-3.5 text-right">Purchase</th>
                  <th className="px-5 py-3.5 text-right">Selling</th>
                  <th className="px-5 py-3.5">Stock Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70">
                {filteredProducts.map((product) => (
                  <tr
                    key={product.id}
                    className="hover:bg-white/45 transition-colors"
                  >
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-[#07090F]">
                        {product.name}
                      </p>
                      <p className="text-xs text-slate-800">
                        {product.sku ? `SKU: ${product.sku}` : 'No SKU'}
                        {product.description ? ` • ${product.description}` : ''}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 text-slate-700 whitespace-nowrap">
                      {getCategoryName(product.categoryId)}
                    </td>
                    <td className="px-5 py-3.5 text-right text-slate-800 whitespace-nowrap">
                      {formatCurrency(product.purchasePrice)}
                    </td>
                    <td className="px-5 py-3.5 text-right font-semibold text-[#08777D] whitespace-nowrap">
                      {formatCurrency(product.sellingPrice)}
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <StockBadge
                        stockQuantity={product.stockQuantity}
                        lowStockThreshold={product.lowStockThreshold}
                      />
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(product)}
                          aria-label={`Edit ${product.name}`}
                          className="p-2 rounded-lg text-slate-800 hover:text-[#009A9F] hover:bg-white/60 transition-colors cursor-pointer"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setProductToDelete(product)}
                          aria-label={`Delete ${product.name}`}
                          className="p-2 rounded-lg text-slate-800 hover:text-rose-600 hover:bg-rose-500/15 transition-colors cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Modal */}
      <Modal
        open={formModalOpen}
        onClose={() => setFormModalOpen(false)}
        title={editingProduct ? 'Edit Product' : 'Add New Product'}
        subtitle={
          editingProduct
            ? 'Update product pricing, category, or stock quantity.'
            : 'Create a new retail product in your inventory.'
        }
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div className="rounded-xl bg-rose-500/12 border border-rose-500/30 px-3.5 py-2.5 flex items-start gap-2 text-sm text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{formError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Product Name *
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Pampers Active Baby Size 4 (48s)"
                className="w-full rounded-xl glass-input px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                SKU (Optional)
              </label>
              <input
                type="text"
                value={form.sku}
                onChange={(e) => setForm({ ...form, sku: e.target.value })}
                placeholder="e.g. PMP-MX48"
                className="w-full rounded-xl glass-input px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Category *
              </label>
              <select
                required
                value={form.categoryId}
                onChange={(e) =>
                  setForm({ ...form, categoryId: e.target.value })
                }
                className="w-full rounded-xl glass-input px-3.5 py-2 text-sm"
              >
                {store.categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Purchase Price (PKR) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={form.purchasePrice}
                onChange={(e) =>
                  setForm({ ...form, purchasePrice: e.target.value })
                }
                placeholder="0.00"
                className="w-full rounded-xl glass-input px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Selling Price (PKR) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={form.sellingPrice}
                onChange={(e) =>
                  setForm({ ...form, sellingPrice: e.target.value })
                }
                placeholder="0.00"
                className="w-full rounded-xl glass-input px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Current Stock Quantity *
              </label>
              <input
                type="number"
                step="1"
                min="0"
                required
                value={form.stockQuantity}
                onChange={(e) =>
                  setForm({ ...form, stockQuantity: e.target.value })
                }
                className="w-full rounded-xl glass-input px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Low Stock Threshold *
              </label>
              <input
                type="number"
                step="1"
                min="0"
                required
                value={form.lowStockThreshold}
                onChange={(e) =>
                  setForm({ ...form, lowStockThreshold: e.target.value })
                }
                className="w-full rounded-xl glass-input px-3.5 py-2 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Description (Optional)
              </label>
              <textarea
                rows={2}
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
                placeholder="Short note about pack size or details..."
                className="w-full rounded-xl glass-input px-3.5 py-2 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setFormModalOpen(false)}
              className="glass-btn-surface px-4 py-2 rounded-xl text-sm font-medium cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="glass-btn-primary px-4 py-2 rounded-xl text-sm font-semibold cursor-pointer"
            >
              {editingProduct ? 'Save Changes' : 'Create Product'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        open={Boolean(productToDelete)}
        onClose={() => setProductToDelete(null)}
        title="Delete Product"
        subtitle={productToDelete?.name}
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-800">
            Are you sure you want to remove{' '}
            <span className="font-semibold text-[#07090F]">
              {productToDelete?.name}
            </span>{' '}
            from your active inventory? Historical sales records containing this
            product will remain preserved.
          </p>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setProductToDelete(null)}
              className="glass-btn-surface px-4 py-2 rounded-xl text-sm font-medium cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmDelete}
              className="glass-btn-danger px-4 py-2 rounded-xl text-sm font-semibold cursor-pointer"
            >
              Delete Product
            </button>
          </div>
        </div>
      </Modal>
    </div>
    </RouteGuard>
  );
}
