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

type SetBody = {
  action: "set" | "get";
  userId: string;
  role?: "admin" | "ministry" | "manager" | "participant";
  ministryId?: string | null;
  status?: "Active" | "Inactive";
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const auth = req.headers.get("Authorization");
  if (!auth || !auth.startsWith("Bearer ")) return unauthorized();

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;

  const asUser = createClient(supabaseUrl, anonKey, { global: { headers: { Authorization: auth } } });

  if (req.method !== "POST") return badRequest("Unsupported method");
  let body: SetBody;
  try { body = await req.json(); } catch { return badRequest("Invalid JSON body"); }
  if (!body?.action) return badRequest("Missing action");

  if (body.action === "get") {
    if (!body.userId) return badRequest("Missing userId");
    const { data, error } = await asUser.from('profiles').select('user_id, role, ministry_id, status').eq('user_id', body.userId).maybeSingle();
    if (error) return json({ error: { code: 'query_failed', message: error.message } }, { status: 400 });
    return json({ profile: data });
  }

  if (body.action === "set") {
    if (!body.userId) return badRequest("Missing userId");
    const row: any = { user_id: body.userId };
    if (body.role !== undefined) {
      const allowed = new Set(["admin","ministry","manager","participant"]);
      if (body.role !== null && !allowed.has(body.role)) return badRequest("Invalid role");
      row.role = body.role;
    }
    if (body.ministryId !== undefined) {
      row.ministry_id = body.ministryId ?? null;
    }
    if (body.status !== undefined) {
      const allowedStatus = new Set(["Active","Inactive"]);
      if (!allowedStatus.has(body.status)) return badRequest("Invalid status");
      row.status = body.status;
    }
    // Upsert: relies on RLS policy (admin-only for other users) to enforce admin-only access
    const { error } = await asUser.from('profiles').upsert(row);
    if (error) return json({ error: { code: 'update_failed', message: error.message } }, { status: 400 });
    return json({ ok: true });
  }

  return badRequest("Unsupported action");
});

