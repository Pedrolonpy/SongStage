import Link from 'next/link';
import { siteConfig } from '@/components/config';

/**
 * Full width like the header, so its rule runs edge to edge; the text keeps to the page column.
 */
export function SiteFooter() {
  return (
    <footer className="no-print shrink-0 border-t border-border">
      <div className="mx-auto flex h-14 max-w-3xl items-center justify-between gap-4 px-4 text-sm text-muted-foreground">
        <Link href="/" className="flex items-center gap-1.5 font-medium text-foreground hover:underline">
          <img src="/logo-claro.svg" alt={siteConfig.name} className="h-5 w-5 object-contain dark:hidden" />
          <img src="/logo-oscuro.svg" alt={siteConfig.name} className="hidden h-5 w-5 object-contain dark:block" />
          {siteConfig.name}
        </Link>
        <span>© {new Date().getFullYear()} {siteConfig.name}</span>
      </div>
    </footer>
  );
}
