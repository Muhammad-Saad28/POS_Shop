import React from 'react';

type BadgeTone = 'success' | 'warning' | 'danger' | 'neutral' | 'navy';

const TONE_CLASSES: Record<BadgeTone, string> = {
  success: 'bg-emerald-500/15 text-emerald-700 border-emerald-500/30',
  warning: 'bg-amber-500/15 text-amber-700 border-amber-500/30',
  danger: 'bg-rose-500/15 text-rose-700 border-rose-500/30',
  neutral: 'bg-slate-900/8 text-slate-700 border-slate-300/80',
  navy: 'bg-[#009A9F]/14 text-[#08777D] border-[#009A9F]/30',
};

export function Badge({
  children,
  tone = 'neutral',
}: {
  children: React.ReactNode;
  tone?: BadgeTone;
}) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${TONE_CLASSES[tone]}`}
    >
      {children}
    </span>
  );
}

export function StockBadge({
  stockQuantity,
  lowStockThreshold,
}: {
  stockQuantity: number;
  lowStockThreshold: number;
}) {
  if (stockQuantity <= 0) {
    return <Badge tone="danger">Out of Stock</Badge>;
  }
  if (stockQuantity <= lowStockThreshold) {
    return <Badge tone="warning">Low Stock ({stockQuantity})</Badge>;
  }
  return <Badge tone="success">In Stock ({stockQuantity})</Badge>;
}

export function AccountStatusBadge({ status }: { status: 'active' | 'inactive' }) {
  return status === 'active' ? (
    <Badge tone="success">Active</Badge>
  ) : (
    <Badge tone="danger">Inactive</Badge>
  );
}

export function SaleOriginBadge({ isDemo }: { isDemo: boolean }) {
  return isDemo ? (
    <Badge tone="neutral">Demo</Badge>
  ) : (
    <Badge tone="navy">Live</Badge>
  );
}
