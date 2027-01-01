'use client';

import { AuthCard } from '@/components/auth/auth-card';
import { NewPassword } from '@/components/auth/new-password';
import { newPasswordRules, useAuthForm } from '@/components/auth/use-auth-form';
import { FormMessage } from '@/components/field';
import { SubmitButton } from '@/components/submit-button';
import { resetPassword } from '../actions';

export function ResetPasswordForm() {
  const f = useAuthForm(resetPassword, newPasswordRules);
  return (
    <AuthCard title="Buat password baru" sub="Setelah disimpan, kamu langsung masuk ke dashboard." lit={f.lit}>
      <form {...f.form}>
        <NewPassword label="Password baru" form={f} />
        {f.failed && <FormMessage className="penuh">{f.failed}</FormMessage>}
        <SubmitButton className="primary polos besar penuh" busyLabel="Menyimpan">
          Simpan password
        </SubmitButton>
      </form>
    </AuthCard>
  );
}
