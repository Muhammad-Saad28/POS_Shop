'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  AlertTriangle,
  BarChart3,
  ChevronRight,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  ReceiptText,
  RotateCcw,
  ShoppingCart,
  Store,
  Users,
  X,
} from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { usePos } from '@/context/PosContext';

const ADMIN_NAV = [
  {
    href: '/admin',
    label: 'Dashboard',
    description: 'Revenue, sales & alerts',
    icon: LayoutDashboard,
  },
  {
    href: '/admin/pos',
    label: 'POS / Place Order',
    description: 'Create orders & deduct stock',
    icon: ShoppingCart,
  },
  {
    href: '/admin/inventory',
    label: 'Inventory',
    description: 'Products, pricing & stock',
    icon: Package,
  },
  {
    href: '/admin/categories',
    label: 'Categories',
    description: 'Product groups & rules',
    icon: FolderTree,
  },
  {
    href: '/admin/sales',
    label: 'Sales',
    description: 'All completed orders',
    icon: ReceiptText,
  },
  {
    href: '/admin/workers',
    label: 'Workers',
    description: 'Staff accounts & access',
    icon: Users,
  },
  {
    href: '/admin/reports',
    label: 'Reports',
    description: 'Period & stock analytics',
    icon: BarChart3,
  },
];

function getInitials(name?: string): string {
  if (!name) return 'AD';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    store,
    currentUser,
    isHydrated,
    logout,
    resetDemoData,
    recoveredNotice,
    dismissRecoveredNotice,
  } = usePos();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [resetSuccess, setResetSuccess] = useState(false);

  const lowStockCount = useMemo(
    () =>
      store.products.filter((p) => p.stockQuantity <= p.lowStockThreshold)
        .length,
    [store.products]
  );

  if (!isHydrated || !currentUser || currentUser.role !== 'admin') {
    return <>{children}</>;
  }

  const activeItem =
    ADMIN_NAV.find((item) =>
      item.href === '/admin'
        ? pathname === '/admin'
        : pathname.startsWith(item.href)
    ) ?? ADMIN_NAV[0];

  const handleLogout = () => {
    logout();
    router.replace('/login');
  };

  const handleResetDemo = () => {
    resetDemoData();
    setResetModalOpen(false);
    setResetSuccess(true);
    setTimeout(() => setResetSuccess(false), 4000);
  };

  const navLinks = (
    <nav className="flex-1 px-3 py-5 space-y-1.5 overflow-y-auto">
      <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-widest text-blue-200/60">
        Management
      </p>
      {ADMIN_NAV.map((item) => {
        const Icon = item.icon;
        const isActive =
          item.href === '/admin'
            ? pathname === '/admin'
            : pathname.startsWith(item.href);

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setMobileOpen(false)}
            className={`group flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
              isActive
                ? 'bg-[#009A9F] text-white shadow-sm font-semibold border border-white/20'
                : 'text-white/85 hover:bg-white/12 hover:text-white'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <Icon
                className={`h-4.5 w-4.5 shrink-0 ${
                  isActive
                    ? 'text-white'
                    : 'text-white/75 group-hover:text-white'
                }`}
              />
              <span className="truncate">{item.label}</span>
            </div>
            {item.href === '/admin/inventory' && lowStockCount > 0 ? (
              <span
                className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                  isActive
                    ? 'bg-amber-100 text-[#D97706]'
                    : 'bg-amber-500/20 text-amber-200'
                }`}
              >
                {lowStockCount}
              </span>
            ) : (
              isActive && <ChevronRight className="h-4 w-4 text-[#009A9F]/60 shrink-0" />
            )}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex">
      {/* Left Sidebar Panel (Desktop) */}
      <aside
        className="hidden lg:flex lg:w-68 lg:flex-col lg:fixed lg:inset-y-0 bg-[#08777D] text-white z-30 shadow-lg bg-cover bg-center"
        style={{
          backgroundImage: "url('/gaussain2.jpg')",
        }}
      >
        <div className="h-16 px-5 flex items-center gap-3 border-b border-white/10">
          <div className="h-9 w-9 rounded-xl bg-white text-[#009A9F] flex items-center justify-center shadow-xs">
            <Store className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <span className="text-base font-bold tracking-tight text-white block leading-tight">
              ShopPOS
            </span>
            <p className="text-[11px] font-medium text-blue-200/75 truncate">
              Pampers &amp; Baby Care • PK
            </p>
          </div>
        </div>

        {navLinks}

        <div className="p-3.5 border-t border-white/10 space-y-2.5 bg-black/15">
          <div className="rounded-xl bg-white/8 border border-white/10 px-3 py-2.5 flex items-center justify-between text-xs">
            <span className="text-blue-100/80">Active SKUs</span>
            <span className="font-bold text-white">
              {store.products.length} items
            </span>
          </div>
          <button
            type="button"
            onClick={() => setResetModalOpen(true)}
            className="w-full glass-btn-light flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-amber-200 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5 shrink-0" />
            <span>Reset Demo Data</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside
            className="relative w-72 max-w-[82vw] bg-[#08777D] text-white h-full flex flex-col shadow-2xl z-10 bg-cover bg-center"
            style={{
              backgroundImage: "url('/gaussain2.jpg')",
            }}
          >
            <div className="h-16 px-5 flex items-center justify-between border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <div className="h-8 w-8 rounded-xl bg-white text-[#009A9F] flex items-center justify-center">
                  <Store className="h-4.5 w-4.5" />
                </div>
                <div>
                  <span className="font-bold text-white block leading-tight">
                    ShopPOS
                  </span>
                  <span className="text-[10px] text-blue-200/75">
                    Admin Panel
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="p-1.5 rounded-lg text-blue-100 hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {navLinks}
            <div className="p-3.5 border-t border-white/10">
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  setResetModalOpen(true);
                }}
                className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-amber-200 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/20 transition-colors"
              >
                <RotateCcw className="h-3.5 w-3.5 shrink-0" />
                <span>Reset Demo Data</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Right Workspace Area with Studio Spotlight Background */}
      <div className="flex-1 lg:pl-68 flex flex-col min-w-0 studio-panel-bg">
        {/* Top Navbar */}
        <header
          className="sticky top-0 z-20 h-14 border-b border-[#E2E8F0] px-4 sm:px-6 flex items-center justify-between gap-4 shadow-xs text-[#172337] bg-cover bg-center"
          style={{
            backgroundImage: "url('/gaussain2.jpg')",
          }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-xl text-[#172337] hover:bg-[#E5F5F5] hover:text-[#009A9F]"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2.5">
                <h1 className="text-base sm:text-lg font-bold text-[#172337] truncate">
                  {activeItem.label}
                </h1>
                <span className="hidden md:inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-[#E5F5F5] border border-[#009A9F]/20 text-[#009A9F]">
                  PKR (Rs.)
                </span>
              </div>
              <p className="hidden sm:block text-xs text-[#64748B] truncate">
                {activeItem.description}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {lowStockCount > 0 && (
              <Link
                href="/admin/inventory"
                className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FEF3C7] border border-[#F59E0B]/40 text-xs font-semibold text-[#92400E] hover:bg-amber-200/80 transition-colors"
              >
                <AlertTriangle className="h-3.5 w-3.5 text-[#F59E0B]" />
                <span>{lowStockCount} Low Stock</span>
              </Link>
            )}

            <div className="flex items-center gap-2.5 pl-2 sm:border-l border-slate-200">
              <div className="h-9 w-9 rounded-xl bg-[#E5F5F5] border border-[#009A9F]/25 text-[#009A9F] text-xs font-bold flex items-center justify-center shrink-0">
                {getInitials(currentUser?.fullName)}
              </div>
              <div className="hidden sm:flex flex-col">
                <span className="text-sm font-semibold text-[#172337] leading-tight">
                  {currentUser?.fullName}
                </span>
                <span className="text-[11px] font-medium text-[#64748B]">
                  Shop Admin
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="glass-btn-surface inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold text-[#172337] cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </header>

        {recoveredNotice && (
          <div className="mx-4 sm:mx-6 mt-4 rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 flex items-center justify-between gap-3 text-sm text-amber-800">
            <div className="flex items-center gap-2.5">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
              <span>
                Stored browser data was missing or invalid, so ShopPOS restored the
                default demo store cleanly.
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
        )}

        {resetSuccess && (
          <div className="mx-4 sm:mx-6 mt-4 rounded-xl bg-green-50 border border-green-200 px-4 py-3 text-sm text-green-800 font-medium">
            Demo data has been restored to its initial state.
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>

      <Modal
        open={resetModalOpen}
        onClose={() => setResetModalOpen(false)}
        title="Reset Demo Data?"
        subtitle="This will restore all products, categories, workers, and sample sales."
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-800">
            Any custom products, categories, workers, or live sales recorded in
            this browser will be replaced with the original demo dataset.
          </p>
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setResetModalOpen(false)}
              className="glass-btn-surface px-4 py-2 rounded-xl text-sm font-medium cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleResetDemo}
              className="px-4 py-2 rounded-xl bg-amber-600 text-white text-sm font-semibold hover:bg-amber-700 transition-colors cursor-pointer"
            >
              Restore Demo Data
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
