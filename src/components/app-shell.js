'use client';

import { useEffect, useState, useTransition } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  BarChart3,
  CalendarDays,
  Check,
  HelpCircle,
  Home,
  ListMusic,
  LogOut,
  QrCode,
  ScrollText,
  SlidersHorizontal,
  Smartphone,
  User,
} from 'lucide-react';
import { ModeToggle } from '@/components/mode-toggle';
import { MobileSplashScreen } from '@/components/mobile-splash-screen';
import { QrAccessModal } from '@/components/qr-access-modal';
import { useI18n } from '@/components/i18n-provider';
import { siteConfig } from '@/components/config';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ResponsiveDialog } from '@/components/ui/responsive-dialog';
import { signOutEverywhere } from '@/app/auth-actions';
import { clearPendingSignIn } from '@/lib/pending-sign-in';
import { cn } from '@/lib/utils';

const NAV_ITEMS = [
  { href: '/inicio', labelKey: 'nav.home', icon: Home, match: (p) => p === '/inicio' || p.startsWith('/schedule') },
  { href: '/', labelKey: 'nav.songs', icon: ListMusic, match: (p) => p === '/' || p.startsWith('/songs') },
  { href: '/guides', labelKey: 'nav.guides', icon: ScrollText, match: (p) => p.startsWith('/guides') },
  { href: '/events', labelKey: 'nav.events', icon: CalendarDays, match: (p) => p.startsWith('/events') },
  { href: '/stats', labelKey: 'nav.stats', icon: BarChart3, match: (p) => p.startsWith('/stats') },
  { href: '/settings', labelKey: 'nav.settings', icon: SlidersHorizontal, match: (p) => p.startsWith('/settings') },
];

const MOBILE_NAV_ITEMS = [
  { href: '/inicio', label: 'Inicio', icon: Home, match: (p) => p === '/inicio' || p.startsWith('/schedule') },
  { href: '/', label: 'Canciones', icon: ListMusic, match: (p) => p === '/' || p.startsWith('/songs') },
  { href: '/events', label: 'Eventos', icon: CalendarDays, match: (p) => p.startsWith('/events') },
  { href: '/guides', label: 'Guías', icon: ScrollText, match: (p) => p.startsWith('/guides') },
  { href: '/settings', label: 'Ajustes', icon: SlidersHorizontal, match: (p) => p.startsWith('/settings') },
];

function RailTooltip({ label }) {
  return (
    <span
      role="tooltip"
      className="pointer-events-none absolute top-1/2 left-full z-50 ml-3 -translate-y-1/2 -translate-x-1 rounded-lg bg-[#1A1C1E] px-3 py-1.5 text-xs font-medium whitespace-nowrap text-white opacity-0 shadow-md transition-all duration-150 group-hover:translate-x-0 group-hover:opacity-100 dark:bg-zinc-100 dark:text-zinc-950"
    >
      <span
        aria-hidden="true"
        className="absolute top-1/2 -left-1 h-2 w-2 -translate-y-1/2 rotate-45 bg-[#1A1C1E] dark:bg-zinc-100"
      />
      {label}
    </span>
  );
}

function initialsOf(text = 'SS') {
  const clean = text.split('@')[0].trim();
  const parts = clean.split(/[\s._-]+/).filter(Boolean);
  if (parts.length === 0) return 'SS';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

const SELF_CANVAS_ROUTES = new Set(['/', '/stats', '/settings']);

export function AppShell({
  teamName = 'Equipo de Alabanza',
  email = null,
  authEnabled = false,
  needsOnboarding = false,
  children,
}) {
  const pathname = usePathname() || '/';
  const isStandalone = pathname === '/onboarding' || pathname.startsWith('/invite/');
  const isSongViewer = /^\/songs\/\d+/.test(pathname);
  const usesOwnCanvas = SELF_CANVAS_ROUTES.has(pathname);
  const router = useRouter();
  const { t } = useI18n();
  const [profileOpen, setProfileOpen] = useState(false);
  const [pwaOpen, setPwaOpen] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (needsOnboarding && !isStandalone) {
      router.replace('/onboarding');
    }
  }, [needsOnboarding, isStandalone, router]);

  if (isStandalone) {
    return <div className="min-h-dvh w-full bg-[#F5F6F8] text-foreground dark:bg-[#18191C]">{children}</div>;
  }

  const handleSignOut = () => {
    setProfileOpen(false);
    startTransition(async () => {
      await signOutEverywhere();
      clearPendingSignIn();
      router.push('/');
      router.refresh();
    });
  };

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-[#F5F6F8] text-foreground dark:bg-[#18191C] md:bg-white md:dark:bg-[#111214]">
      {/* Mobile Splash Screen (< md, on first session load or QR launch) */}
      <MobileSplashScreen />

      {/* Layer 1: Left Fixed Icon Rail (68px, Desktop md+ ONLY, overflow-visible for tooltips) */}
      <aside
        aria-label="Barra de navegación"
        className="no-print hide-in-stage relative z-30 hidden w-[68px] shrink-0 flex-col items-center overflow-visible border-r border-[#EBECEF] bg-white py-3.5 dark:border-zinc-800 dark:bg-[#111214] md:flex"
      >
        {/* Top Brand Logo (clean SVG without wrapper box) */}
        <Link
          href="/inicio"
          aria-label={siteConfig.name}
          className="group relative inline-flex items-center justify-center"
        >
          <img src="/logo-claro.svg" alt={siteConfig.name} className="h-9 w-9 object-contain dark:hidden" />
          <img src="/logo-oscuro.svg" alt={siteConfig.name} className="hidden h-9 w-9 object-contain dark:block" />
          <RailTooltip label={siteConfig.name} />
        </Link>

        {/* Center Navigation Icons */}
        <nav aria-label="Navegación principal" className="mt-6 flex flex-1 flex-col items-center gap-2.5 overflow-visible">
          {NAV_ITEMS.map(({ href, labelKey, icon: Icon, match }) => {
            const active = match(pathname);
            const label = t(labelKey);
            return (
              <Link
                key={href}
                href={href}
                aria-label={label}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'group relative grid h-11 w-11 place-items-center rounded-xl transition-colors duration-150',
                  active
                    ? 'bg-[#EBF3FF] text-[#0066FF] dark:bg-[#1f3245] dark:text-[#4db0ff]'
                    : 'text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/70 dark:hover:text-zinc-100',
                )}
              >
                <Icon size={22} strokeWidth={1.9} />
                <RailTooltip label={label} />
              </Link>
            );
          })}
        </nav>

        {/* Bottom Controls: QR/Phone (with subtle pulse), Theme, About (?), User Avatar */}
        <div className="flex flex-col items-center gap-2 overflow-visible pt-3">
          <button
            type="button"
            onClick={() => setQrOpen(true)}
            aria-label="Abrir en el teléfono (QR)"
            className="group relative grid h-10 w-10 cursor-pointer place-items-center rounded-xl text-zinc-600 transition-colors hover:bg-[#EBF3FF] hover:text-[#0066FF] dark:text-zinc-300 dark:hover:bg-[#1f3245] dark:hover:text-[#4db0ff]"
          >
            {/* Subtle animated halo behind QR button */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-xl bg-[#0066FF]/10 animate-pulse group-hover:animate-none group-hover:bg-[#0066FF]/15"
            />
            <QrCode size={20} strokeWidth={1.9} className="relative z-10" />
            {/* Active pulsing dot in top-right corner */}
            <span aria-hidden="true" className="pointer-events-none absolute top-1.5 right-1.5 z-10 flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#0066FF] opacity-75 group-hover:animate-none" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#0066FF]" />
            </span>
            <RailTooltip label="Abrir en el teléfono (QR)" />
          </button>

          <div className="group relative">
            <ModeToggle />
            <RailTooltip label="Tema" />
          </div>

          <Link
            href="/about"
            aria-label={`Acerca de ${siteConfig.name}`}
            aria-current={pathname === '/about' ? 'page' : undefined}
            className={cn(
              'group relative grid h-10 w-10 place-items-center rounded-xl transition-colors',
              pathname === '/about'
                ? 'bg-[#EBF3FF] text-[#0066FF] dark:bg-[#1f3245] dark:text-[#4db0ff]'
                : 'text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/70 dark:hover:text-zinc-100',
            )}
          >
            <HelpCircle size={20} strokeWidth={1.9} />
            <RailTooltip label="Ayuda" />
          </Link>

          <Popover open={profileOpen} onOpenChange={setProfileOpen}>
            <PopoverTrigger asChild>
              <button
                type="button"
                aria-label="Cuenta y equipo"
                className={cn(
                  'group relative mt-1 grid size-9 cursor-pointer place-items-center rounded-full bg-secondary font-sans text-xs font-bold text-foreground transition-all',
                  profileOpen ? 'ring-2 ring-primary ring-offset-2 ring-offset-background' : 'hover:ring-2 hover:ring-border',
                )}
              >
                {initialsOf(email || teamName)}
                {!profileOpen ? <RailTooltip label="Cuenta y equipo" /> : null}
              </button>
            </PopoverTrigger>
            <PopoverContent side="right" align="end" sideOffset={12} className="w-64 rounded-2xl p-2">
              <div className="px-2.5 pt-1.5 pb-1">
                <p className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                  Cambiar de equipo
                </p>
              </div>
              <Link
                href="/settings?tab=team"
                onClick={() => setProfileOpen(false)}
                className="flex items-center gap-2.5 rounded-xl bg-primary/10 px-2.5 py-2 text-sm font-medium text-foreground"
              >
                <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-primary text-xs font-bold text-primary-foreground">
                  {initialsOf(teamName)}
                </span>
                <span className="min-w-0 flex-1 truncate">{teamName}</span>
                <Check className="size-4 shrink-0 text-primary" />
              </Link>

              <div className="my-2 h-px bg-border" />

              <div className="space-y-0.5">
                <Link
                  href="/settings?tab=team"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm text-foreground transition-colors hover:bg-accent"
                >
                  <User className="size-4 text-muted-foreground" />
                  Perfil y equipo
                </Link>

                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    setPwaOpen(true);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-sm text-foreground transition-colors hover:bg-accent"
                >
                  <Smartphone className="size-4 text-muted-foreground" />
                  Lleva {siteConfig.name} en tu teléfono
                </button>
              </div>

              {authEnabled ? (
                <>
                  <div className="my-2 h-px bg-border" />
                  <button
                    type="button"
                    disabled={pending}
                    onClick={handleSignOut}
                    className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-sm font-medium text-destructive transition-colors hover:bg-destructive/10"
                  >
                    <LogOut className="size-4" />
                    {pending ? 'Cerrando sesión…' : 'Cerrar sesión'}
                  </button>
                </>
              ) : null}
            </PopoverContent>
          </Popover>
        </div>
      </aside>

      {/* Layer 1 -> Layer 2 Canvas */}
      <main className="flex min-w-0 flex-1 overflow-hidden bg-[#F5F6F8] dark:bg-[#18191C] md:bg-white md:dark:bg-[#111214]">
        {usesOwnCanvas ? (
          children
        ) : (
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-[#F5F6F8] dark:bg-[#18191C] md:m-2.5 md:rounded-[22px]">
            <div
              data-app-scroll
              className={cn('flex min-h-0 flex-1 flex-col overflow-y-auto md:pb-0', isSongViewer ? 'pb-6' : 'pb-24')}
            >
              {children}
            </div>
          </div>
        )}
      </main>

      {/* Mobile Native Bottom Tab Bar (< md ONLY, hidden inside /songs/[id] viewer) */}
      {!isSongViewer ? (
      <nav
        aria-label="Navegación móvil"
        className="no-print hide-in-stage fixed inset-x-0 bottom-0 z-40 border-t border-black/5 bg-white/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)] dark:border-white/10 dark:bg-[#111214]/95 md:hidden"
      >
        <div className="grid h-16 grid-cols-5 items-center px-1">
          {MOBILE_NAV_ITEMS.map(({ href, label, icon: Icon, match }) => {
            const active = match(pathname);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex flex-col items-center justify-center gap-1 py-1 text-[10.5px] transition-colors select-none',
                  active ? 'font-medium text-zinc-950 dark:text-white' : 'font-normal text-zinc-400 dark:text-zinc-500',
                )}
              >
                <Icon size={21} strokeWidth={active ? 2.2 : 1.75} />
                <span className="leading-none">{label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
      ) : null}

      {/* QR Local Network Access Modal */}
      <QrAccessModal open={qrOpen} pathname={pathname} onClose={() => setQrOpen(false)} />

      {/* PWA Install Dialog */}
      <ResponsiveDialog
        open={pwaOpen}
        onOpenChange={setPwaOpen}
        title={`Lleva ${siteConfig.name} en tu teléfono`}
        description="Instálalo como aplicación nativa (PWA) desde el navegador de tu móvil."
        className="sm:max-w-md"
      >
        <div className="space-y-3 pt-2 text-sm text-muted-foreground">
          <p>
            <b className="text-foreground">En Android (Chrome):</b> abre la dirección de {siteConfig.name}, toca el menú{' '}
            <b className="text-foreground">⋮</b> y elige <b className="text-foreground">Instalar aplicación</b> o{' '}
            <b className="text-foreground">Agregar a la pantalla principal</b>.
          </p>
          <p>
            <b className="text-foreground">En iPhone / iPad (Safari):</b> toca el botón <b className="text-foreground">Compartir</b> y
            selecciona <b className="text-foreground">Agregar a inicio</b>.
          </p>
        </div>
      </ResponsiveDialog>
    </div>
  );
}
