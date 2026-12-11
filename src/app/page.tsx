'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Store } from 'lucide-react';
import { usePos } from '@/context/PosContext';

export default function HomePage() {
  const router = useRouter();
  const { currentUser, isHydrated } = usePos();

  useEffect(() => {
    if (!isHydrated) return;
    if (!currentUser) {
      router.replace('/login');
    } else if (currentUser.role === 'admin') {
      router.replace('/admin');
    } else {
      router.replace('/worker');
    }
  }, [currentUser, isHydrated, router]);

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
      <div className="flex items-center gap-3">
        <div className="h-11 w-11 rounded-2xl bg-[#172554] text-white flex items-center justify-center shadow-sm">
          <Store className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-lg font-bold text-slate-900">Bilal Traders</h1>
          <p className="text-xs text-slate-800">Loading workspace...</p>
        </div>
      </div>
    </div>
  );
}
