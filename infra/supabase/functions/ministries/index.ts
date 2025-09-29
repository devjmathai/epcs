import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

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

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY")!,
    { global: { headers: { Authorization: auth } } }
  );

  const url = new URL(req.url);
  const seg = url.pathname.split("/").filter(Boolean);
  const id = seg.length > 2 ? seg[2] : undefined; // /ministries/:id

  if (req.method === "GET") {
    const search = url.searchParams.get("search");
    const page = Math.max(1, parseInt(url.searchParams.get("page") || "1", 10));
    const pageSize = Math.min(100, Math.max(1, parseInt(url.searchParams.get("pageSize") || "20", 10)));
    let q = supabase.from("ministries").select("*", { count: "exact" }).order("name", { ascending: true });
    if (search) q = q.ilike("name", `%${search}%`);
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;
    const { data, error, count } = await q.range(from, to);
    if (error) return json({ error: { code: "query_failed", message: error.message } }, { status: 400 });
    return json({ data: data ?? [], page, pageSize, total: count ?? null });
  }

  if (req.method === "POST") {
    const body = await req.json().catch(() => ({}));
    if (!body?.name) return badRequest("Missing name");
    const { data, error } = await supabase.from("ministries").insert([{ name: body.name }]).select("id").single();
    if (error) return json({ error: { code: "create_failed", message: error.message } }, { status: 400 });
    return json({ id: data!.id });
  }

  if (req.method === "PATCH") {
    if (!id) return badRequest("Missing id");
    const body = await req.json().catch(() => ({}));
    const { error } = await supabase.from("ministries").update({ name: body?.name }).eq("id", id);
    if (error) return json({ error: { code: "update_failed", message: error.message } }, { status: 400 });
    return json({ ok: true });
  }

  if (req.method === "DELETE") {
    if (!id) return badRequest("Missing id");
    const { error } = await supabase.from("ministries").delete().eq("id", id);
    if (error) return json({ error: { code: "delete_failed", message: error.message } }, { status: 400 });
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  return badRequest("Unsupported method");
});

