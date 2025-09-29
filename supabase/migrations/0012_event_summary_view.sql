-- 0012: Consolidated event summary view for listing efficiency

create or replace view public.v_event_summary as
select
  e.id,
  e.title,
  e.ministry_id,
  e.description,
  e.venue,
  e.start_at,
  e.end_at,
  e.status,
  e.expected_participants,
  e.location_id,
  coalesce(sr.self_registered, 0)::bigint as self_registered,
  lai.count as ai_count,
  lai.confidence as confidence
from public.events e
left join public.v_event_self_registered_counts sr on sr.event_id = e.id
left join public.v_event_latest_ai lai on lai.event_id = e.id;

