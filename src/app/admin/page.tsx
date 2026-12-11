'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  Banknote,
  CreditCard,
  DollarSign,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Package,
  ReceiptText,
  ShoppingBag,
  ShoppingCart,
  TrendingUp,
} from 'lucide-react';
import { RouteGuard } from '@/components/auth/RouteGuard';
import { RevenueChart } from '@/components/charts/RevenueChart';
import { SaleDetailsModal } from '@/components/sales/SaleDetailsModal';
import { EmptyState } from '@/components/ui/EmptyState';
import { Modal } from '@/components/ui/Modal';
import { StatCard } from '@/components/ui/StatCard';
import { SaleOriginBadge, StockBadge } from '@/components/ui/StatusBadge';
import { usePos } from '@/context/PosContext';
import { formatCurrency, formatDateTime } from '@/lib/format';
import {
  getBestSellingProducts,
  getDashboardMetrics,
  getRevenueSeries,
  RevenuePeriod,
} from '@/services/analytics';
import { Sale } from '@/types/pos';

export default function AdminDashboardPage() {
  const { store, nowTimestamp, getCategoryName } = usePos();
  const [period, setPeriod] = useState<RevenuePeriod>('daily');
  const [selectedSale, setSelectedSale] = useState<Sale | null>(null);

  const [isUnlocked, setIsUnlocked] = useState(false);
  const [dashPassword, setDashPassword] = useState('');
  const [dashError, setDashError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [showProfit, setShowProfit] = useState(false);

  const [pwModalOpen, setPwModalOpen] = useState(false);
  const [curPw, setCurPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [pwMsg, setPwMsg] = useState<string | null>(null);
  const [pwSaving, setPwSaving] = useState(false);

  const financialBreakdown = useMemo(() => {
    let totalRevenue = 0;
    let totalCogs = 0;
    let cashRevenue = 0;
    let onlineRevenue = 0;
    let cashCount = 0;
    let onlineCount = 0;

    for (const s of store.sales) {
      totalRevenue += s.totalAmount;
      const saleCost =
        s.totalCost ??
        s.items.reduce((acc, i) => acc + i.purchasePrice * i.quantity, 0);
      totalCogs += saleCost;

      if (s.paymentMethod === 'online') {
        onlineCount += 1;
        onlineRevenue += s.totalAmount;
      } else {
        cashCount += 1;
        cashRevenue += s.totalAmount;
      }
    }

    const grossProfit = Number((totalRevenue - totalCogs).toFixed(2));
    return {
      totalCogs: Number(totalCogs.toFixed(2)),
      grossProfit,
      cashRevenue: Number(cashRevenue.toFixed(2)),
      onlineRevenue: Number(onlineRevenue.toFixed(2)),
      cashCount,
      onlineCount,
    };
  }, [store.sales]);

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setDashError(null);
    setVerifying(true);
    try {
      const res = await fetch('/api/dashboard/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: dashPassword }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setDashError(json.error ?? 'Incorrect dashboard password.');
      } else {
        setIsUnlocked(true);
        setDashPassword('');
        setShowProfit(false);
      }
    } catch {
      setDashError('Unable to verify dashboard password.');
    } finally {
      setVerifying(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMsg(null);
    setPwSaving(true);
    try {
      const res = await fetch('/api/dashboard/auth', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword: curPw, newPassword: newPw }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setPwMsg(json.error ?? 'Failed to update password.');
      } else {
        setPwMsg('Dashboard password updated successfully.');
        setCurPw('');
        setNewPw('');
      }
    } catch {
      setPwMsg('Network error updating password.');
    } finally {
      setPwSaving(false);
    }
  };

  const metrics = useMemo(
    () => getDashboardMetrics(store.sales, store.products, new Date(nowTimestamp)),
    [store.sales, store.products, nowTimestamp]
  );

  const revenueSeries = useMemo(
    () => getRevenueSeries(store.sales, period, new Date(nowTimestamp)),
    [store.sales, period, nowTimestamp]
  );

  const bestSelling = useMemo(
    () => getBestSellingProducts(store.sales, 5),
    [store.sales]
  );

  const salesOverview = useMemo(() => {
    const liveSales = store.sales.filter((s) => !s.isDemo);
    const demoSales = store.sales.filter((s) => s.isDemo);
    const avgOrder =
      store.sales.length > 0
        ? metrics.totalRevenue / store.sales.length
        : 0;
    const totalUnitsSold = store.sales.reduce((sum, s) => sum + s.totalItems, 0);

    return {
      liveCount: liveSales.length,
      liveRevenue: liveSales.reduce((sum, s) => sum + s.totalAmount, 0),
      demoCount: demoSales.length,
      avgOrder,
      totalUnitsSold,
    };
  }, [store.sales, metrics.totalRevenue]);

  return (
    <RouteGuard allowedRole="admin">
    {!isUnlocked ? (
      <div className="min-h-[65vh] flex items-center justify-center p-4">
        <div className="glass-card rounded-2xl p-6 sm:p-8 w-full max-w-md space-y-5">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-xl bg-[#E5F5F5] text-[#009A9F] flex items-center justify-center">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#172337]">
                Admin Dashboard Locked
              </h2>
              <p className="text-xs text-[#64748B]">
                Enter dashboard password to view revenue, cost of goods sold &amp; profit.
              </p>
            </div>
          </div>

          <form onSubmit={handleUnlock} className="space-y-4">
            {dashError && (
              <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-medium text-[#DC2626]">
                {dashError}
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold text-[#172337] mb-1.5">
                Dashboard Password
              </label>
              <input
                type="password"
                value={dashPassword}
                onChange={(e) => setDashPassword(e.target.value)}
                placeholder="Enter dashboard password"
                className="w-full glass-input rounded-xl px-3.5 py-2.5 text-sm"
                required
              />
            </div>
            <button
              type="submit"
              disabled={verifying}
              className="w-full glass-btn-primary rounded-xl py-2.5 px-4 text-sm font-semibold cursor-pointer disabled:opacity-60"
            >
              {verifying ? 'Verifying...' : 'Unlock Dashboard'}
            </button>
          </form>
        </div>
      </div>
    ) : (
    <div className="space-y-6">
      {/* Store Overview Banner */}
      <div className="glass-card rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#08777D]">
            Store Performance Overview
          </p>
          <h2 className="text-lg sm:text-xl font-bold mt-1 text-[#07090F]">
            Pampers &amp; Baby Care Inventory &amp; Sales
          </h2>
          <p className="text-xs sm:text-sm text-slate-800 mt-1">
            Today&apos;s revenue is{' '}
            <span className="font-bold text-[#07090F]">
              {formatCurrency(metrics.todayRevenue)}
            </span>{' '}
            across {metrics.todaySalesCount} sale(s).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Link
            href="/admin/pos"
            className="glass-btn-success inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold"
          >
            <ShoppingCart className="h-3.5 w-3.5" />
            <span>Place Order</span>
          </Link>
          <Link
            href="/admin/inventory"
            className="glass-btn-surface inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold"
          >
            <Package className="h-3.5 w-3.5" />
            <span>Manage Inventory</span>
          </Link>
          <Link
            href="/admin/sales"
            className="glass-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold"
          >
            <ReceiptText className="h-3.5 w-3.5" />
            <span>View Sales</span>
          </Link>
          <button
            type="button"
            onClick={() => {
              setPwMsg(null);
              setPwModalOpen(true);
            }}
            className="glass-btn-surface inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer"
          >
            <KeyRound className="h-3.5 w-3.5" />
            <span>Password</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setShowProfit(false);
              setIsUnlocked(false);
            }}
            className="glass-btn-surface inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer"
          >
            <Lock className="h-3.5 w-3.5" />
            <span>Lock</span>
          </button>
        </div>
      </div>

      {/* Profit, COGS & Payment Method Breakdown */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="relative glass-card rounded-2xl p-5 overflow-hidden">
          <div className="absolute inset-x-0 top-0 h-1 bg-[#16A34A]" />
          <div className="flex items-start justify-between gap-3 pt-0.5">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                Gross Profit
              </p>
              <p className="mt-2 text-2xl font-bold tracking-tight text-[#172337]">
                {showProfit
                  ? formatCurrency(financialBreakdown.grossProfit)
                  : '••••••••'}
              </p>
              <p className="mt-1 text-xs text-[#64748B]">
                Revenue minus Cost of Goods Sold
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowProfit((prev) => !prev)}
              aria-label={showProfit ? 'Hide profit' : 'Show profit'}
              className="h-10 w-10 rounded-xl bg-emerald-50 text-[#16A34A] ring-1 ring-[#16A34A]/25 flex items-center justify-center shrink-0 cursor-pointer hover:bg-emerald-100 transition-colors"
            >
              {showProfit ? (
                <EyeOff className="h-5 w-5" />
              ) : (
                <Eye className="h-5 w-5" />
              )}
            </button>
          </div>
        </div>

        <StatCard
          title="Today's Revenue"
          value={formatCurrency(metrics.todayRevenue)}
          subtitle={`${metrics.todaySalesCount} sale(s) recorded today`}
          icon={TrendingUp}
          tone="success"
          privacyToggle
        />
        <StatCard
          title="Today's Sales"
          value={metrics.todaySalesCount}
          subtitle={`Avg order: ${formatCurrency(salesOverview.avgOrder)}`}
          icon={ShoppingBag}
          tone="navy"
          privacyToggle
        />
        <StatCard
          title="Low Stock Products"
          value={metrics.lowStockProducts.length}
          subtitle={
            metrics.outOfStockCount > 0
              ? `${metrics.outOfStockCount} out of stock`
              : 'No items out of stock'
          }
          icon={AlertTriangle}
          tone={metrics.lowStockProducts.length > 0 ? 'warning' : 'success'}
        />
      </div>

      {/* Revenue Chart + Sales Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 glass-card rounded-2xl p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="text-base font-semibold text-[#07090F]">
                Revenue Overview
              </h2>
              <p className="text-xs text-slate-800 mt-0.5">
                Calculated from completed transactions
              </p>
            </div>
            <div className="inline-flex rounded-xl bg-white/55 border border-slate-300/60 p-1 self-start">
              {(['daily', 'weekly', 'monthly'] as RevenuePeriod[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPeriod(p)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors cursor-pointer ${
                    period === p
                      ? 'bg-[#009A9F] text-white shadow-2xs'
                      : 'text-slate-700 hover:text-[#07090F]'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          <RevenueChart data={revenueSeries} />
        </div>

        <div className="lg:col-span-4 glass-card rounded-2xl p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-semibold text-[#07090F]">
              Sales Overview
            </h2>
            <p className="text-xs text-slate-800 mt-0.5 mb-5">
              Live transactions vs seeded demo history
            </p>

            <div className="space-y-3">
              <div className="rounded-xl bg-white/55 border border-white/75 p-3.5 flex items-center justify-between">
                <div>
                  <p className="text-xs text-slate-800">Average Sale Value</p>
                  <p className="text-lg font-bold text-[#07090F] mt-0.5">
                    {formatCurrency(salesOverview.avgOrder)}
                  </p>
                </div>
                <span className="text-xs font-medium text-slate-800">
                  per receipt
                </span>
              </div>

              <div className="rounded-xl bg-[#009A9F]/10 border border-[#009A9F]/25 p-3.5 flex items-center justify-between">
                <div>
                  <p className="text-xs text-[#08777D] font-semibold">
                    Live POS Sales
                  </p>
                  <p className="text-lg font-bold text-[#07090F] mt-0.5">
                    {formatCurrency(salesOverview.liveRevenue)}
                  </p>
                </div>
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-white text-[#08777D] border border-[#009A9F]/30">
                  {salesOverview.liveCount} live
                </span>
              </div>
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-300/50 flex items-center justify-between">
            <span className="text-xs text-slate-800">Full breakdown</span>
            <Link
              href="/admin/reports"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#08777D] hover:underline"
            >
              View Reports <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* Best Selling + Low Stock Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 glass-card rounded-2xl p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-[#07090F]">
                Best-Selling Products
              </h2>
              <p className="text-xs text-slate-800 mt-0.5">
                Ranked by total units sold
              </p>
            </div>
            <Link
              href="/admin/reports"
              className="text-xs font-semibold text-[#08777D] hover:underline"
            >
              All products
            </Link>
          </div>

          {bestSelling.length === 0 ? (
            <EmptyState
              icon={ShoppingBag}
              title="No sales yet"
              description="Best-selling products will appear here once sales are completed."
            />
          ) : (
            <div className="divide-y divide-slate-300/40">
              {bestSelling.map((item, idx) => (
                <div
                  key={item.productId}
                  className="py-3 flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="h-7 w-7 rounded-lg bg-[#009A9F]/14 border border-[#009A9F]/25 text-[#08777D] text-xs font-bold flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#07090F] truncate">
                        {item.productName}
                      </p>
                      <p className="text-xs text-slate-800 truncate">
                        {item.categoryName}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-semibold text-[#07090F]">
                      {item.quantitySold} sold
                    </p>
                    <p className="text-xs text-slate-800">
                      {formatCurrency(item.revenue)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-6 glass-card rounded-2xl p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-[#07090F]">
                Low-Stock Alerts
              </h2>
              <p className="text-xs text-slate-800 mt-0.5">
                Items at or below their low-stock threshold
              </p>
            </div>
            <Link
              href="/admin/inventory"
              className="text-xs font-semibold text-[#08777D] hover:underline"
            >
              Manage Inventory
            </Link>
          </div>

          {metrics.lowStockProducts.length === 0 ? (
            <EmptyState
              icon={Package}
              title="All stock levels healthy"
              description="No products are currently below their low-stock threshold."
            />
          ) : (
            <div className="divide-y divide-slate-300/40 max-h-80 overflow-y-auto pr-1">
              {metrics.lowStockProducts.slice(0, 8).map((product) => (
                <div
                  key={product.id}
                  className="py-3 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#07090F] truncate">
                      {product.name}
                    </p>
                    <p className="text-xs text-slate-800 truncate">
                      {getCategoryName(product.categoryId)} • Threshold:{' '}
                      {product.lowStockThreshold}
                    </p>
                  </div>
                  <StockBadge
                    stockQuantity={product.stockQuantity}
                    lowStockThreshold={product.lowStockThreshold}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Sales */}
      <div className="glass-card rounded-2xl overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-slate-300/50 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-[#07090F]">
              Recent Sales
            </h2>
            <p className="text-xs text-slate-800 mt-0.5">
              Latest completed transactions across all workers
            </p>
          </div>
          <Link
            href="/admin/sales"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#08777D] hover:underline"
          >
            View All Sales <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {metrics.recentSales.length === 0 ? (
          <EmptyState
            icon={ReceiptText}
            title="No sales recorded yet"
            description="Completed transactions from the Worker POS will appear here."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-900/5 border-b border-slate-300/60 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">
                <tr>
                  <th className="px-5 py-3">Sale ID</th>
                  <th className="px-5 py-3">Date &amp; Time</th>
                  <th className="px-5 py-3">Worker</th>
                  <th className="px-5 py-3">Items</th>
                  <th className="px-5 py-3">Type</th>
                  <th className="px-5 py-3 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70">
                {metrics.recentSales.map((sale) => (
                  <tr
                    key={sale.id}
                    onClick={() => setSelectedSale(sale)}
                    className="hover:bg-white/45 transition-colors cursor-pointer"
                  >
                    <td className="px-5 py-3.5 font-mono text-xs font-semibold text-[#08777D]">
                      {sale.id}
                    </td>
                    <td className="px-5 py-3.5 text-slate-800 whitespace-nowrap">
                      {formatDateTime(sale.createdAt)}
                    </td>
                    <td className="px-5 py-3.5 font-medium text-[#07090F]">
                      {sale.workerName}
                    </td>
                    <td className="px-5 py-3.5 text-slate-800">
                      {sale.totalItems} item(s)
                    </td>
                    <td className="px-5 py-3.5">
                      <SaleOriginBadge isDemo={sale.isDemo} />
                    </td>
                    <td className="px-5 py-3.5 text-right font-semibold text-[#07090F]">
                      {formatCurrency(sale.totalAmount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <SaleDetailsModal
        sale={selectedSale}
        onClose={() => setSelectedSale(null)}
      />

      <Modal
        open={pwModalOpen}
        onClose={() => setPwModalOpen(false)}
        title="Change Dashboard Password"
        subtitle="Update the password required to unlock Admin financial metrics."
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleChangePassword} className="space-y-4">
          {pwMsg && (
            <div className="rounded-xl bg-[#E5F5F5] border border-[#009A9F]/30 px-3.5 py-2 text-xs font-medium text-[#172337]">
              {pwMsg}
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold text-[#172337] mb-1">
              Current Password
            </label>
            <input
              type="password"
              value={curPw}
              onChange={(e) => setCurPw(e.target.value)}
              className="w-full glass-input rounded-xl px-3.5 py-2 text-sm"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#172337] mb-1">
              New Password (min 4 chars)
            </label>
            <input
              type="password"
              value={newPw}
              onChange={(e) => setNewPw(e.target.value)}
              minLength={4}
              className="w-full glass-input rounded-xl px-3.5 py-2 text-sm"
              required
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setPwModalOpen(false)}
              className="glass-btn-surface px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer"
            >
              Close
            </button>
            <button
              type="submit"
              disabled={pwSaving}
              className="glass-btn-primary px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer disabled:opacity-60"
            >
              {pwSaving ? 'Saving...' : 'Update Password'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
    )}
    </RouteGuard>
  );
}
