import { getDb, prepared } from './db.js';
import { getTeamSettings } from './team.js';

const GUIDE_COLS = `
  id, user_id AS userId, title, church_name AS churchName, service_date AS serviceDate,
  include_chords AS includeChords, watermark_enabled AS watermarkEnabled,
  watermark_logo AS watermarkLogo, orientation, watermark_size AS watermarkSize,
  footer_logo AS footerLogo, footer_logo_size AS footerLogoSize,
  created_at AS createdAt, updated_at AS updatedAt
`;

const ITEM_COLS = `
  id, guide_id AS guideId, position, type, moment_label AS momentLabel,
  responsible, detail, notes, verse_text AS verseText, verse_ref AS verseRef,
  reflection_text AS reflectionText, prayer_items AS prayerItems,
  announcement_items AS announcementItems, song_id AS songId,
  song_key AS songKey, lyrics_override AS lyricsOverride
`;

const SQL = {
  listGuides: `
    SELECT ${GUIDE_COLS},
      (SELECT COUNT(*) FROM worship_guide_items i WHERE i.guide_id = worship_guides.id AND i.type = 'song') AS songCount,
      (SELECT COUNT(*) FROM worship_guide_items i WHERE i.guide_id = worship_guides.id) AS itemCount
    FROM worship_guides
    WHERE user_id = ?
    ORDER BY service_date DESC, id DESC
  `,
  byId: `SELECT ${GUIDE_COLS} FROM worship_guides WHERE id = ? AND user_id = ?`,
  itemsByGuide: `SELECT ${ITEM_COLS} FROM worship_guide_items WHERE guide_id = ? ORDER BY position ASC, id ASC`,
  insertGuide: `
    INSERT INTO worship_guides (
      user_id, title, church_name, service_date, include_chords,
      watermark_enabled, watermark_logo, orientation, watermark_size,
      footer_logo, footer_logo_size, created_at, updated_at
    ) VALUES (
      @userId, @title, @churchName, @serviceDate, @includeChords,
      @watermarkEnabled, @watermarkLogo, @orientation, @watermarkSize,
      @footerLogo, @footerLogoSize, @createdAt, @updatedAt
    )
  `,
  updateGuide: `
    UPDATE worship_guides SET
      title = @title,
      church_name = @churchName,
      service_date = @serviceDate,
      include_chords = @includeChords,
      watermark_enabled = @watermarkEnabled,
      watermark_logo = @watermarkLogo,
      orientation = @orientation,
      watermark_size = @watermarkSize,
      footer_logo = @footerLogo,
      footer_logo_size = @footerLogoSize,
      updated_at = @updatedAt
    WHERE id = @id AND user_id = @userId
  `,
  deleteGuide: 'DELETE FROM worship_guides WHERE id = ? AND user_id = ?',
  clearItems: 'DELETE FROM worship_guide_items WHERE guide_id = ?',
  insertItem: `
    INSERT INTO worship_guide_items (
      guide_id, position, type, moment_label, responsible, detail, notes,
      verse_text, verse_ref, reflection_text, prayer_items, announcement_items,
      song_id, song_key, lyrics_override
    ) VALUES (
      @guideId, @position, @type, @momentLabel, @responsible, @detail, @notes,
      @verseText, @verseRef, @reflectionText, @prayerItems, @announcementItems,
      @songId, @songKey, @lyricsOverride
    )
  `,
  songListFull: `
    SELECT id, title, artist, body, song_key AS songKey, bpm,
      sections_json AS sectionsJson, arrangement_json AS arrangementJson
    FROM songs
    WHERE user_id = ?
    ORDER BY title COLLATE NOCASE
  `,
  songHistory: `
    SELECT
      g.id AS guideId,
      g.service_date AS serviceDate,
      g.title AS guideTitle,
      i.id AS itemId,
      i.position,
      i.song_id AS songId,
      i.song_key AS guideSongKey,
      COALESCE(s.title, i.detail, 'Canción sin título') AS songTitle,
      COALESCE(s.artist, '') AS songArtist,
      COALESCE(s.song_key, '') AS originalKey
    FROM worship_guide_items i
    JOIN worship_guides g ON g.id = i.guide_id
    LEFT JOIN songs s ON s.id = i.song_id
    WHERE g.user_id = ? AND i.type = 'song'
    ORDER BY g.service_date DESC, g.id DESC, i.position ASC
  `,
};

function parseStringList(raw) {
  if (Array.isArray(raw)) return raw.map((x) => String(x ?? '').trim()).filter(Boolean);
  if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed.map((x) => String(x ?? '').trim()).filter(Boolean);
    } catch {
      return raw.split('\n').map((s) => s.trim()).filter(Boolean);
    }
  }
  return [];
}

function hydrateItem(row) {
  return {
    id: row.id,
    guideId: row.guideId,
    position: row.position,
    type: row.type,
    momentLabel: row.momentLabel ?? '',
    responsible: row.responsible ?? '',
    detail: row.detail ?? '',
    notes: row.notes ?? '',
    verseText: row.verseText ?? '',
    verseRef: row.verseRef ?? '',
    reflectionText: row.reflectionText ?? '',
    prayerItems: parseStringList(row.prayerItems),
    announcementItems: parseStringList(row.announcementItems),
    songId: row.songId ?? null,
    songKey: row.songKey ?? '',
    lyricsOverride: row.lyricsOverride ?? '',
  };
}

function hydrateGuide(row) {
  if (!row) return null;
  return {
    id: row.id,
    userId: row.userId,
    title: row.title || 'GUÍA DE DIRECCIÓN DE CULTO',
    churchName: row.churchName || 'Iglesia Cristiana Evangélica',
    serviceDate: row.serviceDate,
    includeChords: Boolean(row.includeChords),
    watermarkEnabled: Boolean(row.watermarkEnabled),
    watermarkLogo: row.watermarkLogo ?? null,
    orientation: row.orientation === 'landscape' ? 'landscape' : 'portrait',
    watermarkSize: Number.isFinite(Number(row.watermarkSize)) ? Number(row.watermarkSize) : 75,
    footerLogo: row.footerLogo ?? null,
    footerLogoSize: Number.isFinite(Number(row.footerLogoSize)) ? Number(row.footerLogoSize) : 100,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    songCount: row.songCount ?? 0,
    itemCount: row.itemCount ?? 0,
  };
}

export function listWorshipGuides(userId) {
  return prepared(SQL.listGuides).all(userId).map(hydrateGuide);
}

export function listGuideSongHistory(userId) {
  return prepared(SQL.songHistory).all(userId);
}

export function getWorshipGuide(userId, id) {
  const row = prepared(SQL.byId).get(Number(id), userId);
  if (!row) return null;
  const items = prepared(SQL.itemsByGuide).all(row.id).map(hydrateItem);
  return { ...hydrateGuide(row), items };
}

export function listSongsForGuides(userId) {
  return prepared(SQL.songListFull).all(userId);
}

export function defaultNewGuide(userId) {
  const team = getTeamSettings(userId);
  const today = new Date();
  const isoDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  return {
    id: null,
    title: 'GUÍA DE DIRECCIÓN DE CULTO',
    churchName: team?.name || 'Iglesia Cristiana Evangélica',
    serviceDate: isoDate,
    includeChords: false,
    watermarkEnabled: true,
    watermarkLogo: null,
    orientation: 'portrait',
    watermarkSize: 75,
    footerLogo: null,
    footerLogoSize: 100,
    items: [
      {
        id: 'starter-table',
        type: 'order_table',
        momentLabel: 'Orden del Culto',
        responsible: '',
        detail: '',
        notes: '',
        verseText: '',
        verseRef: '',
        reflectionText: '',
        prayerItems: [],
        announcementItems: [],
        songId: null,
        songKey: '',
        lyricsOverride: '',
      },
      {
        id: 'starter-opening',
        type: 'opening',
        momentLabel: 'Apertura, Bienvenida y Oración',
        responsible: '',
        detail: '',
        notes: '',
        verseText: '',
        verseRef: '',
        reflectionText: '',
        prayerItems: [],
        announcementItems: [],
        songId: null,
        songKey: '',
        lyricsOverride: '',
      },
    ],
  };
}

function writeItems(guideId, items = []) {
  prepared(SQL.clearItems).run(guideId);
  const stmt = prepared(SQL.insertItem);
  items.forEach((item, index) => {
    stmt.run({
      guideId,
      position: index,
      type: String(item.type || 'moment'),
      momentLabel: String(item.momentLabel ?? '').trim() || null,
      responsible: String(item.responsible ?? '').trim() || null,
      detail: String(item.detail ?? '').trim() || null,
      notes: String(item.notes ?? '').trim() || null,
      verseText: String(item.verseText ?? '').trim() || null,
      verseRef: String(item.verseRef ?? '').trim() || null,
      reflectionText: String(item.reflectionText ?? '').trim() || null,
      prayerItems: JSON.stringify(parseStringList(item.prayerItems)),
      announcementItems: JSON.stringify(parseStringList(item.announcementItems)),
      songId: item.songId ? Number(item.songId) : null,
      songKey: String(item.songKey ?? '').trim() || null,
      lyricsOverride: String(item.lyricsOverride ?? '').trim() || null,
    });
  });
}

export function saveWorshipGuide(userId, input) {
  const now = Date.now();
  const title = String(input.title ?? '').trim() || 'GUÍA DE DIRECCIÓN DE CULTO';
  const churchName = String(input.churchName ?? '').trim() || 'Iglesia Cristiana Evangélica';
  const serviceDate = /^\d{4}-\d{2}-\d{2}$/.test(String(input.serviceDate ?? ''))
    ? String(input.serviceDate)
    : new Date().toISOString().slice(0, 10);
  const includeChords = input.includeChords ? 1 : 0;
  const watermarkEnabled = input.watermarkEnabled ? 1 : 0;
  const watermarkLogo = input.watermarkLogo ? String(input.watermarkLogo) : null;
  const orientation = input.orientation === 'landscape' ? 'landscape' : 'portrait';
  const watermarkSize = Math.min(120, Math.max(30, Number.parseInt(input.watermarkSize, 10) || 75));
  const footerLogo = input.footerLogo ? String(input.footerLogo) : null;
  const footerLogoSize = Math.min(150, Math.max(50, Number.parseInt(input.footerLogoSize, 10) || 100));
  const items = Array.isArray(input.items) ? input.items : [];

  return getDb().transaction(() => {
    if (input.id) {
      const existing = prepared(SQL.byId).get(Number(input.id), userId);
      if (!existing) throw new Error('Guía no encontrada.');
      prepared(SQL.updateGuide).run({
        id: Number(input.id),
        userId,
        title,
        churchName,
        serviceDate,
        includeChords,
        watermarkEnabled,
        watermarkLogo,
        orientation,
        watermarkSize,
        footerLogo,
        footerLogoSize,
        updatedAt: now,
      });
      writeItems(Number(input.id), items);
      return Number(input.id);
    }

    const { lastInsertRowid } = prepared(SQL.insertGuide).run({
      userId,
      title,
      churchName,
      serviceDate,
      includeChords,
      watermarkEnabled,
      watermarkLogo,
      orientation,
      watermarkSize,
      footerLogo,
      footerLogoSize,
      createdAt: now,
      updatedAt: now,
    });
    const newId = Number(lastInsertRowid);
    writeItems(newId, items);
    return newId;
  })();
}

export function duplicateWorshipGuide(userId, sourceId, newDate) {
  const source = getWorshipGuide(userId, sourceId);
  if (!source) return null;
  const targetDate = /^\d{4}-\d{2}-\d{2}$/.test(String(newDate ?? ''))
    ? String(newDate)
    : new Date().toISOString().slice(0, 10);

  return saveWorshipGuide(userId, {
    title: source.title,
    churchName: source.churchName,
    serviceDate: targetDate,
    includeChords: source.includeChords,
    watermarkEnabled: source.watermarkEnabled,
    watermarkLogo: source.watermarkLogo,
    orientation: source.orientation,
    watermarkSize: source.watermarkSize,
    footerLogo: source.footerLogo,
    footerLogoSize: source.footerLogoSize,
    items: source.items,
  });
}

export function deleteWorshipGuide(userId, id) {
  prepared(SQL.deleteGuide).run(Number(id), userId);
}
