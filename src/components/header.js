import Link from 'next/link';
import { ModeToggle } from '@/components/mode-toggle';
import { AccountMenu } from '@/components/account-menu';
import { MainNav } from '@/components/main-nav';
import { siteConfig } from '@/components/config';
import { HidingHeader } from '@/components/hiding-header';

export function Header({ email = null }) {
  return (
    <HidingHeader className="no-print hide-in-stage border-b border-border bg-background">
      <div className="mx-auto flex h-14 max-w-[1440px] items-center gap-1 px-4 sm:px-6">
        <Link href="/" className="flex h-11 shrink-0 items-center gap-2 rounded-xl px-1 text-[17px] font-semibold tracking-tight">
          <img src="/logo-claro.svg" alt={siteConfig.name} className="h-7 w-7 object-contain dark:hidden" />
          <img src="/logo-oscuro.svg" alt={siteConfig.name} className="hidden h-7 w-7 object-contain dark:block" />
          {siteConfig.name}
        </Link>
        <MainNav />
        <div className="ml-auto flex items-center gap-0.5">
          <ModeToggle />
          <AccountMenu email={email} />
        </div>
      </div>
    </HidingHeader>
  );
}
