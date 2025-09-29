import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

type SubmitBody = {
  eventId: string;
  imageBase64?: string;
  mimeType?: string;
  storagePath?: string; // if already uploaded via Storage
  locationId?: string | null;
  gpsLat?: number | null;
  gpsLng?: number | null;
  capturedAt?: string | null; // ISO
};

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
  if (req.method !== "POST") return badRequest("Unsupported method");

  const auth = req.headers.get("Authorization");
  if (!auth || !auth.startsWith("Bearer ")) return unauthorized();

  let body: SubmitBody;
  try { body = await req.json(); } catch { return badRequest("Invalid JSON body"); }
  if (!body?.eventId) return badRequest("Missing eventId");

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
  const asUser = createClient(supabaseUrl, anonKey, { global: { headers: { Authorization: auth } } });

  // Optional: verify event exists (relies on RLS)
  const { data: ev, error: eerr } = await asUser.from('events').select('id').eq('id', body.eventId).maybeSingle();
  if (eerr || !ev) return json({ error: { code: 'event_not_found', message: 'Event not found or access denied' } }, { status: 404 });

  // Get headcount using ai-headcount function if image provided
  let count = 0;
  let confidence: number | null = null;
  if (body.imageBase64 && body.mimeType) {
    const res = await fetch(`${supabaseUrl}/functions/v1/ai-headcount`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: anonKey, Authorization: auth },
      body: JSON.stringify({ imageBase64: body.imageBase64, mimeType: body.mimeType }),
    });
    if (!res.ok) return json({ error: { code: 'ai_failed', message: `ai-headcount failed ${res.status}` } }, { status: 400 });
    const data = await res.json();
    count = Number(data.count || 0);
    confidence = typeof data.confidence === 'number' ? data.confidence : null;
  }

  // Optionally register media asset if storagePath or inline image present
  let media_asset_id: string | null = null;
  if (body.storagePath || body.imageBase64) {
    // Validate provided storagePath belongs to 'event-media' and to this event
    let storage_path = body.storagePath || `event-media/${body.eventId}/${crypto.randomUUID()}.${(body.mimeType || 'image/jpeg').split('/')[1]}`;
    if (body.storagePath) {
      const bucketPrefix = 'event-media/';
      const objectName = storage_path.startsWith(bucketPrefix) ? storage_path.slice(bucketPrefix.length) : storage_path;
      // name should start with `${eventId}/`
      if (!objectName.startsWith(`${body.eventId}/`)) {
        return badRequest('storagePath must be inside event-media/<eventId>/');
      }
      const { data: obj, error: oerr } = await asUser
        .from('storage.objects')
        .select('bucket_id,name')
        .eq('bucket_id', 'event-media')
        .eq('name', objectName)
        .maybeSingle();
      if (oerr || !obj) return json({ error: { code: 'invalid_storage_path', message: 'Provided storagePath not found or not accessible' } }, { status: 400 });
      storage_path = `${bucketPrefix}${objectName}`;
    }
    const { data: ma, error: merr } = await asUser
      .from('media_assets')
      .insert([{
        event_id: body.eventId,
        storage_path,
        mime_type: body.mimeType ?? null,
        gps_lat: body.gpsLat ?? null,
        gps_lng: body.gpsLng ?? null,
        captured_at: body.capturedAt ?? null,
      }])
      .select('id')
      .single();
    if (merr) return json({ error: { code: 'media_register_failed', message: merr.message } }, { status: 400 });
    media_asset_id = ma.id as string;
  }

  // Insert attendance record (mode = 'ai')
  const { data: uinfo } = await asUser.auth.getUser();
  const recordedBy = uinfo.user?.id || null;
  const { data: ar, error: aerr } = await asUser
    .from('attendance_records')
    .insert([{
      event_id: body.eventId,
      mode: 'ai',
      count: count,
      confidence: confidence,
      location_id: body.locationId ?? null,
      media_asset_id: media_asset_id ?? null,
      recorded_by: recordedBy,
    }])
    .select('id')
    .single();
  if (aerr) return json({ error: { code: 'attendance_insert_failed', message: aerr.message } }, { status: 400 });

  return json({ attendanceId: ar.id, count, confidence, mediaAssetId: media_asset_id });
});

