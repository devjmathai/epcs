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
const forbidden = () => json({ error: { code: "forbidden", message: "Admin only" } }, { status: 403 });
const serverError = (message: string) => json({ error: { code: "server_error", message } }, { status: 500 });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  const auth = req.headers.get("Authorization");
  if (!auth || !auth.startsWith("Bearer ")) return unauthorized();

  const url = new URL(req.url);
  const action = url.searchParams.get('action');

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!serviceKey) return serverError('Missing SUPABASE_SERVICE_ROLE_KEY');

  const asUser = createClient(supabaseUrl, anonKey, { global: { headers: { Authorization: auth } } });
  const admin = createClient(supabaseUrl, serviceKey);

  // Admin guard: require caller to be admin via JWT or profiles fallback
  let isAdmin = false;
  try {
    const { data } = await asUser.auth.getUser();
    const jwtRole = (data.user?.app_metadata as any)?.app_role as string | undefined;
    if (jwtRole === 'admin') isAdmin = true;
    if (!isAdmin) {
      const uid = data.user?.id;
      if (uid) {
        const { data: prof } = await asUser.from('profiles').select('role').eq('user_id', uid).maybeSingle();
        if ((prof as any)?.role === 'admin') isAdmin = true;
      }
    }
  } catch {}
  if (!isAdmin) return forbidden();

  if (req.method === 'POST') {
    const body = await req.json().catch(() => ({} as any));
    switch (body?.action) {
      case 'list': {
        const page = Math.max(1, Number(body.page ?? 1));
        const pageSize = Math.min(100, Math.max(1, Number(body.pageSize ?? 20)));
        // Query profiles for role = ministry with optional filters
        let q = asUser.from('profiles').select('user_id, role, ministry_id, status', { count: 'exact' }).eq('role', 'ministry');
        if (body.ministryId) q = q.eq('ministry_id', body.ministryId);
        if (body.status) q = q.eq('status', body.status);
        const from = (page - 1) * pageSize;
        const to = from + pageSize - 1;
        const { data: profs, error: perr, count } = await q.range(from, to);
        if (perr) return json({ error: { code: 'query_failed', message: perr.message } }, { status: 400 });
        // Fetch emails for current page (admin scope)
        const results: any[] = [];
        for (const p of (profs || [])) {
          try {
            const { data: u } = await admin.auth.admin.getUserById(p.user_id);
            results.push({ userId: p.user_id, email: u.user?.email ?? null, role: p.role, ministryId: p.ministry_id, status: p.status });
          } catch {
            results.push({ userId: p.user_id, email: null, role: p.role, ministryId: p.ministry_id, status: p.status });
          }
        }
        // Optional search filter by email (client-provided) applied here
        const filtered = body.search ? results.filter(r => (r.email || '').toLowerCase().includes(String(body.search).toLowerCase())) : results;
        return json({ data: filtered, page, pageSize, total: count ?? filtered.length });
      }
      case 'resendInvite': {
        if (!body.userId) return badRequest('Missing userId');
        // Fetch email via admin API
        let email: string | null = null;
        try {
          const { data: u } = await (admin as any).auth.admin.getUserById(body.userId);
          email = u.user?.email ?? null;
        } catch {}
        if (!email) return badRequest('User email not found');
        // Try to send an invite email; fallback to generating an invite link
        let sent = false;
        let link: string | null = null;
        try {
          const { error: ierr } = await (admin as any).auth.admin.inviteUserByEmail(email);
          if (!ierr) sent = true;
        } catch {}
        if (!sent) {
          try {
            const { data: gl } = await (admin as any).auth.admin.generateLink({ type: 'invite', email });
            link = (gl as any)?.properties?.action_link ?? null;
          } catch {}
        }
        // Also generate one-time code and acceptance link for code-based flow
        const appOrigin = Deno.env.get('APP_ORIGIN');
        let code: string | null = null;
        try {
          const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
          let tries = 0;
          while (tries++ < 5) {
            let c = '';
            for (let i = 0; i < 8; i++) c += alphabet[Math.floor(Math.random() * alphabet.length)];
            const { error: ierr } = await admin.from('user_invites').insert({ user_id: body.userId, email, role: 'ministry', code: c });
            if (!ierr) { code = c; break; }
            if (!String(ierr.message || '').toLowerCase().includes('duplicate')) break;
          }
        } catch {}
        const acceptLink = code && appOrigin ? `${appOrigin.replace(/\/$/, '')}/login/invite-accept?code=${encodeURIComponent(code)}` : null;
        return json({ sent, link, code, acceptLink });
      }
      case 'invite': {
        if (!body.email || !body.ministryId) return badRequest('Missing email or ministryId');
        // Create the user as confirmed and set app_metadata (optional, we also rely on profiles)
        const { data: created, error: cerr } = await admin.auth.admin.createUser({
          email: body.email,
          email_confirm: true,
          app_metadata: { app_role: 'ministry', ministry_id: body.ministryId },
        } as any);
        if (cerr) return json({ error: { code: 'invite_failed', message: cerr.message } }, { status: 400 });
        // Upsert profile
        const { error: perr } = await asUser.from('profiles').upsert({ user_id: created.user?.id, role: 'ministry', ministry_id: body.ministryId, status: 'Active' });
        if (perr) return json({ error: { code: 'profile_upsert_failed', message: perr.message } }, { status: 400 });
        // Create invite code and acceptance link
        const appOrigin = Deno.env.get('APP_ORIGIN');
        let code: string | null = null;
        try {
          const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
          let tries = 0;
          while (tries++ < 5) {
            let c = '';
            for (let i = 0; i < 8; i++) c += alphabet[Math.floor(Math.random() * alphabet.length)];
            const { error: ierr } = await admin.from('user_invites').insert({ user_id: created.user?.id, email: body.email, role: 'ministry', ministry_id: body.ministryId, code: c });
            if (!ierr) { code = c; break; }
            if (!String(ierr.message || '').toLowerCase().includes('duplicate')) break;
          }
        } catch {}
        const acceptLink = code && appOrigin ? `${appOrigin.replace(/\/$/, '')}/login/invite-accept?code=${encodeURIComponent(code)}` : null;
        return json({ id: created.user?.id, invite: { sent: false }, code, acceptLink });
      }
      case 'update': {
        if (!body.userId) return badRequest('Missing userId');
        const patch: any = {};
        if (body.status) patch.status = body.status;
        if (body.ministryId !== undefined) patch.ministry_id = body.ministryId;
        const { error } = await asUser.from('profiles').update(patch).eq('user_id', body.userId);
        if (error) return json({ error: { code: 'update_failed', message: error.message } }, { status: 400 });
        return json({ ok: true });
      }
      case 'deactivate': {
        if (!body.userId) return badRequest('Missing userId');
        const { error } = await asUser.from('profiles').update({ status: 'Inactive' }).eq('user_id', body.userId);
        if (error) return json({ error: { code: 'deactivate_failed', message: error.message } }, { status: 400 });
        return json({ ok: true });
      }
      case 'activate': {
        if (!body.userId) return badRequest('Missing userId');
        const { error } = await asUser.from('profiles').update({ status: 'Active' }).eq('user_id', body.userId);
        if (error) return json({ error: { code: 'activate_failed', message: error.message } }, { status: 400 });
        return json({ ok: true });
      }
    }
    return badRequest('Unsupported action');
  }

  return badRequest('Unsupported method');
});
