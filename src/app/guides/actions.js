'use server';

import { revalidatePath } from 'next/cache';
import { requireUserId } from '@/lib/session';
import {
  deleteWorshipGuide,
  duplicateWorshipGuide,
  getWorshipGuide,
  saveWorshipGuide,
} from '@/lib/guides';

export async function saveWorshipGuideAction(input) {
  const userId = await requireUserId();
  const id = saveWorshipGuide(userId, input);
  revalidatePath('/guides');
  revalidatePath(`/guides/${id}`);
  return { ok: true, id };
}

export async function duplicateWorshipGuideAction(sourceId, newDate) {
  const userId = await requireUserId();
  const id = duplicateWorshipGuide(userId, sourceId, newDate);
  if (!id) return { error: 'No se encontró la guía a duplicar.' };
  revalidatePath('/guides');
  return { ok: true, id };
}

export async function deleteWorshipGuideAction(id) {
  const userId = await requireUserId();
  deleteWorshipGuide(userId, id);
  revalidatePath('/guides');
  return { ok: true };
}

export async function fetchWorshipGuideForPdfAction(id) {
  const userId = await requireUserId();
  const guide = getWorshipGuide(userId, id);
  if (!guide) return { error: 'Guía no encontrada.' };
  return { guide };
}
