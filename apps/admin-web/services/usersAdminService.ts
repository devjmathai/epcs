import { supabase } from './supabaseClient';

export type AdminUserInfo = {
  userId: string;
  email: string | null;
  profile: { user_id: string; role: string | null; ministry_id: string | null; status: 'Active' | 'Inactive' | null; full_name?: string | null } | null;
};

export async function getUserAdmin(userId: string): Promise<AdminUserInfo> {
  const { data, error } = await supabase.functions.invoke('users-admin', {
    body: { action: 'get', userId },
  });
  if (error) throw error;
  return data as AdminUserInfo;
}

