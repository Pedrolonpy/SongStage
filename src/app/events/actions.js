'use server';

import { revalidatePath } from 'next/cache';
import { requireUserId } from '@/lib/session';
import {
  createLinkedGuideForEvent,
  deleteEvent,
  duplicateEventById,
  duplicateLastEvent,
  saveEvent,
} from '@/lib/events';

export async function saveEventAction(payload) {
  const userId = await requireUserId();
  const result = saveEvent(userId, payload);
  revalidatePath('/events');
  revalidatePath(`/events/${result.id}`);
  revalidatePath('/stats');
  revalidatePath('/inicio');
  return result;
}

export async function duplicateLastEventAction() {
  const userId = await requireUserId();
  const result = duplicateLastEvent(userId);
  if (!result.error) {
    revalidatePath('/events');
    revalidatePath('/stats');
  }
  return result;
}

export async function duplicateEventAction(eventId) {
  const userId = await requireUserId();
  const result = duplicateEventById(userId, eventId);
  if (!result.error) {
    revalidatePath('/events');
    revalidatePath('/stats');
  }
  return result;
}

export async function deleteEventAction(eventId) {
  const userId = await requireUserId();
  const result = deleteEvent(userId, eventId);
  revalidatePath('/events');
  revalidatePath('/stats');
  return result;
}

export async function createLinkedGuideForEventAction(payload) {
  const userId = await requireUserId();
  const result = createLinkedGuideForEvent(userId, payload);
  revalidatePath('/events');
  if (payload?.eventId) revalidatePath(`/events/${payload.eventId}`);
  revalidatePath('/guides');
  return result;
}
