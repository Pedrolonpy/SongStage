import { GuideEditor } from '@/components/guide-editor';
import { requireUserId } from '@/lib/session';
import { defaultNewGuide, listSongsForGuides } from '@/lib/guides';

export const metadata = { title: 'Nueva Guía de Culto' };
export const dynamic = 'force-dynamic';

export default async function NewGuidePage() {
  const userId = await requireUserId();
  const starter = defaultNewGuide(userId);
  const songs = listSongsForGuides(userId);

  return <GuideEditor initialGuide={starter} songs={songs} />;
}
