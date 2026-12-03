/**
 * Akun punya password bila daftar via email (provider 'email') atau pernah membuat/reset
 * password di app (flag user_metadata.has_password). Akun Google murni → false.
 * ponytail: Supabase tidak mengekspos "punya password" langsung; flag ini diset oleh
 * createPassword / changePassword / resetPassword. Password yang diset di luar app tidak terdeteksi.
 */
export function hasPassword(user: {
  app_metadata?: { providers?: unknown };
  user_metadata?: Record<string, unknown>;
}): boolean {
  const providers = Array.isArray(user.app_metadata?.providers) ? user.app_metadata.providers : [];
  return providers.includes('email') || user.user_metadata?.has_password === true;
}
