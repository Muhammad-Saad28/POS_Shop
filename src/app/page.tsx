'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { usePos } from '@/context/PosContext';

export default function HomePage() {
  const router = useRouter();
  const { isHydrated } = usePos();
  const [progress, setProgress] = useState(0);
  const [splitting, setSplitting] = useState(false);

  useEffect(() => {
    if (!isHydrated) return;

    const start = performance.now();
    const duration = 2400;
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const pct = Math.min(100, Math.round((elapsed / duration) * 100));
      setProgress(pct);
      if (elapsed < duration) {
        rafId = requestAnimationFrame(tick);
      } else {
        setSplitting(true);
        setTimeout(() => {
          router.replace('/admin');
        }, 480);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isHydrated, router]);

  return (
    <div className="fixed inset-0 z-50 overflow-hidden studio-panel-bg">
      {/* Left Split Curtain */}
      <div
        className={`absolute inset-y-0 left-0 w-1/2 bg-[#08777D] transition-transform duration-500 ease-in-out ${
          splitting ? '-translate-x-full' : 'translate-x-0'
        }`}
        style={{ backgroundImage: "url('/gaussain2.jpg')", backgroundSize: 'cover' }}
      />

      {/* Right Split Curtain */}
      <div
        className={`absolute inset-y-0 right-0 w-1/2 bg-[#08777D] transition-transform duration-500 ease-in-out ${
          splitting ? 'translate-x-full' : 'translate-x-0'
        }`}
        style={{ backgroundImage: "url('/gaussain2.jpg')", backgroundSize: 'cover' }}
      />

      {/* Center Splash Card */}
      <div
        className={`relative z-10 min-h-screen flex items-center justify-center p-6 transition-all duration-300 ${
          splitting ? 'opacity-0 scale-95' : 'opacity-100 scale-100'
        }`}
      >
        <div className="glass-card rounded-3xl px-8 py-8 flex flex-col items-center gap-4 shadow-2xl max-w-xs w-full text-center">
          <div className="h-24 w-24 rounded-2xl overflow-hidden bg-white border border-[#E2E8F0] shadow-md">
            <img
              src="/logo1.jpeg"
              alt="Bilal Traders"
              className="h-full w-full object-cover"
            />
          </div>
          <div>
            <h1 className="text-xl font-bold text-[#172337]">Bilal Traders</h1>
            <p className="text-xs text-[#64748B] mt-0.5">
              Pampers &amp; Baby Care POS • PK
            </p>
          </div>

          <div className="w-full space-y-1.5 mt-1">
            <div className="w-full h-2 rounded-full bg-[#E5F5F5] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#08777D] to-[#009A9F] transition-[width] duration-75 ease-out"
                style={{ width: `${progress}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] font-semibold text-[#009A9F]">
              <span>Loading workspace</span>
              <span>{progress}%</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
