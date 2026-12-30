'use server';

import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';

/** Bentuk balik semua action auth untuk useActionState. `field` = kolom yang salah, kalau kesalahannya milik satu kolom. */
export type AuthState = { error?: string; field?: 'email' | 'password'; message?: string; at?: number };

const reply = (st: AuthState): AuthState => ({ ...st, at: Date.now() });

/** Origin request saat ini — untuk redirectTo OAuth / link reset. */
async function getOrigin() {
  const h = await headers();
  const host = h.get('x-forwarded-host') ?? h.get('host') ?? 'localhost:3000';
  const proto = h.get('x-forwarded-proto') ?? (host.includes('localhost') ? 'http' : 'https');
  return `${proto}://${host}`;
}

/** Pesan Supabase dalam bahasa Indonesia. Yang tidak dikenal dicatat di log server, tidak ditampilkan mentah. */
function idError(msg = ''): AuthState {
  const m = msg.toLowerCase();
  if (m.includes('invalid login credentials')) return { error: 'Email atau password salah.' };
  if (m.includes('already registered')) return { field: 'email', error: 'Email ini sudah terdaftar.' };
  if (m.includes('different from the old')) return { error: 'Password baru harus berbeda dari password saat ini.' };
  if (m.includes('at least 6') || m.includes('too short')) return { field: 'password', error: 'Minimal 6 karakter.' };
  if (m.includes('at least one character') || m.includes('weak')) return { field: 'password', error: 'Terlalu lemah. Tambahkan huruf, angka, atau simbol.' };
  if (m.includes('email not confirmed')) return { error: 'Email belum dikonfirmasi. Cek kotak masuk.' };
  if (m.includes('rate limit')) return { error: 'Terlalu banyak percobaan. Coba lagi nanti.' };
  if (m.includes('session missing')) return { error: 'Tautannya sudah kedaluwarsa. Minta yang baru dari halaman Lupa password.' };
  if (m.includes('fetch failed')) return { error: 'Tidak tersambung. Coba lagi sebentar lagi.' };
  console.error('auth:', msg);
  return { error: 'Terjadi kesalahan. Coba lagi.' };
}

export async function login(_prev: unknown, formData: FormData): Promise<AuthState> {
  const email = String(formData.get('email') ?? '').trim();
  const password = String(formData.get('password') ?? '');

  if (!email || !password) return reply({ error: 'Email dan password wajib diisi.' });
  if (!email.includes('@')) return reply({ error: 'Format email tidak valid.' });

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return reply(idError(error.message));

  redirect('/dashboard');
}

export async function register(_prev: unknown, formData: FormData): Promise<AuthState> {
  const name = String(formData.get('name') ?? '').trim();
  const nickname = String(formData.get('nickname') ?? '').trim();
  const email = String(formData.get('email') ?? '').trim();
  const password = String(formData.get('password') ?? '');
  const confirmPassword = String(formData.get('confirmPassword') ?? '');

  if (!name || !nickname || !email || !password || !confirmPassword) {
    return reply({ error: 'Semua kolom wajib diisi.' });
  }
  if (password !== confirmPassword) return reply({ error: 'Konfirmasi password tidak cocok.' });
  if (!email.includes('@')) return reply({ error: 'Format email tidak valid.' });
  if (password.length < 6) return reply({ error: 'Password minimal 6 karakter.' });

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    // Supabase Dashboard > Authentication > Sign ups > Confirm email = OFF agar sesi langsung dibuat.
    options: { data: { name, nickname } },
  });
  if (error) return reply(idError(error.message));

  // Fallback kalau Confirm email masih ON di dashboard — normalnya selalu ada sesi.
  if (!data.session) return reply({ message: 'Akun dibuat. Silakan masuk.' });

  redirect('/dashboard');
}

export async function logout() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (url) await (await createClient()).auth.signOut();
  redirect('/login');
}

/** OAuth Google — butuh provider Google aktif di Supabase + redirect URI /auth/callback. */
export async function googleLogin() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: `${await getOrigin()}/auth/callback` },
  });
  if (error || !data.url) redirect('/login?gagal=google');
  redirect(data.url);
}

/** Kirim email reset password — dipakai via useActionState. */
export async function forgotPassword(_prev: unknown, formData: FormData): Promise<AuthState> {
  const email = String(formData.get('email') ?? '').trim();
  if (!email || !email.includes('@')) return reply({ error: 'Format email tidak valid.' });
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${await getOrigin()}/auth/callback?next=/reset-password`,
  });
  // Kegagalan lain tidak disebut: bisa membocorkan apakah emailnya terdaftar.
  if (error && /rate limit|fetch failed/i.test(error.message)) return reply(idError(error.message));
  return reply({ message: 'terkirim' });
}

/** Set password baru dari sesi recovery (link email). */
export async function resetPassword(_prev: unknown, formData: FormData): Promise<AuthState> {
  const password = String(formData.get('password') ?? '');
  const confirm = String(formData.get('confirmPassword') ?? '');
  if (password.length < 6) return reply({ error: 'Password minimal 6 karakter.' });
  if (password !== confirm) return reply({ error: 'Konfirmasi password tidak cocok.' });

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password, data: { has_password: true } });
  if (error) return reply(idError(error.message));
  redirect('/dashboard'); // sesi dari tautan email masih berlaku
}
