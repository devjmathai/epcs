import { supabase } from './supabaseClient';

export type Agency = { id: string; name: string; ministry_id: string };

export async function listAgencies(ministryId: string, opts: { search?: string; page?: number; pageSize?: number } = {}) {
  const params = new URLSearchParams();
  if (ministryId) params.set('ministryId', ministryId);
  if (opts.search) params.set('search', opts.search);
  params.set('page', String(opts.page ?? 1));
  params.set('pageSize', String(opts.pageSize ?? 100));

  const { data, error } = await (supabase.functions as any).invoke('agencies', {
    method: 'GET',
    // @ts-ignore
    url: `/functions/v1/agencies?${params.toString()}`,
  });
  if (error) throw error;
  return data as { data: Agency[]; page: number; pageSize: number; total: number | null };
}

export async function createAgency(ministryId: string, name: string) {
  const { data, error } = await (supabase.functions as any).invoke('agencies', {
    method: 'POST',
    body: { name, ministryId },
    // @ts-ignore
    url: `/functions/v1/agencies`,
  });
  if (error) throw error;
  return data as { id: string };
}

export async function updateAgency(id: string, name: string) {
  const { data, error } = await (supabase.functions as any).invoke('agencies', {
    method: 'PATCH',
    body: { name },
    // @ts-ignore
    url: `/functions/v1/agencies/${id}`,
  });
  if (error) throw error;
  return data as { ok: boolean };
}

export async function deleteAgency(id: string) {
  const { data, error } = await (supabase.functions as any).invoke('agencies', {
    method: 'DELETE',
    // @ts-ignore
    url: `/functions/v1/agencies/${id}`,
  });
  if (error) throw error;
  return data as unknown as { ok?: boolean };
}

export async function bulkPreviewAgencies(items: Array<{ name: string; ministryId: string }>) {
  const { data, error } = await supabase.functions.invoke('agencies', {
    body: { action: 'bulkPreview', items },
  });
  if (error) throw error;
  return data as { preview: Array<{ index: number; name: string; ministryId: string | null; status: 'create' | 'duplicate' | 'error'; errors: string[] }>; counts: { total: number; create: number; duplicate: number; error: number } };
}

export async function bulkCommitAgencies(items: Array<{ name: string; ministryId: string }>) {
  const { data, error } = await supabase.functions.invoke('agencies', {
    body: { action: 'bulkCommit', items },
  });
  if (error) throw error;
  return data as { created: number; skipped: number; createdIds: string[] };
}
