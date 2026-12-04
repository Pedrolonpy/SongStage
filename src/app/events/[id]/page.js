import { notFound } from 'next/navigation';
import { EventEditor } from '@/components/event-editor';
import { requireUserId } from '@/lib/session';
import {
  ensureDefaultEventTemplates,
  getEventById,
  listEventFolders,
  listSongsWithMonthlyUsage,
} from '@/lib/events';
import { listWorshipGuides } from '@/lib/guides';
import { listTeamMembers } from '@/lib/team';

export const metadata = { title: 'Editar evento' };
export const dynamic = 'force-dynamic';

export default async function EventDetailPage({ params }) {
  const { id } = await params;
  const userId = await requireUserId();
  const event = getEventById(userId, id);
  if (!event) notFound();

  const members = listTeamMembers(userId);
  const templates = ensureDefaultEventTemplates(userId);
  const guides = listWorshipGuides(userId);
  const songs = listSongsWithMonthlyUsage(userId);
  const folders = listEventFolders(userId);

  return (
    <EventEditor
      initialEvent={event}
      members={members}
      templates={templates}
      guides={guides}
      songs={songs}
      folders={folders}
    />
  );
}
