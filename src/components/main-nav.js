'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { CalendarDays, Home, Music2, Settings } from 'lucide-react';
import { cn } from '@/lib/utils';

const ITEMS = [
  { href: '/inicio', label: 'Inicio', icon: Home, match: (p) => p === '/inicio' || p.startsWith('/schedule') },
  { href: '/', label: 'Canciones', icon: Music2, match: (p) => p === '/' || p.startsWith('/songs') },
  { href: '/events', label: 'Eventos', icon: CalendarDays, match: (p) => p.startsWith('/events') },
  { href: '/settings', label: 'Ajustes', icon: Settings, match: (p) => p.startsWith('/settings') },
];

export function MainNav() {
  const pathname = usePathname() || '/';

  return (
    <nav aria-label="Navegación principal" className="ml-3 flex items-center gap-1 overflow-x-auto">
      {ITEMS.map(({ href, label, icon: Icon, match }) => {
        const active = match(pathname);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl px-3 text-sm font-medium transition-colors',
              active
                ? 'bg-primary/15 text-primary'
                : 'text-muted-foreground hover:bg-accent hover:text-foreground',
            )}
          >
            <Icon className="size-4 shrink-0" />
            <span className="hidden sm:inline">{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
