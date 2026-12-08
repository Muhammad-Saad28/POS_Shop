'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, DollarSign, ReceiptText, ShoppingCart } from 'lucide-react';
import { RouteGuard } from '@/components/auth/RouteGuard';
import { SaleDetailsModal } from '@/components/sales/SaleDetailsModal';
import { EmptyState } from '@/components/ui/EmptyState';
import { StatCard } from '@/components/ui/StatCard';
import { SaleOriginBadge } from '@/components/ui/StatusBadge';
import { usePos } from '@/context/PosContext';
import { formatCurrency, formatDateTime, isSameLocalDay } from '@/lib/format';
import { Sale } from '@/types/pos';

export default function WorkerDashboardPage() {
  const { store, currentUser, nowTimestamp } = usePos();
  const [selectedSale, setSelectedSale] = useState<Sale | null>(null);

  const stats = useMemo(() => {
    if (!currentUser) {
      return {
        todaySalesCount: 0,
        todayRevenue: 0,
        recentTransactions: [] as Sale[],
      };
    }

    const now = new Date(nowTimestamp);
    const mySales = store.sales
      .filter((s) => s.workerId === currentUser.id)
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );

    const todaySales = mySales.filter((s) => isSameLocalDay(s.createdAt, now));
    const todayRevenue = todaySales.reduce((sum, s) => sum + s.totalAmount, 0);

    return {
      todaySalesCount: todaySales.length,
      todayRevenue: Number(todayRevenue.toFixed(2)),
      recentTransactions: mySales.slice(0, 6),
    };
  }, [store.sales, currentUser, nowTimestamp]);

  return (
    <RouteGuard allowedRole="worker">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-lg font-bold text-white">
              Welcome, {currentUser?.fullName}
            </h1>
            <p className="text-sm text-[#929EAF]">
              Your personal shift summary for today.
            </p>
          </div>
          <Link
            href="/worker"
            className="glass-btn-primary inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold self-start"
          >
            <ShoppingCart className="h-4 w-4" />
            <span>Open POS Terminal</span>
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <StatCard
            title="Today's Sales Count"
            value={stats.todaySalesCount}
            subtitle="Completed by you today"
            icon={ReceiptText}
            tone="navy"
          />
          <StatCard
            title="Today's Revenue Generated"
            value={formatCurrency(stats.todayRevenue)}
            subtitle="Your sales total for today"
            icon={DollarSign}
            tone="success"
          />
        </div>

        <div className="glass-card rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-300/50 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-[#07090F]">
                Recent Transactions
              </h2>
              <p className="text-xs text-slate-800 mt-0.5">
                Your most recent completed sales
              </p>
            </div>
            <Link
              href="/worker/sales"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#146BFF] hover:underline"
            >
              View All <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {stats.recentTransactions.length === 0 ? (
            <EmptyState
              icon={ReceiptText}
              title="No recent transactions"
              description="Complete a sale in the POS screen to see your recent activity here."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-900/5 border-b border-slate-300/60 text-left text-xs font-semibold text-slate-700 uppercase">
                  <tr>
                    <th className="px-5 py-3">Sale ID</th>
                    <th className="px-5 py-3">Date &amp; Time</th>
                    <th className="px-5 py-3">Items</th>
                    <th className="px-5 py-3">Type</th>
                    <th className="px-5 py-3 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70">
                  {stats.recentTransactions.map((sale) => (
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
