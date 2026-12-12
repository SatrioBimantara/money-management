import type { Session } from '@supabase/supabase-js';

import { buildAuthCallbackUrl } from '@/lib/links';
import { supabase } from '@/lib/supabase';
import type { Membership, Profile } from '@/types/database';

import { mapMember, mapProfile, mapSpace } from './mappers';

export async function getSession(): Promise<Session | null> {
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  return data.session;
}

export async function signIn(email: string, password: string): Promise<Session> {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });
  if (error) throw error;
  if (!data.session) throw new Error('Sign in did not return a session.');
  return data.session;
}

export async function signUp(
  displayName: string,
  email: string,
  password: string,
): Promise<{ session: Session | null }> {
  const { data, error } = await supabase.auth.signUp({
    email: email.trim().toLowerCase(),
    password,
    options: {
      data: { display_name: displayName.trim() },
      emailRedirectTo: buildAuthCallbackUrl('confirm'),
    },
  });
  if (error) throw error;
  return { session: data.session };
}

export async function signOutEverywhere(): Promise<void> {
  const { error } = await supabase.auth.signOut({ scope: 'global' });
  if (error) throw error;
}

export async function signOut(): Promise<void> {
  const { error } = await supabase.auth.signOut({ scope: 'local' });
  if (error) throw error;
}

export async function requestPasswordReset(email: string): Promise<void> {
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
    redirectTo: buildAuthCallbackUrl('recovery'),
  });
  if (error) throw error;
}

export async function updatePassword(password: string): Promise<void> {
  const { error } = await supabase.auth.updateUser({ password });
  if (error) throw error;
}

export async function fetchProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();
  if (error) throw error;
  return data ? mapProfile(data as Profile) : null;
}

export async function updateProfile(userId: string, displayName: string): Promise<Profile> {
  const { data, error } = await supabase
    .from('profiles')
    .update({ display_name: displayName.trim() })
    .eq('id', userId)
    .select('*')
    .single();
  if (error) throw error;
  return mapProfile(data as Profile);
}

export async function fetchMembership(userId: string): Promise<Membership | null> {
  const { data, error } = await supabase
    .from('shared_members')
    .select(
      'id,space_id,user_id,role,joined_at,space:shared_spaces!shared_members_space_id_fkey(id,name,created_by,created_at)',
    )
    .eq('user_id', userId)
    .order('joined_at', { ascending: true })
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  const row = data as unknown as {
    id: string;
    space_id: string;
    user_id: string;
    role: 'owner' | 'member';
    joined_at: string;
    space:
      | {
          id: string;
          name: string;
          created_by: string;
          created_at: string;
        }
      | Array<{
          id: string;
          name: string;
          created_by: string;
          created_at: string;
        }>
      | null;
  };

  const member = mapMember({
    id: row.id,
    space_id: row.space_id,
    user_id: row.user_id,
    role: row.role,
    joined_at: row.joined_at,
  });
  const space = Array.isArray(row.space) ? row.space[0] : row.space;
  if (!space) return null;

  return { member, space: mapSpace(space) };
}
