'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';

const SESSION_KEY = 'songstage-splash-seen';

export function MobileSplashScreen() {
  const router = useRouter();
  const [phase, setPhase] = useState('idle'); // 'idle' | 'entering' | 'visible' | 'fading' | 'done'

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const params = new URLSearchParams(window.location.search);
    const isQrLaunch = params.get('launch') === 'qr';

    // Always clean `?launch=qr` and land on Inicio
    if (isQrLaunch) {
      router.replace('/inicio');
    }

    const isMobile = window.innerWidth < 768;
    if (!isMobile) return undefined;

    let alreadySeen = false;
    try {
      alreadySeen = window.sessionStorage.getItem(SESSION_KEY) === '1';
    } catch {
      // ignore storage restrictions
    }

    if (alreadySeen && !isQrLaunch) return undefined;

    try {
      window.sessionStorage.setItem(SESSION_KEY, '1');
    } catch {
      // ignore
    }

    setPhase('entering');

    const enterTimer = window.setTimeout(() => {
      setPhase('visible');
    }, 30);

    const fadeTimer = window.setTimeout(() => {
      setPhase('fading');
    }, 1150);

    const doneTimer = window.setTimeout(() => {
      setPhase('done');
    }, 1480);

    return () => {
      window.clearTimeout(enterTimer);
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, [router]);

  if (phase === 'idle' || phase === 'done') return null;

  return (
    <div
      aria-hidden="true"
      className={cn(
        'fixed inset-0 z-[100] flex items-center justify-center bg-white transition-opacity duration-300 ease-out dark:bg-[#111214] md:hidden',
        phase === 'fading' ? 'pointer-events-none opacity-0' : 'opacity-100',
      )}
    >
      <div
        className={cn(
          'flex flex-col items-center gap-3.5 transition-all duration-300 ease-out',
          phase === 'entering' ? 'scale-95 opacity-0' : 'scale-100 opacity-100',
        )}
      >
        <img src="/logo-claro.svg" alt="SongStage" className="h-16 w-16 object-contain dark:hidden" />
        <img src="/logo-oscuro.svg" alt="SongStage" className="hidden h-16 w-16 object-contain dark:block" />
        <span className="text-2xl font-bold tracking-tight text-zinc-950 dark:text-white">SongStage</span>
      </div>
    </div>
  );
}
