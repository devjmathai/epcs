import { supabase } from './supabaseClient';

export async function signInWithEmailPassword(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function getSession() {
  const { data } = await supabase.auth.getSession();
  return data.session ?? null;
}

export async function getUserRoleFromJWT(): Promise<{ role: string | null; ministryId: string | null }> {
  const { data } = await supabase.auth.getUser();
  const am: any = data.user?.app_metadata ?? {};
  return { role: (am.app_role as string) ?? null, ministryId: (am.ministry_id as string) ?? null };
}
// Magic link and OTP flows removed — password only

export async function requestPasswordReset(email: string) {
  // Redirect back to the app root; implement hash route if needed in future
  const redirectTo = typeof window !== 'undefined' ? `${window.location.origin}/` : undefined;
  const { data, error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });
  if (error) throw error;
  return data;
}

// UI-only stub for code-based reset confirmation; backend flow generally comes from email link
export async function confirmPasswordResetWithCode(_code: string, _newPassword: string) {
  // In practice, Supabase handles password recovery via emailed link that sets a session,
  // and then you call supabase.auth.updateUser({ password }). Here we just simulate success.
  return Promise.resolve(true);
}

// Accept ministry user invitation using code
export async function acceptInviteWithCode(payload: { code: string; name: string; password: string }) {
  const { data, error } = await supabase.functions.invoke('invite-accept', {
    body: payload
  });

  if (error) throw error;
  if (!data?.ok) throw new Error('Failed to accept invitation');

  return data;
}
