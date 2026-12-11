'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Store } from 'lucide-react';
import { usePos } from '@/context/PosContext';
import { UserRole } from '@/types/pos';

interface RouteGuardProps {
  allowedRole: UserRole;
  children: React.ReactNode;
}

export function RouteGuard({ allowedRole, children }: RouteGuardProps) {
  void allowedRole;
  const { isHydrated } = usePos();

  if (!isHydrated) {
    return (
      <div className="min-h-screen studio-panel-bg flex flex-col items-center justify-center p-6">
        <div className="glass-card rounded-2xl px-6 py-4 flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-[#009A9F] text-white flex items-center justify-center shadow-sm">
            <Store className="h-5 w-5" />
          </div>
          <div>
            <p className="font-semibold text-[#07090F]">Bilal Traders</p>
            <p className="text-xs text-slate-800">Loading workspace...</p>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
