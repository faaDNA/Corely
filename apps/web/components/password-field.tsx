'use client';

import { useState, type InputHTMLAttributes, type ReactNode } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Field, fieldProps } from './field';

/** Isian password dengan tombol lihat. */
export function PasswordField({
  id,
  label,
  extra,
  error,
  full,
  ...input
}: { id: string; label: string; extra?: ReactNode; error?: string; full?: boolean } & InputHTMLAttributes<HTMLInputElement>) {
  const [shown, setShown] = useState(false);
  return (
    <Field id={id} label={label} extra={extra} error={error} full={full}>
      <span className="sandi">
        <input {...fieldProps(id, error)} type={shown ? 'text' : 'password'} {...input} />
        <button type="button" className="icon-btn" onClick={() => setShown((v) => !v)} aria-label={shown ? `Sembunyikan ${label.toLowerCase()}` : `Tampilkan ${label.toLowerCase()}`}>
          {shown ? <EyeOff className="ic" aria-hidden /> : <Eye className="ic" aria-hidden />}
        </button>
      </span>
    </Field>
  );
}
