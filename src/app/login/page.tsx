'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  Eye,
  EyeOff,
  Lock,
  ShieldCheck,
  Store,
  User as UserIcon,
} from 'lucide-react';
import { usePos } from '@/context/PosContext';

export default function LoginPage() {
  const router = useRouter();
  const { store, currentUser, isHydrated, login } = usePos();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isHydrated) return;
    if (!currentUser) {
      setIsSubmitting(false);
      return;
    }
    router.replace(currentUser.role === 'admin' ? '/admin' : '/worker');
  }, [currentUser, isHydrated, router]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setError(null);
    setIsSubmitting(true);

    const res = login(username, password);
    if (!res.ok || !res.data) {
      setError(res.error ?? 'Unable to sign in.');
      setIsSubmitting(false);
      return;
    }

    router.replace(res.data.role === 'admin' ? '/admin' : '/worker');
  };

  const handleQuickFill = (demoUser: string, demoPass: string) => {
    setUsername(demoUser);
    setPassword(demoPass);
    setError(null);
    setIsSubmitting(false);
  };

  return (
    <div className="min-h-screen studio-panel-bg flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-5xl rounded-3xl overflow-hidden border border-white/25 shadow-2xl grid grid-cols-1 md:grid-cols-12 backdrop-blur-md">
        {/* Left Panel: Card-Blur-BG Sign In Card */}
        <div className="md:col-span-7 glass-card border-0 rounded-none p-6 sm:p-10 flex flex-col justify-center">
          <div className="flex items-center gap-3 mb-7">
            <div className="h-11 w-11 rounded-2xl bg-[#009A9F] text-white flex items-center justify-center shadow-sm">
              <Store className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-[#07090F]">
                Bilal Traders
              </h1>
              <p className="text-xs font-medium text-slate-800">
                Pampers &amp; Baby Care Retail POS • Pakistan
              </p>
            </div>
          </div>

          <h2 className="text-2xl font-bold tracking-tight text-[#07090F]">
            Welcome back
          </h2>
          <p className="text-sm text-slate-800 mt-1 mb-6">
            Sign in with your Admin or Cashier account to continue.
          </p>

          {error && (
            <div className="mb-5 rounded-xl bg-rose-500/12 border border-rose-500/30 px-4 py-3 flex items-start gap-2.5 text-sm text-rose-700">
              <AlertCircle className="h-4.5 w-4.5 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="username"
                className="block text-sm font-semibold text-slate-700 mb-1.5"
              >
                Username
              </label>
              <div className="relative">
                <UserIcon className="h-4 w-4 text-slate-800 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="username"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g. admin or ayesha"
                  className="w-full rounded-xl glass-input pl-10 pr-4 py-2.5 text-sm"
                  required
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-sm font-semibold text-slate-700 mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="h-4 w-4 text-slate-800 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full rounded-xl glass-input pl-10 pr-10 py-2.5 text-sm"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-800 hover:text-[#07090F] cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting || !isHydrated}
              className="w-full rounded-xl glass-btn-primary disabled:opacity-60 font-semibold py-3 px-4 text-sm cursor-pointer mt-2"
            >
              {isSubmitting ? 'Signing in...' : 'Sign In to Workspace'}
            </button>
          </form>
        </div>

        {/* Right Panel: Studio Spotlight Demo Access */}
        <div className="md:col-span-5 studio-card-bg text-white p-6 sm:p-8 flex flex-col justify-between border-t md:border-t-0 md:border-l border-white/15">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[#929EAF] mb-4">
              <ShieldCheck className="h-4 w-4" />
              <span className="text-[11px] font-semibold uppercase tracking-wider">
                Quick Demo Access
              </span>
            </div>
            <h3 className="text-lg font-bold text-white">
              Select an account to test
            </h3>
            <p className="text-xs text-[#929EAF] mt-1 mb-5">
              Click any card below to autofill credentials. All currency values
              are in PKR (Rs.).
            </p>

            <div className="space-y-2.5">
              {store.users.filter((u) => u.status === 'active').length === 0 ? (
                <div className="rounded-2xl border border-white/15 bg-white/8 p-4 text-xs text-white/80">
                  No active accounts found in database. Run{' '}
                  <span className="font-mono">database/schema.sql</span> and
                  configure <span className="font-mono">DATABASE_URL</span>.
                </div>
              ) : (
                store.users
                  .filter((u) => u.status === 'active')
                  .map((cred) => (
                    <button
                      key={cred.id}
                      type="button"
                      onClick={() => handleQuickFill(cred.username, cred.password)}
                      className="w-full text-left rounded-2xl border border-white/15 bg-white/8 hover:bg-white/14 hover:border-white/30 p-3.5 transition-all cursor-pointer group"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-white">
                          {cred.fullName}
                        </span>
                        <span
                          className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                            cred.role === 'admin'
                              ? 'bg-white text-[#08777D]'
                              : 'bg-white/15 text-white border border-white/25'
                          }`}
                        >
                          {cred.role === 'admin' ? 'Admin' : 'Worker'}
                        </span>
                      </div>
                      <div className="mt-1.5 flex items-center gap-3 text-xs text-white/80 font-mono">
                        <span>user: {cred.username}</span>
                        <span>•</span>
                        <span>pass: {cred.password}</span>
                      </div>
                    </button>
                  ))
              )}
            </div>
          </div>

          <p className="text-[11px] text-[#929EAF]/80 mt-6 pt-4 border-t border-white/10">
            Admin manages stock, categories, workers &amp; reports. Workers
            operate the POS billing counter &amp; view their own sales.
          </p>
        </div>
      </div>
    </div>
  );
}
