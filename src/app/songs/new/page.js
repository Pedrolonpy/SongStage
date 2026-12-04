import { SongEditor } from '@/components/song-editor';
import { requireUserId } from '@/lib/session';
import { listTags } from '@/lib/songs';
import { listArtistStats } from '@/lib/team';
import { chordShapeLibrary } from '@/lib/chord-shapes';

export const metadata = { title: 'Nueva canción' };

export const dynamic = 'force-dynamic';

export default async function NewSongPage() {
  const userId = await requireUserId();
  const allArtists = listArtistStats(userId).map((a) => a.name);

  return (
    <SongEditor
      initial={{ title: '', artist: '', body: '', tags: [] }}
      allTags={listTags(userId)}
      allArtists={allArtists}
      shapes={chordShapeLibrary(userId)}
    />
  );
}
