import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

type ListResponse<T> = {
  data: T[];
  page: number;
  pageSize: number;
  total: number | null;
};

type AssignmentRow = {
  event_id: string;
  user_id: string;
  role: string;
  agency_id?: string | null;
};

type AssignmentDetail = AssignmentRow & {
  name?: string | null;
  email?: string | null;
  agencyName?: string | null;
};

type PreviewRow = {
  name?: string | null;
  email?: string | null;
  mobile?: string | null;
  agencyId?: string | null;
};

const json = (data: any, init: ResponseInit = {}) =>
  new Response(JSON.stringify(data), {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init.headers || {}),
    },
  });

const badRequest = (message: string) => json({ error: { code: "bad_request", message } }, { status: 400 });
const unauthorized = () => json({ error: { code: "unauthorized", message: "Missing or invalid Authorization" } }, { status: 401 });

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

Deno.serve(async (req) => {
  const auth = req.headers.get("Authorization");
  if (!auth || !auth.startsWith("Bearer ")) return unauthorized();

  const url = new URL(req.url);
  const segs = url.pathname.split("/").filter(Boolean);
  const idx = segs.lastIndexOf("assignments");
  const urlEventId = idx >= 0 && segs.length > idx + 1 ? segs[idx + 1] : undefined;

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const supabase = createClient(supabaseUrl, anonKey, { global: { headers: { Authorization: auth } } });
  const admin = serviceKey ? createClient(supabaseUrl, serviceKey) : null;

  async function enrichAssignments(rows: AssignmentRow[]): Promise<AssignmentDetail[]> {
    if (!rows || rows.length === 0) return [];
    const userIds = Array.from(new Set(rows.map((r) => r.user_id)));
    const agencyIds = Array.from(new Set(rows.map((r) => r.agency_id).filter((v): v is string => !!v)));

    // Fetch profiles (name/role) in batch
    // Prefer service role to bypass RLS; fallback to user client (may return only self for non-admin)
    let profs: any[] | null = null;
    try {
      const profClient: any = admin ?? supabase;
      const { data, error } = await profClient
        .from('profiles')
        .select('user_id, full_name')
        .in('user_id', userIds);
      if (!error) profs = data as any[];
    } catch {}
    const nameByUser = new Map<string, string | null>((profs || []).map((p: any) => [p.user_id as string, (p.full_name ?? null) as string | null]));

    // Optionally fetch emails using admin API (service key). Fallback to null if service key missing.
    const emailByUser = new Map<string, string | null>();
    if (admin) {
      for (const uid of userIds) {
        try {
          // @ts-ignore - admin.auth.admin types may vary in deno shim
          const { data: u } = await (admin as any).auth.admin.getUserById(uid);
          emailByUser.set(uid, (u?.user?.email ?? null) as string | null);
        } catch {
          emailByUser.set(uid, null);
        }
      }
    }

    // Fetch agency names if any
    const agencyNameById = new Map<string, string | null>();
    if (agencyIds.length > 0) {
      const { data: ags, error: aerr } = await supabase
        .from('agencies')
        .select('id,name')
        .in('id', agencyIds);
      if (aerr) throw new Error(aerr.message);
      for (const a of ags || []) agencyNameById.set(a.id as string, (a.name ?? null) as string | null);
    }

    return rows.map((r) => ({
      ...r,
      name: nameByUser.get(r.user_id) ?? null,
      email: emailByUser.has(r.user_id) ? emailByUser.get(r.user_id)! : null,
      agencyName: r.agency_id ? agencyNameById.get(r.agency_id) ?? null : null,
    }));
  }

  // GET /assignments?eventId=...
  if (req.method === "GET") {
    const eventId = url.searchParams.get("eventId") || urlEventId;
    if (!eventId) return badRequest("Missing eventId");
    const page = Math.max(1, parseInt(url.searchParams.get("page") || "1", 10));
    const pageSize = Math.min(100, Math.max(1, parseInt(url.searchParams.get("pageSize") || "20", 10)));
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    const { data, error, count } = await supabase
      .from("event_assignments")
      .select("event_id,user_id,role,agency_id", { count: "exact" })
      .eq("event_id", eventId)
      .range(from, to);
    if (error) return json({ error: { code: "query_failed", message: error.message } }, { status: 400 });

    let enriched: AssignmentDetail[] = [];
    try { enriched = await enrichAssignments((data ?? []) as AssignmentRow[]); }
    catch (e) { return json({ error: { code: "enrich_failed", message: (e as Error).message } }, { status: 400 }); }

    const resp: ListResponse<AssignmentDetail> = { data: enriched, page, pageSize, total: count ?? null };
    return json(resp);
  }

  if (req.method !== "POST") return badRequest("Unsupported method");

  type Body =
    | { action: "list"; eventId: string; page?: number; pageSize?: number }
    | { action: "assign"; eventId: string; userId: string; role?: string }
    | { action: "unassign"; eventId: string; userId: string }
    | { action: "bulkPreview"; rows: PreviewRow[] }
    | { action: "bulkCommit"; eventId: string; userIds: string[]; role?: string }
    | { action: "setAgency"; eventId: string; userId: string; agencyId: string | null }
    | { action: "bulkSetAgency"; eventId: string; items: { userId: string; agencyId: string | null }[] };

  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch (_e) {
    return badRequest("Invalid JSON body");
  }

  if (!body?.action) return badRequest("Missing action");

  if (body.action === "list") {
    const page = Math.max(1, Number(body.page ?? 1));
    const pageSize = Math.min(100, Math.max(1, Number(body.pageSize ?? 20)));
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;
    const { data, error, count } = await supabase
      .from("event_assignments")
      .select("event_id,user_id,role,agency_id", { count: "exact" })
      .eq("event_id", body.eventId)
      .range(from, to);
    if (error) return json({ error: { code: "query_failed", message: error.message } }, { status: 400 });

    let enriched: AssignmentDetail[] = [];
    try { enriched = await enrichAssignments((data ?? []) as AssignmentRow[]); }
    catch (e) { return json({ error: { code: "enrich_failed", message: (e as Error).message } }, { status: 400 }); }
    return json({ data: enriched, page, pageSize, total: count ?? null });
  }

  if (body.action === "assign") {
    const row = { event_id: body.eventId, user_id: body.userId, role: body.role ?? "manager" };
    const { error } = await supabase.from("event_assignments").upsert(row as any, { onConflict: "event_id,user_id", ignoreDuplicates: true });
    if (error) return json({ error: { code: "assign_failed", message: error.message } }, { status: 400 });
    return json({ ok: true });
  }

  if (body.action === "unassign") {
    const { error } = await supabase.from("event_assignments").delete().match({ event_id: body.eventId, user_id: body.userId });
    if (error) return json({ error: { code: "unassign_failed", message: error.message } }, { status: 400 });
    return json({ ok: true });
  }

  if (body.action === "bulkCommit") {
    if (!body.userIds || body.userIds.length === 0) return badRequest("userIds is required");
    const role = body.role ?? "manager";
    const rows = [...new Set(body.userIds)].map((uid) => ({ event_id: body.eventId, user_id: uid, role }));
    const { error } = await supabase.from("event_assignments").upsert(rows as any, { onConflict: "event_id,user_id", ignoreDuplicates: true });
    if (error) return json({ error: { code: "bulk_commit_failed", message: error.message } }, { status: 400 });
    return json({ assigned: rows.length });
  }

  if (body.action === "setAgency") {
    const b = body as Extract<typeof body, { action: "setAgency" }>;
    const patch: any = { agency_id: b.agencyId ?? null };
    const { error } = await supabase
      .from("event_assignments")
      .update(patch)
      .match({ event_id: b.eventId, user_id: b.userId });
    if (error) return json({ error: { code: "set_agency_failed", message: error.message } }, { status: 400 });
    return json({ ok: true });
  }

  if (body.action === "bulkSetAgency") {
    const b = body as Extract<typeof body, { action: "bulkSetAgency" }>;
    if (!b.items || b.items.length === 0) return badRequest("items is required");
    let updated = 0;
    for (const it of b.items) {
      const { error } = await supabase
        .from("event_assignments")
        .update({ agency_id: it.agencyId ?? null })
        .match({ event_id: b.eventId, user_id: it.userId });
      if (error) return json({ error: { code: "bulk_set_agency_failed", message: error.message } }, { status: 400 });
      updated++;
    }
    return json({ updated });
  }

  if (body.action === "bulkPreview") {
    const rows = body.rows || [];
    const uniqueAgencyIds = Array.from(new Set(rows.map((r) => r.agencyId).filter((v): v is string => !!v)));
    let validAgencies = new Set<string>();
    if (uniqueAgencyIds.length > 0) {
      const { data, error } = await supabase.from("agencies").select("id").in("id", uniqueAgencyIds);
      if (error) return json({ error: { code: "agency_lookup_failed", message: error.message } }, { status: 400 });
      validAgencies = new Set((data ?? []).map((d: any) => d.id as string));
    }

    const preview = rows.map((r, i) => {
      const errs: string[] = [];
      if (!r.email) errs.push("Missing email");
      else if (!isValidEmail(r.email)) errs.push("Invalid email");
      if (r.agencyId && !validAgencies.has(r.agencyId)) errs.push("Unknown agencyId");
      return {
        index: i,
        name: r.name ?? null,
        email: r.email ?? null,
        mobile: r.mobile ?? null,
        agencyId: r.agencyId ?? null,
        status: errs.length ? "error" : "ok",
        errors: errs,
        normalized: errs.length ? null : { userId: null },
      };
    });
    return json({ preview, errors: preview.filter((p: any) => p.status === "error").map((p: any) => ({ row: p.index, message: p.errors.join(", ") })) });
  }

  return badRequest("Unsupported action");
});
