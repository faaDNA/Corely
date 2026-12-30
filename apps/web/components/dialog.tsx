'use client';

import type { ReactNode } from 'react';
import * as RD from '@radix-ui/react-dialog';
import { X } from 'lucide-react';

/**
 * Jendela bersama (Radix): Esc dan klik di luar menutup, fokus terperangkap di dalam lalu kembali ke pemicunya.
 * Saat dibuka, fokus ke [data-autofocus] atau isian pertama.
 */
export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  /** Kalimat penjelas di bawah judul, ikut dibacakan pembaca layar. */
  description?: string;
  children: ReactNode;
}) {
  return (
    <RD.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <RD.Portal>
        <RD.Overlay className="tirai" />
        <div className="bingkai">
          <RD.Content className="jendela" {...(description ? {} : { 'aria-describedby': undefined })} onOpenAutoFocus={focusFirstField}>
            <header>
              <RD.Title>{title}</RD.Title>
              <RD.Close className="icon-btn" aria-label="Tutup">
                <X className="ic" aria-hidden />
              </RD.Close>
            </header>
            {description && <RD.Description className="muted">{description}</RD.Description>}
            {children}
          </RD.Content>
        </div>
      </RD.Portal>
    </RD.Root>
  );
}

function focusFirstField(e: Event) {
  const field = (e.currentTarget as HTMLElement).querySelector<HTMLElement>(
    '[data-autofocus], input:not([type=hidden]):not([disabled]), textarea:not([disabled])',
  );
  if (!field) return;
  e.preventDefault();
  field.focus();
}
