'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { requireUserId } from '@/lib/session';
import { createSong, updateSong, deleteSong, findDuplicate, setMetronome } from '@/lib/songs';
import { addSongToFolder, createFolder, deleteFolder, moveSongToFolder } from '@/lib/folders';
import { normaliseKey } from '@/lib/song-key';
import { chordproToText, titleFromFilename } from '@/lib/sheet/chordpro-to-text';
import { normaliseSections, parseBodyToStructure, structureToBody } from '@/lib/sheet/blocks';
import { detectFormat } from '@/lib/sheet/detect';
import { PRESETS, serialisePattern } from '@/lib/metronome';

function clean(value) {
  const trimmed = (value ?? '').trim();
  return trimmed === '' ? null : trimmed;
}

function number(value) {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : null;
}

export async function saveSong(input) {
  const userId = await requireUserId();

  const title = clean(input.title);
  if (!title) return { error: 'El título es obligatorio.' };
  if (!input.body?.trim()) return { error: 'El cifrado está vacío.' };

  const songKey = normaliseKey(input.songKey);
  if (songKey === null) return { error: 'La tonalidad debe ser una nota de A a G, opcionalmente con # o b y m para menor.' };

  const artist = clean(input.artist) ?? 'Desconocido';
  const duplicate = findDuplicate(userId, title, artist, input.id ?? null);
  if (duplicate && !input.force) return { duplicate };

  const hasStructured = Array.isArray(input.sections) && input.sections.length > 0 && Array.isArray(input.arrangement);
  const structure = hasStructured
    ? {
        sections: normaliseSections(input.sections),
        arrangement: input.arrangement,
      }
    : parseBodyToStructure(
        input.body.split('\n').map((line) => line.replace(/\s+$/, '')).join('\n').replace(/\n+$/, ''),
      );

  const cleanBody = hasStructured
    ? structureToBody(structure.sections, structure.arrangement)
    : input.body.split('\n').map((line) => line.replace(/\s+$/, '')).join('\n').replace(/\n+$/, '');

  const fields = {
    title,
    artist,
    // Leading spaces set the columns, so they are untouchable; trailing spaces are
    // invisible and only ever noise, so each line loses them.
    body: cleanBody,
    songKey: songKey === '' ? null : songKey,
    capo: number(input.capo),
    bpm: number(input.bpm),
    mediaUrl: clean(input.mediaUrl),
    tutorialUrl: clean(input.tutorialUrl),
    sectionsJson: JSON.stringify(structure.sections),
    arrangementJson: JSON.stringify(structure.arrangement),
  };

  const tags = input.tags ?? [];
  const metronome = metronomeForTime(input.timeSignature);

  if (input.id) {
    updateSong(userId, input.id, fields, tags);
    if (metronome) setMetronome(userId, input.id, metronome);
    revalidatePath(`/songs/${input.id}`, 'max');
    revalidatePath('/', 'max');
    return { id: Number(input.id), duplicate };
  }

  const id = createSong(
    userId,
    { ...fields, sourceText: input.sourceText ?? fields.body, sourceFormat: input.sourceFormat ?? 'text' },
    tags,
  );
  if (metronome) setMetronome(userId, id, metronome);
  revalidatePath('/', 'max');
  return { id };
}

export async function removeSong(id) {
  const userId = await requireUserId();
  deleteSong(userId, id);
  revalidatePath('/', 'max');
  redirect('/');
}

function expandTabs(text) {
  return text
    .split('\n')
    .map((line) => {
      let out = '';
      for (const char of line) {
        if (char === '\t') out = out.padEnd(out.length + (8 - (out.length % 8)));
        else out += char;
      }
      return out;
    })
    .join('\n');
}

function metronomeForTime(time) {
  if (!time) return null;
  const cleanTime = String(time).trim();
  if (PRESETS[cleanTime]) return serialisePattern(PRESETS[cleanTime]);
  if (cleanTime === '12/8' && PRESETS.shuffle) return serialisePattern(PRESETS.shuffle);
  return null;
}

const CHORDPRO_EXT = /\.(chordpro|chopro|cho|crd|pro|onsong)$/i;

const IMPORT_FOLDER_BY_MODE = {
  pdf: 'PDF Import',
  chordpro: 'ChordPro Import',
  onsong: 'OnSong Import',
};

export async function importChordProFiles(files, options = {}) {
  const userId = await requireUserId();
  const imported = [];
  const errors = [];
  const folderId = options?.folderId ? Number(options.folderId) : null;
  const importMode = String(options?.importMode ?? 'chordpro').toLowerCase();
  const autoFolderName = IMPORT_FOLDER_BY_MODE[importMode] ?? 'ChordPro Import';
  let autoFolderId = null;

  for (const file of files ?? []) {
    const filename = String(file?.filename ?? 'archivo.chordpro');
    const raw = String(file?.content ?? '').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');

    if (!raw.trim()) {
      errors.push({ filename, error: 'El archivo está vacío.' });
      continue;
    }

    const expanded = expandTabs(raw);
    const detected = detectFormat(raw);
    const isChordPro = detected === 'chordpro' || CHORDPRO_EXT.test(filename);
    const { body: convertedBody, meta } = isChordPro ? chordproToText(expanded) : { body: expanded, meta: {} };

    const cleanBody = convertedBody
      .split('\n')
      .map((line) => line.replace(/\s+$/, ''))
      .join('\n')
      .replace(/\n+$/, '');

    if (!cleanBody.trim()) {
      errors.push({ filename, error: 'No se encontró contenido de letra o acordes.' });
      continue;
    }

    const title = clean(meta.title) ?? titleFromFilename(filename);
    const artist = clean(meta.artist) ?? 'Desconocido';
    const parsedKey = meta.songKey ? normaliseKey(meta.songKey) : '';
    const songKey = parsedKey && parsedKey !== '' ? parsedKey : null;

    const structure = parseBodyToStructure(cleanBody);

    const id = createSong(
      userId,
      {
        title,
        artist,
        body: cleanBody,
        sourceText: raw,
        sourceFormat: isChordPro ? 'chordpro' : 'text',
        songKey,
        capo: number(meta.capo),
        bpm: number(meta.bpm),
        mediaUrl: null,
        tutorialUrl: null,
        sectionsJson: JSON.stringify(structure.sections),
        arrangementJson: JSON.stringify(structure.arrangement),
      },
      [],
    );

    const metronome = metronomeForTime(meta.time);
    if (metronome) setMetronome(userId, id, metronome);

    // Auto-create and assign the format-specific import folder (PDF Import / ChordPro Import / OnSong Import)
    if (!autoFolderId && autoFolderName) {
      const created = createFolder(userId, autoFolderName);
      autoFolderId = created?.folder?.id ?? null;
    }
    if (autoFolderId) addSongToFolder(userId, id, autoFolderId);
    if (folderId && folderId !== autoFolderId) addSongToFolder(userId, id, folderId);

    imported.push({ id, title, artist, filename });
  }

  if (imported.length > 0) revalidatePath('/', 'max');
  return { imported, errors };
}

export async function createFolderAction(name) {
  const userId = await requireUserId();
  const result = createFolder(userId, name);
  if (result.error) return result;
  revalidatePath('/', 'max');
  return result;
}

export async function deleteFolderAction(folderId) {
  const userId = await requireUserId();
  deleteFolder(userId, folderId);
  revalidatePath('/', 'max');
  return { ok: true };
}

export async function moveSongToFolderAction(songId, folderId) {
  const userId = await requireUserId();
  moveSongToFolder(userId, songId, folderId);
  revalidatePath('/', 'max');
  return { ok: true };
}

export async function removeSongFromList(id) {
  const userId = await requireUserId();
  deleteSong(userId, id);
  revalidatePath('/', 'max');
  return { ok: true };
}
