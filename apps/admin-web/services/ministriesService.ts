import { supabase } from './supabaseClient';

export type Ministry = { id: string; name: string };

export async function listMinistries(opts: { search?: string; page?: number; pageSize?: number } = {}) {
  let query = supabase.from('ministries').select('*');

  if (opts.search) {
    query = query.ilike('name', `%${opts.search}%`);
  }

  query = query.order('name', { ascending: true });

  const { data, error, count } = await query;
  if (error) throw error;

  return {
    data: data || [],
    page: opts.page || 1,
    pageSize: opts.pageSize || 100,
    total: count
  };
}

export async function createMinistry(name: string) {
  const { data, error } = await (supabase.functions as any).invoke('ministries', {
    method: 'POST',
    body: { name },
    // @ts-ignore
    url: `/functions/v1/ministries`,
  });
  if (error) throw error;
  return data as { id: string };
}

export async function updateMinistry(id: string, name: string) {
  const { data, error } = await (supabase.functions as any).invoke('ministries', {
    method: 'PATCH',
    body: { name },
    // @ts-ignore
    url: `/functions/v1/ministries/${id}`,
  });
  if (error) throw error;
  return data as { ok: boolean };
}

export async function deleteMinistry(id: string) {
  const { data, error } = await (supabase.functions as any).invoke('ministries', {
    method: 'DELETE',
    // @ts-ignore
    url: `/functions/v1/ministries/${id}`,
  });
  if (error) throw error;
  return data as unknown as { ok?: boolean };
}
