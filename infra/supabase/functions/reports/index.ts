import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

type ListResponse<T> = { data: T[]; page: number; pageSize: number; total: number | null };

const corsHeaders: HeadersInit = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const json = (data: any, init: ResponseInit = {}) =>
  new Response(JSON.stringify(data), {
    ...init,
    headers: { "Content-Type": "application/json", ...corsHeaders, ...(init.headers || {}) },
  });

const badRequest = (message: string) => json({ error: { code: "bad_request", message } }, { status: 400 });
const unauthorized = () => json({ error: { code: "unauthorized", message: "Missing or invalid Authorization" } }, { status: 401 });

function parseSort(sort?: string | null) {
  if (!sort) return { column: "start_at", ascending: false } as const;
  const [field, dirRaw] = (sort || '').split(":");
  const dir = (dirRaw || "desc").toLowerCase();
  let column = field;
  if (field === "date") column = "start_at";
  if (field === "title") column = "title";
  return { column, ascending: dir !== "desc" } as const;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const auth = req.headers.get("Authorization");
  if (!auth || !auth.startsWith("Bearer ")) return unauthorized();

  const url = new URL(req.url);
  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY")!,
    { global: { headers: { Authorization: auth } } }
  );

  if (req.method !== "POST") return badRequest("Use POST with action");

  type Body =
    | { action: "eventParticipantsCount"; filters?: { q?: string; ministryId?: string; dateFrom?: string; dateTo?: string; page?: number; pageSize?: number; sort?: string } }
    | { action: "drilldown"; eventId: string }
    | { action: "selfRegistered"; eventId: string; page?: number; pageSize?: number; sort?: string }
    | { action: "exportEventParticipantsCountCSV"; filters?: { q?: string; ministryId?: string; dateFrom?: string; dateTo?: string; sort?: string } }
    | { action: "exportSelfRegisteredCSV"; eventId: string };

  let body: Body;
  try { body = (await req.json()) as Body; } catch { return badRequest("Invalid JSON body"); }
  if (!body?.action) return badRequest("Missing action");

  if (body.action === "eventParticipantsCount") {
    const f = body.filters || {};
    const page = Math.max(1, Number(f.page ?? 1));
    const pageSize = Math.min(100, Math.max(1, Number(f.pageSize ?? 20)));
    const sort = parseSort(f.sort || null);

    let q = supabase
      .from("v_event_summary")
      .select("id,title,ministry_id,start_at,expected_participants,self_registered,ai_count,confidence", { count: "exact" })
      .order(sort.column, { ascending: sort.ascending });
    if (f.q) q = q.ilike("title", `%${f.q}%`);
    if (f.ministryId) q = q.eq("ministry_id", f.ministryId);
    if (f.dateFrom) q = q.gte("start_at", f.dateFrom);
    if (f.dateTo) q = q.lte("start_at", f.dateTo);

    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;
    const { data: rows, error, count } = await q.range(from, to);
    if (error) return json({ error: { code: "events_query_failed", message: error.message } }, { status: 400 });

    const results = (rows || []).map((e: any) => ({
      eventId: e.id,
      title: e.title,
      ministryId: e.ministry_id,
      date: e.start_at ? String(e.start_at).slice(0, 10) : null,
      expected: e.expected_participants ?? 0,
      selfRegistered: e.self_registered ?? 0,
      aiHeadcount: e.ai_count != null ? { count: e.ai_count, confidence: e.confidence ?? null, status: "Verified" } : null,
    }));

    const resp: ListResponse<any> = { data: results, page, pageSize, total: count ?? null };
    return json(resp);
  }

  if (body.action === "exportEventParticipantsCountCSV") {
    const res = await (await fetch(req.url, { method: "POST", headers: req.headers, body: JSON.stringify({ action: "eventParticipantsCount", filters: (body as any).filters || {} }) })).json();
    const rows = (res?.data || []) as any[];
    const header = ["Event Title","MinistryId","Date","Expected","SelfRegistered","AI Headcount","Confidence"];
    const lines = [header.join(","), ...rows.map(r => [r.title, r.ministryId ?? "", r.date ?? "", r.expected ?? 0, r.selfRegistered ?? 0, r.aiHeadcount?.count ?? "", r.aiHeadcount?.confidence ?? ""].map(v => `"${String(v).replace(/"/g,'""')}"`).join(","))];
    return new Response(lines.join("\n"), { headers: { "Content-Type": "text/csv", ...corsHeaders } });
  }

  if (body.action === "drilldown") {
    const eventId = (body as any).eventId;
    if (!eventId) return badRequest("Missing eventId");
    // byLocation from pre-aggregated view
    const { data: locRows, error: locErr } = await supabase
      .from("v_event_ai_by_location")
      .select("ai_count,location_id,locations:location_id ( id,name,level,parent_id )")
      .eq("event_id", eventId);
    if (locErr) return json({ error: { code: "query_failed", message: locErr.message } }, { status: 400 });
    const byLocation = (locRows || []).map((r: any) => ({
      locationId: r.location_id || 'unknown',
      location: r.locations?.name || 'Unknown',
      count: r.ai_count || 0,
      status: 'Verified',
    }));

    // byAgency from pre-aggregated view
    const { data: agRows, error: agErr } = await supabase
      .from('v_event_ai_by_agency')
      .select('ai_count, agency_id, agencies:agency_id(name)')
      .eq('event_id', eventId);
    if (agErr) return json({ error: { code: 'query_failed', message: agErr.message } }, { status: 400 });
    const byAgency = (agRows || []).map((r: any) => ({
      agencyId: r.agency_id || 'unknown',
      agency: r.agencies?.name || 'Unknown',
      count: r.ai_count || 0,
      status: 'Verified',
    }));

    return json({ eventId, byAgency, byLocation });
  }

  if (body.action === "selfRegistered") {
    const { eventId, page = 1, pageSize = 20 } = body as any;
    if (!eventId) return badRequest("Missing eventId");
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;
    const { data, error, count } = await supabase
      .from("registrations")
      .select("registered_at, participants:participant_id ( id,name,mobile,email,age,gender,category )", { count: "exact" })
      .eq("event_id", eventId)
      .order("registered_at", { ascending: false })
      .range(from, to);
    if (error) return json({ error: { code: "query_failed", message: error.message } }, { status: 400 });
    const rows = (data || []).map((r: any) => ({
      participantId: r.participants?.id ?? null,
      name: r.participants?.name ?? null,
      mobile: r.participants?.mobile ?? null,
      email: r.participants?.email ?? null,
      age: r.participants?.age ?? null,
      gender: r.participants?.gender ?? null,
      category: r.participants?.category ?? null,
      registeredAt: r.registered_at,
    }));
    const resp: ListResponse<any> = { data: rows, page, pageSize, total: count ?? null };
    return json(resp);
  }

  if (body.action === "exportSelfRegisteredCSV") {
    const { eventId } = body as any;
    if (!eventId) return badRequest("Missing eventId");
    const resp = await (await fetch(req.url, { method: "POST", headers: req.headers, body: JSON.stringify({ action: "selfRegistered", eventId, page: 1, pageSize: 1000 }) })).json();
    const rows = (resp?.data || []) as any[];
    const header = ["Name","Mobile","Email","Age","Gender","Category","Registered At"];
    const lines = [header.join(","), ...rows.map(p => [p.name ?? "", p.mobile ?? "", p.email ?? "", p.age ?? "", p.gender ?? "", p.category ?? "", p.registeredAt ?? ""].map(v => `"${String(v).replace(/"/g,'""')}"`).join(","))];
    return new Response(lines.join("\n"), { headers: { "Content-Type": "text/csv", ...corsHeaders } });
  }

  return badRequest("Unsupported action");
});
