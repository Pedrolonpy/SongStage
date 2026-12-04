import { GuidesList } from '@/components/guides-list';
import { requireUserId } from '@/lib/session';
import { listGuideSongHistory, listSongsForGuides, listWorshipGuides } from '@/lib/guides';

export const metadata = { title: 'Guía de Dirección de Culto' };
export const dynamic = 'force-dynamic';

export default async function GuidesPage() {
  const userId = await requireUserId();
  const guides = listWorshipGuides(userId);
  const songs = listSongsForGuides(userId);
  const songHistory = listGuideSongHistory(userId);

  return <GuidesList guides={guides} songs={songs} songHistory={songHistory} />;
}
