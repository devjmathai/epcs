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

type AcceptBody = { code: string; name: string; password: string };

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return badRequest("Unsupported method");

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceKey) {
    return json({ error: { code: "server_config", message: "Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY" } }, { status: 500 });
  }

  let body: AcceptBody;
  try { body = await req.json() as AcceptBody; } catch { return badRequest("Invalid JSON body"); }
  if (!body?.code || !body?.name || !body?.password) return badRequest("Missing code, name, or password");
  if (body.password.length < 8) return badRequest("Password must be at least 8 characters");

  const admin = createClient(supabaseUrl, serviceKey);

  // Lookup invite by code
  const { data: inv, error: ierr } = await admin
    .from('user_invites')
    .select('id,user_id,ministry_id,used_at,expires_at')
    .eq('code', body.code)
    .maybeSingle();
  if (ierr) return json({ error: { code: 'invite_lookup_failed', message: ierr.message } }, { status: 400 });
  if (!inv) return json({ error: { code: 'invalid_code', message: 'Invite not found' } }, { status: 404 });
  if (inv.used_at) return json({ error: { code: 'already_used', message: 'Invite already used' } }, { status: 400 });
  if (inv.expires_at && new Date(inv.expires_at) < new Date()) return json({ error: { code: 'expired', message: 'Invite expired' } }, { status: 400 });

  // Update user password via admin API
  try {
    // @ts-ignore - admin types in Deno shim
    const { error: uerr } = await (admin as any).auth.admin.updateUserById(inv.user_id, { password: body.password });
    if (uerr) return json({ error: { code: 'password_update_failed', message: uerr.message } }, { status: 400 });
  } catch (e) {
    return json({ error: { code: 'password_update_failed', message: String((e as Error)?.message || e) } }, { status: 400 });
  }

  // Update profile full_name, role, ministry, status
  const { error: perr } = await admin
    .from('profiles')
    .upsert({ user_id: inv.user_id, full_name: body.name, role: 'ministry', ministry_id: inv.ministry_id ?? null, status: 'Active' });
  if (perr) return json({ error: { code: 'profile_update_failed', message: perr.message } }, { status: 400 });

  // Mark invite used
  const { error: uerr } = await admin
    .from('user_invites')
    .update({ used_at: new Date().toISOString() })
    .eq('id', inv.id);
  if (uerr) return json({ error: { code: 'invite_update_failed', message: uerr.message } }, { status: 400 });

  return json({ ok: true });
});

