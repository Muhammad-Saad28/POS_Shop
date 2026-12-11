'use client';

import React from 'react';
import { Modal } from '@/components/ui/Modal';
import { SaleOriginBadge } from '@/components/ui/StatusBadge';
import { formatCurrency, formatDateTime } from '@/lib/format';
import { Sale } from '@/types/pos';

interface SaleDetailsModalProps {
  sale: Sale | null;
  onClose: () => void;
}

export function SaleDetailsModal({ sale, onClose }: SaleDetailsModalProps) {
  return (
    <Modal
      open={Boolean(sale)}
      onClose={onClose}
      title={sale ? `Sale ${sale.id}` : 'Sale Details'}
      subtitle={sale ? formatDateTime(sale.createdAt) : undefined}
      maxWidthClass="max-w-2xl"
    >
      {sale && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-white/55 rounded-xl p-4 border border-white/70">
            <div>
              <p className="text-xs text-slate-800">Processed By</p>
              <p className="text-sm font-semibold text-[#07090F] mt-0.5">
                {sale.workerName}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-800">Items Sold</p>
              <p className="text-sm font-semibold text-[#07090F] mt-0.5">
                {sale.totalItems} units
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-800">Payment Method</p>
              <p className="text-sm font-semibold text-[#07090F] mt-0.5 uppercase">
                {sale.paymentMethod ?? 'cash'}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-800">Total Amount</p>
              <p className="text-sm font-bold text-[#08777D] mt-0.5">
                {formatCurrency(sale.totalAmount)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-800">Cost of Goods Sold</p>
              <p className="text-sm font-semibold text-[#07090F] mt-0.5">
                {formatCurrency(
                  sale.totalCost ??
                    sale.items.reduce((a, i) => a + i.purchasePrice * i.quantity, 0)
                )}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-800">Gross Profit</p>
              <p className="text-sm font-bold text-[#16A34A] mt-0.5">
                {formatCurrency(
                  sale.grossProfit ??
                    sale.totalAmount -
                      sale.items.reduce((a, i) => a + i.purchasePrice * i.quantity, 0)
                )}
              </p>
            </div>
          </div>

          <div className="border border-slate-300/60 rounded-xl overflow-hidden bg-white/45">
            <table className="w-full text-sm">
              <thead className="bg-slate-900/5 border-b border-slate-300/60 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3 text-right">Unit Price</th>
                  <th className="px-4 py-3 text-right">Qty</th>
                  <th className="px-4 py-3 text-right">Subtotal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70">
                {sale.items.map((item, idx) => (
                  <tr key={`${item.productId}-${idx}`} className="bg-white/35">
                    <td className="px-4 py-3">
                      <p className="font-medium text-[#07090F]">
                        {item.productName}
                      </p>
                      <p className="text-xs text-slate-800">
                        {item.categoryName ?? 'Retail Item'}
                        {item.productSku ? ` • ${item.productSku}` : ''}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-right text-slate-700">
                      {formatCurrency(item.unitPrice)}
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-[#07090F]">
                      {item.quantity}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-[#07090F]">
                      {formatCurrency(item.subtotal)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-slate-900/5 border-t border-slate-300/60">
                <tr>
                  <td
                    colSpan={3}
                    className="px-4 py-3 text-right text-sm font-semibold text-slate-700"
                  >
                    Total
                  </td>
                  <td className="px-4 py-3 text-right text-base font-bold text-[#08777D]">
                    {formatCurrency(sale.totalAmount)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="glass-btn-surface px-4 py-2 rounded-xl text-sm font-medium cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
