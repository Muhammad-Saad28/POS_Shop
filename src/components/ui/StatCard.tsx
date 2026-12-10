import React from 'react';
import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  tone?: 'navy' | 'success' | 'warning' | 'danger' | 'slate';
}

const ICON_BG: Record<NonNullable<StatCardProps['tone']>, string> = {
  navy: 'bg-[#E5F5F5] text-[#009A9F] ring-1 ring-[#009A9F]/25',
  success: 'bg-emerald-50 text-[#16A34A] ring-1 ring-[#16A34A]/25',
  warning: 'bg-[#FEF3C7] text-[#92400E] ring-1 ring-[#F59E0B]/35',
  danger: 'bg-red-50 text-[#DC2626] ring-1 ring-[#DC2626]/25',
  slate: 'bg-slate-100 text-[#64748B] ring-1 ring-slate-300',
};

const TOP_BAR: Record<NonNullable<StatCardProps['tone']>, string> = {
  navy: 'bg-[#009A9F]',
  success: 'bg-[#16A34A]',
  warning: 'bg-[#F59E0B]',
  danger: 'bg-[#DC2626]',
  slate: 'bg-slate-500',
};

export function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  tone = 'navy',
}: StatCardProps) {
  return (
    <div className="relative glass-card rounded-2xl p-5 hover:scale-[1.01] transition-all overflow-hidden">
      <div className={`absolute inset-x-0 top-0 h-1 ${TOP_BAR[tone]}`} />
      <div className="flex items-start justify-between gap-3 pt-0.5">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B] truncate">
            {title}
          </p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-[#172337]">
            {value}
          </p>
          {subtitle && (
            <p className="mt-1.5 text-xs font-medium text-slate-800 truncate">
              {subtitle}
            </p>
          )}
        </div>
        <div className={`rounded-xl p-2.5 shrink-0 ${ICON_BG[tone]}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  );
}
