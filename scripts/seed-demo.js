/**
 * Optional manual demo seed (`npm run seed:demo`).
 * Inserts 2 public-domain classic hymns for testing SongStage without personal data.
 */
import { getDb, prepared } from '../src/lib/db.js';

const LOCAL_USER_ID = 'local';

const DEMO_SONGS = [
  {
    title: 'Sublime Gracia',
    artist: 'Dominio Público',
    songKey: 'G',
    bpm: 72,
    body: `[Estrofa 1]
G              C       G
Sublime gracia del Señor
                D
Que a un pecador salvó
G              C       G
Fui ciego mas hoy veo yo
   Em     D     G
Perdido y Él me halló

[Estrofa 2]
G                C       G
Su gracia me enseñó a temer
                D
Mis dudas ahuyentó
G                C       G
Oh cuán precioso fue a mi ser
   Em    D      G
Cuando Él me transformó`,
  },
  {
    title: 'Santo, Santo, Santo',
    artist: 'Dominio Público',
    songKey: 'D',
    bpm: 84,
    body: `[Estrofa 1]
D        Bm     A       D
Santo, Santo, Santo, Señor Omnipotente
G          D         A
Siempre el labio mío loores te dará
D        Bm     A       D
Santo, Santo, Santo, te adoro reverente
Bm       F#m   G  D  A  D
Dios en tres personas, bendita Trinidad`,
  },
];

// Ensure schema is migrated
getDb();

const now = Date.now();
const findExisting = prepared('SELECT id FROM songs WHERE user_id = ? AND LOWER(title) = LOWER(?)');
const insertSong = prepared(
  `INSERT INTO songs (user_id, title, artist, body, song_key, bpm, created_at, updated_at)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
);

let inserted = 0;
for (const song of DEMO_SONGS) {
  const exists = findExisting.get(LOCAL_USER_ID, song.title);
  if (exists) continue;
  insertSong.run(LOCAL_USER_ID, song.title, song.artist, song.body, song.songKey, song.bpm, now, now);
  inserted += 1;
}

console.log(`SongStage demo seed complete: ${inserted} public-domain songs added.`);
