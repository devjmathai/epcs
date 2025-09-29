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

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
  const supabase = createClient(supabaseUrl, anonKey, { global: { headers: { Authorization: auth } } });

  const normalizeName = (s: string) => String(s || "").trim().replace(/\s+/g, " ");

  const url = new URL(req.url);
  const seg = url.pathname.split("/").filter(Boolean);
  const id = seg.length > 2 ? seg[2] : undefined; // /agencies/:id

  if (req.method === "GET") {
    const ministryId = url.searchParams.get("ministryId");
    const search = url.searchParams.get("search");
    const page = Math.max(1, parseInt(url.searchParams.get("page") || "1", 10));
    const pageSize = Math.min(100, Math.max(1, parseInt(url.searchParams.get("pageSize") || "20", 10)));
    let q = supabase.from("agencies").select("*", { count: "exact" }).order("name", { ascending: true });
    if (ministryId) q = q.eq("ministry_id", ministryId);
    if (search) q = q.ilike("name", `%${search}%`);
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;
    const { data, error, count } = await q.range(from, to);
    if (error) return json({ error: { code: "query_failed", message: error.message } }, { status: 400 });
    return json({ data: data ?? [], page, pageSize, total: count ?? null });
  }

  if (req.method === "POST") {
    const body = await req.json().catch(() => ({} as any));

    // Bulk Import: Preview
    if (body?.action === 'bulkPreview') {
      const items = Array.isArray(body.items) ? body.items as { name?: string; ministryId?: string }[] : [];
      if (items.length === 0) return badRequest('items is required');

      // Validate ministries
      const uniqueMinistryIds = Array.from(new Set(items.map(i => i.ministryId).filter((v): v is string => !!v)));
      const { data: mins, error: merr } = await supabase.from('ministries').select('id').in('id', uniqueMinistryIds);
      if (merr) return json({ error: { code: 'ministry_lookup_failed', message: merr.message } }, { status: 400 });
      const validMinistries = new Set((mins || []).map((m: any) => m.id as string));

      // Preload existing agencies per ministry to detect duplicates (case-insensitive)
      const existingByMinistry = new Map<string, Map<string, { id: string; name: string }>>();
      for (const mid of uniqueMinistryIds) {
        const { data: ags, error: aerr } = await supabase.from('agencies').select('id,name').eq('ministry_id', mid);
        if (aerr) return json({ error: { code: 'agency_lookup_failed', message: aerr.message } }, { status: 400 });
        const map = new Map<string, { id: string; name: string }>();
        for (const a of ags || []) map.set(String((a as any).name || '').toLowerCase(), { id: (a as any).id as string, name: (a as any).name as string });
        existingByMinistry.set(mid, map);
      }

      // Detect duplicates within payload
      const seenKeys = new Set<string>();
      const preview = items.map((raw, index) => {
        const errors: string[] = [];
        const name = normalizeName(raw?.name || '');
        const ministryId = raw?.ministryId || '';
        if (!name) errors.push('Missing name');
        if (!ministryId) errors.push('Missing ministryId');
        if (ministryId && !validMinistries.has(ministryId)) errors.push('Unknown ministryId');

        const key = `${ministryId}::${name.toLowerCase()}`;
        if (seenKeys.has(key)) errors.push('Duplicate in payload');
        seenKeys.add(key);

        const existing = ministryId ? existingByMinistry.get(ministryId)?.get(name.toLowerCase()) : undefined;
        const status = errors.length ? 'error' : existing ? 'duplicate' : 'create';
        return {
          index,
          name,
          ministryId: ministryId || null,
          status,
          errors,
          existingId: existing?.id ?? null,
          normalized: status === 'create' ? { name, ministryId } : null,
        };
      });

      const counts = {
        total: preview.length,
        create: preview.filter(p => p.status === 'create').length,
        duplicate: preview.filter(p => p.status === 'duplicate').length,
        error: preview.filter(p => p.status === 'error').length,
      };
      return json({ preview, counts });
    }

    // Bulk Import: Commit
    if (body?.action === 'bulkCommit') {
      const items = Array.isArray(body.items) ? body.items as { name?: string; ministryId?: string }[] : [];
      if (items.length === 0) return badRequest('items is required');

      // Reuse preview logic to determine which to create (server-side safety)
      const previewResp = await (await fetch(url.toString(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: auth },
        body: JSON.stringify({ action: 'bulkPreview', items }),
      })).json();
      const preview = (previewResp?.preview || []) as any[];
      const toCreate = preview.filter(p => p.status === 'create').map(p => ({ name: p.name as string, ministry_id: p.ministryId as string }));
      if (toCreate.length === 0) return json({ created: 0, skipped: preview.length, createdIds: [] });

      const { data, error } = await supabase.from('agencies').insert(toCreate).select('id');
      if (error) return json({ error: { code: 'bulk_create_failed', message: error.message } }, { status: 400 });
      const createdIds = (data || []).map((d: any) => d.id as string);
      return json({ created: createdIds.length, skipped: preview.length - createdIds.length, createdIds });
    }

    // Default: single create
    if (!body?.name || !body?.ministryId) return badRequest("Missing name or ministryId");
    const name = normalizeName(body.name);
    const { data, error } = await supabase.from("agencies").insert([{ name, ministry_id: body.ministryId }]).select("id").single();
    if (error) return json({ error: { code: "create_failed", message: error.message } }, { status: 400 });
    return json({ id: data!.id });
  }

  if (req.method === "PATCH") {
    if (!id) return badRequest("Missing id");
    const body = await req.json().catch(() => ({}));
    const update: any = {};
    if (body?.name !== undefined) update.name = body.name;
    if (Object.keys(update).length === 0) return badRequest("No fields to update");
    const { error } = await supabase.from("agencies").update(update).eq("id", id);
    if (error) return json({ error: { code: "update_failed", message: error.message } }, { status: 400 });
    return json({ ok: true });
  }

  if (req.method === "DELETE") {
    if (!id) return badRequest("Missing id");
    const { error } = await supabase.from("agencies").delete().eq("id", id);
    if (error) return json({ error: { code: "delete_failed", message: error.message } }, { status: 400 });
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  return badRequest("Unsupported method");
});
