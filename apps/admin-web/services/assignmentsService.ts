import { supabase } from './supabaseClient';

export async function listAssignments(eventId: string, opts: { page?: number; pageSize?: number } = {}) {
  const { data, error } = await supabase.functions.invoke('assignments', {
    body: { action: 'list', eventId, page: opts.page ?? 1, pageSize: opts.pageSize ?? 20 },
  });
  if (error) throw error;
  return data as { data: { event_id: string; user_id: string; role: string }[]; page: number; pageSize: number; total: number | null };
}

export async function assignManager(eventId: string, userId: string, role: string = 'manager') {
  const { data, error } = await supabase.functions.invoke('assignments', {
    body: { action: 'assign', eventId, userId, role },
  });
  if (error) throw error;
  return data as { ok: boolean };
}

export async function unassignManager(eventId: string, userId: string) {
  const { data, error } = await supabase.functions.invoke('assignments', {
    body: { action: 'unassign', eventId, userId },
  });
  if (error) throw error;
  return data as { ok: boolean };
}

export async function bulkPreview(rows: { name?: string; email?: string; mobile?: string; agencyId?: string }[]) {
  const { data, error } = await supabase.functions.invoke('assignments', {
    body: { action: 'bulkPreview', rows },
  });
  if (error) throw error;
  return data as { preview: any[]; errors: { row: number; message: string }[] };
}

export async function bulkCommit(eventId: string, userIds: string[], role: string = 'manager') {
  const { data, error } = await supabase.functions.invoke('assignments', {
    body: { action: 'bulkCommit', eventId, userIds, role },
  });
  if (error) throw error;
  return data as { assigned: number };
}
