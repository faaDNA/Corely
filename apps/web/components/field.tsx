import type { ReactNode } from 'react';
import { CircleAlert } from 'lucide-react';

/** Satu isian: label, kendali, bantuan, dan pesan salah di bawahnya. */
export function Field({
  id,
  label,
  extra,
  error,
  help,
  full,
  className = '',
  children,
}: {
  id: string;
  label: string;
  /** Tautan kecil di kanan label, mis. "Lupa password?". */
  extra?: ReactNode;
  error?: ReactNode;
  help?: ReactNode;
  full?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={`field${full ? ' penuh' : ''} ${className}`}>
      {extra ? (
        <div className="label-baris">
          <label htmlFor={id}>{label}</label>
          {extra}
        </div>
      ) : (
        <label htmlFor={id}>{label}</label>
      )}
      {children}
      {help && <small>{help}</small>}
      {error && (
        <small className="keliru" id={`${id}-salah`} role="alert">
          <CircleAlert className="ic" aria-hidden />
          <span>{error}</span>
        </small>
      )}
    </div>
  );
}

/** Atribut isian: id, kelas, dan kaitan ke pesan salahnya. Sebar bersama `register(...)`. */
export const fieldProps = (id: string, error?: unknown) => ({
  id,
  className: 'isian',
  ...(error ? { 'aria-invalid': true as const, 'aria-describedby': `${id}-salah` } : {}),
});

/** Pesan di dalam form: gagal (bawaan) atau berhasil. */
export function FormMessage({ ok, className = '', children }: { ok?: boolean; className?: string; children: ReactNode }) {
  return (
    <p className={`pesan${ok ? ' benar' : ''} ${className}`} role={ok ? 'status' : 'alert'}>
      <CircleAlert className="ic" aria-hidden />
      <span>{children}</span>
    </p>
  );
}

/** Pilihan pendek berjajar (radio). `children` = <label> berisi <input type="radio" className="sr">. */
export function Segments({ legend, className = 'penuh', children }: { legend: string; className?: string; children: ReactNode }) {
  return (
    <fieldset className={className}>
      <legend>{legend}</legend>
      <div className="pilih">{children}</div>
    </fieldset>
  );
}
