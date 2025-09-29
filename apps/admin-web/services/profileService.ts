import { supabase } from './supabaseClient';

export async function getMyProfile() {
  const { data, error } = await supabase
    .from('profiles')
    .select('role, ministry_id, full_name')
    .eq('user_id', (await supabase.auth.getUser()).data.user?.id || '')
    .maybeSingle();
  if (error) throw error;
  return data as { role: string | null; ministry_id: string | null; full_name: string | null } | null;
}

export async function setMyRole(role: string, ministry_id?: string | null) {
  const { data: user } = await supabase.auth.getUser();
  const user_id = user.user?.id;
  if (!user_id) throw new Error('Not authenticated');
  const { error } = await supabase.from('profiles').upsert({ user_id, role, ministry_id: ministry_id ?? null });
  if (error) throw error;
  return { ok: true } as const;
}

export async function updateMyProfile(updates: { full_name?: string; role?: string; ministry_id?: string | null }) {
  const { data: user } = await supabase.auth.getUser();
  const user_id = user.user?.id;
  if (!user_id) throw new Error('Not authenticated');

  const { error } = await supabase.from('profiles').upsert({
    user_id,
    ...updates,
    ministry_id: updates.ministry_id ?? null
  });
  if (error) throw error;
  return { ok: true } as const;
}

export async function changePassword(newPassword: string) {
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) throw error;
  return { ok: true } as const;
}

