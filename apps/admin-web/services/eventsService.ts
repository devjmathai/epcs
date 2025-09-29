import { supabase } from './supabaseClient';

export type ListEventsFilters = {
  q?: string;
  ministryId?: string;
  status?: string; // comma-separated per API-DOC
  dateFrom?: string; // ISO 8601
  dateTo?: string;   // ISO 8601
  page?: number;
  pageSize?: number;
  sort?: string; // e.g., startAt:desc
};

export async function listEvents(filters: ListEventsFilters = {}) {
  try {
    const { data, error } = await supabase.functions.invoke('events', {
      body: { action: 'list', filters },
    });
    if (error) throw error;
    return data as { data: any[]; page: number; pageSize: number; total: number | null };
  } catch (error) {
    console.log('Edge Function failed, using direct database query:', error);

    // Fallback to direct database query
    let query = supabase
      .from('events')
      .select(`
        *,
        ministry:ministries(name)
      `);

    // Apply filters
    if (filters.q) {
      query = query.ilike('title', `%${filters.q}%`);
    }
    if (filters.ministryId) {
      query = query.eq('ministry_id', filters.ministryId);
    }
    if (filters.status) {
      const statuses = filters.status.split(',').map(s => s.trim());
      query = query.in('status', statuses);
    }
    if (filters.dateFrom) {
      query = query.gte('start_at', filters.dateFrom);
    }
    if (filters.dateTo) {
      query = query.lte('start_at', filters.dateTo);
    }

    // Pagination
    const page = filters.page || 1;
    const pageSize = filters.pageSize || 20;
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    query = query.range(from, to);

    // Sorting
    if (filters.sort) {
      const [field, direction] = filters.sort.split(':');
      query = query.order(field, { ascending: direction !== 'desc' });
    } else {
      query = query.order('created_at', { ascending: false });
    }

    const { data: events, error: dbError } = await query;
    if (dbError) throw dbError;

    return {
      data: events || [],
      page,
      pageSize,
      total: null // We don't have total count from range query
    };
  }
}

export async function getEvent(id: string) {
  const { data, error } = await supabase
    .from('events')
    .select(`
      *,
      ministry:ministries(name)
    `)
    .eq('id', id)
    .single();

  if (error) throw error;
  return data;
}

export async function createEvent(payload: any) {
  const { data, error } = await supabase.functions.invoke('events', {
    body: { action: 'create', payload },
  });
  if (error) throw error;
  return data as { id: string };
}

export async function updateEvent(id: string, payload: any) {
  const { data, error } = await supabase.functions.invoke('events', {
    body: { action: 'update', id, payload },
  });
  if (error) throw error;
  return data as { ok: boolean };
}

export async function deleteEvent(id: string) {
  const { data, error } = await supabase.functions.invoke('events', {
    body: { action: 'delete', id },
  });
  if (error) throw error;
  return data as { ok: boolean };
}

export async function publishEvent(id: string) {
  const { data, error } = await supabase.functions.invoke('events', {
    body: { action: 'publish', id },
  });
  if (error) throw error;
  return data as { status: 'published' };
}

export async function archiveEvent(id: string) {
  const { data, error } = await supabase.functions.invoke('events', {
    body: { action: 'archive', id },
  });
  if (error) throw error;
  return data as { status: 'archived' };
}

