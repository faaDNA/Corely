'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useTheme } from 'next-themes';
import type { Profile } from '@repo/types';
import { Field, fieldProps, FormMessage } from '@/components/field';
import { PageHead } from '@/components/page-head';
import { PasswordField } from '@/components/password-field';
import { BusyDots, SubmitButton } from '@/components/submit-button';
import { toast } from '@/components/toast';
import { logoutAndReleasePush } from '@/lib/logout-client';
import { changePassword, createPassword, updateProfile } from './actions';

type Result = { error?: string; message?: string };

/** Server action di sini membalas { error } atau { message }; koneksi putus disamakan jadi { error }. */
async function run(action: Promise<Result>): Promise<Result> {
  try {
    return await action;
  } catch (e) {
    console.error(e);
    return { error: 'Tidak tersambung. Periksa internet, lalu coba lagi.' };
  }
}

export function SettingsClient({ initialProfile, hasPassword }: { initialProfile: Profile; hasPassword: boolean }) {
  const [leaving, setLeaving] = useState(false);
  return (
    <>
      <PageHead title="Pengaturan" sub="Profil, password, dan tampilan" />
      <main className="wrap page">
        <div className="atur">
          <div className="tumpuk">
            <ProfileForm initial={initialProfile} />
            <PasswordForm hasPassword={hasPassword} />
          </div>
          <div className="tumpuk">
            <ThemePicker />
            <section className="lembar">
              <h2>Akun</h2>
              <p>Notifikasi di perangkat ini ikut berhenti saat keluar.</p>
              <button
                type="button"
                className={`btn danger${leaving ? ' sibuk' : ''}`}
                disabled={leaving}
                aria-busy={leaving || undefined}
                onClick={() => {
                  setLeaving(true);
                  logoutAndReleasePush().catch(() => {
                    setLeaving(false);
                    toast('Gagal keluar. Periksa internet, lalu coba lagi.', 'error');
                  });
                }}
              >
                {leaving && <BusyDots />}
                Keluar
              </button>
            </section>
          </div>
        </div>
      </main>
    </>
  );
}

function ProfileForm({ initial }: { initial: Profile }) {
  const [profile, setProfile] = useState(initial);
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<string>();

  const errors = {
    name: profile.name.trim() ? undefined : 'Nama wajib diisi.',
    nickname: profile.nickname.trim() ? undefined : 'Nama panggilan wajib diisi.',
    email: /^\S+@\S+\.\S+$/.test(profile.email.trim()) ? undefined : 'Format email tidak valid.',
  };
  const shown = checked ? errors : { name: undefined, nickname: undefined, email: undefined };
  const set = (key: keyof Profile) => (e: { target: { value: string } }) => setProfile((p) => ({ ...p, [key]: e.target.value }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    setChecked(true);
    if (busy || errors.name || errors.nickname || errors.email) return;
    setBusy(true);
    setFailed(undefined);
    const res = await run(updateProfile({ ...profile, email: profile.email.trim() }));
    setBusy(false);
    if (res.error) setFailed(res.error);
    else toast(res.message ?? 'Profil disimpan.');
  }

  return (
    <section className="lembar">
      <div className="profil">
        <span className="avatar" aria-hidden>
          {(profile.nickname || profile.name || 'K').charAt(0).toUpperCase()}
        </span>
        <div>
          <h2>Profil</h2>
          <p>Nama panggilan dipakai di sapaan dashboard.</p>
        </div>
      </div>
      <form className="form" onSubmit={submit} noValidate>
        <Field id="s-name" label="Nama" error={shown.name}>
          <input {...fieldProps('s-name', shown.name)} value={profile.name} onChange={set('name')} autoComplete="name" />
        </Field>
        <Field id="s-nickname" label="Nama panggilan" error={shown.nickname}>
          <input {...fieldProps('s-nickname', shown.nickname)} value={profile.nickname} onChange={set('nickname')} autoComplete="nickname" />
        </Field>
        <Field id="s-email" label="Email" full error={shown.email}>
          <input {...fieldProps('s-email', shown.email)} type="email" value={profile.email} onChange={set('email')} autoComplete="email" />
        </Field>
        {failed && <FormMessage className="penuh">{failed}</FormMessage>}
        <div className="acts">
          <SubmitButton busy={busy} busyLabel="Menyimpan">
            Simpan profil
          </SubmitButton>
        </div>
      </form>
    </section>
  );
}

const EMPTY = { current: '', next: '', confirm: '' };

/** Akun Google tanpa password: isian "Buat password" tanpa kolom password lama. */
function PasswordForm({ hasPassword }: { hasPassword: boolean }) {
  const [exists, setExists] = useState(hasPassword);
  const [pw, setPw] = useState(EMPTY);
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<string>();
  /** Ditolak server karena password lamanya salah: tampil di kolomnya, hilang begitu diketik ulang. */
  const [wrong, setWrong] = useState(false);

  const errors = {
    current: exists && !pw.current ? 'Password saat ini wajib diisi.' : wrong ? 'Password saat ini salah.' : undefined,
    next: pw.next.length < 6 ? 'Minimal 6 karakter.' : exists && pw.next === pw.current ? 'Password baru harus berbeda dari yang lama.' : undefined,
    confirm: pw.confirm !== pw.next ? 'Password tidak sama.' : undefined,
  };
  const shown = checked ? errors : { current: undefined, next: undefined, confirm: undefined };
  const set = (key: keyof typeof EMPTY) => (e: { target: { value: string } }) => {
    if (key === 'current') setWrong(false);
    setPw((p) => ({ ...p, [key]: e.target.value }));
  };

  async function submit(e: FormEvent) {
    e.preventDefault();
    setChecked(true);
    if (busy || errors.current || errors.next || errors.confirm) return;
    setBusy(true);
    setFailed(undefined);
    const res = await run(exists ? changePassword(pw.current, pw.next) : createPassword(pw.next));
    setBusy(false);
    if (res.error === 'Password saat ini salah.') return setWrong(true);
    if (res.error) return setFailed(res.error);
    toast(res.message ?? 'Password disimpan.');
    setExists(true);
    setPw(EMPTY);
    setChecked(false);
  }

  return (
    <section className="lembar">
      <h2>{exists ? 'Ubah password' : 'Buat password (opsional)'}</h2>
      <p>{exists ? 'Minimal 6 karakter.' : 'Kamu masuk dengan Google. Buat password kalau mau bisa masuk dengan email juga.'}</p>
      <form className="form" onSubmit={submit} noValidate>
        {exists && <PasswordField id="s-pw" label="Password saat ini" full error={shown.current} value={pw.current} onChange={set('current')} autoComplete="current-password" />}
        <PasswordField id="s-pw-next" label="Password baru" full error={shown.next} value={pw.next} onChange={set('next')} autoComplete="new-password" />
        <PasswordField id="s-pw-again" label="Ulangi password baru" full error={shown.confirm} value={pw.confirm} onChange={set('confirm')} autoComplete="new-password" />
        {failed && <FormMessage className="penuh">{failed}</FormMessage>}
        <div className="acts">
          <SubmitButton busy={busy} busyLabel="Menyimpan">
            {exists ? 'Simpan password' : 'Buat password'}
          </SubmitButton>
          {exists && (
            <Link className="link" href="/forgot-password">
              Lupa password?
            </Link>
          )}
        </div>
      </form>
    </section>
  );
}

const THEMES = [
  ['light', 'Terang', 'mini'],
  ['dark', 'Gelap', 'mini gelap'],
  ['system', 'Sistem', 'mini dua'],
] as const;

function ThemePicker() {
  const { theme, setTheme } = useTheme();
  // Pilihan tersimpan di browser: baru diketahui setelah terpasang.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return (
    <section className="lembar">
      <h2>Tampilan</h2>
      <p>Sistem mengikuti pengaturan perangkat.</p>
      <div className="tema" role="group" aria-label="Tema">
        {THEMES.map(([value, label, preview]) => (
          <button key={value} type="button" aria-pressed={mounted && theme === value} onClick={() => setTheme(value)}>
            <span className={preview} aria-hidden>
              <i />
              <i />
            </span>
            {label}
          </button>
        ))}
      </div>
    </section>
  );
}
