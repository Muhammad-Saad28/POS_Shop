'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Minus,
  Package,
  Plus,
  Search,
  ShoppingCart,
  Trash2,
} from 'lucide-react';
import { EmptyState } from '@/components/ui/EmptyState';
import { Modal } from '@/components/ui/Modal';
import { usePos } from '@/context/PosContext';
import { formatCurrency, generateId } from '@/lib/format';
import { CartItem, PaymentMethod, Product, Sale } from '@/types/pos';

export function PosTerminal() {
  const { store, getCategoryName, completeSale } = usePos();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');

  const [reviewOpen, setReviewOpen] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [cartNotice, setCartNotice] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmedSale, setConfirmedSale] = useState<Sale | null>(null);

  const checkoutKeyRef = useRef<string>('');

  const productMap = useMemo(
    () => new Map(store.products.map((p) => [p.id, p])),
    [store.products]
  );

  const cartQtyMap = useMemo(
    () => new Map(cart.map((item) => [item.productId, item.quantity])),
    [cart]
  );

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();
    return store.products.filter((p) => {
      if (categoryFilter !== 'all' && p.categoryId !== categoryFilter) {
        return false;
      }
      if (query) {
        const matchName = p.name.toLowerCase().includes(query);
        const matchSku = p.sku?.toLowerCase().includes(query) ?? false;
        if (!matchName && !matchSku) return false;
      }
      return true;
    });
  }, [store.products, search, categoryFilter]);

  const enrichedCart = useMemo(() => {
    return cart
      .map((item) => {
        const product = productMap.get(item.productId);
        if (!product) return null;
        const unitPrice = item.customUnitPrice ?? product.sellingPrice;
        const subtotal = Number((unitPrice * item.quantity).toFixed(2));
        const isBelowCost = unitPrice < product.purchasePrice;
        return {
          product,
          quantity: item.quantity,
          unitPrice,
          isBelowCost,
          subtotal,
        };
      })
      .filter((entry): entry is NonNullable<typeof entry> => entry !== null);
  }, [cart, productMap]);

  const cartTotal = useMemo(
    () =>
      Number(
        enrichedCart.reduce((sum, item) => sum + item.subtotal, 0).toFixed(2)
      ),
    [enrichedCart]
  );

  const cartItemCount = useMemo(
    () => enrichedCart.reduce((sum, item) => sum + item.quantity, 0),
    [enrichedCart]
  );

  const showCartNotice = (msg: string) => {
    setCartNotice(msg);
    setTimeout(() => setCartNotice(null), 3000);
  };

  const addToCart = (product: Product) => {
    if (product.stockQuantity <= 0) {
      showCartNotice(`"${product.name}" is out of stock.`);
      return;
    }

    const existingQty = cartQtyMap.get(product.id) ?? 0;
    if (existingQty >= product.stockQuantity) {
      showCartNotice(
        `Maximum available stock (${product.stockQuantity}) reached for "${product.name}".`
      );
      return;
    }

    setConfirmedSale(null);
    setCart((prev) => {
      const idx = prev.findIndex((c) => c.productId === product.id);
      if (idx === -1) {
        return [...prev, { productId: product.id, quantity: 1 }];
      }
      return prev.map((c) =>
        c.productId === product.id ? { ...c, quantity: c.quantity + 1 } : c
      );
    });
  };

  const updateQuantity = (productId: string, delta: number) => {
    const product = productMap.get(productId);
    if (!product) return;

    setCart((prev) => {
      const existing = prev.find((c) => c.productId === productId);
      if (!existing) return prev;
      const nextQty = existing.quantity + delta;

      if (nextQty <= 0) {
        return prev.filter((c) => c.productId !== productId);
      }

      if (nextQty > product.stockQuantity) {
        showCartNotice(
          `Only ${product.stockQuantity} unit(s) of "${product.name}" available.`
        );
        return prev;
      }

      return prev.map((c) =>
        c.productId === productId ? { ...c, quantity: nextQty } : c
      );
    });
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((c) => c.productId !== productId));
  };

  const openSaleSummary = () => {
    if (enrichedCart.length === 0) return;
    setCheckoutError(null);
    checkoutKeyRef.current = generateId('chk');
    setReviewOpen(true);
  };

  const handleConfirmSale = () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setCheckoutError(null);

    const res = completeSale(
      enrichedCart.map((c) => ({
        productId: c.product.id,
        quantity: c.quantity,
        customUnitPrice: c.unitPrice,
      })),
      paymentMethod,
      checkoutKeyRef.current
    );

    if (!res.ok || !res.data) {
      setCheckoutError(res.error ?? 'Could not complete sale.');
      setIsSubmitting(false);
      return;
    }

    setCart([]);
    setReviewOpen(false);
    setConfirmedSale(res.data);
    setIsSubmitting(false);
  };

  return (
    <div className="space-y-4">
      {/* On-screen Sale Confirmation Banner */}
      {confirmedSale && (
        <div className="rounded-2xl bg-green-50/95 backdrop-blur-md border border-green-300 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-md">
          <div className="flex items-start gap-3">
            <div className="h-10 w-10 rounded-xl bg-[#16A34A] text-white flex items-center justify-center shrink-0">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-green-900">
                Sale Completed Successfully!
              </h2>
              <p className="text-sm text-green-800 mt-0.5">
                Transaction{' '}
                <span className="font-mono font-semibold">
                  {confirmedSale.id}
                </span>{' '}
                • {confirmedSale.totalItems} item(s) • Total:{' '}
                <span className="font-bold">
                  {formatCurrency(confirmedSale.totalAmount)}
                </span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setConfirmedSale(null)}
            className="glass-btn-surface px-4 py-2 rounded-xl text-sm font-semibold text-green-800 self-start sm:self-center cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {cartNotice && (
        <div className="rounded-xl bg-amber-50/95 backdrop-blur-md border border-amber-300 px-4 py-2.5 flex items-center gap-2 text-sm text-amber-800 font-medium">
          <AlertCircle className="h-4 w-4 shrink-0 text-[#D97706]" />
          <span>{cartNotice}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Panel: Product Catalog */}
        <div className="lg:col-span-8 space-y-4">
          <div className="glass-card rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[#07090F]">
                  Product Catalog
                </h2>
                <p className="text-xs text-slate-800">
                  Tap any in-stock pack to add it to the customer order
                </p>
              </div>
              <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-white/70 text-[#172337] border border-slate-300/60">
                {filteredProducts.length} shown
              </span>
            </div>

            <div className="relative">
              <Search className="h-4.5 w-4.5 text-slate-800 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search Pampers size, brand, wipes, milk, or SKU..."
                className="w-full rounded-xl glass-input pl-10 pr-4 py-2.5 text-sm"
              />
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setCategoryFilter('all')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer ${
                  categoryFilter === 'all'
                    ? 'glass-btn-primary'
                    : 'glass-btn-surface'
                }`}
              >
                All ({store.products.length})
              </button>
              {store.categories.map((cat) => {
                const count = store.products.filter(
                  (p) => p.categoryId === cat.id
                ).length;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategoryFilter(cat.id)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer ${
                      categoryFilter === cat.id
                        ? 'glass-btn-primary'
                        : 'glass-btn-surface'
                    }`}
                  >
                    {cat.name} ({count})
                  </button>
                );
              })}
            </div>
          </div>

          {filteredProducts.length === 0 ? (
            <div className="glass-card rounded-2xl p-6">
              <EmptyState
                icon={Package}
                title="No products found"
                description="Try clearing your search or selecting a different category."
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
              {filteredProducts.map((product) => {
                const inCartQty = cartQtyMap.get(product.id) ?? 0;
                const remaining = product.stockQuantity - inCartQty;
                const isOutOfStock = product.stockQuantity <= 0;
                const isMaxed = remaining <= 0 && !isOutOfStock;

                return (
                  <button
                    key={product.id}
                    type="button"
                    disabled={isOutOfStock || isMaxed}
                    onClick={() => addToCart(product)}
                    className={`group text-left rounded-2xl p-4 transition-all flex flex-col justify-between min-h-[144px] glass-card ${
                      isOutOfStock
                        ? 'opacity-55 cursor-not-allowed'
                        : isMaxed
                        ? 'ring-2 ring-[#009A9F]/60 cursor-not-allowed'
                        : inCartQty > 0
                        ? 'ring-2 ring-[#009A9F] shadow-lg cursor-pointer'
                        : 'hover:scale-[1.01] cursor-pointer active:scale-[0.99]'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-[10px] font-semibold text-[#08777D] bg-[#009A9F]/12 border border-[#009A9F]/25 px-2 py-0.5 rounded-md uppercase tracking-wider truncate">
                          {getCategoryName(product.categoryId)}
                        </span>
                        {inCartQty > 0 ? (
                          <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#009A9F] text-white shrink-0">
                            {inCartQty} in cart
                          </span>
                        ) : (
                          !isOutOfStock && (
                            <span className="h-6 w-6 rounded-lg bg-white/75 border border-slate-300/70 group-hover:bg-[#009A9F] group-hover:border-[#009A9F] text-[#08777D] group-hover:text-white flex items-center justify-center transition-colors shrink-0">
                              <Plus className="h-3.5 w-3.5" />
                            </span>
                          )
                        )}
                      </div>
                      <h3 className="mt-2 text-sm font-semibold text-[#07090F] line-clamp-2 leading-snug">
                        {product.name}
                      </h3>
                      {product.sku && (
                        <p className="mt-1 text-[11px] font-mono text-slate-800">
                          {product.sku}
                        </p>
                      )}
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-300/50 flex items-center justify-between gap-2">
                      <span className="text-base font-bold text-[#08777D]">
                        {formatCurrency(product.sellingPrice)}
                      </span>
                      <span
                        className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${
                          isOutOfStock
                            ? 'bg-rose-500/15 text-rose-700 border-rose-500/30'
                            : product.stockQuantity <= product.lowStockThreshold
                            ? 'bg-amber-500/15 text-amber-700 border-amber-500/30'
                            : 'bg-emerald-500/15 text-emerald-700 border-emerald-500/30'
                        }`}
                      >
                        {isOutOfStock
                          ? 'Out of stock'
                          : `${product.stockQuantity} left`}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Panel: Studio Spotlight Sticky Shopping Cart & Checkout */}
        <div
          id="pos-cart"
          className="lg:col-span-4 lg:sticky lg:top-22 studio-card-bg text-white rounded-2xl border border-white/20 shadow-2xl overflow-hidden flex flex-col"
        >
          <div className="px-5 py-4 bg-white/8 backdrop-blur-md border-b border-white/12 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center">
                <ShoppingCart className="h-4 w-4 text-white" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-white leading-tight">
                  Current Sale Cart
                </h2>
                <p className="text-[11px] text-[#929EAF]">
                  {cartItemCount} unit(s) selected
                </p>
              </div>
            </div>
            {enrichedCart.length > 0 && (
              <button
                type="button"
                onClick={() => setCart([])}
                className="glass-btn-light text-xs font-semibold px-2.5 py-1 rounded-lg text-white cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>

          {enrichedCart.length === 0 ? (
            <div className="p-8 text-center">
              <div className="h-12 w-12 rounded-2xl bg-white/10 border border-white/15 text-blue-200 flex items-center justify-center mx-auto mb-3 backdrop-blur-sm">
                <ShoppingCart className="h-6 w-6" />
              </div>
              <h3 className="text-sm font-semibold text-white">Cart is empty</h3>
              <p className="text-xs text-[#929EAF] mt-1 max-w-xs mx-auto">
                Select any available product on the left panel to start billing.
              </p>
            </div>
          ) : (
            <>
              <div className="divide-y divide-white/10 max-h-[420px] overflow-y-auto px-5">
                {enrichedCart.map(({ product, quantity, unitPrice, isBelowCost, subtotal }) => (
                  <div key={product.id} className="py-3.5 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-white truncate">
                          {product.name}
                        </p>
                        <p className="text-[11px] text-[#929EAF]">
                          Default: {formatCurrency(product.sellingPrice)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromCart(product.id)}
                        aria-label={`Remove ${product.name}`}
                        className="p-1.5 rounded-lg text-blue-200/70 hover:text-red-300 hover:bg-red-500/20 transition-colors cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <label className="text-[11px] text-white/80 flex items-center gap-1.5">
                        <span>Price (Rs.):</span>
                        <input
                          type="number"
                          min="0"
                          step="1"
                          value={unitPrice}
                          onChange={(e) => {
                            const val = parseFloat(e.target.value);
                            if (Number.isNaN(val) || val < 0) return;
                            setCart((prev) =>
                              prev.map((c) =>
                                c.productId === product.id
                                  ? { ...c, customUnitPrice: val }
                                  : c
                              )
                            );
                          }}
                          className="w-20 rounded-lg bg-white/15 border border-white/25 px-2 py-1 text-xs font-semibold text-white focus:outline-none focus:border-white"
                        />
                      </label>
                      {isBelowCost && (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/25 text-amber-200 border border-amber-400/40">
                          Below cost
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="inline-flex items-center rounded-xl border border-white/20 bg-white/10 backdrop-blur-md">
                        <button
                          type="button"
                          onClick={() => updateQuantity(product.id, -1)}
                          aria-label={`Decrease quantity of ${product.name}`}
                          className="p-1.5 text-blue-100 hover:text-white hover:bg-white/15 rounded-l-xl transition-colors cursor-pointer"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="px-3 text-sm font-semibold text-white min-w-[2rem] text-center">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(product.id, 1)}
                          disabled={quantity >= product.stockQuantity}
                          aria-label={`Increase quantity of ${product.name}`}
                          className="p-1.5 text-blue-100 hover:text-white hover:bg-white/15 disabled:opacity-40 rounded-r-xl transition-colors cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <span className="text-sm font-bold text-white">
                        {formatCurrency(subtotal)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="p-5 bg-black/25 backdrop-blur-md border-t border-white/12 space-y-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-white/75 mb-1.5">
                    Payment Method
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {(['cash', 'online'] as const).map((method) => (
                      <button
                        key={method}
                        type="button"
                        onClick={() => setPaymentMethod(method)}
                        className={`py-2 px-3 rounded-xl text-xs font-bold uppercase tracking-wide border transition-all cursor-pointer ${
                          paymentMethod === method
                            ? 'bg-white text-[#08777D] border-white shadow-sm'
                            : 'bg-white/10 text-white/85 border-white/20 hover:bg-white/15'
                        }`}
                      >
                        {method === 'cash' ? 'Cash' : 'Online'}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between text-[#929EAF]">
                    <span>Total Items</span>
                    <span className="font-semibold text-white">
                      {cartItemCount}
                    </span>
                  </div>
                  <div className="flex justify-between items-baseline text-base font-bold text-white pt-2 border-t border-white/12">
                    <span>Payable Total</span>
                    <span className="text-xl text-white">
                      {formatCurrency(cartTotal)}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={openSaleSummary}
                  className="w-full py-3.5 px-4 rounded-xl glass-btn-primary text-base font-bold cursor-pointer"
                >
                  Complete Sale • {formatCurrency(cartTotal)}
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Mobile Floating Cart Bar */}
      {enrichedCart.length > 0 && (
        <div className="lg:hidden fixed bottom-3 inset-x-3 z-30">
          <button
            type="button"
            onClick={() => {
              document
                .getElementById('pos-cart')
                ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
            className="w-full glass-btn-primary rounded-2xl px-4 py-3 flex items-center justify-between text-white shadow-xl cursor-pointer"
          >
            <span className="inline-flex items-center gap-2 text-sm font-semibold">
              <ShoppingCart className="h-4 w-4" />
              {cartItemCount} item(s) in Cart
            </span>
            <span className="text-sm font-bold">
              {formatCurrency(cartTotal)} • View Cart ↓
            </span>
          </button>
        </div>
      )}

      {/* Sale Summary & Confirm Modal */}
      <Modal
        open={reviewOpen}
        onClose={() => !isSubmitting && setReviewOpen(false)}
        title="Confirm Sale Summary"
        subtitle="Review items before finalizing transaction and updating stock."
        maxWidthClass="max-w-lg"
      >
        <div className="space-y-4">
          {checkoutError && (
            <div className="rounded-xl bg-rose-500/12 border border-rose-500/30 px-3.5 py-2.5 flex items-start gap-2 text-sm text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{checkoutError}</span>
            </div>
          )}

          <div className="border border-slate-300/60 rounded-xl overflow-x-auto bg-white/50">
            <table className="w-full text-sm">
              <thead className="bg-slate-900/5 border-b border-slate-300/60 text-left text-xs font-semibold text-slate-700 uppercase">
                <tr>
                  <th className="px-4 py-2.5">Item</th>
                  <th className="px-4 py-2.5 text-right">Qty</th>
                  <th className="px-4 py-2.5 text-right">Subtotal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70">
                {enrichedCart.map(({ product, quantity, subtotal }) => (
                  <tr key={product.id} className="bg-white/35">
                    <td className="px-4 py-2.5">
                      <p className="font-medium text-[#07090F]">
                        {product.name}
                      </p>
                      <p className="text-xs text-slate-800">
                        {formatCurrency(product.sellingPrice)} each
                      </p>
                    </td>
                    <td className="px-4 py-2.5 text-right text-slate-700">
                      {quantity}
                    </td>
                    <td className="px-4 py-2.5 text-right font-semibold text-[#07090F]">
                      {formatCurrency(subtotal)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="rounded-xl bg-white/55 border border-white/70 p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-800">Total ({cartItemCount} items)</p>
              <p className="text-xl font-bold text-[#08777D]">
                {formatCurrency(cartTotal)}
              </p>
            </div>
            <span className="text-xs text-slate-800">
              Stock will deduct immediately
            </span>
          </div>

          <div className="flex justify-end gap-3 pt-1">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => setReviewOpen(false)}
              className="glass-btn-surface px-4 py-2.5 rounded-xl text-sm font-medium cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleConfirmSale}
              className="px-5 py-2.5 rounded-xl glass-btn-primary disabled:opacity-60 text-sm font-semibold cursor-pointer"
            >
              {isSubmitting ? 'Processing...' : 'Confirm & Save Sale'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
