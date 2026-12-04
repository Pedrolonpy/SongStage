import { notFound } from 'next/navigation';
import { GuideEditor } from '@/components/guide-editor';
import { requireUserId } from '@/lib/session';
import { getWorshipGuide, listSongsForGuides } from '@/lib/guides';

export const metadata = { title: 'Editar Guía de Culto' };
export const dynamic = 'force-dynamic';

export default async function EditGuidePage({ params }) {
  const { id } = await params;
  const userId = await requireUserId();
  const guide = getWorshipGuide(userId, id);

  if (!guide) notFound();

  const songs = listSongsForGuides(userId);
  return <GuideEditor initialGuide={guide} songs={songs} />;
}
