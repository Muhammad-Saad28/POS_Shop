'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  DollarSign,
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
    <div className="space-y-6">
      {/* Store Overview Banner */}
      <div className="glass-card rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#146BFF]">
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
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        <StatCard
          title="Total Revenue"
          value={formatCurrency(metrics.totalRevenue)}
          subtitle={`From ${metrics.totalSalesCount} completed sales`}
          icon={DollarSign}
          tone="navy"
        />
        <StatCard
          title="Today's Revenue"
          value={formatCurrency(metrics.todayRevenue)}
          subtitle={`${metrics.todaySalesCount} sale(s) recorded today`}
          icon={TrendingUp}
          tone="success"
        />
        <StatCard
          title="Total Sales"
          value={metrics.totalSalesCount}
          subtitle={`${salesOverview.totalUnitsSold} total units sold`}
          icon={ReceiptText}
          tone="navy"
        />
        <StatCard
          title="Today's Sales"
          value={metrics.todaySalesCount}
          subtitle={`Avg order: ${formatCurrency(salesOverview.avgOrder)}`}
          icon={ShoppingBag}
          tone="slate"
        />
        <StatCard
          title="Total Products"
          value={metrics.totalProducts}
          subtitle={`Across ${store.categories.length} categories`}
          icon={Package}
          tone="navy"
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
                      ? 'bg-[#247BFF] text-white shadow-2xs'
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

              <div className="rounded-xl bg-[#247BFF]/10 border border-[#247BFF]/25 p-3.5 flex items-center justify-between">
                <div>
                  <p className="text-xs text-[#146BFF] font-semibold">
                    Live POS Sales
                  </p>
                  <p className="text-lg font-bold text-[#07090F] mt-0.5">
                    {formatCurrency(salesOverview.liveRevenue)}
                  </p>
                </div>
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-white text-[#146BFF] border border-[#247BFF]/30">
                  {salesOverview.liveCount} live
                </span>
              </div>

              <div className="rounded-xl bg-white/55 border border-white/75 p-3.5 flex items-center justify-between">
                <div>
                  <p className="text-xs text-slate-800">Demo Sample Sales</p>
                  <p className="text-sm font-semibold text-[#0F172A] mt-0.5">
                    {salesOverview.demoCount} seeded record(s)
                  </p>
                </div>
                <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-white/80 text-slate-700 border border-slate-300/70">
                  Demo
                </span>
              </div>
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-300/50 flex items-center justify-between">
            <span className="text-xs text-slate-800">Full breakdown</span>
            <Link
              href="/admin/reports"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#146BFF] hover:underline"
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
              className="text-xs font-semibold text-[#146BFF] hover:underline"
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
                    <span className="h-7 w-7 rounded-lg bg-[#247BFF]/14 border border-[#247BFF]/25 text-[#146BFF] text-xs font-bold flex items-center justify-center shrink-0">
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
              className="text-xs font-semibold text-[#146BFF] hover:underline"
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
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#146BFF] hover:underline"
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
                    <td className="px-5 py-3.5 font-mono text-xs font-semibold text-[#146BFF]">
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
    </div>
    </RouteGuard>
  );
}
