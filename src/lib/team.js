import fs from 'node:fs';
import path from 'node:path';
import { databasePath, getDb, prepared } from './db.js';
import { parseGlobalAppearance } from './appearance.js';

const SQL = {
  getSettings: 'SELECT name, appearance_json AS appearanceJson, updated_at AS updatedAt FROM team_settings WHERE user_id = ?',
  upsertSettings: `
    INSERT INTO team_settings (user_id, name, updated_at) VALUES (?, ?, ?)
    ON CONFLICT (user_id) DO UPDATE SET name = excluded.name, updated_at = excluded.updated_at
  `,
  upsertAppearance: `
    INSERT INTO team_settings (user_id, name, appearance_json, updated_at) VALUES (?, 'Equipo de Alabanza', ?, ?)
    ON CONFLICT (user_id) DO UPDATE SET appearance_json = excluded.appearance_json, updated_at = excluded.updated_at
  `,
  listMembers: 'SELECT id, name, email, role, created_at AS createdAt FROM team_members WHERE user_id = ? ORDER BY CASE WHEN role = \'Propietario\' THEN 0 ELSE 1 END, name COLLATE NOCASE',
  insertMember: 'INSERT INTO team_members (user_id, name, email, role, created_at) VALUES (?, ?, ?, ?, ?)',
  updateMember: 'UPDATE team_members SET name = ?, email = ?, role = ? WHERE id = ? AND user_id = ?',
  deleteMember: 'DELETE FROM team_members WHERE id = ? AND user_id = ?',

  listGroups: 'SELECT id, name, sort_order AS sortOrder FROM group_templates WHERE user_id = ? ORDER BY sort_order, id',
  listPositionsForUser: `
    SELECT p.id, p.group_id AS groupId, p.name, p.sort_order AS sortOrder
    FROM group_positions p
    JOIN group_templates g ON g.id = p.group_id
    WHERE g.user_id = ?
    ORDER BY p.sort_order, p.id
  `,
  insertGroup: 'INSERT INTO group_templates (user_id, name, sort_order, created_at) VALUES (?, ?, ?, ?)',
  renameGroup: 'UPDATE group_templates SET name = ? WHERE id = ? AND user_id = ?',
  deleteGroup: 'DELETE FROM group_templates WHERE id = ? AND user_id = ?',
  verifyGroup: 'SELECT id FROM group_templates WHERE id = ? AND user_id = ?',
  insertPosition: 'INSERT INTO group_positions (group_id, name, sort_order) VALUES (?, ?, ?)',
  deletePosition: `
    DELETE FROM group_positions
    WHERE id = ? AND group_id IN (SELECT id FROM group_templates WHERE user_id = ?)
  `,

  listEventTemplates: 'SELECT id, name, config_json AS configJson, created_at AS createdAt FROM event_templates WHERE user_id = ? ORDER BY name COLLATE NOCASE',
  insertEventTemplate: 'INSERT INTO event_templates (user_id, name, config_json, created_at) VALUES (?, ?, ?, ?)',
  updateEventTemplate: 'UPDATE event_templates SET name = ?, config_json = ? WHERE id = ? AND user_id = ?',
  deleteEventTemplate: 'DELETE FROM event_templates WHERE id = ? AND user_id = ?',

  tagStats: `
    SELECT t.id, t.name, COUNT(st.song_id) AS songCount
    FROM tags t
    LEFT JOIN song_tags st ON st.tag_id = t.id
    WHERE t.user_id = ?
    GROUP BY t.id
    ORDER BY t.name COLLATE NOCASE
  `,
  renameTag: 'UPDATE tags SET name = ? WHERE id = ? AND user_id = ?',
  deleteTag: 'DELETE FROM tags WHERE id = ? AND user_id = ?',

  artistStats: `
    SELECT COALESCE(NULLIF(TRIM(artist), ''), 'Desconocido') AS name, COUNT(*) AS songCount
    FROM songs
    WHERE user_id = ?
    GROUP BY COALESCE(NULLIF(TRIM(artist), ''), 'Desconocido') COLLATE NOCASE
    ORDER BY name COLLATE NOCASE
  `,
};

export function getTeamSettings(userId) {
  let row = prepared(SQL.getSettings).get(userId);
  if (!row) {
    const now = Date.now();
    prepared(SQL.upsertSettings).run(userId, 'Equipo de Alabanza', now);
    row = { name: 'Equipo de Alabanza', appearanceJson: null, updatedAt: now };
  }
  return {
    name: row.name,
    updatedAt: row.updatedAt,
    appearance: parseGlobalAppearance(row.appearanceJson),
  };
}

export function updateGlobalAppearance(userId, input) {
  const clean = parseGlobalAppearance(input);
  prepared(SQL.upsertAppearance).run(userId, JSON.stringify(clean), Date.now());
  return { ok: true, appearance: clean };
}

export function updateTeamName(userId, rawName) {
  const name = String(rawName ?? '').trim();
  if (!name) return { error: 'El nombre del equipo no puede estar vacío.' };
  prepared(SQL.upsertSettings).run(userId, name, Date.now());
  return { ok: true, name };
}

export function listTeamMembers(userId) {
  const rows = prepared(SQL.listMembers).all(userId);
  if (rows.length === 0) {
    const now = Date.now();
    prepared(SQL.insertMember).run(userId, 'Director de Alabanza', 'admin@songstage', 'Propietario', now);
    return prepared(SQL.listMembers).all(userId);
  }
  return rows;
}

export function createTeamMember(userId, { name, email, role }) {
  const cleanName = String(name ?? '').trim();
  if (!cleanName) return { error: 'El nombre del miembro es obligatorio.' };
  const cleanRole = role === 'Propietario' ? 'Propietario' : 'Miembro';
  const cleanEmail = String(email ?? '').trim() || null;
  const { lastInsertRowid } = prepared(SQL.insertMember).run(userId, cleanName, cleanEmail, cleanRole, Date.now());
  return { id: Number(lastInsertRowid) };
}

export function updateTeamMember(userId, id, { name, email, role }) {
  const cleanName = String(name ?? '').trim();
  if (!cleanName) return { error: 'El nombre del miembro es obligatorio.' };
  const cleanRole = role === 'Propietario' ? 'Propietario' : 'Miembro';
  const cleanEmail = String(email ?? '').trim() || null;
  prepared(SQL.updateMember).run(cleanName, cleanEmail, cleanRole, Number(id), userId);
  return { ok: true };
}

export function deleteTeamMember(userId, id) {
  prepared(SQL.deleteMember).run(Number(id), userId);
  return { ok: true };
}

export function listGroupTemplates(userId) {
  const groups = prepared(SQL.listGroups).all(userId);
  const positions = prepared(SQL.listPositionsForUser).all(userId);
  const byGroup = new Map();
  for (const pos of positions) {
    const arr = byGroup.get(pos.groupId) ?? [];
    arr.push(pos);
    byGroup.set(pos.groupId, arr);
  }
  return groups.map((g) => ({ ...g, positions: byGroup.get(g.id) ?? [] }));
}

export function createGroupTemplate(userId, rawName) {
  const name = String(rawName ?? '').trim();
  if (!name) return { error: 'El nombre del grupo es obligatorio.' };
  const existing = prepared(SQL.listGroups).all(userId);
  const { lastInsertRowid } = prepared(SQL.insertGroup).run(userId, name, existing.length, Date.now());
  return { id: Number(lastInsertRowid) };
}

export function renameGroupTemplate(userId, id, rawName) {
  const name = String(rawName ?? '').trim();
  if (!name) return { error: 'El nombre del grupo es obligatorio.' };
  prepared(SQL.renameGroup).run(name, Number(id), userId);
  return { ok: true };
}

export function deleteGroupTemplate(userId, id) {
  prepared(SQL.deleteGroup).run(Number(id), userId);
  return { ok: true };
}

export function addGroupPosition(userId, groupId, rawName) {
  const name = String(rawName ?? '').trim();
  if (!name) return { error: 'El nombre de la posición es obligatorio.' };
  const owns = prepared(SQL.verifyGroup).get(Number(groupId), userId);
  if (!owns) return { error: 'Grupo no encontrado.' };
  const { lastInsertRowid } = prepared(SQL.insertPosition).run(Number(groupId), name, Date.now() % 100000);
  return { id: Number(lastInsertRowid) };
}

export function deleteGroupPosition(userId, positionId) {
  prepared(SQL.deletePosition).run(Number(positionId), userId);
  return { ok: true };
}

function parseTemplateConfig(raw) {
  try {
    const parsed = JSON.parse(raw || '{}');
    return {
      groupIds: Array.isArray(parsed.groupIds) ? parsed.groupIds : [],
      program: Array.isArray(parsed.program) ? parsed.program : ['Bienvenida', 'Alabanza', 'Adoración', 'Predicación', 'Cierre'],
    };
  } catch {
    return { groupIds: [], program: ['Bienvenida', 'Alabanza', 'Adoración', 'Predicación', 'Cierre'] };
  }
}

export function listEventTemplates(userId) {
  return prepared(SQL.listEventTemplates)
    .all(userId)
    .map((row) => ({
      id: row.id,
      name: row.name,
      config: parseTemplateConfig(row.configJson),
      createdAt: row.createdAt,
    }));
}

export function createEventTemplate(userId, rawName) {
  const name = String(rawName ?? '').trim();
  if (!name) return { error: 'El nombre de la plantilla es obligatorio.' };
  const groups = listGroupTemplates(userId);
  const defaultConfig = {
    groupIds: groups.map((g) => g.id),
    program: ['Bienvenida', 'Alabanza', 'Adoración', 'Predicación', 'Cierre'],
  };
  const { lastInsertRowid } = prepared(SQL.insertEventTemplate).run(
    userId,
    name,
    JSON.stringify(defaultConfig),
    Date.now(),
  );
  return { id: Number(lastInsertRowid) };
}

export function updateEventTemplate(userId, id, { name, config }) {
  const cleanName = String(name ?? '').trim();
  if (!cleanName) return { error: 'El nombre de la plantilla es obligatorio.' };
  prepared(SQL.updateEventTemplate).run(cleanName, JSON.stringify(config ?? {}), Number(id), userId);
  return { ok: true };
}

export function deleteEventTemplate(userId, id) {
  prepared(SQL.deleteEventTemplate).run(Number(id), userId);
  return { ok: true };
}

export function listTagStats(userId) {
  return prepared(SQL.tagStats).all(userId);
}

export function renameTag(userId, id, rawName) {
  const name = String(rawName ?? '').trim();
  if (!name) return { error: 'El nombre del tema es obligatorio.' };
  try {
    prepared(SQL.renameTag).run(name, Number(id), userId);
    return { ok: true };
  } catch {
    return { error: 'Ya existe un tema con ese nombre.' };
  }
}

export function deleteTag(userId, id) {
  prepared(SQL.deleteTag).run(Number(id), userId);
  return { ok: true };
}

export function listArtistStats(userId) {
  return prepared(SQL.artistStats).all(userId);
}

/** Reads real disk usage of the local `data/` directory (SQLite DB + WAL/backups). */
export function getLocalStorageStats() {
  const dir = path.dirname(path.resolve(databasePath));
  let totalBytes = 0;
  let fileCount = 0;

  function walk(folder) {
    if (!fs.existsSync(folder)) return;
    for (const entry of fs.readdirSync(folder, { withFileTypes: true })) {
      const full = path.join(folder, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile()) {
        try {
          totalBytes += fs.statSync(full).size;
          fileCount += 1;
        } catch {
          // Ignore unreadable files
        }
      }
    }
  }

  walk(dir);
  const songCount = getDb().prepare('SELECT COUNT(*) AS count FROM songs').get()?.count ?? 0;
  return { totalBytes, fileCount, songCount };
}
