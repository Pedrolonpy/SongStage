import { WifiOff } from 'lucide-react';
import { RetryButton } from './retry-button';
import { Page } from '@/components/page';
import { siteConfig } from '@/components/config';

export const metadata = { title: 'Sin conexión' };

export default function OfflinePage() {
  return (
    <Page className="mx-auto max-w-sm space-y-4 py-16 text-center">
      <WifiOff className="mx-auto size-8 text-muted-foreground" />
      <h1 className="text-2xl font-semibold tracking-tight">Sin conexión</h1>
      <p className="text-sm text-muted-foreground">
        Tus canciones viven en el servidor, así que {siteConfig.name} necesita conexión para abrirlas. Todo lo que
        guardaste sigue intacto.
      </p>
      <RetryButton />
    </Page>
  );
}
