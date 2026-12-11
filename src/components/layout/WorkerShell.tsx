'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  AlertTriangle,
  History,
  LayoutDashboard,
  LogOut,
  ShoppingCart,
  Store,
} from 'lucide-react';
import { usePos } from '@/context/PosContext';

const WORKER_NAV = [
  { href: '/worker', label: 'POS / New Sale', icon: ShoppingCart },
  { href: '/worker/sales', label: 'Sales History', icon: History },
  { href: '/worker/dashboard', label: 'Dashboard', icon: LayoutDashboard },
];

function getInitials(name?: string): string {
  if (!name) return 'WK';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function WorkerShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    currentUser,
    isHydrated,
    logout,
    recoveredNotice,
    dismissRecoveredNotice,
  } = usePos();

  if (!isHydrated || !currentUser || currentUser.role !== 'worker') {
    return <>{children}</>;
  }

  const handleLogout = () => {
    logout();
    router.replace('/login');
  };

  return (
    <div className="min-h-screen studio-panel-bg flex flex-col">
      {/* Top Navbar */}
      <header
        className="sticky top-0 z-20 bg-[#08777D] backdrop-blur-xl border-b border-white/12 text-white shadow-md bg-cover bg-center"
        style={{
          backgroundImage: "url('/gaussain2.jpg')",
        }}
      >
        <div className="max-w-[1440px] mx-auto px-2.5 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-7 min-w-0">
            <Link href="/worker" className="flex items-center gap-2.5 shrink-0">
              <div className="h-11 w-11 rounded-xl overflow-hidden bg-white shadow-xs shrink-0">
                <img src="/logo1.jpeg" alt="Bilal Traders" className="h-full w-full object-cover" />
              </div>
              <div className="hidden sm:block">
                <span className="text-base font-bold text-white block leading-tight">
                  Bilal Traders
                </span>
                <p className="text-[11px] font-medium text-[#929EAF]">
                  Worker Counter • PKR
                </p>
              </div>
            </Link>

            <nav className="flex items-center gap-1 sm:gap-1.5 bg-white/10 p-1 rounded-xl border border-white/10">
              {WORKER_NAV.map((item) => {
                const Icon = item.icon;
                const isActive =
                  item.href === '/worker'
                    ? pathname === '/worker'
                    : pathname.startsWith(item.href);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`inline-flex items-center gap-1 sm:gap-2 px-2 sm:px-4 py-1 sm:py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-all ${
                      isActive
                        ? 'bg-white text-[#009A9F] shadow-xs'
                        : 'text-blue-100 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="hidden md:inline">{item.label}</span>
                    <span className="md:hidden">
                      {item.label.split(' ')[0]}
                    </span>
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-lg bg-white/15 border border-white/20 text-white text-xs font-bold flex items-center justify-center">
                {getInitials(currentUser?.fullName)}
              </div>
              <div className="flex flex-col">
                <span className="text-sm font-semibold text-white leading-tight">
                  {currentUser?.fullName}
                </span>
                <span className="text-[11px] text-[#929EAF]">
                  Cashier
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="glass-btn-light inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold text-white cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      {recoveredNotice && (
        <div className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 mt-4">
          <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 flex items-center justify-between gap-3 text-sm text-amber-800">
            <div className="flex items-center gap-2.5">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
              <span>
                Stored browser data was missing or corrupted and was restored to
                default demo data.
              </span>
            </div>
            <button
              type="button"
              onClick={dismissRecoveredNotice}
              className="text-xs font-semibold underline hover:no-underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-5">
        {children}
      </main>
    </div>
  );
}
