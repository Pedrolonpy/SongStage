'use client';

import { ThemeProvider } from 'next-themes';
import { I18nProvider } from '@/components/i18n-provider';

export function Providers({ initialLanguage = 'es', children }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false} disableTransitionOnChange>
      <I18nProvider initialLanguage={initialLanguage}>{children}</I18nProvider>
    </ThemeProvider>
  );
}
