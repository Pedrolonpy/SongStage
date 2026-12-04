import { SettingsShell } from '@/components/settings-shell';
import { requireUserId } from '@/lib/session';
import {
  getLocalStorageStats,
  getTeamSettings,
  listArtistStats,
  listEventTemplates,
  listGroupTemplates,
  listTagStats,
  listTeamMembers,
} from '@/lib/team';
import { listTeamInvites } from '@/lib/workspace';

export const metadata = { title: 'Ajustes del equipo' };
export const dynamic = 'force-dynamic';

export default async function SettingsPage({ searchParams }) {
  const userId = await requireUserId();
  const params = await searchParams;
  const initialTab = typeof params?.tab === 'string' ? params.tab : 'team';

  return (
    <SettingsShell
      initialTab={initialTab}
      team={getTeamSettings(userId)}
      members={listTeamMembers(userId)}
      groups={listGroupTemplates(userId)}
      eventTemplates={listEventTemplates(userId)}
      tags={listTagStats(userId)}
      artists={listArtistStats(userId)}
      storage={getLocalStorageStats()}
      invites={listTeamInvites(userId)}
    />
  );
}
