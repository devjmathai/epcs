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

type ListBody = {
  action: 'list';
  page?: number;
  pageSize?: number;
  role?: 'admin' | 'ministry' | 'manager' | 'participant';
  status?: 'Active' | 'Inactive';
  ministryId?: string;
  search?: string; // email contains
};

type GetBody = { action: 'get'; userId: string };

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== 'POST') return badRequest('Unsupported method');

  const auth = req.headers.get("Authorization");
  if (!auth || !auth.startsWith("Bearer ")) return unauthorized();

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!serviceKey) return json({ error: { code: 'server_config', message: 'Missing SUPABASE_SERVICE_ROLE_KEY' } }, { status: 500 });

  const asUser = createClient(supabaseUrl, anonKey, { global: { headers: { Authorization: auth } } });
  const admin = createClient(supabaseUrl, serviceKey);

  // Check caller is admin (JWT app_metadata or profiles fallback)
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

  let body: ListBody | GetBody;
  try { body = await req.json(); } catch { return badRequest('Invalid JSON body'); }
  if (!body?.action) return badRequest('Missing action');

  if (body.action === 'get') {
    const b = body as GetBody;
    if (!b.userId) return badRequest('Missing userId');
    // Fetch profile
    const { data: profile } = await asUser.from('profiles').select('user_id, role, ministry_id, status, full_name').eq('user_id', b.userId).maybeSingle();
    // Fetch email
    let email: string | null = null;
    try { const { data: u } = await (admin as any).auth.admin.getUserById(b.userId); email = u.user?.email ?? null; } catch {}
    return json({ userId: b.userId, email, profile });
  }

  if (body.action === 'list') {
    const b = body as ListBody;
    const page = Math.max(1, Number(b.page ?? 1));
    const pageSize = Math.min(100, Math.max(1, Number(b.pageSize ?? 20)));
    // Filter in profiles first to get count and user ids
    let q = asUser.from('profiles').select('user_id, role, ministry_id, status, full_name', { count: 'exact' });
    if (b.role) q = q.eq('role', b.role);
    if (b.status) q = q.eq('status', b.status);
    if (b.ministryId) q = q.eq('ministry_id', b.ministryId);
    // Apply pagination on profiles first
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;
    const { data: rows, error: perr, count } = await q.order('user_id', { ascending: true }).range(from, to);
    if (perr) return json({ error: { code: 'query_failed', message: perr.message } }, { status: 400 });
    const list = rows || [];
    // Fetch emails for page user ids
    const results: any[] = [];
    for (const p of list) {
      let email: string | null = null;
      try { const { data: u } = await (admin as any).auth.admin.getUserById(p.user_id); email = u.user?.email ?? null; } catch {}
      results.push({ userId: p.user_id, email, role: p.role, status: p.status, ministryId: p.ministry_id, fullName: p.full_name ?? null });
    }
    // Search by email filter (contains) applied after email fetch
    const filtered = b.search ? results.filter(r => (r.email || '').toLowerCase().includes(String(b.search).toLowerCase())) : results;
    return json({ data: filtered, page, pageSize, total: count ?? filtered.length });
  }

  return badRequest('Unsupported action');
});

