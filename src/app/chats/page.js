import { ChatsShell } from '@/components/chats-shell';
import { requireUserId } from '@/lib/session';
import { getTeamSettings } from '@/lib/team';
import { prepared } from '@/lib/db';

export const metadata = { title: 'Chats' };
export const dynamic = 'force-dynamic';

export default async function ChatsPage() {
  const userId = await requireUserId();
  const team = getTeamSettings(userId);
  const events = prepared(
    'SELECT id, title, event_date AS eventDate FROM events WHERE user_id = ? ORDER BY event_date DESC LIMIT 20',
  ).all(userId);

  return <ChatsShell teamName={team.name} events={events} />;
}
