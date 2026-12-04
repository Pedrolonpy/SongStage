'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUpToLine, Lightbulb, ListMusic, Maximize, Metronome, Minimize, Minus, Pause, Play, Plus } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { clampSpeed, SPEED_MIN, SPEED_MAX, SPEED_STEP } from '@/lib/scroll-speed';
import { shouldIgnoreShortcut } from '@/lib/keys';
import { useHydrated, useSessionFlag } from '@/lib/hooks';
import { cn } from '@/lib/utils';

function resolveScrollElement(scrollRef) {
  const inner = scrollRef?.current ?? null;
  if (inner && inner.scrollHeight > inner.clientHeight + 2) return inner;
  const appScroll = inner?.closest?.('[data-app-scroll]') ?? document.querySelector('[data-app-scroll]');
  if (appScroll && appScroll.scrollHeight > appScroll.clientHeight + 2) return appScroll;
  return null;
}

function useAutoScroll(playing, speed, hold, scrollRef, onEndReached) {
  useEffect(() => {
    if (!playing) return undefined;

    let frame = 0;
    let previous = 0;
    let carried = 0;

    const step = (now) => {
      if (hold.current) {
        carried = 0;
      } else if (previous !== 0) {
        const travel = (speed * (now - previous)) / 1000 + carried;
        const whole = Math.trunc(travel);
        carried = travel - whole;

        if (whole !== 0) {
          const el = resolveScrollElement(scrollRef);
          if (el) {
            const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 2;
            if (atBottom) {
              onEndReached?.();
              return;
            }
            el.scrollTop += whole;
          } else {
            const doc = document.documentElement;
            const atBottom = window.scrollY + window.innerHeight >= doc.scrollHeight - 2;
            if (atBottom) {
              onEndReached?.();
              return;
            }
            window.scrollBy(0, whole);
          }
        }
      }

      previous = now;
      frame = requestAnimationFrame(step);
    };

    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [playing, speed, hold, scrollRef, onEndReached]);
}

/**
 * Eases the page back to the top: quick to start, gentle to land, longer for a longer way but
 * never past ~0.9s. Animated here rather than with the browser's smooth scrolling, which some
 * browsers skip outright and which a scroll from the play loop would cut short. A touch, a wheel
 * or a key from the reader stops it where it is. Returns a function that stops it too.
 */
function glideToTop(onEnd) {
  const from = window.scrollY;
  const duration = Math.min(900, 250 + from / 6);
  const start = performance.now();
  let frame = 0;

  const stop = () => {
    cancelAnimationFrame(frame);
    for (const type of ['wheel', 'touchstart', 'keydown']) window.removeEventListener(type, stop);
    onEnd();
  };

  const step = (now) => {
    const progress = Math.min(1, (now - start) / duration);
    window.scrollTo(0, from * (1 - progress) ** 3);
    if (progress < 1) frame = requestAnimationFrame(step);
    else stop();
  };

  for (const type of ['wheel', 'touchstart', 'keydown']) window.addEventListener(type, stop, { passive: true });
  frame = requestAnimationFrame(step);
  return stop;
}

function useWakeLock(active) {
  useEffect(() => {
    if (!active || !('wakeLock' in navigator)) return undefined;

    let sentinel = null;
    let released = false;

    const acquire = async () => {
      try {
        const lock = await navigator.wakeLock.request('screen');
        // Pausing while the request was in flight would otherwise leave this lock held for good.
        if (released) lock.release().catch(() => {});
        else sentinel = lock;
      } catch {
        // Denied, or the tab is not visible; the visibility listener retries.
      }
    };

    // The browser drops the lock whenever the page is hidden, so it has to be retaken
    // rather than requested once.
    const onVisibility = () => {
      if (document.visibilityState === 'visible' && !released) acquire();
    };

    acquire();
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      released = true;
      document.removeEventListener('visibilitychange', onVisibility);
      sentinel?.release?.().catch(() => {});
    };
  }, [active]);
}

// One look for every control in the bar, and one "on" state: filled with the accent. Hover only
// ever applies to the off state, so a pressed button never flickers to grey under the pointer.
const control = (on) =>
  cn(
    'grid place-items-center transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
    'disabled:opacity-40',
    on ? 'bg-primary text-primary-foreground' : 'text-foreground hover:bg-accent',
  );

function BarButton({ on = false, className, children, ...props }) {
  return (
    <button type="button" className={cn(control(on), 'size-9 shrink-0 rounded-full', className)} {...props}>
      {children}
    </button>
  );
}

/**
 * A transport: the icon half starts and stops at once, the number half adjusts. Two halves of one
 * outlined control, so they read as a pair rather than two unrelated buttons.
 */
function Transport({ on, icon, label, value, unit, onToggle, adjust }) {
  return (
    <div className="flex h-9 shrink-0 overflow-hidden rounded-full border border-black/[0.08] dark:border-white/10">
      <button type="button" aria-pressed={on} aria-label={label} title={label} onClick={onToggle} className={cn(control(on), 'w-9 shrink-0')}>
        {icon}
      </button>
      {adjust(
        <span className="flex w-11 flex-col items-center justify-center border-l border-black/[0.08] leading-none hover:bg-accent dark:border-white/10">
          <span className="font-sans text-xs font-semibold tabular-nums">{value}</span>
          <span className="text-[9px] text-muted-foreground">{unit}</span>
        </span>,
      )}
    </div>
  );
}

export function PlayMode({
  speed,
  onSpeed,
  onPanel,
  onTransposeBy,
  scrollRef = null,
  stage = false,
  onToggleStage,
  metronomeRunning = false,
  metronomeSilent = false,
  onToggleMetronome,
}) {
  const [playing, setPlaying] = useState(false);
  // Its own switch, apart from Play: working on one passage means sitting still on it, and the
  // screen must not go dark just because nothing is scrolling.
  const [awake, setAwake] = useSessionFlag('SongStage.awake');
  const hydrated = useHydrated();
  // Assumed available until hydration can ask, so the button does not flash disabled on load.
  const canWake = !hydrated || 'wakeLock' in navigator;

  const hold = useRef(false);
  const stopGlide = useRef(null);
  const stopPlaying = useCallback(() => setPlaying(false), []);
  useAutoScroll(playing, speed, hold, scrollRef, stopPlaying);
  useEffect(() => () => stopGlide.current?.(), []);

  // Scroll the real scrolling container(s) smoothly back to top
  const toTop = () => {
    stopGlide.current?.();
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const behavior = reduced ? 'auto' : 'smooth';

    const inner = scrollRef?.current ?? null;
    const appScroll = inner?.closest?.('[data-app-scroll]') ?? document.querySelector('[data-app-scroll]');

    if (inner && inner.scrollTop > 0) {
      inner.scrollTo({ top: 0, behavior });
    }
    if (appScroll && appScroll.scrollTop > 0) {
      appScroll.scrollTo({ top: 0, behavior });
    }
    if (window.scrollY > 0) {
      window.scrollTo({ top: 0, behavior });
    }
  };
  // A running metronome means you are playing too, scrolling or not.
  useWakeLock(awake || playing || metronomeRunning);

  const nudgeSpeed = useCallback((delta) => onSpeed((current) => clampSpeed(current + delta)), [onSpeed]);

  // An empty grid has nothing to play, so the one-tap start opens the grid instead of doing
  // nothing silently.
  const beat = useCallback(() => {
    if (metronomeSilent && !metronomeRunning) onPanel('metronome');
    else onToggleMetronome?.();
  }, [metronomeRunning, metronomeSilent, onPanel, onToggleMetronome]);

  useEffect(() => {
    const onKey = (event) => {
      if (shouldIgnoreShortcut(event)) return;

      switch (event.key) {
        case ' ':
          event.preventDefault();
          setPlaying((current) => !current);
          break;
        case '[':
          nudgeSpeed(-SPEED_STEP);
          break;
        case ']':
          nudgeSpeed(SPEED_STEP);
          break;
        case 'f':
          onToggleStage?.();
          break;
        case 'p':
          beat();
          break;
        case 'w':
          setAwake((current) => !current);
          break;
        case '+':
        case '=':
          onTransposeBy?.(1);
          break;
        case '-':
          onTransposeBy?.(-1);
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [beat, nudgeSpeed, onToggleStage, onTransposeBy, setAwake]);

  return (
    <nav
      aria-label="Controles de reproducción"
      className="no-print fixed bottom-5 left-1/2 z-40 w-fit max-w-[calc(100vw-1.5rem)] -translate-x-1/2 rounded-full border border-black/[0.08] bg-white/95 px-3 py-1.5 shadow-lg backdrop-blur-md dark:border-white/10 dark:bg-zinc-900/95"
    >
      <div className="flex items-center justify-center gap-1 sm:gap-1.5">
        <BarButton aria-label="Canciones" title="Canciones" onClick={() => onPanel('songs')}>
          <ListMusic className="size-4" />
        </BarButton>

        <BarButton aria-label="Volver arriba" title="Volver arriba" onClick={toTop}>
          <ArrowUpToLine className="size-4" />
        </BarButton>

        <Transport
          on={playing}
          label={playing ? 'Pausar desplazamiento (Espacio)' : 'Iniciar desplazamiento (Espacio)'}
          icon={playing ? <Pause className="size-4 fill-current" /> : <Play className="size-4 fill-current" />}
          value={speed}
          unit="vel."
          onToggle={() => setPlaying(!playing)}
          adjust={(face) => (
            <Popover>
              <PopoverTrigger asChild>
                <button type="button" aria-label={`Velocidad de desplazamiento ${speed}`} className="flex">
                  {face}
                </button>
              </PopoverTrigger>
              <PopoverContent side="top" align="center" sideOffset={10} className="w-60 space-y-2 rounded-2xl">
                <p className="text-xs font-medium text-muted-foreground">Velocidad · píxeles por segundo</p>
                <div className="flex h-11 items-center justify-between rounded-xl border border-input px-1">
                  <BarButton aria-label="Más lento" title="Más lento ( [ )" disabled={speed <= SPEED_MIN} onClick={() => nudgeSpeed(-SPEED_STEP)} className="size-9">
                    <Minus className="size-4" />
                  </BarButton>
                  <span className="font-sans text-lg font-semibold tabular-nums">{speed}</span>
                  <BarButton aria-label="Más rápido" title="Más rápido ( ] )" disabled={speed >= SPEED_MAX} onClick={() => nudgeSpeed(SPEED_STEP)} className="size-9">
                    <Plus className="size-4" />
                  </BarButton>
                </div>
              </PopoverContent>
            </Popover>
          )}
        />

        {/* Only the start: the metronome is shaped in the song's card, before you play. */}
        <BarButton
          on={metronomeRunning}
          aria-pressed={metronomeRunning}
          aria-label={metronomeRunning ? 'Detener metrónomo (P)' : 'Iniciar metrónomo (P)'}
          title={metronomeRunning ? 'Detener metrónomo (P)' : 'Iniciar metrónomo (P)'}
          onClick={beat}
        >
          <Metronome className="size-4" />
        </BarButton>

        <BarButton
          on={awake}
          disabled={!canWake}
          aria-pressed={awake}
          aria-label="Mantener pantalla activa (W)"
          title={canWake ? 'Mantener pantalla activa (W)' : 'Este navegador no permite mantener la pantalla activa'}
          onClick={() => setAwake(!awake)}
        >
          <Lightbulb className="size-4" />
        </BarButton>

        {/* The play bar stays on screen in stage mode, so this is also the way back out. */}
        <BarButton
          on={stage}
          aria-pressed={stage}
          aria-label={stage ? 'Salir del modo escenario (F)' : 'Modo escenario: pantalla completa, solo el cifrado (F)'}
          title={stage ? 'Salir del modo escenario (F)' : 'Modo escenario: pantalla completa, solo el cifrado (F)'}
          onClick={onToggleStage}
        >
          {stage ? <Minimize className="size-4" /> : <Maximize className="size-4" />}
        </BarButton>
      </div>
    </nav>
  );
}
