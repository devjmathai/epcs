import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders: HeadersInit = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-cron-secret",
};

const json = (data: any, init: ResponseInit = {}) =>
  new Response(JSON.stringify(data), {
    ...init,
    headers: { "Content-Type": "application/json", ...corsHeaders, ...(init.headers || {}) },
  });

const badRequest = (message: string) => json({ error: { code: "bad_request", message } }, { status: 400 });
const unauthorized = () => json({ error: { code: "unauthorized", message: "Missing or invalid authorization" } }, { status: 401 });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST" && req.method !== "GET") return badRequest("Unsupported method");

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceKey) {
    return json({ error: { code: "server_config", message: "Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY" } }, { status: 500 });
  }

  // Allow either: Bearer token (any authenticated user) OR x-cron-secret header
  const auth = req.headers.get("Authorization");
  const cronSecret = req.headers.get("x-cron-secret");
  const expectedCronSecret = Deno.env.get("CRON_SECRET");
  const isCron = !!cronSecret && expectedCronSecret && cronSecret === expectedCronSecret;
  const isUser = !!auth && auth.startsWith("Bearer ");
  if (!isCron && !isUser) return unauthorized();

  const admin = createClient(supabaseUrl, serviceKey);
  // Prefer calling the SQL function; fallback to refreshing each MV in case the function is absent
  let usedRpc = false;
  try {
    const { error } = await admin.rpc("refresh_report_materialized_views");
    if (error) throw error;
    usedRpc = true;
  } catch (_e) {
    // Fallback: attempt direct refresh statements
    try {
      // supabase-js doesn't support arbitrary SQL; attempt sequential RPCs is not possible here.
      // If the rpc is missing, return specific message so operator can add the function.
      return json({ ok: false, note: "Define refresh_report_materialized_views() to enable refresh via RPC" }, { status: 501 });
    } catch (e) {
      return json({ error: { code: "refresh_failed", message: String((e as Error).message || e) } }, { status: 500 });
    }
  }

  return json({ ok: true, method: usedRpc ? "rpc" : "fallback" });
});

