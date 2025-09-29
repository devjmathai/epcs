import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

type ListResponse<T> = {
  data: T[];
  page: number;
  pageSize: number;
  total: number | null;
};

type EventRow = {
  id: string;
  title: string;
  ministry_id: string | null;
  description: string | null;
  venue: string | null;
  start_at: string | null;
  end_at: string | null;
  status: string;
  expected_participants: number | null;
  location_id: string | null;
  created_at: string;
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

function parseSort(sort?: string | null) {
  if (!sort) return { column: "created_at", ascending: false } as const;
  const [field, dirRaw] = sort.split(":");
  const dir = (dirRaw || "desc").toLowerCase();
  let column = field;
  if (field === "startAt") column = "start_at";
  else if (field === "endAt") column = "end_at";
  else if (field === "createdAt") column = "created_at";
  return { column, ascending: dir !== "desc" } as const;
}

Deno.serve(async (req) => {
  const auth = req.headers.get("Authorization");
  if (!auth || !auth.startsWith("Bearer ")) return unauthorized();

  const url = new URL(req.url);
  const segments = url.pathname.split("/").filter(Boolean);
  const evIdx = segments.lastIndexOf("events");
  const id = evIdx >= 0 && segments.length > evIdx + 1 ? segments[evIdx + 1] : undefined;

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY")!,
    { global: { headers: { Authorization: auth } } }
  );

  // GET /events (list)
  if (req.method === "GET" && id === undefined) {
    const qParam = url.searchParams.get("q");
    const ministryId = url.searchParams.get("ministryId");
    const statusParam = url.searchParams.get("status");
    const dateFrom = url.searchParams.get("dateFrom");
    const dateTo = url.searchParams.get("dateTo");
    const page = parseInt(url.searchParams.get("page") || "1", 10);
    const pageSize = Math.min(parseInt(url.searchParams.get("pageSize") || "20", 10), 100);
    const sort = parseSort(url.searchParams.get("sort"));

    let query = supabase.from("events").select("*", { count: "exact" }).order(sort.column, { ascending: sort.ascending });

    if (qParam) query = query.ilike("title", `%${qParam}%`);
    if (ministryId) query = query.eq("ministry_id", ministryId);
    if (statusParam) {
      const statuses = statusParam.split(",").map((s) => s.trim()).filter(Boolean);
      if (statuses.length > 0) query = query.in("status", statuses as any);
    }
    if (dateFrom) query = query.gte("start_at", dateFrom);
    if (dateTo) query = query.lte("start_at", dateTo);

    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;
    const { data, error, count } = await query.range(from, to);
    if (error) return json({ error: { code: "query_failed", message: error.message } }, { status: 400 });

    const resp: ListResponse<EventRow> = {
      data: (data ?? []) as EventRow[],
      page,
      pageSize,
      total: count ?? null,
    };
    return json(resp);
  }

  // GET /events/:id
  if (req.method === "GET" && id) {
    const { data, error } = await supabase.from("events").select("*").eq("id", id).single();
    if (error) return json({ error: { code: "not_found", message: error.message } }, { status: 404 });
    return json(data);
  }

  // POST: invoked via supabase-js functions.invoke. Supports multiple actions.
  if (req.method === "POST") {
    type ListFilters = {
      q?: string | null;
      ministryId?: string | null;
      status?: string | null;
      dateFrom?: string | null;
      dateTo?: string | null;
      page?: number | null;
      pageSize?: number | null;
      sort?: string | null;
    };
    type CreatePayload = {
      title: string;
      ministryId?: string | null;
      description?: string | null;
      venue?: string | null;
      startAt?: string | null;
      endAt?: string | null;
      expectedParticipants?: number | null;
      locationId?: string | null;
      bannerPath?: string | null;
    };
    type UpdatePayload = Partial<CreatePayload>;
    type Body = {
      action: "list" | "get" | "create" | "update" | "delete" | "publish" | "archive";
      id?: string;
      filters?: ListFilters;
      payload?: CreatePayload | UpdatePayload;
    };

    let body: Body;
    try {
      body = (await req.json()) as Body;
    } catch (_e) {
      return badRequest("Invalid JSON body");
    }

    if (!body?.action) return badRequest("Missing action");

    // Helpers
    const toSnake = (p: any) => ({
      title: p.title,
      ministry_id: p.ministryId ?? null,
      description: p.description ?? null,
      venue: p.venue ?? null,
      start_at: p.startAt ?? null,
      end_at: p.endAt ?? null,
      expected_participants: p.expectedParticipants ?? null,
      location_id: p.locationId ?? null,
      banner_path: p.bannerPath ?? null,
    });

    if (body.action === "list") {
      const f = body.filters || {};
      const page = Math.max(1, Number(f.page ?? 1));
      const pageSize = Math.min(100, Math.max(1, Number(f.pageSize ?? 20)));
      const sort = parseSort(f.sort || null);
      let query = supabase.from("events").select("*", { count: "exact" }).order(sort.column, { ascending: sort.ascending });
      if (f.q) query = query.ilike("title", `%${f.q}%`);
      if (f.ministryId) query = query.eq("ministry_id", f.ministryId);
      if (f.status) query = query.in("status", (f.status.split(",").map((s) => s.trim())) as any);
      if (f.dateFrom) query = query.gte("start_at", f.dateFrom);
      if (f.dateTo) query = query.lte("start_at", f.dateTo);
      const from = (page - 1) * pageSize;
      const to = from + pageSize - 1;
      const { data, error, count } = await query.range(from, to);
      if (error) return json({ error: { code: "query_failed", message: error.message } }, { status: 400 });
      return json({ data: data ?? [], page, pageSize, total: count ?? null });
    }

    if (body.action === "get") {
      if (!body.id) return badRequest("Missing id");
      const { data, error } = await supabase.from("events").select("*").eq("id", body.id).single();
      if (error) return json({ error: { code: "not_found", message: error.message } }, { status: 404 });
      return json(data);
    }

    if (body.action === "create") {
      const p = body.payload as CreatePayload | undefined;
      if (!p?.title) return badRequest("Missing title");
      const { data, error } = await supabase.from("events").insert([toSnake(p)]).select("id").single();
      if (error) return json({ error: { code: "create_failed", message: error.message } }, { status: 400 });
      return json({ id: data!.id });
    }

    if (body.action === "update") {
      if (!body.id) return badRequest("Missing id");
      const p = body.payload as UpdatePayload | undefined;
      if (!p || Object.keys(p).length === 0) return badRequest("Missing payload");
      const { error } = await supabase.from("events").update(toSnake(p)).eq("id", body.id);
      if (error) return json({ error: { code: "update_failed", message: error.message } }, { status: 400 });
      return json({ ok: true });
    }

    if (body.action === "delete") {
      if (!body.id) return badRequest("Missing id");
      const { error } = await supabase.from("events").delete().eq("id", body.id);
      if (error) return json({ error: { code: "delete_failed", message: error.message } }, { status: 400 });
      return json({ ok: true });
    }

    if (body.action === "publish" || body.action === "archive") {
      if (!body.id) return badRequest("Missing id");
      const status = body.action === "publish" ? "published" : "archived";
      const { error } = await supabase.from("events").update({ status }).eq("id", body.id);
      if (error) return json({ error: { code: "status_failed", message: error.message } }, { status: 400 });
      return json({ status });
    }

    return badRequest("Unsupported action");
  }

  return badRequest("Unsupported route or method");
});
