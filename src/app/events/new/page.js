import { EventEditor } from '@/components/event-editor';
import { requireUserId } from '@/lib/session';
import {
  buildDefaultAssignments,
  ensureDefaultEventTemplates,
  listEventFolders,
  listSongsWithMonthlyUsage,
} from '@/lib/events';
import { listWorshipGuides } from '@/lib/guides';
import { listGroupTemplates, listTeamMembers } from '@/lib/team';

export const metadata = { title: 'Nuevo evento' };
export const dynamic = 'force-dynamic';

export default async function NewEventPage() {
  const userId = await requireUserId();
  const members = listTeamMembers(userId);
  const templates = ensureDefaultEventTemplates(userId);
  const groupTemplates = listGroupTemplates(userId);
  const guides = listWorshipGuides(userId);
  const songs = listSongsWithMonthlyUsage(userId);
  const folders = listEventFolders(userId);

  const initialEvent = {
    id: null,
    title: '',
    eventDate: '',
    eventTime: '',
    location: '',
    status: 'draft',
    templateId: '',
    coverImage: null,
    guideId: '',
    notes: '',
    assignments: buildDefaultAssignments(groupTemplates),
    rehearsals: [],
    reminders: [],
    setlist: [],
  };

  return (
    <EventEditor
      initialEvent={initialEvent}
      members={members}
      templates={templates}
      guides={guides}
      songs={songs}
      folders={folders}
    />
  );
}
