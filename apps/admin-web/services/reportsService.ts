import { supabase } from './supabaseClient';


export async function getEventParticipantsCount(filters: {
  q?: string;
  ministryId?: string;
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  pageSize?: number;
  sort?: string;
} = {}) {
  const { data, error } = await supabase.functions.invoke('reports', {
    body: { action: 'eventParticipantsCount', filters },
  });
  if (error) throw error;
  return data as { data: any[]; page: number; pageSize: number; total: number | null };
}

export async function getDrilldown(eventId: string) {
  const { data, error } = await supabase.functions.invoke('reports', {
    body: { action: 'drilldown', eventId },
  });
  if (error) throw error;
  return data as { eventId: string; byAgency: any[]; byLocation: any[] };
}

export async function getSelfRegistered(eventId: string, opts: { page?: number; pageSize?: number; sort?: string } = {}) {
  const { data, error } = await supabase.functions.invoke('reports', {
    body: { action: 'selfRegistered', eventId, ...opts },
  });
  if (error) throw error;
  return data as { data: any[]; page: number; pageSize: number; total: number | null };
}

async function getAuthHeaders() {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  const url = (import.meta as any).env?.VITE_SUPABASE_URL as string;
  const anon = (import.meta as any).env?.VITE_SUPABASE_ANON_KEY as string;
  if (!url || !anon || !token) throw new Error('Missing Supabase auth or env');
  return { url, headers: { 'Content-Type': 'application/json', apikey: anon, Authorization: `Bearer ${token}` } };
}

export async function exportEventParticipantsCountCSV(filters: {
  q?: string;
  ministryId?: string;
  dateFrom?: string;
  dateTo?: string;
  sort?: string;
} = {}) {
  const { url, headers } = await getAuthHeaders();
  const res = await fetch(`${url}/functions/v1/reports`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ action: 'exportEventParticipantsCountCSV', filters }),
  });
  if (!res.ok) throw new Error(`Export failed: ${res.status}`);
  const text = await res.text();
  return text;
}

export async function exportSelfRegisteredCSV(eventId: string) {
  const { url, headers } = await getAuthHeaders();
  const res = await fetch(`${url}/functions/v1/reports`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ action: 'exportSelfRegisteredCSV', eventId }),
  });
  if (!res.ok) throw new Error(`Export failed: ${res.status}`);
  const text = await res.text();
  return text;
}
