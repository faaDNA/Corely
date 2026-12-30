'use client';

import { useEffect, useState } from 'react';
import { Check, CircleAlert, X } from 'lucide-react';

type ToastKind = 'success' | 'error';
type ToastAction = { label: string; onClick: () => void };
type ToastItem = { id: number; kind: ToastKind; message: string; action?: ToastAction };

/** Pesan singkat. Yang berhasil hilang sendiri, yang gagal menunggu ditutup atau dicoba lagi. */
export function toast(message: string, kind: ToastKind = 'success', opts: { action?: ToastAction } = {}) {
  window.dispatchEvent(new CustomEvent('pd-toast', { detail: { message, kind, action: opts.action } }));
}

export function ToastHost() {
  const [items, setItems] = useState<ToastItem[]>([]);
  const dismiss = (id: number) => setItems((prev) => prev.filter((t) => t.id !== id));

  useEffect(() => {
    function onToast(e: Event) {
      const item = { ...((e as CustomEvent).detail as Omit<ToastItem, 'id'>), id: Date.now() + Math.random() };
      // Pesan yang sama tidak ditumpuk, dan paling banyak tiga di layar.
      setItems((prev) => [...prev.filter((t) => t.message !== item.message), item].slice(-3));
      if (item.kind === 'success') setTimeout(() => dismiss(item.id), item.action ? 8000 : 3200);
    }
    window.addEventListener('pd-toast', onToast);
    return () => window.removeEventListener('pd-toast', onToast);
  }, []);

  // Wadahnya selalu ada: live region harus terpasang sebelum pesannya masuk supaya dibacakan pembaca layar.
  return (
    <div role="status" aria-live="polite" className="kabar">
      {items.map((t) => (
        <div key={t.id} className={t.kind === 'error' ? 'gagal' : undefined}>
          {t.kind === 'error' ? <CircleAlert className="ic" aria-hidden /> : <Check className="ic" aria-hidden />}
          <span>{t.message}</span>
          {t.action && (
            <button
              type="button"
              onClick={() => {
                dismiss(t.id);
                t.action!.onClick();
              }}
            >
              {t.action.label}
            </button>
          )}
          {t.kind === 'error' && (
            <button type="button" className="tutup" onClick={() => dismiss(t.id)} aria-label="Tutup pesan">
              <X className="ic" aria-hidden />
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
