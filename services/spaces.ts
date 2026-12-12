import { supabase } from '@/lib/supabase';
import type {
  Invitation,
  MemberWithProfile,
  NewInvitation,
  SharedSpace,
} from '@/types/database';

import { mapInvitation, mapMember, mapSpace } from './mappers';

export async function createSharedSpace(name: string): Promise<SharedSpace> {
  const { data, error } = await supabase.rpc('create_shared_space', {
    p_name: name.trim(),
  });
  if (error) throw error;
  const row = (Array.isArray(data) ? data[0] : data) as SharedSpace | null;
  if (!row) throw new Error('The shared space could not be created.');
  return mapSpace(row);
}

export async function renameSharedSpace(spaceId: string, name: string): Promise<void> {
  const { error } = await supabase
    .from('shared_spaces')
    .update({ name: name.trim() })
    .eq('id', spaceId);
  if (error) throw error;
}

export async function fetchMembers(spaceId: string): Promise<MemberWithProfile[]> {
  const { data, error } = await supabase
    .from('shared_members')
    .select('*, profile:profiles!shared_members_user_id_fkey(*)')
    .eq('space_id', spaceId)
    .order('joined_at', { ascending: true });
  if (error) throw error;
  return (data ?? []).map((row) => mapMember(row as never));
}

export async function fetchInvitations(spaceId: string): Promise<Invitation[]> {
  const { data, error } = await supabase
    .from('invitations')
    .select('*')
    .eq('space_id', spaceId)
    .order('created_at', { ascending: false })
    .limit(25);
  if (error) throw error;
  return (data ?? []).map((row) => mapInvitation(row as Invitation));
}

export async function createInvitation(
  spaceId: string,
  email: string,
  expiresInHours = 72,
): Promise<NewInvitation> {
  const { data, error } = await supabase.rpc('create_invitation', {
    p_space_id: spaceId,
    p_email: email.trim().toLowerCase(),
    p_expires_hours: expiresInHours,
  });
  if (error) throw error;
  const row = (Array.isArray(data) ? data[0] : data) as
    | { token: string; expires_at: string }
    | null;
  if (!row?.token) throw new Error('The invitation could not be created.');
  return { token: row.token, expiresAt: row.expires_at };
}

export async function revokeInvitation(invitationId: string): Promise<void> {
  const { error } = await supabase.rpc('revoke_invitation', {
    p_invitation_id: invitationId,
  });
  if (error) throw error;
}

export async function acceptInvitation(token: string): Promise<string> {
  const { data, error } = await supabase.rpc('accept_invitation', {
    p_token: token,
  });
  if (error) throw error;
  const spaceId = (Array.isArray(data) ? data[0] : data) as string | null;
  if (!spaceId) throw new Error('The invitation could not be accepted.');
  return spaceId;
}

export async function removeMember(spaceId: string, userId: string): Promise<void> {
  const { error } = await supabase
    .from('shared_members')
    .delete()
    .eq('space_id', spaceId)
    .eq('user_id', userId);
  if (error) throw error;
}

export async function sendInvitationEmail(input: {
  spaceId: string;
  email: string;
  inviteUrl: string;
  spaceName: string;
}): Promise<void> {
  const { data, error } = await supabase.functions.invoke('send-invitation', {
    body: input,
  });
  if (error) throw error;
  const result = data as { ok?: boolean; error?: string } | null;
  if (!result?.ok) {
    throw new Error(result?.error ?? 'The invitation email could not be sent.');
  }
}
