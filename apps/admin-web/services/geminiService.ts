// Headcount service calls Supabase Edge Function: ai-headcount (no mocks)
import { supabase } from './supabaseClient';

export const getHeadcountFromImage = async (
  base64Image: string,
  mimeType: string
): Promise<{ count: number; confidence: number }> => {
  const { data, error } = await supabase.functions.invoke('ai-headcount', {
    body: { imageBase64: base64Image, mimeType },
  });
  if (error) throw error;
  const res = data as { count?: number; confidence?: number };
  return { count: Number(res.count ?? 0), confidence: Number(res.confidence ?? 0) };
};
