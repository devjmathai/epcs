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

  if (req.method !== "POST") return badRequest("Unsupported method");
  type Body = { action: string; fileName?: string; contentType?: string; eventId?: string; storagePath?: string; mimeType?: string; capturedAt?: string; gpsLat?: number; gpsLng?: number };
  let body: Body;
  try { body = await req.json() as Body; } catch { return badRequest("Invalid JSON body"); }
  if (!body?.action) return badRequest("Missing action");

  const ALLOWED_MIME = new Set(['image/jpeg','image/png','image/webp']);

  if (body.action === 'signBanner') {
    if (!body.fileName || !body.contentType) return badRequest('Missing fileName or contentType');
    if (!ALLOWED_MIME.has(body.contentType)) return badRequest('Unsupported content type');
    const path = `event-banners/${crypto.randomUUID()}-${body.fileName}`;
    // Try signed upload if available
    const svcKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (svcKey) {
      const svc = createClient(Deno.env.get('SUPABASE_URL')!, svcKey);
      const { data, error } = await (svc.storage as any).from('event-banners').createSignedUploadUrl(path);
      if (error) return json({ error: { code: 'sign_failed', message: error.message } }, { status: 400 });
      return json({ uploadUrl: data.signedUrl, path });
    }
    // Fallback: client should upload via supabase-js using the returned path
    return json({ path });
  }

  if (body.action === 'signMedia') {
    if (!body.fileName || !body.contentType || !body.eventId) return badRequest('Missing fileName, contentType, or eventId');
    if (!ALLOWED_MIME.has(body.contentType)) return badRequest('Unsupported content type');
    const path = `event-media/${body.eventId}/${crypto.randomUUID()}-${body.fileName}`;
    const svcKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (svcKey) {
      const svc = createClient(Deno.env.get('SUPABASE_URL')!, svcKey);
      const { data, error } = await (svc.storage as any).from('event-media').createSignedUploadUrl(path);
      if (error) return json({ error: { code: 'sign_failed', message: error.message } }, { status: 400 });
      return json({ uploadUrl: data.signedUrl, path });
    }
    return json({ path });
  }

  if (body.action === 'registerMediaAsset') {
    const { eventId, storagePath, mimeType, capturedAt, gpsLat, gpsLng } = body;
    if (!eventId || !storagePath) return badRequest('Missing eventId or storagePath');
    if (mimeType && !ALLOWED_MIME.has(mimeType)) return badRequest('Unsupported content type');
    const { data, error } = await supabase.from('media_assets').insert([
      {
        event_id: eventId,
        storage_path: storagePath,
        mime_type: mimeType ?? null,
        captured_at: capturedAt ?? null,
        gps_lat: gpsLat ?? null,
        gps_lng: gpsLng ?? null,
      },
    ]).select('id').single();
    if (error) return json({ error: { code: 'register_failed', message: error.message } }, { status: 400 });
    return json({ id: data!.id });
  }

  if (body.action === 'registerBanner') {
    const { eventId, storagePath } = body as any;
    if (!eventId || !storagePath) return badRequest('Missing eventId or storagePath');
    const prefix = 'event-banners/';
    const name = storagePath.startsWith(prefix) ? storagePath.slice(prefix.length) : storagePath;
    // Verify object exists and is inside event-banners bucket
    const { data: obj, error: oerr } = await supabase
      .from('storage.objects')
      .select('bucket_id,name')
      .eq('bucket_id', 'event-banners')
      .eq('name', name)
      .maybeSingle();
    if (oerr || !obj) return json({ error: { code: 'invalid_banner_path', message: 'Banner object not found or access denied' } }, { status: 400 });
    // Persist to events.banner_path
    const { error: uerr } = await supabase
      .from('events')
      .update({ banner_path: `${prefix}${name}` })
      .eq('id', eventId);
    if (uerr) return json({ error: { code: 'banner_update_failed', message: uerr.message } }, { status: 400 });
    return json({ ok: true, path: `${prefix}${name}` });
  }

  return badRequest('Unsupported action');
});
