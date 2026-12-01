'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';
import { cn } from '@repo/ui';

type ToastKind = 'success' | 'error';
type ToastAction = { label: string; onClick: () => void };
type ToastItem = { id: number; kind: ToastKind; message: string; action?: ToastAction };

/** `action` (mis. "Urungkan") menahan toast lebih lama: perlu waktu untuk dibaca & diklik. */
export function toast(message: string, kind: ToastKind = 'success', opts: { action?: ToastAction } = {}) {
  window.dispatchEvent(new CustomEvent('pd-toast', { detail: { message, kind, action: opts.action } }));
}

function ToastHostImpl() {
  const [items, setItems] = useState<ToastItem[]>([]);
  const dismiss = (id: number) => setItems((prev) => prev.filter((t) => t.id !== id));

  useEffect(() => {
    function onToast(e: Event) {
      const { message, kind, action } = (e as CustomEvent).detail as Omit<ToastItem, 'id'>;
      const id = Date.now() + Math.random();
      setItems((prev) => [...prev, { id, kind, message, action }]);
      // Error & toast beraksi bertahan lebih lama: perlu dibaca/diklik, bukan sekadar konfirmasi.
      setTimeout(() => dismiss(id), action ? 8000 : kind === 'error' ? 7000 : 3200);
    }
    window.addEventListener('pd-toast', onToast);
    return () => window.removeEventListener('pd-toast', onToast);
  }, []);

  // Container selalu ada: live region harus sudah terpasang sebelum pesan masuk agar diumumkan pembaca layar.
  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed bottom-4 right-4 z-[60] flex flex-col gap-2">
      {items.map((t) => (
        <div
          key={t.id}
          className={cn(
            'pointer-events-auto flex max-w-sm items-center gap-2 rounded-xl border px-4 py-3 text-sm shadow-xl backdrop-blur',
            t.kind === 'success'
              ? 'border-emerald-500/30 bg-emerald-950/90 text-emerald-200'
              : 'border-red-500/30 bg-red-950/90 text-red-200'
          )}
        >
          {t.kind === 'success' ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
          <span className="flex-1">{t.message}</span>
          {t.action && (
            <button
              type="button"
              onClick={() => {
                dismiss(t.id);
                t.action!.onClick();
              }}
              className="-my-1 shrink-0 rounded-lg px-2.5 py-1.5 text-sm font-semibold text-white underline-offset-2 hover:bg-white/10 hover:underline"
            >
              {t.action.label}
            </button>
          )}
          <button type="button" onClick={() => dismiss(t.id)} aria-label="Tutup" className="-m-2 p-2 opacity-60 hover:opacity-100">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}

export function ToastHost() {
  return <ToastHostImpl />;
}
