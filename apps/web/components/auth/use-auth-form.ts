import { useActionState, useState, type ChangeEvent, type FormEvent } from 'react';
import type { AuthState } from '@/app/(app)/(auth)/actions';

type Rule = (value: string, all: Record<string, string>) => string | undefined;

/**
 * Isian halaman masuk/daftar. Nilainya disimpan di sini karena React mengosongkan form setelah action selesai.
 * `rules` = nama kolom dan pemeriksaannya (balas pesan, atau undefined kalau benar); harus objek tetap di luar komponen.
 */
export function useAuthForm(action: (prev: unknown, data: FormData) => Promise<AuthState>, rules: Record<string, Rule>) {
  const [state, formAction] = useActionState<AuthState, FormData>(action, {});
  const [values, setValues] = useState<Record<string, string>>(() => Object.fromEntries(Object.keys(rules).map((k) => [k, ''])));
  const [checked, setChecked] = useState(false);
  /** Balasan server yang sudah basi karena isiannya diubah lagi. */
  const [staleAt, setStaleAt] = useState<number>();

  const reply: AuthState = state.at !== staleAt ? state : {};
  const problem = (name: string) => rules[name](values[name], values);
  const error = (name: string) => (checked ? problem(name) : undefined) ?? (reply.field === name ? reply.error : undefined);

  return {
    values,
    reply,
    /** Kegagalan yang bukan milik satu kolom tertentu. */
    failed: reply.field ? undefined : reply.error,
    error,
    /** Berapa kolom yang sudah benar: kotak kalender di latar menyala sebanyak ini. */
    lit: Object.keys(rules).filter((name) => values[name] && !problem(name)).length,
    form: {
      action: formAction,
      noValidate: true,
      className: 'form',
      onSubmit: (e: FormEvent<HTMLFormElement>) => {
        setChecked(true);
        const wrong = Object.keys(rules).find(problem);
        if (!wrong) return;
        e.preventDefault();
        (e.currentTarget.elements.namedItem(wrong) as HTMLElement | null)?.focus();
      },
    },
    bind: (name: string) => ({
      name,
      value: values[name],
      onChange: (e: ChangeEvent<HTMLInputElement>) => {
        setStaleAt(state.at);
        setValues((v) => ({ ...v, [name]: e.target.value }));
      },
    }),
  };
}

export const required =
  (message: string): Rule =>
  (v) =>
    v.trim() ? undefined : message;
export const emailRule: Rule = (v) => (!v.trim() ? 'Email wajib diisi.' : /^\S+@\S+\.\S+$/.test(v.trim()) ? undefined : 'Format email tidak valid.');
/** Dua kolom password baru: `password` dan `confirmPassword`. */
export const newPasswordRules: Record<string, Rule> = {
  password: (v) => (!v ? 'Password wajib diisi.' : v.length < 6 ? 'Minimal 6 karakter.' : undefined),
  confirmPassword: (v, all) => (!v ? 'Ulangi passwordnya.' : v !== all.password ? 'Password tidak sama.' : undefined),
};
