import { prepared } from '@/lib/db';

/**
 * Fetches the complete statistics dataset for a user from SQLite:
 * - Events & event assignments
 * - Worship guides & guide song items
 * - Combined song plays (from both worship_guides and events/event_setlist)
 * - Full song catalog (to compute "Sin cantar en este período")
 * - Team members & their assignment history
 * - Latest registered service/culto with its songs
 */
export function getStatisticsDataset(userId) {
  const songs = prepared(
    `SELECT id, title, artist, song_key AS songKey
     FROM songs
     WHERE user_id = ?
     ORDER BY LOWER(title) ASC`,
  ).all(userId);

  const events = prepared(
    `SELECT e.id,
            e.title,
            e.event_date AS eventDate,
            e.event_time AS eventTime,
            e.location,
            e.status,
            e.guide_id AS guideId,
            (SELECT COUNT(*) FROM event_setlist es WHERE es.event_id = e.id AND es.song_id IS NOT NULL) AS songCount,
            (SELECT COUNT(DISTINCT ea.member_id) FROM event_assignments ea WHERE ea.event_id = e.id AND ea.member_id IS NOT NULL AND ea.response_status = 'confirmed') AS confirmedCount
     FROM events e
     WHERE e.user_id = ?
       AND e.status IN ('published', 'scheduled')
     ORDER BY e.event_date DESC, e.id DESC`,
  ).all(userId);

  const guides = prepared(
    `SELECT g.id,
            g.title,
            g.church_name AS churchName,
            g.service_date AS serviceDate,
            (SELECT COUNT(*) FROM worship_guide_items i WHERE i.guide_id = g.id AND i.type = 'song' AND i.song_id IS NOT NULL) AS songCount
     FROM worship_guides g
     WHERE g.user_id = ?
     ORDER BY g.service_date DESC, g.id DESC`,
  ).all(userId);

  const guideSongPlays = prepared(
    `SELECT i.song_id AS songId,
            s.title AS songTitle,
            s.artist AS songArtist,
            COALESCE(NULLIF(i.song_key, ''), s.song_key, '') AS songKey,
            g.service_date AS date,
            g.id AS sourceId,
            g.title AS sourceTitle,
            'guide' AS source
     FROM worship_guide_items i
     INNER JOIN worship_guides g ON g.id = i.guide_id
     INNER JOIN songs s ON s.id = i.song_id
     WHERE g.user_id = ?
       AND i.type = 'song'
       AND i.song_id IS NOT NULL
     ORDER BY g.service_date DESC, i.position ASC`,
  ).all(userId);

  const eventSongPlays = prepared(
    `SELECT es.song_id AS songId,
            s.title AS songTitle,
            s.artist AS songArtist,
            COALESCE(NULLIF(es.song_key, ''), s.song_key, '') AS songKey,
            e.event_date AS date,
            e.id AS sourceId,
            e.title AS sourceTitle,
            'event' AS source
     FROM event_setlist es
     INNER JOIN events e ON e.id = es.event_id
     INNER JOIN songs s ON s.id = es.song_id
     WHERE e.user_id = ?
       AND es.song_id IS NOT NULL
       AND e.status IN ('published', 'scheduled')
       AND e.guide_id IS NULL
     ORDER BY e.event_date DESC, es.sort_order ASC`,
  ).all(userId);

  const songPlays = [...guideSongPlays, ...eventSongPlays].sort((a, b) =>
    String(b.date || '').localeCompare(String(a.date || '')),
  );

  const members = prepared(
    `SELECT id, name, email, role, created_at AS createdAt
     FROM team_members
     WHERE user_id = ?
     ORDER BY LOWER(name) ASC`,
  ).all(userId);

  const assignments = prepared(
    `SELECT ea.member_id AS memberId,
            ea.event_id AS eventId,
            ea.group_name AS groupName,
            ea.position_name AS positionName,
            COALESCE(ea.response_status, 'confirmed') AS responseStatus,
            e.title AS eventTitle,
            e.event_date AS eventDate
     FROM event_assignments ea
     INNER JOIN events e ON e.id = ea.event_id
     WHERE e.user_id = ?
       AND e.status IN ('published', 'scheduled')
       AND ea.member_id IS NOT NULL
     ORDER BY e.event_date DESC`,
  ).all(userId);

  // Determine the latest registered service (prioritize worship guides with songs, fallback to events with songs)
  const guidesWithSongs = guides.filter((g) => g.songCount > 0);
  const eventsWithSongs = events.filter((e) => e.songCount > 0);

  let lastService = null;
  const latestGuide = guidesWithSongs[0] ?? null;
  const latestEvent = eventsWithSongs[0] ?? null;

  if (latestGuide && (!latestEvent || latestGuide.serviceDate >= latestEvent.eventDate)) {
    const items = guideSongPlays.filter((p) => p.sourceId === latestGuide.id);
    lastService = {
      source: 'guide',
      id: latestGuide.id,
      title: latestGuide.title,
      date: latestGuide.serviceDate,
      href: `/guides/${latestGuide.id}`,
      songs: items.map((p) => ({
        songId: p.songId,
        title: p.songTitle,
        artist: p.songArtist,
        songKey: p.songKey,
      })),
    };
  } else if (latestEvent) {
    const items = eventSongPlays.filter((p) => p.sourceId === latestEvent.id);
    lastService = {
      source: 'event',
      id: latestEvent.id,
      title: latestEvent.title,
      date: latestEvent.eventDate,
      href: `/events/${latestEvent.id}`,
      songs: items.map((p) => ({
        songId: p.songId,
        title: p.songTitle,
        artist: p.songArtist,
        songKey: p.songKey,
      })),
    };
  }

  return {
    songs,
    events,
    guides,
    songPlays,
    members,
    assignments,
    lastService,
  };
}
