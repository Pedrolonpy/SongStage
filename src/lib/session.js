import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { getAuth } from './auth.js';
import { getDb } from './db.js';
import { parseBodyToStructure } from './sheet/blocks.js';

const LOCAL_USER = { id: 'local', name: 'Local', email: 'local@songstage' };
let localUserReady = false;

export const authDisabled = () => process.env.DISABLE_AUTH === 'true' || !process.env.AUTH_SECRET;

const EXAMPLE_SONGS = [
  {
    title: 'Sublime Gracia',
    artist: 'Himno Tradicional',
    songKey: 'G',
    bpm: 72,
    body: `[Estrofa 1]
    G         G7        C      G
Sublime gracia del Señor
     G                 D
Que a un infeliz salvó
    G         G7       C       G
Fui ciego mas hoy miro yo
   Em      D       G
Perdido y Él me halló

[Estrofa 2]
   G          G7        C       G
Su gracia me enseñó a temer
    G               D
Mis dudas ahuyentó
    G       G7       C       G
Oh cuán precioso fue a mi ser
   Em        D     G
Cuando Él me transformó`,
  },
  {
    title: 'A Dios Sea la Gloria',
    artist: 'Himno Tradicional',
    songKey: 'G',
    bpm: 84,
    body: `[Estrofa 1]
  G                 D/F#   Em
A Dios sea la gloria por siempre
    C            D        G
Por todo lo que hizo en mí
     G          D/F#      Em
Con su sangre Él me ha lavado
   C         D         G
Su poder me ha levantado

[Coro 1]
  G         C        G
A Dios sea la gloria
  Em        A7       D
A Dios sea la gloria
  G         C        Em
A Dios sea la gloria
        C     D      G
Por lo que hizo en mí`,
  },
];

function seedExamplesIfEmpty(db, userId) {
  const count = db.prepare('SELECT COUNT(*) AS total FROM songs WHERE user_id = ?').get(userId)?.total ?? 0;
  if (count > 0) return;

  const insert = db.prepare(`
    INSERT INTO songs (
      user_id, title, artist, body, song_key, bpm, sections_json, arrangement_json
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  for (const sample of EXAMPLE_SONGS) {
    const { sections, arrangement } = parseBodyToStructure(sample.body);
    insert.run(
      userId,
      sample.title,
      sample.artist,
      sample.body,
      sample.songKey,
      sample.bpm,
      JSON.stringify(sections),
      JSON.stringify(arrangement),
    );
  }
}

function ensureLocalSession() {
  if (!localUserReady) {
    const db = getDb();
    const now = new Date().toISOString();
    db.prepare(
      'INSERT OR IGNORE INTO "user" ("id", "name", "email", "emailVerified", "createdAt", "updatedAt") VALUES (?, ?, ?, 1, ?, ?)',
    ).run(LOCAL_USER.id, LOCAL_USER.name, LOCAL_USER.email, now, now);
    seedExamplesIfEmpty(db, LOCAL_USER.id);
    localUserReady = true;
  }
  return { user: LOCAL_USER };
}

export async function currentSession() {
  // Read the request before touching auth: `headers()` aborts the render during `next build`,
  // so this ordering is what keeps the build from opening (and creating) the database.
  const requestHeaders = await headers();
  if (authDisabled()) return ensureLocalSession();
  return getAuth().api.getSession({ headers: requestHeaders });
}

export async function sessionFor(request) {
  if (authDisabled()) return ensureLocalSession();
  return getAuth().api.getSession({ headers: request.headers });
}

/** Null when nobody is signed in, for callers that answer rather than redirect. */
export async function currentUserId() {
  const session = await currentSession();
  return session?.user?.id ?? null;
}

export async function requireUserId() {
  const id = await currentUserId();
  if (!id) redirect('/');
  return id;
}
