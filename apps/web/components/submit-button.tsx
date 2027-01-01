'use client';

import type { ReactNode } from 'react';
import { useFormStatus } from 'react-dom';

/** Tombol kirim. Selama bekerja: tiga petak menyala bergantian dan tidak bisa ditekan dua kali. */
export function SubmitButton({
  children,
  busyLabel,
  busy,
  className = 'primary polos',
}: {
  children: ReactNode;
  busyLabel: string;
  /** Untuk form react-hook-form (isSubmitting). Form dengan `action` terbaca sendiri. */
  busy?: boolean;
  className?: string;
}) {
  const { pending } = useFormStatus();
  const working = pending || busy;
  return (
    <button type="submit" className={`btn ${className}${working ? ' sibuk' : ''}`} disabled={working} aria-busy={working || undefined}>
      {working ? (
        <>
          <BusyDots />
          {busyLabel}
        </>
      ) : (
        children
      )}
    </button>
  );
}

export function BusyDots() {
  return (
    <span className="kedip" aria-hidden>
      <i />
      <i />
      <i />
    </span>
  );
}
