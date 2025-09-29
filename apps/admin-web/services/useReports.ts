import { useQuery } from '@tanstack/react-query';
import { getEventParticipantsCount, getSelfRegistered, getDrilldown } from './reportsService';

export function useEventCounts(filters: { q?: string; ministryId?: string; date?: string }) {
  return useQuery({
    queryKey: ['reports', 'counts', filters],
    queryFn: async () => {
      const { data } = await getEventParticipantsCount({
        q: filters.q,
        ministryId: filters.ministryId,
        dateFrom: filters.date,
        dateTo: filters.date,
        page: 1,
        pageSize: 100,
      });
      return data || [];
    },
    staleTime: 30_000,
  });
}

export function useSelfRegistered(eventId: string | undefined) {
  return useQuery({
    queryKey: ['reports', 'self', eventId],
    enabled: !!eventId,
    queryFn: async () => (await getSelfRegistered(eventId!, { page: 1, pageSize: 100 })).data || [],
  });
}

export function useDrilldown(eventId: string | undefined) {
  return useQuery({
    queryKey: ['reports', 'drilldown', eventId],
    enabled: !!eventId,
    queryFn: async () => getDrilldown(eventId!),
  });
}
