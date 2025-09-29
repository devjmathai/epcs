import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Event } from '@epcs/types';
import { listEvents, getEvent, createEvent, updateEvent, deleteEvent, publishEvent, archiveEvent, ListEventsFilters } from './eventsService';

function mapStatus(s: string | undefined): Event['status'] {
  const v = (s || '').toLowerCase();
  switch (v) {
    case 'draft': return 'Draft' as any;
    case 'pending': return 'Pending' as any;
    case 'approved': return 'Approved' as any;
    case 'published': return 'Published' as any;
    case 'ongoing': return 'Ongoing' as any;
    case 'completed': return 'Completed' as any;
    case 'archived': return 'Archived' as any;
    default: return 'Draft' as any;
  }
}

function mapApiEvent(e: any): Event {
  return {
    id: e.id,
    title: e.title,
    ministry: e.ministry?.name || e.ministry_id || '-',
    date: e.start_at ? String(e.start_at).slice(0, 10) : '',
    status: mapStatus(e.status),
    assignedManagers: Array.isArray(e.assigned_managers) ? e.assigned_managers : [],
    location: { city: e.venue || '-', state: '-' },
    description: e.description || '',
    expectedParticipants: e.expected_participants ?? 0,
    selfRegisteredParticipants: 0,
    aiCount: e.ai_count ?? undefined,
    confidence: e.ai_confidence ?? undefined,
  };
}

export function useEventsList(filters: ListEventsFilters) {
  return useQuery({
    queryKey: ['events', filters],
    queryFn: async () => {
      const res = await listEvents(filters);
      const list = (res?.data || []).map(mapApiEvent) as Event[];
      return list;
    },
    staleTime: 30_000,
  });
}

export function useEvent(id?: string) {
  return useQuery({
    queryKey: ['event', id],
    enabled: !!id,
    queryFn: async () => mapApiEvent(await getEvent(id!)),
  });
}

export function useCreateEvent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: any) => createEvent(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['events'] }),
  });
}

export function useUpdateEvent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: any }) => updateEvent(id, payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['events'] }),
  });
}

export function useDeleteEvent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteEvent(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['events'] }),
  });
}

export function usePublishEvent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => publishEvent(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['events'] }),
  });
}

export function useArchiveEvent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => archiveEvent(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['events'] }),
  });
}
