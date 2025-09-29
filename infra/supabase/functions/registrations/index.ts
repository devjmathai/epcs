import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

type ListResponse<T> = { data: T[]; page: number; pageSize: number; total: number | null };

type CreatePayload = {
  eventId: string;
  name: string;
  mobile: string;
  email?: string | null;
  age?: number | null;
  gender?: "Male" | "Female" | "Other" | "Prefer not to say" | null;
  category?: "General" | "SC/ST" | "Youth" | "Women" | null;
};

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

  // GET list participants for an event
  if (req.method === "GET") {
    const eventId = url.searchParams.get("eventId");
    if (!eventId) return badRequest("Missing eventId");
    const page = Math.max(1, parseInt(url.searchParams.get("page") || "1", 10));
    const pageSize = Math.min(100, Math.max(1, parseInt(url.searchParams.get("pageSize") || "20", 10)));
    const search = url.searchParams.get("search");

    let query = supabase
      .from("registrations")
      .select("id,event_id,participant_id,registered_at,participants:participant_id ( id,name,email,mobile,age,gender,category )", { count: "exact" })
      .eq("event_id", eventId)
      .order("registered_at", { ascending: false });

    if (search) {
      // filter by participant name or mobile (simple contains match)
      query = query.or(
        `participants.name.ilike.%${search}%,participants.mobile.ilike.%${search}%,participants.email.ilike.%${search}%`
      );
    }

    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;
    const { data, error, count } = await query.range(from, to);
    if (error) return json({ error: { code: "query_failed", message: error.message } }, { status: 400 });

    // Flatten participants nested row
    const rows = (data || []).map((r: any) => ({
      id: r.id,
      eventId: r.event_id,
      participantId: r.participant_id,
      registeredAt: r.registered_at,
      name: r.participants?.name ?? null,
      email: r.participants?.email ?? null,
      mobile: r.participants?.mobile ?? null,
      age: r.participants?.age ?? null,
      gender: r.participants?.gender ?? null,
      category: r.participants?.category ?? null,
    }));

    const resp: ListResponse<any> = { data: rows, page, pageSize, total: count ?? null };
    return json(resp);
  }

  // POST - create registration (self-registration)
  if (req.method === "POST") {
    let body: { action?: string; payload?: CreatePayload; id?: string } = {};
    try {
      body = (await req.json()) as any;
    } catch (_e) {
      return badRequest("Invalid JSON body");
    }

    if (body.action === 'get') {
      if (!body.id) return badRequest('Missing id');
      const { data, error } = await supabase
        .from('registrations')
        .select('id,event_id,participant_id,registered_at,participants:participant_id ( id,name,email,mobile,age,gender,category )')
        .eq('id', body.id)
        .maybeSingle();
      if (error) return json({ error: { code: 'query_failed', message: error.message } }, { status: 400 });
      if (!data) return json({ error: { code: 'not_found', message: 'Not found' } }, { status: 404 });
      const row: any = data;
      return json({
        id: row.id,
        eventId: row.event_id,
        participantId: row.participant_id,
        registeredAt: row.registered_at,
        participant: {
          id: row.participants?.id ?? null,
          name: row.participants?.name ?? null,
          email: row.participants?.email ?? null,
          mobile: row.participants?.mobile ?? null,
          age: row.participants?.age ?? null,
          gender: row.participants?.gender ?? null,
          category: row.participants?.category ?? null,
        }
      });
    }

    if (!body.payload) return badRequest("Missing payload");
    const p = body.payload;
    if (!p.eventId) return badRequest("Missing eventId");
    if (!p.name) return badRequest("Missing name");
    if (!p.mobile && !p.email) return badRequest("Provide at least mobile or email");

    // optional: validate event exists
    const { data: ev, error: eErr } = await supabase.from("events").select("id,status").eq("id", p.eventId).single();
    if (eErr || !ev) return json({ error: { code: "event_not_found", message: "Event not found" } }, { status: 404 });

    // Try to reuse participant by email or mobile if found
    let participantId: string | null = null;
    if (p.email || p.mobile) {
      let q = supabase.from("participants").select("id").limit(1);
      if (p.email && p.mobile) q = q.or(`email.eq.${p.email},mobile.eq.${p.mobile}`);
      else if (p.email) q = q.eq("email", p.email);
      else if (p.mobile) q = q.eq("mobile", p.mobile);
      const { data: pr } = await q;
      if (pr && pr.length > 0) participantId = pr[0].id;
    }

    if (!participantId) {
      const { data: created, error: pErr } = await supabase
        .from("participants")
        .insert([
          {
            name: p.name,
            email: p.email ?? null,
            mobile: p.mobile ?? null,
            age: p.age ?? null,
            gender: p.gender ?? null,
            category: p.category ?? null,
          },
        ])
        .select("id")
        .single();
      if (pErr) return json({ error: { code: "participant_create_failed", message: pErr.message } }, { status: 400 });
      participantId = created!.id as string;
    }

    const { data: reg, error: rErr } = await supabase
      .from("registrations")
      .insert([{ event_id: p.eventId, participant_id: participantId }])
      .select("id")
      .single();
    if (rErr) return json({ error: { code: "registration_failed", message: rErr.message } }, { status: 400 });

    return json({ registrationId: reg!.id });
  }

  return badRequest("Unsupported method");
});

