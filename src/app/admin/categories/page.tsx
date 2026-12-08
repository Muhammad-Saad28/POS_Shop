'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Edit3,
  FolderTree,
  Package,
  Plus,
  Trash2,
} from 'lucide-react';
import { RouteGuard } from '@/components/auth/RouteGuard';
import { EmptyState } from '@/components/ui/EmptyState';
import { Modal } from '@/components/ui/Modal';
import { StockBadge } from '@/components/ui/StatusBadge';
import { usePos } from '@/context/PosContext';
import { formatCurrency } from '@/lib/format';
import { Category, Product } from '@/types/pos';

export default function CategoriesPage() {
  const {
    store,
    createCategory,
    updateCategory,
    deleteCategory,
  } = usePos();

  const [selectedCategoryId, setSelectedCategoryId] = useState<string>(
    store.categories[0]?.id ?? ''
  );

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const [categoryToDelete, setCategoryToDelete] = useState<Category | null>(
    null
  );
  const [reassignTargetId, setReassignTargetId] = useState<string>('');
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const productsByCategory = useMemo(() => {
    const map = new Map<string, Product[]>();
    for (const cat of store.categories) {
      map.set(cat.id, []);
    }
    for (const prod of store.products) {
      const list = map.get(prod.categoryId);
      if (list) list.push(prod);
    }
    return map;
  }, [store.categories, store.products]);

  const activeCategory =
    store.categories.find((c) => c.id === selectedCategoryId) ??
    store.categories[0] ??
    null;

  const activeProducts = activeCategory
    ? productsByCategory.get(activeCategory.id) ?? []
    : [];

  const openCreateModal = () => {
    setEditingCategory(null);
    setName('');
    setDescription('');
    setFormError(null);
    setFormModalOpen(true);
  };

  const openEditModal = (cat: Category) => {
    setEditingCategory(cat);
    setName(cat.name);
    setDescription(cat.description ?? '');
    setFormError(null);
    setFormModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const res = editingCategory
      ? updateCategory(editingCategory.id, { name, description })
      : createCategory({ name, description });

    if (!res.ok || !res.data) {
      setFormError(res.error ?? 'Failed to save category.');
      return;
    }

    setFormModalOpen(false);
    setSelectedCategoryId(res.data.id);
    showToast(
      editingCategory
        ? `Updated category "${res.data.name}"`
        : `Created category "${res.data.name}"`
    );
  };

  const openDeleteModal = (cat: Category) => {
    setCategoryToDelete(cat);
    setDeleteError(null);
    const otherCat = store.categories.find((c) => c.id !== cat.id);
    setReassignTargetId(otherCat?.id ?? '');
  };

  const assignedForDelete = categoryToDelete
    ? productsByCategory.get(categoryToDelete.id) ?? []
    : [];

  const handleConfirmDelete = () => {
    if (!categoryToDelete) return;
    setDeleteError(null);

    const res = deleteCategory(
      categoryToDelete.id,
      assignedForDelete.length > 0 ? reassignTargetId : undefined
    );

    if (!res.ok) {
      setDeleteError(res.error ?? 'Could not delete category.');
      return;
    }

    if (selectedCategoryId === categoryToDelete.id) {
      const next = store.categories.find((c) => c.id !== categoryToDelete.id);
      setSelectedCategoryId(next?.id ?? '');
    }

    showToast(`Deleted category "${categoryToDelete.name}"`);
    setCategoryToDelete(null);
  };

  return (
    <RouteGuard allowedRole="admin">
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white">
            Product Categories ({store.categories.length})
          </h2>
          <p className="text-sm text-[#929EAF]">
            Organize products into categories and inspect products assigned to
            each group.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="glass-btn-primary inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>Add Category</span>
        </button>
      </div>

      {toast && (
        <div className="rounded-xl bg-green-50 border border-green-200 px-4 py-3 flex items-center gap-2.5 text-sm text-green-800 font-medium">
          <CheckCircle2 className="h-4 w-4 text-[#16A34A] shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {store.categories.length === 0 ? (
        <div className="glass-card rounded-2xl p-6">
          <EmptyState
            icon={FolderTree}
            title="No categories yet"
            description="Create your first category to start organizing products."
            action={
              <button
                type="button"
                onClick={openCreateModal}
                className="glass-btn-primary px-4 py-2 rounded-xl text-sm font-medium cursor-pointer"
              >
                Create Category
              </button>
            }
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Categories List */}
          <div className="lg:col-span-5 glass-card rounded-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-300/60 bg-slate-900/5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                Categories
              </h3>
            </div>
            <div className="divide-y divide-slate-200/70">
              {store.categories.map((cat) => {
                const count = (productsByCategory.get(cat.id) ?? []).length;
                const isSelected = activeCategory?.id === cat.id;

                return (
                  <div
                    key={cat.id}
                    onClick={() => setSelectedCategoryId(cat.id)}
                    className={`p-4 flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-[#247BFF]/12 border-l-4 border-l-[#247BFF]'
                        : 'hover:bg-white/45'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-semibold text-[#07090F] truncate">
                          {cat.name}
                        </p>
                        <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-white/75 text-[#146BFF] border border-[#247BFF]/25">
                          {count}
                        </span>
                      </div>
                      {cat.description && (
                        <p className="text-xs text-slate-800 mt-0.5 truncate">
                          {cat.description}
                        </p>
                      )}
                    </div>

                    <div
                      className="flex items-center gap-1 shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => openEditModal(cat)}
                        aria-label={`Edit ${cat.name}`}
                        className="p-1.5 rounded-lg text-slate-800 hover:text-[#247BFF] hover:bg-white/70 transition-colors cursor-pointer"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openDeleteModal(cat)}
                        aria-label={`Delete ${cat.name}`}
                        className="p-1.5 rounded-lg text-slate-800 hover:text-rose-600 hover:bg-rose-500/15 transition-colors cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Assigned Products View */}
          <div className="lg:col-span-7 glass-card rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-300/60 flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-[#07090F]">
                  {activeCategory?.name ?? 'Category'} Products
                </h3>
                <p className="text-xs text-slate-800 mt-0.5">
                  {activeProducts.length} product(s) assigned to this category
                </p>
              </div>
            </div>

            {activeProducts.length === 0 ? (
              <EmptyState
                icon={Package}
                title="No products in this category"
                description="Assign products to this category from Inventory Management, or safely delete this empty category."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-900/5 border-b border-slate-300/60 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">
                    <tr>
                      <th className="px-5 py-3">Product</th>
                      <th className="px-5 py-3 text-right">Selling Price</th>
                      <th className="px-5 py-3">Stock</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/70">
                    {activeProducts.map((product) => (
                      <tr key={product.id} className="bg-white/35 hover:bg-white/55 transition-colors">
                        <td className="px-5 py-3">
                          <p className="font-medium text-[#07090F]">
                            {product.name}
                          </p>
                          {product.sku && (
                            <p className="text-xs text-slate-800">
                              SKU: {product.sku}
                            </p>
                          )}
                        </td>
                        <td className="px-5 py-3 text-right font-semibold text-[#146BFF]">
                          {formatCurrency(product.sellingPrice)}
                        </td>
                        <td className="px-5 py-3">
                          <StockBadge
                            stockQuantity={product.stockQuantity}
                            lowStockThreshold={product.lowStockThreshold}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Create / Edit Category Modal */}
      <Modal
        open={formModalOpen}
        onClose={() => setFormModalOpen(false)}
        title={editingCategory ? 'Edit Category' : 'Create Category'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div className="rounded-xl bg-rose-500/12 border border-rose-500/30 px-3.5 py-2.5 flex items-start gap-2 text-sm text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{formError}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Category Name *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Baby Skincare"
              className="w-full rounded-xl glass-input px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Description (Optional)
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief summary of products in this category..."
              className="w-full rounded-xl glass-input px-3.5 py-2 text-sm"
            />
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
              {editingCategory ? 'Save Changes' : 'Create Category'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Category Modal (with mandatory reassignment if products exist) */}
      <Modal
        open={Boolean(categoryToDelete)}
        onClose={() => setCategoryToDelete(null)}
        title="Delete Category"
        subtitle={categoryToDelete?.name}
      >
        <div className="space-y-4">
          {deleteError && (
            <div className="rounded-xl bg-rose-500/12 border border-rose-500/30 px-3.5 py-2.5 flex items-start gap-2 text-sm text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{deleteError}</span>
            </div>
          )}

          {assignedForDelete.length > 0 ? (
            <div className="space-y-3">
              <div className="rounded-xl bg-amber-500/15 border border-amber-500/35 p-3.5 text-sm text-amber-900">
                <strong>{assignedForDelete.length} product(s)</strong> are
                currently assigned to{' '}
                <span className="font-semibold text-[#07090F]">{categoryToDelete?.name}</span>.
                You must reassign them to another category before deleting this
                category.
              </div>

              {store.categories.length <= 1 ? (
                <p className="text-sm text-rose-700">
                  Create another category first so you have a destination to
                  reassign these products to.
                </p>
              ) : (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Reassign {assignedForDelete.length} product(s) to:
                  </label>
                  <select
                    value={reassignTargetId}
                    onChange={(e) => setReassignTargetId(e.target.value)}
                    className="w-full rounded-xl glass-input px-3.5 py-2 text-sm"
                  >
                    {store.categories
                      .filter((c) => c.id !== categoryToDelete?.id)
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                  </select>
                </div>
              )}
            </div>
          ) : (
            <p className="text-sm text-slate-800">
              No products are assigned to{' '}
              <span className="font-semibold text-[#07090F]">
                {categoryToDelete?.name}
              </span>
              . Are you sure you want to delete it?
            </p>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setCategoryToDelete(null)}
              className="glass-btn-surface px-4 py-2 rounded-xl text-sm font-medium cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmDelete}
              disabled={
                assignedForDelete.length > 0 && store.categories.length <= 1
              }
              className="glass-btn-danger px-4 py-2 rounded-xl disabled:opacity-50 text-sm font-semibold cursor-pointer"
            >
              {assignedForDelete.length > 0
                ? 'Reassign & Delete'
                : 'Delete Category'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
    </RouteGuard>
  );
}
