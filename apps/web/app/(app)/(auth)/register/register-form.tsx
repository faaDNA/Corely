'use client';

import Link from 'next/link';
import { AuthCard } from '@/components/auth/auth-card';
import { GoogleButton } from '@/components/auth/google-button';
import { NewPassword } from '@/components/auth/new-password';
import { emailRule, newPasswordRules, required, useAuthForm } from '@/components/auth/use-auth-form';
import { Field, fieldProps, FormMessage } from '@/components/field';
import { SubmitButton } from '@/components/submit-button';
import { register } from '../actions';

const RULES = {
  name: required('Nama wajib diisi.'),
  nickname: required('Nama panggilan wajib diisi.'),
  email: emailRule,
  ...newPasswordRules,
};

export function RegisterForm() {
  const f = useAuthForm(register, RULES);
  const emailError = f.error('email');
  return (
    <AuthCard
      title="Buat akun Corely"
      lit={f.lit}
      sub={
        <>
          Sudah punya akun?{' '}
          <Link className="link" href="/login">
            Masuk
          </Link>
        </>
      }
    >
      <GoogleButton />
      <form {...f.form}>
        <Field id="name" label="Nama" error={f.error('name')}>
          <input {...fieldProps('name', f.error('name'))} placeholder="Nama lengkap" autoComplete="name" {...f.bind('name')} />
        </Field>
        <Field id="nickname" label="Nama panggilan" error={f.error('nickname')}>
          <input {...fieldProps('nickname', f.error('nickname'))} placeholder="Mau dipanggil siapa?" autoComplete="nickname" {...f.bind('nickname')} />
        </Field>
        <Field
          id="email"
          label="Email"
          full
          help="Pakai email aktif, dibutuhkan kalau lupa password."
          error={
            emailError &&
            (f.reply.field === 'email' ? (
              <>
                {emailError} <Link href="/login">Masuk saja</Link>
              </>
            ) : (
              emailError
            ))
          }
        >
          <input {...fieldProps('email', emailError)} type="email" placeholder="nama@email.com" autoComplete="email" {...f.bind('email')} />
        </Field>
        <NewPassword label="Password" form={f} />
        {f.failed && <FormMessage className="penuh">{f.failed}</FormMessage>}
        {f.reply.message && (
          <FormMessage ok className="penuh">
            {f.reply.message}
          </FormMessage>
        )}
        <SubmitButton className="primary polos besar penuh" busyLabel="Membuat akun">
          Daftar
        </SubmitButton>
      </form>
    </AuthCard>
  );
}
