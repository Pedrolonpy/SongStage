import { DM_Sans, Geist_Mono, Inter, JetBrains_Mono, Roboto } from 'next/font/google';
import { Providers } from '@/components/providers';
import { Header } from '@/components/header';
import { AppShell } from '@/components/app-shell';
import { ServiceWorker } from '@/components/service-worker';
import { RefreshOnReturn } from '@/components/refresh-on-return';
import { siteConfig } from '@/components/config';
import { authDisabled, currentSession } from '@/lib/session';
import { getTeamSettings } from '@/lib/team';
import { getAppLanguage, shouldShowOnboarding } from '@/lib/workspace';
import './globals.css';

const dmSans = DM_Sans({
  variable: '--font-dm-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

const inter = Inter({
  variable: '--font-inter',
  subsets: ['latin'],
});

const roboto = Roboto({
  variable: '--font-roboto',
  weight: ['400', '500', '700'],
  subsets: ['latin'],
});

const jetbrainsMono = JetBrains_Mono({
  variable: '--font-jetbrains-mono',
  subsets: ['latin'],
});

export const metadata = {
  title: { default: siteConfig.title, template: `%s · ${siteConfig.name}` },
  description: siteConfig.description,
  applicationName: siteConfig.name,
  icons: {
    icon: '/logo-claro.svg',
  },
  // Private and login-gated. Cloudflare Access already keeps crawlers out; this is the second
  // lock, for the day the app is reachable without it.
  robots: { index: false, follow: false, nocache: true },
  appleWebApp: { capable: true, title: siteConfig.name, statusBarStyle: 'default' },
  // Sheets are full of bare numbers — frets, capo positions, BPM — and iOS turns runs of them
  // into telephone links.
  formatDetection: { telephone: false, date: false, address: false, email: false },
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
  colorScheme: 'light dark',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#F5F6F8' },
    { media: '(prefers-color-scheme: dark)', color: '#18191C' },
  ],
};

/**
 * Umami's tracker, only when both settings are there (`.env.example`). Read per request rather
 * than at build, so turning it on or off is an `.env` change and a restart. `data-domains` keeps
 * it to the site's own address, so a development copy never counts as a visit.
 */
function VisitCounter() {
  const src = process.env.UMAMI_SCRIPT_URL;
  const id = process.env.UMAMI_WEBSITE_ID;
  if (!src || !id) return null;

  let domain;
  try {
    domain = new URL(siteConfig.url).hostname;
  } catch {
    domain = undefined;
  }

  return <script defer src={src} data-website-id={id} data-domains={domain} />;
}

export default async function RootLayout({ children }) {
  const session = await currentSession();
  const isAuthDisabled = authDisabled();
  const userId = session?.user?.id ?? null;
  const team = userId ? getTeamSettings(userId) : null;
  const initialLanguage = userId ? getAppLanguage(userId) : 'es';
  const needsOnboarding = userId ? shouldShowOnboarding(userId) : false;
  const headerEmail = isAuthDisabled ? null : (session?.user?.email ?? null);

  return (
    <html
      lang={initialLanguage}
      suppressHydrationWarning
      className={`${dmSans.variable} ${geistMono.variable} ${inter.variable} ${roboto.variable} ${jetbrainsMono.variable} w-full antialiased`}
    >
      <body suppressHydrationWarning className="flex min-h-dvh flex-col">
        <Providers initialLanguage={initialLanguage}>
          <RefreshOnReturn />
          {userId ? (
            <AppShell
              teamName={team?.name ?? 'Equipo de Alabanza'}
              email={headerEmail}
              authEnabled={!isAuthDisabled}
              needsOnboarding={needsOnboarding}
            >
              {children}
            </AppShell>
          ) : (
            <>
              <Header email={headerEmail} />
              <main className="flex w-full flex-1 flex-col">{children}</main>
            </>
          )}
          <ServiceWorker />
        </Providers>
        <VisitCounter />
      </body>
    </html>
  );
}
