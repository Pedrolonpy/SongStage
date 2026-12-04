import crypto from 'node:crypto';
import { getDb, prepared } from './db.js';

const SUPPORTED_LANGS = new Set(['es', 'en', 'pt']);

export function normalizeLanguage(lang) {
  const clean = String(lang || '').trim().toLowerCase().slice(0, 2);
  return SUPPORTED_LANGS.has(clean) ? clean : 'es';
}

export function getAppLanguage(userId) {
  if (!userId) return 'es';
  const row = prepared('SELECT language FROM app_settings WHERE user_id = ?').get(userId);
  return normalizeLanguage(row?.language);
}

export function setAppLanguage(userId, lang) {
  const clean = normalizeLanguage(lang);
  const now = Date.now();
  prepared(
    `INSERT INTO app_settings (user_id, language, updated_at) VALUES (?, ?, ?)
     ON CONFLICT (user_id) DO UPDATE SET language = excluded.language, updated_at = excluded.updated_at`,
  ).run(userId, clean, now);
  prepared('UPDATE teams SET language = ? WHERE user_id = ?').run(clean, userId);
  return { ok: true, language: clean };
}

export function getPrimaryTeam(userId) {
  return prepared(
    `SELECT id, user_id AS userId, name, church_name AS churchName, language, created_at AS createdAt
     FROM teams
     WHERE user_id = ?
     ORDER BY id ASC
     LIMIT 1`,
  ).get(userId) ?? null;
}

/**
 * Ensures a team row exists for an existing user (non-blocking) when generating invites.
 */
export function ensurePrimaryTeam(userId) {
  const existing = getPrimaryTeam(userId);
  if (existing) return existing;

  const settings = prepared('SELECT name FROM team_settings WHERE user_id = ?').get(userId);
  const name = settings?.name || 'Equipo de Alabanza';
  const lang = getAppLanguage(userId);
  const now = Date.now();
  const { lastInsertRowid } = prepared(
    `INSERT INTO teams (user_id, name, church_name, language, created_at) VALUES (?, ?, ?, ?, ?)`,
  ).run(userId, name, name, lang, now);

  return {
    id: Number(lastInsertRowid),
    userId,
    name,
    churchName: name,
    language: lang,
    createdAt: now,
  };
}

/**
 * Returns true ONLY on a genuinely fresh installation (no `teams` AND no existing `songs` or `team_settings`).
 * Existing users with songs/team_settings are never blocked.
 */
export function shouldShowOnboarding(userId) {
  if (!userId) return false;
  const appRow = prepared('SELECT onboarding_completed AS done FROM app_settings WHERE user_id = ?').get(userId);
  if (appRow?.done) return false;
  const team = getPrimaryTeam(userId);
  if (team) return false;
  const songCount = prepared('SELECT COUNT(*) AS cnt FROM songs WHERE user_id = ?').get(userId)?.cnt || 0;
  if (songCount > 0) return false;
  const guideCount = prepared('SELECT COUNT(*) AS cnt FROM worship_guides WHERE user_id = ?').get(userId)?.cnt || 0;
  if (guideCount > 0) return false;
  const eventCount = prepared('SELECT COUNT(*) AS cnt FROM events WHERE user_id = ?').get(userId)?.cnt || 0;
  if (eventCount > 0) return false;
  return true;
}

export function completeOnboarding(userId, { language, teamName, churchName, profileName, initialRoles = [] }) {
  const db = getDb();
  const cleanLang = normalizeLanguage(language);
  const cleanTeam = String(teamName || '').trim() || 'Equipo de Alabanza';
  const cleanChurch = String(churchName || '').trim() || cleanTeam;
  const cleanProfile = String(profileName || '').trim() || 'Director de Alabanza';
  const now = Date.now();

  const tx = db.transaction(() => {
    // 1. Save language & mark onboarding completed
    prepared(
      `INSERT INTO app_settings (user_id, language, onboarding_completed, updated_at) VALUES (?, ?, 1, ?)
       ON CONFLICT (user_id) DO UPDATE SET language = excluded.language, onboarding_completed = 1, updated_at = excluded.updated_at`,
    ).run(userId, cleanLang, now);

    // 2. Upsert primary team + sync team_settings
    const existing = getPrimaryTeam(userId);
    let teamId;
    if (existing) {
      prepared('UPDATE teams SET name = ?, church_name = ?, language = ? WHERE id = ?').run(
        cleanTeam,
        cleanChurch,
        cleanLang,
        existing.id,
      );
      teamId = existing.id;
    } else {
      const res = prepared(
        'INSERT INTO teams (user_id, name, church_name, language, created_at) VALUES (?, ?, ?, ?, ?)',
      ).run(userId, cleanTeam, cleanChurch, cleanLang, now);
      teamId = Number(res.lastInsertRowid);
    }

    prepared(
      `INSERT INTO team_settings (user_id, name, updated_at) VALUES (?, ?, ?)
       ON CONFLICT (user_id) DO UPDATE SET name = excluded.name, updated_at = excluded.updated_at`,
    ).run(userId, cleanTeam, now);

    // 3. Ensure profile member exists as Propietario
    const memberCount = prepared('SELECT COUNT(*) AS cnt FROM team_members WHERE user_id = ?').get(userId)?.cnt || 0;
    if (memberCount === 0) {
      prepared(
        'INSERT INTO team_members (user_id, name, email, role, created_at) VALUES (?, ?, ?, ?, ?)',
      ).run(userId, cleanProfile, null, 'Propietario', now);
    }

    // 4. Seed selected initial role groups if user has no group_templates yet
    const groupCount = prepared('SELECT COUNT(*) AS cnt FROM group_templates WHERE user_id = ?').get(userId)?.cnt || 0;
    if (groupCount === 0 && Array.isArray(initialRoles) && initialRoles.length > 0) {
      const ROLE_DEFAULTS = {
        Dirección: ['Dirección de Culto'],
        Banda: ['Guitarra acústica', 'Bajo', 'Batería'],
        Voces: ['Voz Masculina', 'Voz Femenina'],
        Multimedia: ['Mezcla en vivo', 'Letras'],
      };
      const insGroup = prepared(
        'INSERT INTO group_templates (user_id, name, sort_order, created_at) VALUES (?, ?, ?, ?)',
      );
      const insPos = prepared(
        'INSERT INTO group_positions (group_id, name, sort_order) VALUES (?, ?, ?)',
      );
      initialRoles.forEach((roleName, gIdx) => {
        const cleanGroup = String(roleName || '').trim();
        if (!cleanGroup) return;
        const { lastInsertRowid } = insGroup.run(userId, cleanGroup, gIdx, now);
        const positions = ROLE_DEFAULTS[cleanGroup] || [cleanGroup];
        positions.forEach((pName, pIdx) => {
          insPos.run(Number(lastInsertRowid), pName, pIdx);
        });
      });
    }

    return teamId;
  });

  const teamId = tx();
  return { ok: true, teamId, language: cleanLang };
}

export function listTeamInvites(userId) {
  return prepared(
    `SELECT i.id,
            i.team_id AS teamId,
            i.token,
            i.role,
            i.expires_at AS expiresAt,
            i.max_uses AS maxUses,
            i.uses_count AS usesCount,
            i.active,
            i.created_at AS createdAt
     FROM team_invites i
     WHERE i.user_id = ?
     ORDER BY i.created_at DESC`,
  )
    .all(userId)
    .map((r) => ({ ...r, active: Boolean(r.active) }));
}

export function createTeamInvite(userId, { role = 'member', expiresDays = 30, maxUses = null } = {}) {
  const team = ensurePrimaryTeam(userId);
  const cleanRole = ['admin', 'leader', 'member'].includes(role) ? role : 'member';
  const token = crypto.randomBytes(9).toString('base64url');
  const now = Date.now();
  const expiresAt = expiresDays ? now + Number(expiresDays) * 24 * 60 * 60 * 1000 : null;
  const maxUsesNum = maxUses && Number(maxUses) > 0 ? Number(maxUses) : null;

  const { lastInsertRowid } = prepared(
    `INSERT INTO team_invites (team_id, user_id, token, role, expires_at, max_uses, uses_count, active, created_at)
     VALUES (?, ?, ?, ?, ?, ?, 0, 1, ?)`,
  ).run(team.id, userId, token, cleanRole, expiresAt, maxUsesNum, now);

  return {
    id: Number(lastInsertRowid),
    teamId: team.id,
    teamName: team.name,
    token,
    role: cleanRole,
    expiresAt,
    maxUses: maxUsesNum,
    usesCount: 0,
    active: true,
    createdAt: now,
  };
}

export function revokeTeamInvite(userId, inviteId) {
  prepared('UPDATE team_invites SET active = 0 WHERE id = ? AND user_id = ?').run(Number(inviteId), userId);
  return { ok: true };
}

export function getInviteByToken(token) {
  if (!token || typeof token !== 'string') return null;
  const row = prepared(
    `SELECT i.id,
            i.team_id AS teamId,
            i.user_id AS userId,
            i.token,
            i.role,
            i.expires_at AS expiresAt,
            i.max_uses AS maxUses,
            i.uses_count AS usesCount,
            i.active,
            t.name AS teamName,
            t.church_name AS churchName
     FROM team_invites i
     INNER JOIN teams t ON t.id = i.team_id
     WHERE i.token = ?`,
  ).get(token.trim());

  if (!row) return null;
  const now = Date.now();
  const expired = row.expiresAt !== null && now > Number(row.expiresAt);
  const maxedOut = row.maxUses !== null && Number(row.usesCount) >= Number(row.maxUses);
  const valid = Boolean(row.active) && !expired && !maxedOut;

  return {
    ...row,
    active: Boolean(row.active),
    expired,
    maxedOut,
    valid,
  };
}

export function acceptTeamInvite(token, { name, email, instrument }) {
  const invite = getInviteByToken(token);
  if (!invite || !invite.valid) {
    return { error: 'Este enlace de invitación no es válido o ha expirado.' };
  }

  const cleanName = String(name || '').trim();
  if (!cleanName) return { error: 'Por favor ingresa tu nombre completo.' };

  const cleanEmail = String(email || '').trim() || null;
  const cleanInstrument = String(instrument || '').trim();
  const roleLabel =
    cleanInstrument ||
    (invite.role === 'admin' ? 'Administrador' : invite.role === 'leader' ? 'Líder' : 'Miembro');

  const db = getDb();
  const now = Date.now();
  const tx = db.transaction(() => {
    const { lastInsertRowid } = prepared(
      `INSERT INTO team_members (user_id, name, email, role, created_at)
       VALUES (?, ?, ?, ?, ?)`,
    ).run(invite.userId, cleanName, cleanEmail, roleLabel, now);

    prepared('UPDATE team_invites SET uses_count = uses_count + 1 WHERE id = ?').run(invite.id);
    return Number(lastInsertRowid);
  });

  const memberId = tx();
  return { ok: true, memberId, teamName: invite.teamName };
}
