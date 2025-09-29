import { supabase } from './supabaseClient';

export type MinistryUser = {
  userId: string;
  email: string | null;
  role: string | null;
  ministryId: string | null;
  status: 'Active' | 'Inactive';
};


export async function listMinistryUsers(opts: { page?: number; pageSize?: number; search?: string; status?: 'Active' | 'Inactive'; ministryId?: string } = {}) {
  const { data, error } = await supabase.functions.invoke('ministry-users', {
    body: { action: 'list', ...opts },
  });
  if (error) throw error;
  return data as { data: MinistryUser[]; page: number; pageSize: number; total: number | null };
}

export async function inviteMinistryUser(email: string, ministryId: string) {
  const { data, error } = await supabase.functions.invoke('ministry-users', {
    body: { action: 'invite', email, ministryId },
  });
  if (error) throw error;
  return data as { id: string; invite: { sent: boolean } };
}

export async function updateMinistryUser(userId: string, patch: { status?: 'Active' | 'Inactive'; ministryId?: string | null }) {
  const { data, error } = await supabase.functions.invoke('ministry-users', {
    body: { action: 'update', userId, ...patch },
  });
  if (error) throw error;
  return data as { ok: boolean };
}

export async function activateMinistryUser(userId: string) {
  const { data, error } = await supabase.functions.invoke('ministry-users', {
    body: { action: 'activate', userId },
  });
  if (error) throw error;
  return data as { ok: boolean };
}

export async function deactivateMinistryUser(userId: string) {
  const { data, error } = await supabase.functions.invoke('ministry-users', {
    body: { action: 'deactivate', userId },
  });
  if (error) throw error;
  return data as { ok: boolean };
}

