'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AuthCard } from '@/components/auth/auth-card';
import { emailRule, useAuthForm } from '@/components/auth/use-auth-form';
import { Field, fieldProps, FormMessage } from '@/components/field';
import { SubmitButton } from '@/components/submit-button';
import { forgotPassword } from '../actions';

const RULES = { email: emailRule };
/** Supabase menolak kiriman ulang sebelum 60 detik, tanpa bisa kami beri tahu di sini. Jadi tombolnya menunggu. */
const WAIT = 60;

export function ForgotPasswordForm({ expired }: { expired: boolean }) {
  const f = useAuthForm(forgotPassword, RULES);
  /** Kiriman yang ditinggalkan lewat "ganti email". */
  const [leftAt, setLeftAt] = useState<number>();
  const { at, message } = f.reply;
  const sent = !!message && at !== leftAt;

  if (sent) return <Sent key={f.values.email} at={at!} email={f.values.email} action={f.form.action} onChangeEmail={() => setLeftAt(at)} />;
  return (
    <AuthCard title="Lupa password?" sub="Tulis email akunmu. Kami kirim tautan untuk membuat password baru." lit={f.lit}>
      {expired && !at && <FormMessage className="atas">Tautannya sudah kedaluwarsa atau pernah dipakai. Minta yang baru di sini.</FormMessage>}
      <form {...f.form}>
        <Field id="email" label="Email" full error={f.error('email')}>
          <input {...fieldProps('email', f.error('email'))} type="email" placeholder="nama@email.com" autoComplete="email" {...f.bind('email')} />
        </Field>
        {f.failed && <FormMessage className="penuh">{f.failed}</FormMessage>}
        <SubmitButton className="primary polos besar penuh" busyLabel="Mengirim">
          Kirim tautan
        </SubmitButton>
      </form>
      <p className="kaki">
        <Link className="link" href="/login">
          Kembali ke Masuk
        </Link>
      </p>
    </AuthCard>
  );
}

function Sent({ at, email, action, onChangeEmail }: { at: number; email: string; action: (data: FormData) => void; onChangeEmail: () => void }) {
  const firstAt = useRef(at);
  const [left, setLeft] = useState(WAIT);

  useEffect(() => {
    setLeft(WAIT);
    const timer = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(timer);
  }, [at]);

  return (
    <AuthCard
      title="Cek emailmu"
      sub={
        <>
          Kalau <b>{email}</b> terdaftar, tautannya sudah kami kirim ke sana.
        </>
      }
    >
      {at !== firstAt.current && (
        <FormMessage ok className="lagi">
          Tautannya sudah dikirim lagi.
        </FormMessage>
      )}
      <form action={action}>
        <input type="hidden" name="email" value={email} />
        {left > 0 ? (
          <button type="button" className="btn besar" disabled>
            Kirim ulang dalam {left} detik
          </button>
        ) : (
          <SubmitButton className="besar" busyLabel="Mengirim">
            Kirim ulang
          </SubmitButton>
        )}
      </form>
      <p className="kaki">
        Belum masuk? Cek folder spam, atau{' '}
        <button type="button" className="link" onClick={onChangeEmail}>
          ganti email
        </button>
      </p>
    </AuthCard>
  );
}
