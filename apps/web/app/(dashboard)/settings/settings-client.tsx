'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useTheme } from 'next-themes';
import { Sun, Moon, Monitor, User, Palette, LogOut, Check, Lock, Eye, EyeOff, Loader2 } from 'lucide-react';
import { Button, Card, CardContent, CardHeader, CardTitle, CardDescription, cn } from '@repo/ui';
import type { Profile } from '@repo/types';
import { logoutAndReleasePush } from '@/lib/logout-client';
import { changePassword, createPassword, updateProfile } from './actions';
import { toast } from '@/components/toast';
import { SubmitButton } from '@/components/submit-button';

export function SettingsClient({ initialProfile, hasPassword }: { initialProfile: Profile; hasPassword: boolean }) {
  const { theme, setTheme } = useTheme();
  // Akun Google tanpa password: form "Buat Password" tanpa kolom password lama.
  const [withPw, setWithPw] = useState(hasPassword);
  const [mounted, setMounted] = useState(false);
  const [profile, setProfile] = useState(initialProfile);
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' });
  const [showPw, setShowPw] = useState({ current: false, next: false, confirm: false });
  const [saving, setSaving] = useState({ profile: false, password: false });

  function toggleShow(key: keyof typeof showPw) {
    setShowPw((v) => ({ ...v, [key]: !v[key] }));
  }

  const pwFieldCls = 'relative';
  const pwToggleCls = 'absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200';
  const pwInputCls =
    'w-full rounded-lg border border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-950 px-3 py-2 pr-10 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-blue-500 focus:outline-none';

  useEffect(() => setMounted(true), []);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving((s) => ({ ...s, profile: true }));
    try {
      const res = await updateProfile(profile);
      toast(res.error ?? res.message ?? 'Profil disimpan.', res.error ? 'error' : 'success');
    } finally {
      setSaving((s) => ({ ...s, profile: false }));
    }
  }

  async function savePassword(e: React.FormEvent) {
    e.preventDefault();
    if (pw.next !== pw.confirm) {
      toast('Konfirmasi password tidak cocok.', 'error');
      return;
    }
    setSaving((s) => ({ ...s, password: true }));
    try {
      const res = withPw ? await changePassword(pw.current, pw.next) : await createPassword(pw.next);
      toast(res.error ?? res.message ?? 'Password berhasil diubah.', res.error ? 'error' : 'success');
      if (!res.error) {
        setWithPw(true);
        setPw({ current: '', next: '', confirm: '' });
        setShowPw({ current: false, next: false, confirm: false });
      }
    } finally {
      setSaving((s) => ({ ...s, password: false }));
    }
  }

  const themeOptions = [
    { key: 'light', label: 'Terang', icon: Sun },
    { key: 'dark', label: 'Gelap', icon: Moon },
    { key: 'system', label: 'Sistem', icon: Monitor },
  ] as const;

  const inputCls =
    'w-full rounded-lg border border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-blue-500 focus:outline-none';

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Pengaturan</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Kelola profil, password, dan tampilan aplikasi.</p>
      </header>

      {/* Profile */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base"><User className="h-4 w-4 text-blue-400" />Profil</CardTitle>
          <CardDescription>Informasi akun Anda.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={saveProfile} className="flex flex-col gap-4 sm:flex-row sm:items-start">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-blue-600 text-xl font-bold text-white">
              {(profile.nickname || profile.name).charAt(0).toUpperCase()}
            </div>
            <div className="grid flex-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="s-name" className="text-xs font-medium text-slate-600 dark:text-slate-300">Nama</label>
                <input id="s-name" placeholder="Nama lengkap" value={profile.name} onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))} className={inputCls} />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="s-nickname" className="text-xs font-medium text-slate-600 dark:text-slate-300">Nama Panggilan</label>
                <input id="s-nickname" placeholder="Mau dipanggil siapa?" value={profile.nickname} onChange={(e) => setProfile((p) => ({ ...p, nickname: e.target.value }))} className={inputCls} />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <label htmlFor="s-email" className="text-xs font-medium text-slate-600 dark:text-slate-300">Email</label>
                <input id="s-email" type="email" value={profile.email} onChange={(e) => setProfile((p) => ({ ...p, email: e.target.value }))} className={inputCls} />
              </div>
              <div className="sm:col-span-2">
                <Button type="submit" size="sm" disabled={saving.profile}>
                  {saving.profile ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Check className="mr-2 h-4 w-4" />}
                  Simpan Profil
                </Button>
              </div>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Ubah / Buat Password */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Lock className="h-4 w-4 text-amber-500" />
            {withPw ? 'Ubah Password' : 'Buat Password (opsional)'}
          </CardTitle>
          <CardDescription>
            {withPw
              ? 'Ganti password akun Anda.'
              : 'Anda masuk dengan Google. Buat password agar bisa masuk dengan email + password juga.'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={savePassword} className="grid gap-3 sm:grid-cols-2">
            {withPw && (
            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="s-pw-current" className="text-xs font-medium text-slate-600 dark:text-slate-300">Password Saat Ini</label>
              <div className={pwFieldCls}>
                <input id="s-pw-current" type={showPw.current ? 'text' : 'password'} placeholder="••••••••" autoComplete="current-password" value={pw.current} onChange={(e) => setPw((v) => ({ ...v, current: e.target.value }))} className={pwInputCls} />
                <button type="button" onClick={() => toggleShow('current')} aria-label={showPw.current ? 'Sembunyikan' : 'Tampilkan'} className={pwToggleCls}>
                  {showPw.current ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            )}
            <div className="space-y-1.5">
              <label htmlFor="s-pw-next" className="text-xs font-medium text-slate-600 dark:text-slate-300">Password Baru</label>
              <div className={pwFieldCls}>
                <input id="s-pw-next" type={showPw.next ? 'text' : 'password'} placeholder="Minimal 6 karakter" autoComplete="new-password" value={pw.next} onChange={(e) => setPw((v) => ({ ...v, next: e.target.value }))} className={pwInputCls} />
                <button type="button" onClick={() => toggleShow('next')} aria-label={showPw.next ? 'Sembunyikan' : 'Tampilkan'} className={pwToggleCls}>
                  {showPw.next ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="s-pw-confirm" className="text-xs font-medium text-slate-600 dark:text-slate-300">Konfirmasi Password Baru</label>
              <div className={pwFieldCls}>
                <input id="s-pw-confirm" type={showPw.confirm ? 'text' : 'password'} placeholder="Ulangi password baru" autoComplete="new-password" value={pw.confirm} onChange={(e) => setPw((v) => ({ ...v, confirm: e.target.value }))} className={pwInputCls} />
                <button type="button" onClick={() => toggleShow('confirm')} aria-label={showPw.confirm ? 'Sembunyikan' : 'Tampilkan'} className={pwToggleCls}>
                  {showPw.confirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
              <Button type="submit" size="sm" disabled={saving.password}>
                {saving.password ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Check className="mr-2 h-4 w-4" />}
                {withPw ? 'Simpan Password' : 'Buat Password'}
              </Button>
              {withPw && (
              <Link href="/forgot-password" className="inline-flex items-center rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800">
                Lupa Password?
              </Link>
              )}
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Appearance */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base"><Palette className="h-4 w-4 text-purple-400" />Tampilan</CardTitle>
          <CardDescription>Pilih tema terang, gelap, atau ikuti sistem.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-3">
            {themeOptions.map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                type="button"
                onClick={() => setTheme(key)}
                className={cn(
                  'flex items-center gap-3 rounded-xl border p-4 text-left transition',
                  mounted && theme === key ? 'border-blue-600 bg-blue-600/10 text-blue-600 dark:text-blue-400' : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300 dark:hover:border-slate-700'
                )}
              >
                <Icon className="h-5 w-5" />
                <span className="text-sm font-medium">{label}</span>
                {mounted && theme === key && <Check className="ml-auto h-4 w-4" />}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Account */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Akun</CardTitle>
          <CardDescription>Kelola sesi dan akun Anda.</CardDescription>
        </CardHeader>
        <CardContent>
          <form action={logoutAndReleasePush}>
            <SubmitButton type="submit" variant="danger" size="sm"><LogOut className="mr-2 h-4 w-4" />Keluar</SubmitButton>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
