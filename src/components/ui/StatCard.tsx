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
  navy: 'bg-[#247BFF]/14 text-[#146BFF] ring-1 ring-[#247BFF]/25 backdrop-blur-sm',
  success: 'bg-emerald-500/14 text-emerald-700 ring-1 ring-emerald-500/25 backdrop-blur-sm',
  warning: 'bg-amber-500/14 text-amber-700 ring-1 ring-amber-500/25 backdrop-blur-sm',
  danger: 'bg-rose-500/14 text-rose-700 ring-1 ring-rose-500/25 backdrop-blur-sm',
  slate: 'bg-slate-900/10 text-slate-700 ring-1 ring-slate-400/30 backdrop-blur-sm',
};

const TOP_BAR: Record<NonNullable<StatCardProps['tone']>, string> = {
  navy: 'bg-[#247BFF]',
  success: 'bg-[#36C98F]',
  warning: 'bg-[#F59E0B]',
  danger: 'bg-rose-500',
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
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-800 truncate">
            {title}
          </p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-[#07090F]">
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
