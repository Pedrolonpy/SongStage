'use server';

import { revalidatePath } from 'next/cache';
import { requireUserId } from '@/lib/session';
import {
  acceptTeamInvite,
  completeOnboarding,
  createTeamInvite,
  revokeTeamInvite,
  setAppLanguage,
} from '@/lib/workspace';

export async function setAppLanguageAction(lang) {
  const userId = await requireUserId();
  const res = setAppLanguage(userId, lang);
  revalidatePath('/', 'layout');
  return res;
}

export async function completeOnboardingAction(payload) {
  const userId = await requireUserId();
  const res = completeOnboarding(userId, payload);
  revalidatePath('/', 'layout');
  revalidatePath('/inicio');
  revalidatePath('/settings');
  return res;
}

export async function createTeamInviteAction(payload) {
  const userId = await requireUserId();
  const res = createTeamInvite(userId, payload);
  revalidatePath('/settings');
  return res;
}

export async function revokeTeamInviteAction(inviteId) {
  const userId = await requireUserId();
  const res = revokeTeamInvite(userId, inviteId);
  revalidatePath('/settings');
  return res;
}

export async function acceptTeamInviteAction(token, payload) {
  const res = acceptTeamInvite(token, payload);
  if (!res.error) {
    revalidatePath('/settings');
    revalidatePath('/events');
    revalidatePath('/stats');
    revalidatePath('/inicio');
  }
  return res;
}
