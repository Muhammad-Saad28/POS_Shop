'use client';

import React, { useMemo, useState } from 'react';
import {
  Calendar,
  DollarSign,
  Lock,
  Package,
  ReceiptText,
  TrendingUp,
} from 'lucide-react';
import { RouteGuard } from '@/components/auth/RouteGuard';
import { RevenueChart } from '@/components/charts/RevenueChart';
import { EmptyState } from '@/components/ui/EmptyState';
import { StatCard } from '@/components/ui/StatCard';
import { AccountStatusBadge } from '@/components/ui/StatusBadge';
import { usePos } from '@/context/PosContext';
import { formatCurrency, toLocalDateInputValue } from '@/lib/format';
import {
  filterSalesByDateRange,
  getBestSellingProducts,
  getPeriodTotals,
  getRevenueSeries,
  getSalesByWorker,
  getStockSummary,
} from '@/services/analytics';

export default function ReportsPage() {
  const { store, nowTimestamp } = usePos();
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const periodTotals = useMemo(
    () => getPeriodTotals(store.sales, new Date(nowTimestamp)),
    [store.sales, nowTimestamp]
  );

  const filteredSales = useMemo(
    () =>
      filterSalesByDateRange(
        store.sales,
        startDate || undefined,
        endDate || undefined
      ),
    [store.sales, startDate, endDate]
  );

  const filteredRevenue = useMemo(
    () => filteredSales.reduce((sum, s) => sum + s.totalAmount, 0),
    [filteredSales]
  );

  const chartSeries = useMemo(
    () => getRevenueSeries(filteredSales, 'daily', new Date(nowTimestamp)),
    [filteredSales, nowTimestamp]
  );

  const bestSelling = useMemo(
    () => getBestSellingProducts(filteredSales, 10),
    [filteredSales]
  );

  const salesByWorker = useMemo(
    () => getSalesByWorker(filteredSales, store.users),
    [filteredSales, store.users]
  );

  const stockSummary = useMemo(
    () => getStockSummary(store.products, store.categories),
    [store.products, store.categories]
  );

  const applyPreset = (daysBack: number | null) => {
    if (daysBack === null) {
      setStartDate('');
      setEndDate('');
      return;
    }
    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - daysBack);
    setStartDate(toLocalDateInputValue(start));
    setEndDate(toLocalDateInputValue(end));
  };

  const [isUnlocked, setIsUnlocked] = useState(false);
  const [dashPassword, setDashPassword] = useState('');
  const [dashError, setDashError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);

  const profitTotals = useMemo(() => {
    const now = new Date(nowTimestamp);
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const sevenDaysAgo = startOfToday - 6 * 24 * 60 * 60 * 1000;
    const thirtyDaysAgo = startOfToday - 29 * 24 * 60 * 60 * 1000;

    let dailyProfit = 0;
    let dailyCashProfit = 0;
    let dailyOnlineProfit = 0;
    let weeklyProfit = 0;
    let weeklyCashProfit = 0;
    let weeklyOnlineProfit = 0;
    let monthlyProfit = 0;
    let monthlyCashProfit = 0;
    let monthlyOnlineProfit = 0;

    let dailyCashRev = 0;
    let dailyOnlineRev = 0;
    let weeklyCashRev = 0;
    let weeklyOnlineRev = 0;
    let monthlyCashRev = 0;
    let monthlyOnlineRev = 0;

    let cashProfit = 0;
    let onlineProfit = 0;
    let filteredCashCount = 0;
    let filteredOnlineCount = 0;

    const getSaleProfit = (s: (typeof store.sales)[number]) =>
      s.grossProfit ??
      s.totalAmount - s.items.reduce((acc, i) => acc + i.purchasePrice * i.quantity, 0);

    for (const s of store.sales) {
      const t = new Date(s.createdAt).getTime();
      const p = getSaleProfit(s);
      const isOnline = s.paymentMethod === 'online';
      if (t >= startOfToday) {
        dailyProfit += p;
        if (isOnline) {
          dailyOnlineProfit += p;
          dailyOnlineRev += s.totalAmount;
        } else {
          dailyCashProfit += p;
          dailyCashRev += s.totalAmount;
        }
      }
      if (t >= sevenDaysAgo) {
        weeklyProfit += p;
        if (isOnline) {
          weeklyOnlineProfit += p;
          weeklyOnlineRev += s.totalAmount;
        } else {
          weeklyCashProfit += p;
          weeklyCashRev += s.totalAmount;
        }
      }
      if (t >= thirtyDaysAgo) {
        monthlyProfit += p;
        if (isOnline) {
          monthlyOnlineProfit += p;
          monthlyOnlineRev += s.totalAmount;
        } else {
          monthlyCashProfit += p;
          monthlyCashRev += s.totalAmount;
        }
      }
    }

    for (const s of filteredSales) {
      const p = getSaleProfit(s);
      if (s.paymentMethod === 'online') {
        onlineProfit += p;
        filteredOnlineCount += 1;
      } else {
        cashProfit += p;
        filteredCashCount += 1;
      }
    }

    return {
      dailyProfit: Number(dailyProfit.toFixed(2)),
      dailyCashProfit: Number(dailyCashProfit.toFixed(2)),
      dailyOnlineProfit: Number(dailyOnlineProfit.toFixed(2)),
      weeklyProfit: Number(weeklyProfit.toFixed(2)),
      weeklyCashProfit: Number(weeklyCashProfit.toFixed(2)),
      weeklyOnlineProfit: Number(weeklyOnlineProfit.toFixed(2)),
      monthlyProfit: Number(monthlyProfit.toFixed(2)),
      monthlyCashProfit: Number(monthlyCashProfit.toFixed(2)),
      monthlyOnlineProfit: Number(monthlyOnlineProfit.toFixed(2)),
      dailyCashRev: Number(dailyCashRev.toFixed(2)),
      dailyOnlineRev: Number(dailyOnlineRev.toFixed(2)),
      weeklyCashRev: Number(weeklyCashRev.toFixed(2)),
      weeklyOnlineRev: Number(weeklyOnlineRev.toFixed(2)),
      monthlyCashRev: Number(monthlyCashRev.toFixed(2)),
      monthlyOnlineRev: Number(monthlyOnlineRev.toFixed(2)),
      filteredCashCount,
      filteredOnlineCount,
      cashProfit: Number(cashProfit.toFixed(2)),
      onlineProfit: Number(onlineProfit.toFixed(2)),
      totalFilteredProfit: Number((cashProfit + onlineProfit).toFixed(2)),
    };
  }, [store.sales, filteredSales, nowTimestamp]);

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
      }
    } catch {
      setDashError('Unable to verify password.');
    } finally {
      setVerifying(false);
    }
  };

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
                Reports Locked
              </h2>
              <p className="text-xs text-[#64748B]">
                Enter dashboard password to view financial reports.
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
              {verifying ? 'Verifying...' : 'Unlock Reports'}
            </button>
          </form>
        </div>
      </div>
    ) : (
    <div className="space-y-6">
      {/* Period Revenue KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="Daily Revenue"
          value={formatCurrency(periodTotals.dailyRevenue)}
          subtitle={`Cash: ${formatCurrency(profitTotals.dailyCashRev)} • Online: ${formatCurrency(profitTotals.dailyOnlineRev)}`}
          icon={DollarSign}
          tone="success"
          privacyToggle
        />
        <StatCard
          title="Weekly Revenue"
          value={formatCurrency(periodTotals.weeklyRevenue)}
          subtitle={`Cash: ${formatCurrency(profitTotals.weeklyCashRev)} • Online: ${formatCurrency(profitTotals.weeklyOnlineRev)}`}
          icon={TrendingUp}
          tone="navy"
          privacyToggle
        />
        <StatCard
          title="Monthly Revenue"
          value={formatCurrency(periodTotals.monthlyRevenue)}
          subtitle={`Cash: ${formatCurrency(profitTotals.monthlyCashRev)} • Online: ${formatCurrency(profitTotals.monthlyOnlineRev)}`}
          icon={Calendar}
          tone="navy"
          privacyToggle
        />
        <StatCard
          title="Total Sales (Filtered)"
          value={filteredSales.length}
          subtitle={`Cash: ${profitTotals.filteredCashCount} • Online: ${profitTotals.filteredOnlineCount}`}
          icon={ReceiptText}
          tone="slate"
          privacyToggle
        />
      </div>

      {/* Period Gross Profit & Cash/Online Profit KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="Daily Gross Profit"
          value={formatCurrency(profitTotals.dailyProfit)}
          subtitle={`Cash: ${formatCurrency(profitTotals.dailyCashProfit)} • Online: ${formatCurrency(profitTotals.dailyOnlineProfit)}`}
          icon={TrendingUp}
          tone="success"
          privacyToggle
        />
        <StatCard
          title="Weekly Gross Profit"
          value={formatCurrency(profitTotals.weeklyProfit)}
          subtitle={`Cash: ${formatCurrency(profitTotals.weeklyCashProfit)} • Online: ${formatCurrency(profitTotals.weeklyOnlineProfit)}`}
          icon={TrendingUp}
          tone="navy"
          privacyToggle
        />
        <StatCard
          title="Monthly Gross Profit"
          value={formatCurrency(profitTotals.monthlyProfit)}
          subtitle={`Cash: ${formatCurrency(profitTotals.monthlyCashProfit)} • Online: ${formatCurrency(profitTotals.monthlyOnlineProfit)}`}
          icon={Calendar}
          tone="navy"
          privacyToggle
        />
        <StatCard
          title="Cash & Online Profit"
          value={formatCurrency(profitTotals.totalFilteredProfit)}
          subtitle={`Cash: ${formatCurrency(profitTotals.cashProfit)} • Online: ${formatCurrency(profitTotals.onlineProfit)}`}
          icon={DollarSign}
          tone="slate"
          privacyToggle
        />
      </div>

      {/* Date Range Filter Bar */}
      <div className="glass-card rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-800 mr-1">
            Date Range:
          </span>
          <button
            type="button"
            onClick={() => applyPreset(null)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              !startDate && !endDate
                ? 'glass-btn-primary'
                : 'glass-btn-surface'
            }`}
          >
            All Time
          </button>
          <button
            type="button"
            onClick={() => applyPreset(0)}
            className="glass-btn-surface px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
          >
            Today
          </button>
          <button
            type="button"
            onClick={() => applyPreset(6)}
            className="glass-btn-surface px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
          >
            Last 7 Days
          </button>
          <button
            type="button"
            onClick={() => applyPreset(29)}
            className="glass-btn-surface px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
          >
            Last 30 Days
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            aria-label="Report start date"
            className="rounded-xl glass-input px-3 py-1.5 text-sm"
          />
          <span className="text-xs text-slate-800">to</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            aria-label="Report end date"
            className="rounded-xl glass-input px-3 py-1.5 text-sm"
          />
        </div>
      </div>

      {/* Revenue Trend (Last 14 days within filter) */}
      <div className="glass-card rounded-2xl p-5 sm:p-6">
        <div className="mb-4">
          <h2 className="text-base font-semibold text-[#07090F]">
            Daily Revenue Trend
          </h2>
          <p className="text-xs text-slate-800 mt-0.5">
            Filtered sales activity across the last 14 days
          </p>
        </div>
        <RevenueChart data={chartSeries} height={240} />
      </div>

      {/* Best-Selling Products & Sales by Worker */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 glass-card rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-300/50">
            <h2 className="text-base font-semibold text-[#07090F]">
              Best-Selling Products
            </h2>
            <p className="text-xs text-slate-800 mt-0.5">
              Top products in selected date range
            </p>
          </div>
          {bestSelling.length === 0 ? (
            <EmptyState
              icon={Package}
              title="No product sales in range"
              description="Try widening the date range filter to view product performance."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-900/5 border-b border-slate-300/60 text-left text-xs font-semibold text-slate-700 uppercase">
                  <tr>
                    <th className="px-5 py-3">Product</th>
                    <th className="px-5 py-3 text-right">Units Sold</th>
                    <th className="px-5 py-3 text-right">Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70">
                  {bestSelling.map((item) => (
                    <tr key={item.productId} className="bg-white/35 hover:bg-white/55 transition-colors">
                      <td className="px-5 py-3">
                        <p className="font-medium text-[#07090F]">
                          {item.productName}
                        </p>
                        <p className="text-xs text-slate-800">
                          {item.categoryName}
                        </p>
                      </td>
                      <td className="px-5 py-3 text-right font-medium text-slate-700">
                        {item.quantitySold}
                      </td>
                      <td className="px-5 py-3 text-right font-semibold text-[#08777D]">
                        {formatCurrency(item.revenue)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="lg:col-span-6 glass-card rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-300/50">
            <h2 className="text-base font-semibold text-[#07090F]">
              Sales by Worker
            </h2>
            <p className="text-xs text-slate-800 mt-0.5">
              Sales count, units sold, and revenue per cashier
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-900/5 border-b border-slate-300/60 text-left text-xs font-semibold text-slate-700 uppercase">
                <tr>
                  <th className="px-5 py-3">Worker</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Sales</th>
                  <th className="px-5 py-3 text-right">Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70">
                {salesByWorker.map((w) => (
                  <tr key={w.workerId} className="bg-white/35 hover:bg-white/55 transition-colors">
                    <td className="px-5 py-3 font-medium text-[#07090F]">
                      {w.workerName}
                      {w.role === 'admin' && (
                        <span className="ml-1.5 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#009A9F]/14 text-[#08777D] border border-[#009A9F]/25">
                          Admin
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3">
                      {w.status !== 'unknown' ? (
                        <AccountStatusBadge status={w.status} />
                      ) : (
                        <span className="text-xs text-slate-800">Former</span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-right text-slate-700">
                      {w.salesCount} ({w.itemsSold} items)
                    </td>
                    <td className="px-5 py-3 text-right font-semibold text-[#08777D]">
                      {formatCurrency(w.revenue)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Product Stock Summary */}
      <div className="glass-card rounded-2xl overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-slate-300/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-[#07090F]">
              Product Stock Summary
            </h2>
            <p className="text-xs text-slate-800 mt-0.5">
              Current inventory distribution and valuation across categories
            </p>
          </div>
          <div className="flex flex-wrap gap-3 text-xs">
            <span className="px-2.5 py-1 rounded-lg bg-white/65 text-slate-700 border border-slate-300/70 font-medium">
              {stockSummary.totalUnits} total units
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-700 border border-emerald-500/30 font-medium">
              {stockSummary.healthyStockCount} healthy
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-700 border border-amber-500/30 font-medium">
              {stockSummary.lowStockCount} low
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-700 border border-rose-500/30 font-medium">
              {stockSummary.outOfStockCount} out
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 px-5 sm:px-6 py-4 bg-white/45 border-b border-slate-300/50">
          <div>
            <p className="text-xs text-slate-800">Inventory Cost Value</p>
            <p className="text-lg font-bold text-[#07090F]">
              {formatCurrency(stockSummary.inventoryCostValue)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-800">Potential Retail Value</p>
            <p className="text-lg font-bold text-[#08777D]">
              {formatCurrency(stockSummary.inventoryRetailValue)}
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-900/5 border-b border-slate-300/60 text-left text-xs font-semibold text-slate-700 uppercase">
              <tr>
                <th className="px-5 py-3">Category</th>
                <th className="px-5 py-3 text-right">Products</th>
                <th className="px-5 py-3 text-right">Total Units</th>
                <th className="px-5 py-3 text-right">Low / Out of Stock</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70">
              {stockSummary.byCategory.map((cat) => (
                <tr key={cat.categoryId} className="bg-white/35 hover:bg-white/55 transition-colors">
                  <td className="px-5 py-3 font-medium text-[#07090F]">
                    {cat.categoryName}
                  </td>
                  <td className="px-5 py-3 text-right text-slate-800">
                    {cat.productCount}
                  </td>
                  <td className="px-5 py-3 text-right font-medium text-[#07090F]">
                    {cat.totalUnits}
                  </td>
                  <td className="px-5 py-3 text-right">
                    {cat.lowStockCount > 0 ? (
                      <span className="text-xs font-semibold text-amber-700">
                        {cat.lowStockCount} item(s)
                      </span>
                    ) : (
                      <span className="text-xs font-medium text-emerald-700">
                        All healthy
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
    )}
    </RouteGuard>
  );
}
