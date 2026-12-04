import { getDb, prepared } from './db.js';

const SQL = {
  list: `
    SELECT f.id, f.name, f.created_at AS createdAt, COUNT(sf.song_id) AS songCount
    FROM folders f
    LEFT JOIN song_folders sf ON sf.folder_id = f.id
    WHERE f.user_id = ?
    GROUP BY f.id
    ORDER BY f.name COLLATE NOCASE
  `,
  insert: 'INSERT OR IGNORE INTO folders (user_id, name, created_at) VALUES (?, ?, ?)',
  findByName: 'SELECT id, name FROM folders WHERE user_id = ? AND name = ? COLLATE NOCASE',
  remove: 'DELETE FROM folders WHERE id = ? AND user_id = ?',
  clearSong: 'DELETE FROM song_folders WHERE song_id = ?',
  linkSong: 'INSERT OR IGNORE INTO song_folders (song_id, folder_id) VALUES (?, ?)',
  songFolderLinks: `
    SELECT sf.song_id AS songId, sf.folder_id AS folderId
    FROM song_folders sf
    JOIN folders f ON f.id = sf.folder_id
    WHERE f.user_id = ?
  `,
  verifySong: 'SELECT id FROM songs WHERE id = ? AND user_id = ?',
  verifyFolder: 'SELECT id FROM folders WHERE id = ? AND user_id = ?',
};

export function listFolders(userId) {
  return prepared(SQL.list).all(userId);
}

export function createFolder(userId, rawName) {
  const name = String(rawName ?? '').trim();
  if (!name) return { error: 'El nombre de la carpeta es obligatorio.' };

  prepared(SQL.insert).run(userId, name, Date.now());
  const folder = prepared(SQL.findByName).get(userId, name);
  return { folder };
}

export function deleteFolder(userId, folderId) {
  prepared(SQL.remove).run(Number(folderId), userId);
}

export function moveSongToFolder(userId, songId, folderId) {
  const song = prepared(SQL.verifySong).get(Number(songId), userId);
  if (!song) return;

  getDb().transaction(() => {
    prepared(SQL.clearSong).run(Number(songId));
    if (folderId) {
      const folder = prepared(SQL.verifyFolder).get(Number(folderId), userId);
      if (folder) prepared(SQL.linkSong).run(Number(songId), Number(folderId));
    }
  })();
}

export function addSongToFolder(userId, songId, folderId) {
  const song = prepared(SQL.verifySong).get(Number(songId), userId);
  const folder = folderId ? prepared(SQL.verifyFolder).get(Number(folderId), userId) : null;
  if (!song || !folder) return;
  prepared(SQL.linkSong).run(Number(songId), Number(folderId));
}

export function groupSongFolders(userId) {
  const grouped = new Map();
  for (const row of prepared(SQL.songFolderLinks).all(userId)) {
    const ids = grouped.get(row.songId) ?? [];
    ids.push(row.folderId);
    grouped.set(row.songId, ids);
  }
  return grouped;
}
