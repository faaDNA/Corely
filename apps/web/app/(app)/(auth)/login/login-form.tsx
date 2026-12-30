'use client';

import Link from 'next/link';
import { AuthCard } from '@/components/auth/auth-card';
import { GoogleButton } from '@/components/auth/google-button';
import { emailRule, required, useAuthForm } from '@/components/auth/use-auth-form';
import { Field, fieldProps, FormMessage } from '@/components/field';
import { PasswordField } from '@/components/password-field';
import { SubmitButton } from '@/components/submit-button';
import { login } from '../actions';

const RULES = { email: emailRule, password: required('Password wajib diisi.') };

export function LoginForm({ googleFailed }: { googleFailed: boolean }) {
  const f = useAuthForm(login, RULES);
  return (
    <AuthCard
      title="Masuk ke Corely"
      lit={f.lit}
      sub={
        <>
          Belum punya akun?{' '}
          <Link className="link" href="/register">
            Daftar
          </Link>
        </>
      }
    >
      {googleFailed && !f.reply.at && <FormMessage className="atas">Masuk dengan Google gagal. Coba lagi, atau masuk dengan email.</FormMessage>}
      <GoogleButton />
      <form {...f.form}>
        <Field id="email" label="Email" full error={f.error('email')}>
          <input {...fieldProps('email', f.error('email'))} type="email" placeholder="nama@email.com" autoComplete="email" {...f.bind('email')} />
        </Field>
        <PasswordField
          id="password"
          label="Password"
          full
          error={f.error('password')}
          autoComplete="current-password"
          extra={
            <Link className="link" href="/forgot-password">
              Lupa password?
            </Link>
          }
          {...f.bind('password')}
        />
        {f.failed && <FormMessage className="penuh">{f.failed}</FormMessage>}
        {f.reply.message && (
          <FormMessage ok className="penuh">
            {f.reply.message}
          </FormMessage>
        )}
        <SubmitButton className="primary polos besar penuh" busyLabel="Memeriksa">
          Masuk
        </SubmitButton>
      </form>
    </AuthCard>
  );
}
