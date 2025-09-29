import { supabase } from './supabaseClient';

type SignBannerResponse = { uploadUrl?: string; path: string; error?: { code: string; message: string } };

export async function signBanner(fileName: string, contentType: string): Promise<SignBannerResponse> {
  const { data, error } = await supabase.functions.invoke('storage', {
    body: { action: 'signBanner', fileName, contentType },
  });
  if (error) throw error;
  return data as SignBannerResponse;
}

export async function uploadBanner(file: File): Promise<{ path: string; publicUrl: string }> {
  const sign = await signBanner(file.name, file.type);
  const path = sign.path;
  if (sign.uploadUrl) {
    const res = await fetch(sign.uploadUrl, { method: 'PUT', headers: { 'Content-Type': file.type }, body: file });
    if (!res.ok) throw new Error(`Upload failed: ${res.status}`);
  } else {
    const { error: upErr } = await supabase.storage.from('event-banners').upload(path, file, { contentType: file.type, upsert: false });
    if (upErr) throw upErr;
  }
  const { data: pub } = supabase.storage.from('event-banners').getPublicUrl(path);
  return { path, publicUrl: pub.publicUrl };
}

export function getBannerPublicUrl(path: string): string {
  const { data } = supabase.storage.from('event-banners').getPublicUrl(path);
  return data.publicUrl;
}

type SignMediaResponse = { uploadUrl?: string; path: string; error?: { code: string; message: string } };

export async function signMedia(eventId: string, fileName: string, contentType: string): Promise<SignMediaResponse> {
  const { data, error } = await supabase.functions.invoke('storage', {
    body: { action: 'signMedia', eventId, fileName, contentType },
  });
  if (error) throw error;
  return data as SignMediaResponse;
}

export async function uploadEventMedia(eventId: string, file: File): Promise<{ path: string }> {
  const sign = await signMedia(eventId, file.name, file.type);
  const path = sign.path;
  if (sign.uploadUrl) {
    const res = await fetch(sign.uploadUrl, { method: 'PUT', headers: { 'Content-Type': file.type }, body: file });
    if (!res.ok) throw new Error(`Upload failed: ${res.status}`);
  } else {
    const { error: upErr } = await supabase.storage.from('event-media').upload(path, file, { contentType: file.type, upsert: false });
    if (upErr) throw upErr as any;
  }
  return { path };
}

export async function registerMediaAsset(params: { eventId: string; storagePath: string; mimeType?: string; capturedAt?: string; gpsLat?: number; gpsLng?: number }): Promise<{ id: string }> {
  const { data, error } = await supabase.functions.invoke('storage', {
    body: { action: 'registerMediaAsset', ...params },
  });
  if (error) throw error;
  return data as { id: string };
}
