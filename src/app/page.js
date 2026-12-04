import { SongList } from '@/components/song-list';
import { InstallHint } from '@/components/install-hint';
import { Landing } from '@/components/landing';
import { currentUserId } from '@/lib/session';
import { listSongs } from '@/lib/songs';
import { listFolders } from '@/lib/folders';

export const dynamic = 'force-dynamic';

export default async function HomePage({ searchParams }) {
  const userId = await currentUserId();
  if (!userId) return <Landing linkFailed={Boolean((await searchParams).error)} />;

  const songs = listSongs(userId);
  const folders = listFolders(userId);

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <InstallHint />
      <SongList songs={songs} folders={folders} />
    </div>
  );
}
