import { Check } from 'lucide-react';
import { PasswordField } from '@/components/password-field';
import type { useAuthForm } from './use-auth-form';

/** Dua kolom password baru dan syaratnya, dicentang sambil mengetik. */
export function NewPassword({ label, form }: { label: string; form: ReturnType<typeof useAuthForm> }) {
  const { password, confirmPassword } = form.values;
  const rules: [string, boolean][] = [
    ['Minimal 6 karakter', password.length >= 6],
    ['Kedua password sama', !!password && password === confirmPassword],
  ];
  return (
    <>
      <PasswordField id="password" label={label} error={form.error('password')} autoComplete="new-password" {...form.bind('password')} />
      <PasswordField id="confirmPassword" label="Ulangi password" error={form.error('confirmPassword')} autoComplete="new-password" {...form.bind('confirmPassword')} />
      <ul className="syarat penuh">
        {rules.map(([text, ok]) => (
          <li key={text} className={ok ? 'ya' : undefined}>
            <i>
              <Check className="ic" aria-hidden />
            </i>
            {text}
          </li>
        ))}
      </ul>
    </>
  );
}
