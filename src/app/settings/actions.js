'use server';

import { revalidatePath } from 'next/cache';
import { requireUserId } from '@/lib/session';
import {
  addGroupPosition,
  createEventTemplate,
  createGroupTemplate,
  createTeamMember,
  deleteEventTemplate,
  deleteGroupPosition,
  deleteGroupTemplate,
  deleteTag,
  deleteTeamMember,
  renameGroupTemplate,
  renameTag,
  updateEventTemplate,
  updateGlobalAppearance,
  updateTeamMember,
  updateTeamName,
} from '@/lib/team';

function refreshSettings() {
  revalidatePath('/settings');
  revalidatePath('/');
  revalidatePath('/songs/[id]', 'page');
}

export async function updateGlobalAppearanceAction(appearance) {
  const userId = await requireUserId();
  const res = updateGlobalAppearance(userId, appearance);
  refreshSettings();
  return res;
}

export async function updateTeamNameAction(name) {
  const userId = await requireUserId();
  const res = updateTeamName(userId, name);
  if (!res.error) refreshSettings();
  return res;
}

export async function createTeamMemberAction(input) {
  const userId = await requireUserId();
  const res = createTeamMember(userId, input);
  if (!res.error) refreshSettings();
  return res;
}

export async function updateTeamMemberAction(id, input) {
  const userId = await requireUserId();
  const res = updateTeamMember(userId, id, input);
  if (!res.error) refreshSettings();
  return res;
}

export async function deleteTeamMemberAction(id) {
  const userId = await requireUserId();
  const res = deleteTeamMember(userId, id);
  refreshSettings();
  return res;
}

export async function createGroupTemplateAction(name) {
  const userId = await requireUserId();
  const res = createGroupTemplate(userId, name);
  if (!res.error) refreshSettings();
  return res;
}

export async function renameGroupTemplateAction(id, name) {
  const userId = await requireUserId();
  const res = renameGroupTemplate(userId, id, name);
  if (!res.error) refreshSettings();
  return res;
}

export async function deleteGroupTemplateAction(id) {
  const userId = await requireUserId();
  const res = deleteGroupTemplate(userId, id);
  refreshSettings();
  return res;
}

export async function addGroupPositionAction(groupId, name) {
  const userId = await requireUserId();
  const res = addGroupPosition(userId, groupId, name);
  if (!res.error) refreshSettings();
  return res;
}

export async function deleteGroupPositionAction(positionId) {
  const userId = await requireUserId();
  const res = deleteGroupPosition(userId, positionId);
  refreshSettings();
  return res;
}

export async function createEventTemplateAction(name) {
  const userId = await requireUserId();
  const res = createEventTemplate(userId, name);
  if (!res.error) refreshSettings();
  return res;
}

export async function updateEventTemplateAction(id, input) {
  const userId = await requireUserId();
  const res = updateEventTemplate(userId, id, input);
  if (!res.error) refreshSettings();
  return res;
}

export async function deleteEventTemplateAction(id) {
  const userId = await requireUserId();
  const res = deleteEventTemplate(userId, id);
  refreshSettings();
  return res;
}

export async function renameTagAction(id, name) {
  const userId = await requireUserId();
  const res = renameTag(userId, id, name);
  if (!res.error) refreshSettings();
  return res;
}

export async function deleteTagAction(id) {
  const userId = await requireUserId();
  const res = deleteTag(userId, id);
  refreshSettings();
  return res;
}
