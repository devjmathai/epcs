import { supabase } from './supabaseClient';

export type SelfRegisterPayload = {
  eventId: string;
  name: string;
  mobile: string;
  email?: string;
  age?: number;
  gender?: 'Male' | 'Female' | 'Other' | 'Prefer not to say';
  category?: 'General' | 'SC/ST' | 'Youth' | 'Women';
};

export async function listRegistrations(eventId: string, opts: { page?: number; pageSize?: number; search?: string } = {}) {
  const params = new URLSearchParams();
  params.set('eventId', eventId);
  if (opts.page) params.set('page', String(opts.page));
  if (opts.pageSize) params.set('pageSize', String(opts.pageSize));
  if (opts.search) params.set('search', opts.search);
  const { data, error } = await supabase.functions.invoke('registrations', {
    method: 'GET',
    headers: { 'Content-Type': 'application/json' },
    // @ts-ignore: supabase-js allows query params via url override
    url: `/functions/v1/registrations?${params.toString()}`,
  } as any);
  if (error) throw error;
  return data as { data: any[]; page: number; pageSize: number; total: number | null };
}

export async function selfRegister(payload: SelfRegisterPayload) {
  const { data, error } = await supabase.functions.invoke('registrations', {
    body: { payload },
  });
  if (error) throw error;
  return data as { registrationId: string };
}

