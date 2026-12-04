import { EventsList } from '@/components/events-list';
import { requireUserId } from '@/lib/session';
import { ensureDefaultEventTemplates, listEvents } from '@/lib/events';

export const metadata = { title: 'Eventos' };
export const dynamic = 'force-dynamic';

export default async function EventsPage() {
  const userId = await requireUserId();
  const templates = ensureDefaultEventTemplates(userId);
  const events = listEvents(userId);

  return <EventsList initialEvents={events} templates={templates} />;
}
