import { getDb, prepared } from './db.js';
import { defaultNewGuide, saveWorshipGuide } from './guides.js';

export const DEFAULT_ROLE_GROUPS = [
  {
    groupName: 'Dirección de Culto y Alabanzas',
    positions: ['Dirección de Culto'],
  },
  {
    groupName: 'Multimedia',
    positions: ['Mezcla en vivo', 'Letras'],
  },
  {
    groupName: 'Banda',
    positions: ['Guitarra acústica', 'Bajo', 'Cajón'],
  },
  {
    groupName: 'Voces',
    positions: ['Voz Masculina', 'Voz Femenina'],
  },
];

export function buildDefaultAssignments(groupTemplates = []) {
  const source =
    groupTemplates.length > 0
      ? groupTemplates
          .filter((g) => Array.isArray(g.positions) && g.positions.length > 0)
          .map((g) => ({
            groupName: g.name,
            positions: g.positions.map((p) => p.name),
          }))
      : DEFAULT_ROLE_GROUPS;

  const groups = source.length > 0 ? source : DEFAULT_ROLE_GROUPS;
  const rows = [];
  let sortOrder = 0;
  for (const g of groups) {
    for (const pos of g.positions) {
      rows.push({
        id: `new-${sortOrder}`,
        groupName: g.groupName,
        positionName: pos,
        memberId: null,
        responseStatus: 'confirmed',
        sortOrder,
      });
      sortOrder += 1;
    }
  }
  return rows;
}

export function ensureDefaultEventTemplates(userId) {
  const existing = prepared(
    `SELECT id, name FROM event_templates WHERE user_id = ? ORDER BY name COLLATE NOCASE`,
  ).all(userId);
  if (existing.length > 0) return existing;

  const now = Date.now();
  const defaults = ['Culto Dominical', 'Culto de Oración', 'Ensayo General'];
  const stmt = prepared(
    `INSERT INTO event_templates (user_id, name, config_json, created_at) VALUES (?, ?, '{}', ?)`,
  );
  for (const name of defaults) {
    stmt.run(userId, name, now);
  }
  return prepared(
    `SELECT id, name FROM event_templates WHERE user_id = ? ORDER BY name COLLATE NOCASE`,
  ).all(userId);
}

export function listEventFolders(userId) {
  return prepared(
    `SELECT f.id,
            f.name,
            COUNT(sf.song_id) AS songCount
     FROM folders f
     LEFT JOIN song_folders sf ON sf.folder_id = f.id
     WHERE f.user_id = ?
     GROUP BY f.id
     ORDER BY f.name COLLATE NOCASE`,
  ).all(userId);
}

export function listSongsWithMonthlyUsage(userId) {
  const now = new Date();
  const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const prefix = `${ym}%`;

  const songs = prepared(
    `SELECT id, title, artist, song_key AS songKey, bpm, favourite, body
     FROM songs
     WHERE user_id = ?
     ORDER BY LOWER(title) ASC`,
  ).all(userId);

  const folderLinks = prepared(
    `SELECT sf.song_id AS songId, f.id AS folderId, f.name AS folderName
     FROM song_folders sf
     INNER JOIN folders f ON f.id = sf.folder_id
     WHERE f.user_id = ?`,
  ).all(userId);

  const foldersBySong = new Map();
  for (const link of folderLinks) {
    const arr = foldersBySong.get(link.songId) ?? [];
    arr.push({ id: link.folderId, name: link.folderName });
    foldersBySong.set(link.songId, arr);
  }

  const guideCounts = prepared(
    `SELECT i.song_id AS songId, COUNT(*) AS cnt
     FROM worship_guide_items i
     INNER JOIN worship_guides g ON g.id = i.guide_id
     WHERE g.user_id = ? AND i.type = 'song' AND i.song_id IS NOT NULL AND g.service_date LIKE ?
     GROUP BY i.song_id`,
  ).all(userId, prefix);

  const eventCounts = prepared(
    `SELECT es.song_id AS songId, COUNT(*) AS cnt
     FROM event_setlist es
     INNER JOIN events e ON e.id = es.event_id
     WHERE e.user_id = ? AND es.song_id IS NOT NULL AND e.status IN ('published', 'scheduled')
       AND e.guide_id IS NULL AND e.event_date LIKE ?
     GROUP BY es.song_id`,
  ).all(userId, prefix);

  const bySong = new Map();
  for (const r of guideCounts) bySong.set(r.songId, (bySong.get(r.songId) || 0) + Number(r.cnt));
  for (const r of eventCounts) bySong.set(r.songId, (bySong.get(r.songId) || 0) + Number(r.cnt));

  return songs.map((s) => {
    const linked = foldersBySong.get(s.id) ?? [];
    // Compact plain lyric text for fast client-side title/lyric search
    const bodyText = String(s.body || '')
      .replace(/\[[^\]]*\]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 600);
    return {
      id: s.id,
      title: s.title,
      artist: s.artist || '',
      songKey: s.songKey || '',
      bpm: s.bpm ? Number(s.bpm) : null,
      favourite: Boolean(s.favourite),
      bodyText,
      folderIds: linked.map((f) => f.id),
      folderNames: linked.map((f) => f.name),
      sungThisMonthCount: bySong.get(s.id) || 0,
    };
  });
}

export function listEvents(userId) {
  return prepared(
    `SELECT e.id,
            e.title,
            e.event_date AS eventDate,
            e.event_time AS eventTime,
            e.location,
            e.status,
            e.template_id AS templateId,
            t.name AS templateName,
            e.cover_image AS coverImage,
            e.guide_id AS guideId,
            g.title AS guideTitle,
            e.notes,
            e.created_at AS createdAt,
            e.updated_at AS updatedAt,
            (SELECT COUNT(*) FROM event_assignments ea WHERE ea.event_id = e.id) AS totalPositions,
            (SELECT COUNT(*) FROM event_assignments ea WHERE ea.event_id = e.id AND ea.member_id IS NOT NULL) AS filledPositions,
            (SELECT COUNT(*) FROM event_assignments ea WHERE ea.event_id = e.id AND ea.member_id IS NOT NULL AND ea.response_status = 'confirmed') AS confirmedCount,
            (SELECT COUNT(*) FROM event_setlist es WHERE es.event_id = e.id AND es.song_id IS NOT NULL) AS songCount
     FROM events e
     LEFT JOIN event_templates t ON t.id = e.template_id
     LEFT JOIN worship_guides g ON g.id = e.guide_id
     WHERE e.user_id = ?
     ORDER BY e.event_date DESC, e.event_time DESC, e.id DESC`,
  ).all(userId);
}

export function getEventById(userId, eventId) {
  const row = prepared(
    `SELECT e.id,
            e.title,
            e.event_date AS eventDate,
            e.event_time AS eventTime,
            e.location,
            e.status,
            e.template_id AS templateId,
            e.cover_image AS coverImage,
            e.guide_id AS guideId,
            e.notes,
            e.created_at AS createdAt,
            e.updated_at AS updatedAt
     FROM events e
     WHERE e.id = ? AND e.user_id = ?`,
  ).get(Number(eventId), userId);

  if (!row) return null;

  const assignments = prepared(
    `SELECT id,
            group_name AS groupName,
            position_name AS positionName,
            member_id AS memberId,
            COALESCE(response_status, 'confirmed') AS responseStatus,
            sort_order AS sortOrder
     FROM event_assignments
     WHERE event_id = ?
     ORDER BY sort_order ASC, id ASC`,
  ).all(row.id);

  const rehearsals = prepared(
    `SELECT id,
            COALESCE(NULLIF(name, ''), 'Ensayo') AS name,
            rehearsal_date AS rehearsalDate,
            rehearsal_time AS rehearsalTime,
            location,
            notes,
            sort_order AS sortOrder
     FROM event_rehearsals
     WHERE event_id = ?
     ORDER BY sort_order ASC, id ASC`,
  ).all(row.id);

  const reminders = prepared(
    `SELECT id,
            COALESCE(title, '') AS title,
            timing_label AS timingLabel,
            COALESCE(NULLIF(reminder_time, ''), '08:00') AS reminderTime,
            message,
            COALESCE(save_as_template, 0) AS saveAsTemplate,
            sort_order AS sortOrder
     FROM event_reminders
     WHERE event_id = ?
     ORDER BY sort_order ASC, id ASC`,
  ).all(row.id);

  const setlist = prepared(
    `SELECT es.id,
            COALESCE(es.item_type, 'song') AS itemType,
            es.song_id AS songId,
            s.title AS songTitle,
            s.artist AS songArtist,
            COALESCE(NULLIF(es.song_key, ''), s.song_key, '') AS songKey,
            s.bpm AS songBpm,
            COALESCE(es.moment_title, '') AS momentTitle,
            COALESCE(es.notes, '') AS notes,
            es.sort_order AS sortOrder
     FROM event_setlist es
     LEFT JOIN songs s ON s.id = es.song_id
     WHERE es.event_id = ?
     ORDER BY es.sort_order ASC, es.id ASC`,
  ).all(row.id);

  return {
    ...row,
    assignments,
    rehearsals,
    reminders: reminders.map((r) => ({ ...r, saveAsTemplate: Boolean(r.saveAsTemplate) })),
    setlist,
  };
}

function normalizeStatus(status) {
  if (status === 'published' || status === 'scheduled') return 'published';
  return 'draft';
}

function normalizeResponseStatus(status) {
  if (status === 'pending' || status === 'declined') return status;
  return 'confirmed';
}

export function saveEvent(userId, payload) {
  const db = getDb();
  const now = Date.now();
  const id = payload.id ? Number(payload.id) : null;
  const title = String(payload.title || '').trim() || 'Evento sin título';
  const eventDate = String(payload.eventDate || '').trim();
  const eventTime = String(payload.eventTime || '').trim();
  const location = String(payload.location || '').trim();
  const status = normalizeStatus(payload.status);
  const templateId = payload.templateId ? Number(payload.templateId) : null;
  const coverImage = payload.coverImage || null;
  const guideId = payload.guideId ? Number(payload.guideId) : null;
  const notes = String(payload.notes || '').trim() || null;

  const assignments = Array.isArray(payload.assignments) ? payload.assignments : [];
  const rehearsals = Array.isArray(payload.rehearsals) ? payload.rehearsals : [];
  const reminders = Array.isArray(payload.reminders) ? payload.reminders : [];
  const setlist = Array.isArray(payload.setlist) ? payload.setlist : null;

  const tx = db.transaction(() => {
    let targetId = id;
    if (targetId) {
      const existing = prepared('SELECT id FROM events WHERE id = ? AND user_id = ?').get(targetId, userId);
      if (!existing) throw new Error('Evento no encontrado');
      prepared(
        `UPDATE events
         SET title = ?, event_date = ?, event_time = ?, location = ?, status = ?,
             template_id = ?, cover_image = ?, guide_id = ?, notes = ?, updated_at = ?
         WHERE id = ? AND user_id = ?`,
      ).run(title, eventDate, eventTime, location, status, templateId, coverImage, guideId, notes, now, targetId, userId);
    } else {
      const res = prepared(
        `INSERT INTO events
           (user_id, title, event_date, event_time, location, status, template_id, cover_image, guide_id, notes, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(userId, title, eventDate, eventTime, location, status, templateId, coverImage, guideId, notes, now, now);
      targetId = Number(res.lastInsertRowid);
    }

    // Replace assignments
    prepared('DELETE FROM event_assignments WHERE event_id = ?').run(targetId);
    const insAssign = prepared(
      `INSERT INTO event_assignments (event_id, group_name, position_name, member_id, response_status, sort_order)
       VALUES (?, ?, ?, ?, ?, ?)`,
    );
    assignments.forEach((a, idx) => {
      const groupName = String(a.groupName || '').trim() || 'General';
      const positionName = String(a.positionName || '').trim() || 'Posición';
      const memberId = a.memberId ? Number(a.memberId) : null;
      const responseStatus = memberId ? normalizeResponseStatus(a.responseStatus) : 'pending';
      insAssign.run(targetId, groupName, positionName, memberId, responseStatus, idx);
    });

    // Replace rehearsals
    prepared('DELETE FROM event_rehearsals WHERE event_id = ?').run(targetId);
    const insReh = prepared(
      `INSERT INTO event_rehearsals (event_id, name, rehearsal_date, rehearsal_time, location, notes, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    );
    rehearsals.forEach((r, idx) => {
      insReh.run(
        targetId,
        String(r.name || 'Ensayo').trim() || 'Ensayo',
        String(r.rehearsalDate || '').trim(),
        String(r.rehearsalTime || '').trim(),
        String(r.location || '').trim(),
        String(r.notes || '').trim(),
        idx,
      );
    });

    // Replace reminders
    prepared('DELETE FROM event_reminders WHERE event_id = ?').run(targetId);
    const insRem = prepared(
      `INSERT INTO event_reminders (event_id, title, timing_label, reminder_time, message, save_as_template, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    );
    reminders.forEach((r, idx) => {
      insRem.run(
        targetId,
        String(r.title || '').trim(),
        String(r.timingLabel || '1 día').trim(),
        String(r.reminderTime || '08:00').trim(),
        String(r.message || '').trim(),
        r.saveAsTemplate ? 1 : 0,
        idx,
      );
    });

    // Replace setlist (songs + moments)
    if (setlist !== null) {
      prepared('DELETE FROM event_setlist WHERE event_id = ?').run(targetId);
      const insSet = prepared(
        `INSERT INTO event_setlist (event_id, item_type, song_id, moment_title, sort_order, song_key, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      );
      setlist.forEach((item, idx) => {
        const isMoment = item.itemType === 'moment' || !item.songId;
        insSet.run(
          targetId,
          isMoment ? 'moment' : 'song',
          isMoment ? null : Number(item.songId),
          isMoment ? String(item.momentTitle || 'Momento').trim() : '',
          idx,
          isMoment ? '' : String(item.songKey || '').trim(),
          String(item.notes || '').trim(),
        );
      });
    }

    return targetId;
  });

  const savedId = tx();
  return { id: savedId };
}

export function duplicateEventById(userId, sourceEventId) {
  const source = getEventById(userId, sourceEventId);
  if (!source) return { error: 'No se encontró el evento a duplicar.' };

  const res = saveEvent(userId, {
    title: `${source.title} (copia)`,
    eventDate: '',
    eventTime: source.eventTime || '',
    location: source.location || '',
    status: 'draft',
    templateId: source.templateId,
    coverImage: source.coverImage,
    guideId: null,
    notes: source.notes,
    assignments: source.assignments.map((a) => ({
      ...a,
      responseStatus: 'pending',
    })),
    rehearsals: source.rehearsals,
    reminders: source.reminders,
    setlist: source.setlist,
  });

  return { id: res.id };
}

export function duplicateLastEvent(userId) {
  const latest = prepared(
    `SELECT id FROM events WHERE user_id = ? ORDER BY updated_at DESC, id DESC LIMIT 1`,
  ).get(userId);
  if (!latest) return { error: 'No hay eventos previos para duplicar.' };
  return duplicateEventById(userId, latest.id);
}

export function deleteEvent(userId, eventId) {
  prepared('DELETE FROM events WHERE id = ? AND user_id = ?').run(Number(eventId), userId);
  return { ok: true };
}

export function createLinkedGuideForEvent(userId, { eventId, title, serviceDate }) {
  const starter = defaultNewGuide(userId);
  const event = eventId ? getEventById(userId, eventId) : null;

  // Resolve leader name from Dirección de Culto assignment if present
  let leaderName = '';
  if (event?.assignments?.length) {
    const dirAssign = event.assignments.find(
      (a) => a.memberId && /direcci[oó]n/i.test(`${a.groupName} ${a.positionName}`),
    );
    if (dirAssign?.memberId) {
      const m = prepared('SELECT name FROM team_members WHERE id = ? AND user_id = ?').get(
        dirAssign.memberId,
        userId,
      );
      if (m?.name) leaderName = m.name;
    }
  }

  const items = starter.items.map((it) =>
    it.type === 'opening' && leaderName ? { ...it, responsible: leaderName } : it,
  );

  // Append event setlist (songs and moments) into the new Worship Guide!
  if (event?.setlist?.length) {
    event.setlist.forEach((s, idx) => {
      if (s.itemType === 'moment' || !s.songId) {
        items.push({
          id: `ev-mom-${idx}`,
          type: 'moment',
          momentLabel: s.momentTitle || 'Momento de Culto',
          responsible: leaderName,
          detail: s.notes || '',
          notes: '',
          verseText: '',
          verseRef: '',
          reflectionText: '',
          prayerItems: [],
          announcementItems: [],
          songId: null,
          songKey: '',
          lyricsOverride: '',
        });
      } else {
        items.push({
          id: `ev-song-${idx}`,
          type: 'song',
          momentLabel: 'Cántico',
          responsible: 'Alabanza',
          detail: s.songTitle || '',
          notes: s.notes || '',
          verseText: '',
          verseRef: '',
          reflectionText: '',
          prayerItems: [],
          announcementItems: [],
          songId: s.songId,
          songKey: s.songKey || '',
          lyricsOverride: '',
        });
      }
    });
  }

  const created = saveWorshipGuide(userId, {
    ...starter,
    title: title || event?.title || starter.title,
    serviceDate: serviceDate || event?.eventDate || starter.serviceDate,
    items,
  });

  if (eventId && created?.id) {
    prepared('UPDATE events SET guide_id = ?, updated_at = ? WHERE id = ? AND user_id = ?').run(
      created.id,
      Date.now(),
      Number(eventId),
      userId,
    );
  }
  return { guideId: created.id };
}
