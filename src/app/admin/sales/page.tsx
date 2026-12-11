'use client';

import React, { useMemo, useState } from 'react';
import { Eye, ReceiptText, Search, Trash2, X } from 'lucide-react';
import { RouteGuard } from '@/components/auth/RouteGuard';
import { SaleDetailsModal } from '@/components/sales/SaleDetailsModal';
import { EmptyState } from '@/components/ui/EmptyState';
import { Modal } from '@/components/ui/Modal';
import { SaleOriginBadge } from '@/components/ui/StatusBadge';
import { usePos } from '@/context/PosContext';
import { formatCurrency, formatDateTime } from '@/lib/format';
import { filterSalesByDateRange } from '@/services/analytics';
import { Sale } from '@/types/pos';

export default function AdminSalesPage() {
  const { store, deleteSale } = usePos();

  const [search, setSearch] = useState('');
  const [workerFilter, setWorkerFilter] = useState('all');
  const [paymentFilter, setPaymentFilter] = useState<'all' | 'cash' | 'online'>('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedSale, setSelectedSale] = useState<Sale | null>(null);
  const [saleToDelete, setSaleToDelete] = useState<Sale | null>(null);
  const [deleteCode, setDeleteCode] = useState('');
  const [deleteCodeError, setDeleteCodeError] = useState<string | null>(null);

  const staffMembers = useMemo(
    () => store.users,
    [store.users]
  );

  const filteredSales = useMemo(() => {
    const dateFiltered = filterSalesByDateRange(
      store.sales,
      startDate || undefined,
      endDate || undefined
    );

    const query = search.trim().toLowerCase();

    return dateFiltered
      .filter((sale) => {
        if (workerFilter !== 'all' && sale.workerId !== workerFilter) {
          return false;
        }
        if (paymentFilter !== 'all' && (sale.paymentMethod ?? 'cash') !== paymentFilter) {
          return false;
        }
        if (query) {
          const matchId = sale.id.toLowerCase().includes(query);
          const matchWorker = sale.workerName.toLowerCase().includes(query);
          const matchItem = sale.items.some((i) =>
            i.productName.toLowerCase().includes(query)
          );
          if (!matchId && !matchWorker && !matchItem) return false;
        }
        return true;
      })
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
  }, [store.sales, startDate, endDate, workerFilter, paymentFilter, search]);

  const filteredTotal = useMemo(
    () =>
      filteredSales.reduce((sum, sale) => sum + sale.totalAmount, 0),
    [filteredSales]
  );

  const hasFilters = Boolean(
    search || workerFilter !== 'all' || paymentFilter !== 'all' || startDate || endDate
  );

  const clearFilters = () => {
    setSearch('');
    setWorkerFilter('all');
    setPaymentFilter('all');
    setStartDate('');
    setEndDate('');
  };

  return (
    <RouteGuard allowedRole="admin">
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-white">
            Sales History ({filteredSales.length})
          </h2>
          <p className="text-sm text-[#929EAF]">
            Showing {filteredSales.length} transaction(s) totaling{' '}
            <span className="font-semibold text-white">
              {formatCurrency(filteredTotal)}
            </span>
          </p>
        </div>
        {hasFilters && (
          <button
            type="button"
            onClick={clearFilters}
            className="glass-btn-light inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-white self-start cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
            <span>Clear Filters</span>
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="glass-card rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
        <div className="lg:col-span-5 relative">
          <Search className="h-4 w-4 text-slate-800 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Sale ID, product, or worker..."
            className="w-full rounded-xl glass-input pl-10 pr-4 py-2 text-sm"
          />
        </div>

        <div className="lg:col-span-3">
          <select
            value={workerFilter}
            onChange={(e) => setWorkerFilter(e.target.value)}
            aria-label="Filter by worker"
            className="w-full rounded-xl glass-input px-3.5 py-2 text-sm"
          >
            <option value="all">All Staff</option>
            {staffMembers.map((u) => (
              <option key={u.id} value={u.id}>
                {u.fullName} {u.role === 'admin' ? '(Admin)' : ''}
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-2">
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            aria-label="Start date"
            className="w-full rounded-xl glass-input px-3 py-2 text-sm"
          />
        </div>

        <div className="lg:col-span-2">
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            aria-label="End date"
            className="w-full rounded-xl glass-input px-3 py-2 text-sm"
          />
        </div>
      </div>

      {/* Sales Table */}
      <div className="glass-card rounded-2xl overflow-hidden">
        {filteredSales.length === 0 ? (
          <EmptyState
            icon={ReceiptText}
            title="No sales found"
            description="No completed transactions match your current search or date filters."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-900/5 border-b border-slate-300/60 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">
                <tr>
                  <th className="px-5 py-3.5">Sale ID</th>
                  <th className="px-5 py-3.5">Date &amp; Time</th>
                  <th className="px-5 py-3.5">Worker</th>
                  <th className="px-5 py-3.5">Products Sold</th>
                  <th className="px-5 py-3.5">Type</th>
                  <th className="px-5 py-3.5 text-right">Total Amount</th>
                  <th className="px-5 py-3.5 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70">
                {filteredSales.map((sale) => (
                  <tr
                    key={sale.id}
                    className="hover:bg-white/45 transition-colors"
                  >
                    <td className="px-5 py-3.5 font-mono text-xs font-semibold text-[#08777D] whitespace-nowrap">
                      {sale.id}
                    </td>
                    <td className="px-5 py-3.5 text-slate-800 whitespace-nowrap">
                      {formatDateTime(sale.createdAt)}
                    </td>
                    <td className="px-5 py-3.5 font-medium text-[#07090F] whitespace-nowrap">
                      {sale.workerName}
                    </td>
                    <td className="px-5 py-3.5 text-slate-800 max-w-xs">
                      <div className="truncate">
                        {sale.items
                          .map(
                            (i) =>
                              `${i.productName} ×${i.quantity} (${formatCurrency(i.unitPrice)})`
                          )
                          .join(', ')}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <SaleOriginBadge isDemo={sale.isDemo} />
                    </td>
                    <td className="px-5 py-3.5 text-right font-semibold text-[#07090F] whitespace-nowrap">
                      {formatCurrency(sale.totalAmount)}
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedSale(sale)}
                          className="glass-btn-surface inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-[#08777D] cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>View</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDeleteCode('');
                            setDeleteCodeError(null);
                            setSaleToDelete(sale);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-[#DC2626] bg-red-50 hover:bg-red-100 border border-red-200 transition-colors cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Delete</span>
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

      <SaleDetailsModal
        sale={selectedSale}
        onClose={() => setSelectedSale(null)}
      />

      <Modal
        open={Boolean(saleToDelete)}
        onClose={() => setSaleToDelete(null)}
        title="Delete Sale Record"
        subtitle="Are you sure you want to permanently delete this sale?"
        maxWidthClass="max-w-md"
      >
        {saleToDelete && (
          <div className="space-y-4">
            <div className="rounded-xl bg-red-50 border border-red-200 p-3.5 text-sm text-[#172337]">
              <p className="font-semibold">
                Sale <span className="font-mono">{saleToDelete.id}</span>
              </p>
              <p className="text-xs text-[#64748B] mt-1">
                {saleToDelete.totalItems} item(s) • Total:{' '}
                <span className="font-semibold text-[#172337]">
                  {formatCurrency(saleToDelete.totalAmount)}
                </span>{' '}
                • By {saleToDelete.workerName}
              </p>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#172337] mb-1">
                Enter Deletion Code
              </label>
              <input
                type="password"
                value={deleteCode}
                onChange={(e) => {
                  setDeleteCode(e.target.value);
                  setDeleteCodeError(null);
                }}
                placeholder="Enter code to confirm"
                className="w-full glass-input rounded-xl px-3.5 py-2 text-sm"
              />
              {deleteCodeError && (
                <p className="text-xs font-medium text-[#DC2626] mt-1">
                  {deleteCodeError}
                </p>
              )}
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSaleToDelete(null)}
                className="glass-btn-surface px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (deleteCode.trim() !== '1122') {
                    setDeleteCodeError('Invalid deletion code.');
                    return;
                  }
                  deleteSale(saleToDelete.id);
                  setSaleToDelete(null);
                }}
                className="glass-btn-danger px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer"
              >
                Yes, Delete Sale
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
    </RouteGuard>
  );
}
