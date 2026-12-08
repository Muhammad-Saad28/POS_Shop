'use client';

import React, { useMemo, useState } from 'react';
import { Eye, History } from 'lucide-react';
import { RouteGuard } from '@/components/auth/RouteGuard';
import { SaleDetailsModal } from '@/components/sales/SaleDetailsModal';
import { EmptyState } from '@/components/ui/EmptyState';
import { SaleOriginBadge } from '@/components/ui/StatusBadge';
import { usePos } from '@/context/PosContext';
import { formatCurrency, formatDateTime } from '@/lib/format';
import { Sale } from '@/types/pos';

export default function WorkerSalesHistoryPage() {
  const { store, currentUser } = usePos();
  const [selectedSale, setSelectedSale] = useState<Sale | null>(null);

  const mySales = useMemo(() => {
    if (!currentUser) return [];
    return store.sales
      .filter((s) => s.workerId === currentUser.id)
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
  }, [store.sales, currentUser]);

  const totalRevenue = useMemo(
    () => mySales.reduce((sum, s) => sum + s.totalAmount, 0),
    [mySales]
  );

  return (
    <RouteGuard allowedRole="worker">
      <div className="space-y-5">
        <div>
          <h1 className="text-lg font-bold text-white">
            My Sales History ({mySales.length})
          </h1>
          <p className="text-sm text-[#929EAF]">
            Showing only transactions processed by{' '}
            <span className="font-semibold text-white">
              {currentUser?.fullName}
            </span>{' '}
            • Total: {formatCurrency(totalRevenue)}
          </p>
        </div>

        <div className="glass-card rounded-2xl overflow-hidden">
          {mySales.length === 0 ? (
            <EmptyState
              icon={History}
              title="No sales yet"
              description="Transactions you complete in the POS terminal will appear here."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-900/5 border-b border-slate-300/60 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">
                  <tr>
                    <th className="px-5 py-3.5">Sale ID</th>
                    <th className="px-5 py-3.5">Date &amp; Time</th>
                    <th className="px-5 py-3.5">Products Sold</th>
                    <th className="px-5 py-3.5 text-right">Qty</th>
                    <th className="px-5 py-3.5">Type</th>
                    <th className="px-5 py-3.5 text-right">Total Amount</th>
                    <th className="px-5 py-3.5 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70">
                  {mySales.map((sale) => (
                    <tr
                      key={sale.id}
                      className="hover:bg-white/45 transition-colors"
                    >
                      <td className="px-5 py-3.5 font-mono text-xs font-semibold text-[#146BFF] whitespace-nowrap">
                        {sale.id}
                      </td>
                      <td className="px-5 py-3.5 text-slate-800 whitespace-nowrap">
                        {formatDateTime(sale.createdAt)}
                      </td>
                      <td className="px-5 py-3.5 text-slate-700 max-w-xs">
                        <div className="truncate">
                          {sale.items
                            .map((i) => `${i.productName} ×${i.quantity}`)
                            .join(', ')}
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-right text-[#07090F]">
                        {sale.totalItems}
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <SaleOriginBadge isDemo={sale.isDemo} />
                      </td>
                      <td className="px-5 py-3.5 text-right font-semibold text-[#07090F] whitespace-nowrap">
                        {formatCurrency(sale.totalAmount)}
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setSelectedSale(sale)}
                          className="glass-btn-surface inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-[#146BFF] cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>View</span>
                        </button>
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
