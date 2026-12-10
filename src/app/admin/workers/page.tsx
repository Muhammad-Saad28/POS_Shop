'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Edit3,
  Eye,
  History,
  Plus,
  Power,
  Users,
} from 'lucide-react';
import { RouteGuard } from '@/components/auth/RouteGuard';
import { SaleDetailsModal } from '@/components/sales/SaleDetailsModal';
import { EmptyState } from '@/components/ui/EmptyState';
import { Modal } from '@/components/ui/Modal';
import { AccountStatusBadge, SaleOriginBadge } from '@/components/ui/StatusBadge';
import { usePos } from '@/context/PosContext';
import { formatCurrency, formatDateTime } from '@/lib/format';
import { Sale, User, UserStatus, WorkerInput } from '@/types/pos';

interface WorkerFormState {
  fullName: string;
  username: string;
  password: string;
  status: UserStatus;
}

const emptyWorkerForm: WorkerFormState = {
  fullName: '',
  username: '',
  password: '',
  status: 'active',
};

export default function WorkersPage() {
  const { store, createWorker, updateWorker, toggleWorkerStatus } = usePos();

  const workers = useMemo(
    () => store.users.filter((u) => u.role === 'worker'),
    [store.users]
  );

  const workerStatsMap = useMemo(() => {
    const map = new Map<string, { count: number; revenue: number }>();
    for (const sale of store.sales) {
      const curr = map.get(sale.workerId) ?? { count: 0, revenue: 0 };
      curr.count += 1;
      curr.revenue = Number((curr.revenue + sale.totalAmount).toFixed(2));
      map.set(sale.workerId, curr);
    }
    return map;
  }, [store.sales]);

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingWorker, setEditingWorker] = useState<User | null>(null);
  const [form, setForm] = useState<WorkerFormState>(emptyWorkerForm);
  const [formError, setFormError] = useState<string | null>(null);

  const [historyWorker, setHistoryWorker] = useState<User | null>(null);
  const [selectedSale, setSelectedSale] = useState<Sale | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const openCreateModal = () => {
    setEditingWorker(null);
    setForm(emptyWorkerForm);
    setFormError(null);
    setFormModalOpen(true);
  };

  const openEditModal = (worker: User) => {
    setEditingWorker(worker);
    setForm({
      fullName: worker.fullName,
      username: worker.username,
      password: worker.password,
      status: worker.status,
    });
    setFormError(null);
    setFormModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const payload: WorkerInput = {
      fullName: form.fullName,
      username: form.username,
      password: form.password,
      status: form.status,
    };

    const res = editingWorker
      ? updateWorker(editingWorker.id, payload)
      : createWorker(payload);

    if (!res.ok || !res.data) {
      setFormError(res.error ?? 'Failed to save worker.');
      return;
    }

    setFormModalOpen(false);
    showToast(
      editingWorker
        ? `Updated worker "${res.data.fullName}"`
        : `Added worker "${res.data.fullName}"`
    );
  };

  const handleToggleStatus = (worker: User) => {
    const res = toggleWorkerStatus(worker.id);
    if (res.ok && res.data) {
      showToast(
        `${res.data.fullName} is now ${res.data.status === 'active' ? 'Active' : 'Inactive'}`
      );
    }
  };

  const historySales = useMemo(() => {
    if (!historyWorker) return [];
    return store.sales
      .filter((s) => s.workerId === historyWorker.id)
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
  }, [historyWorker, store.sales]);

  return (
    <RouteGuard allowedRole="admin">
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white">
            Worker Accounts ({workers.length})
          </h2>
          <p className="text-sm text-[#929EAF]">
            Manage cashier accounts, login credentials, status, and sales
            performance.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateModal}
          className="glass-btn-primary inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>Add Worker</span>
        </button>
      </div>

      {toast && (
        <div className="rounded-xl bg-green-50 border border-green-200 px-4 py-3 flex items-center gap-2.5 text-sm text-green-800 font-medium">
          <CheckCircle2 className="h-4 w-4 text-[#16A34A] shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      <div className="glass-card rounded-2xl overflow-hidden">
        {workers.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No worker accounts"
            description="Create a worker account so cashiers can sign in and ring up sales."
            action={
              <button
                type="button"
                onClick={openCreateModal}
                className="glass-btn-primary px-4 py-2 rounded-xl text-sm font-medium cursor-pointer"
              >
                Add Worker
              </button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-900/5 border-b border-slate-300/60 text-left text-xs font-semibold text-slate-700 uppercase tracking-wider">
                <tr>
                  <th className="px-5 py-3.5">Full Name</th>
                  <th className="px-5 py-3.5">Username</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Completed Sales</th>
                  <th className="px-5 py-3.5 text-right">Revenue Generated</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70">
                {workers.map((worker) => {
                  const stats = workerStatsMap.get(worker.id) ?? {
                    count: 0,
                    revenue: 0,
                  };
                  return (
                    <tr
                      key={worker.id}
                      className="hover:bg-white/45 transition-colors"
                    >
                      <td className="px-5 py-3.5 font-semibold text-[#07090F]">
                        {worker.fullName}
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs text-slate-800">
                        @{worker.username}
                      </td>
                      <td className="px-5 py-3.5">
                        <AccountStatusBadge status={worker.status} />
                      </td>
                      <td className="px-5 py-3.5 text-right text-slate-700">
                        {stats.count}
                      </td>
                      <td className="px-5 py-3.5 text-right font-semibold text-[#08777D]">
                        {formatCurrency(stats.revenue)}
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setHistoryWorker(worker)}
                            className="glass-btn-surface inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer"
                          >
                            <History className="h-3.5 w-3.5" />
                            <span>Sales</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(worker)}
                            aria-label={`Edit ${worker.fullName}`}
                            className="p-2 rounded-lg text-slate-800 hover:text-[#009A9F] hover:bg-white/60 transition-colors cursor-pointer"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(worker)}
                            title={
                              worker.status === 'active'
                                ? 'Deactivate worker'
                                : 'Activate worker'
                            }
                            aria-label={
                              worker.status === 'active'
                                ? `Deactivate ${worker.fullName}`
                                : `Activate ${worker.fullName}`
                            }
                            className={`p-2 rounded-lg transition-colors cursor-pointer ${
                              worker.status === 'active'
                                ? 'text-emerald-700 hover:bg-rose-500/15 hover:text-rose-600'
                                : 'text-slate-800 hover:bg-emerald-500/15 hover:text-emerald-700'
                            }`}
                          >
                            <Power className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Worker Modal */}
      <Modal
        open={formModalOpen}
        onClose={() => setFormModalOpen(false)}
        title={editingWorker ? 'Edit Worker' : 'Add New Worker'}
        subtitle="Workers can access the POS interface and their own sales history."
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
              Full Name *
            </label>
            <input
              type="text"
              required
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              placeholder="e.g. Hamza Tariq"
              className="w-full rounded-xl glass-input px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Username *
            </label>
            <input
              type="text"
              required
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
              placeholder="e.g. hamza"
              className="w-full rounded-xl glass-input px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Password *
            </label>
            <input
              type="text"
              required
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="Minimum 4 characters"
              className="w-full rounded-xl glass-input px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Account Status
            </label>
            <select
              value={form.status}
              onChange={(e) =>
                setForm({ ...form, status: e.target.value as UserStatus })
              }
              className="w-full rounded-xl glass-input px-3.5 py-2 text-sm"
            >
              <option value="active">Active (Can log in)</option>
              <option value="inactive">Inactive (Login disabled)</option>
            </select>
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
              {editingWorker ? 'Save Changes' : 'Create Worker'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Worker Sales History Modal */}
      <Modal
        open={Boolean(historyWorker)}
        onClose={() => setHistoryWorker(null)}
        title={
          historyWorker
            ? `${historyWorker.fullName} — Sales History`
            : 'Worker Sales'
        }
        subtitle={
          historyWorker
            ? `${historySales.length} completed sale(s) totaling ${formatCurrency(
                workerStatsMap.get(historyWorker.id)?.revenue ?? 0
              )}`
            : undefined
        }
        maxWidthClass="max-w-2xl"
      >
        {historySales.length === 0 ? (
          <EmptyState
            icon={History}
            title="No sales recorded"
            description="This worker has not completed any sales yet."
          />
        ) : (
          <div className="border border-slate-300/60 rounded-xl overflow-hidden bg-white/45">
            <table className="w-full text-sm">
              <thead className="bg-slate-900/5 border-b border-slate-300/60 text-left text-xs font-semibold text-slate-700 uppercase">
                <tr>
                  <th className="px-4 py-2.5">Sale ID</th>
                  <th className="px-4 py-2.5">Date</th>
                  <th className="px-4 py-2.5">Items</th>
                  <th className="px-4 py-2.5">Type</th>
                  <th className="px-4 py-2.5 text-right">Total</th>
                  <th className="px-4 py-2.5 text-right">View</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70">
                {historySales.map((sale) => (
                  <tr key={sale.id} className="bg-white/35 hover:bg-white/55 transition-colors">
                    <td className="px-4 py-2.5 font-mono text-xs font-semibold text-[#08777D]">
                      {sale.id}
                    </td>
                    <td className="px-4 py-2.5 text-slate-800 whitespace-nowrap">
                      {formatDateTime(sale.createdAt)}
                    </td>
                    <td className="px-4 py-2.5 text-slate-700">
                      {sale.totalItems}
                    </td>
                    <td className="px-4 py-2.5">
                      <SaleOriginBadge isDemo={sale.isDemo} />
                    </td>
                    <td className="px-4 py-2.5 text-right font-semibold text-[#07090F]">
                      {formatCurrency(sale.totalAmount)}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedSale(sale)}
                        className="p-1.5 rounded-lg text-[#08777D] hover:bg-white/70 cursor-pointer"
                        aria-label={`View ${sale.id}`}
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Modal>

      <SaleDetailsModal
        sale={selectedSale}
        onClose={() => setSelectedSale(null)}
      />
    </div>
    </RouteGuard>
  );
}
