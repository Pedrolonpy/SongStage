'use server';

import { refresh, revalidatePath } from 'next/cache';
import { requireUserId } from '@/lib/session';
import { setBpm, setMdNotes, setMetronome, setScrollSpeed, setSongAppearance, setStructure, setTranspose, toggleFavourite } from '@/lib/songs';
import { structureToBody } from '@/lib/sheet/blocks';
import { parseSongAppearance } from '@/lib/appearance';

export async function saveTranspose(id, semitones) {
  const userId = await requireUserId();
  setTranspose(userId, id, semitones);
}

export async function saveScrollSpeed(id, speed) {
  const userId = await requireUserId();
  setScrollSpeed(userId, id, speed);
}

export async function saveMetronome(id, pattern) {
  const userId = await requireUserId();
  setMetronome(userId, id, pattern);
}

export async function saveBpm(id, bpm) {
  const userId = await requireUserId();
  setBpm(userId, id, bpm);
}

export async function switchFavourite(id) {
  const userId = await requireUserId();
  toggleFavourite(userId, id);
  refresh();
}

export async function saveStructure(id, sections, arrangement) {
  const userId = await requireUserId();
  const body = structureToBody(sections, arrangement);
  setStructure(userId, id, JSON.stringify(sections), JSON.stringify(arrangement), body);
  revalidatePath(`/songs/${id}`, 'max');
  return { ok: true };
}

export async function saveMdNotes(id, notes) {
  const userId = await requireUserId();
  setMdNotes(userId, id, notes);
  revalidatePath(`/songs/${id}`, 'max');
  return { ok: true };
}

export async function saveSongAppearance(id, appearance) {
  const userId = await requireUserId();
  const clean = appearance ? parseSongAppearance(appearance) : null;
  setSongAppearance(userId, id, clean);
  revalidatePath(`/songs/${id}`, 'max');
  return { ok: true, appearance: clean };
}
