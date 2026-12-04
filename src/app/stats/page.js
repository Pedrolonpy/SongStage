import { StatsShell } from '@/components/stats-shell';
import { requireUserId } from '@/lib/session';
import { getStatisticsDataset } from '@/lib/stats';

export const metadata = { title: 'Estadísticas' };
export const dynamic = 'force-dynamic';

export default async function StatsPage() {
  const userId = await requireUserId();
  const dataset = getStatisticsDataset(userId);

  return <StatsShell dataset={dataset} />;
}
