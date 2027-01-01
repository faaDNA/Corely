'use client';

import { useEffect, useLayoutEffect, useRef, useState, type FormEvent, type InputHTMLAttributes, type ReactNode } from 'react';
import { Plus } from 'lucide-react';
import { BusyDots } from './submit-button';

/**
 * Kotak tambah selebar tempatnya, berubah jadi isian saat diklik. Dipakai tugas, proyek, bookmark, dan kebiasaan.
 * Hanya satu isian yang wajib; yang lain dipilih sekalian (`children`) atau diatur belakangan. Setelah tersimpan
 * isiannya tetap terbuka dan kosong, siap untuk yang berikutnya.
 */
export function QuickAdd({
  button,
  label,
  onSave,
  onReset,
  startOpen = false,
  children,
  ...input
}: {
  button: string;
  label: string;
  /** Mengembalikan pesan bila isinya ditolak: isiannya tidak hilang. */
  onSave: (text: string) => string | void | Promise<string | void>;
  /** Dipanggil saat ditutup tanpa menyimpan. */
  onReset?: () => void;
  startOpen?: boolean;
  children?: ReactNode;
} & Pick<InputHTMLAttributes<HTMLInputElement>, 'placeholder' | 'maxLength' | 'inputMode'>) {
  const [open, setOpen] = useState(startOpen);
  const [text, setText] = useState('');
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const empty = !text.trim();

  useLayoutEffect(() => {
    if (open) field.current?.focus({ preventScroll: true });
  }, [open]);

  function close() {
    setOpen(false);
    setText('');
    setError(undefined);
    onReset?.();
  }

  // Yang masih kosong menutup sendiri saat klik di luar. Yang sudah ada tulisannya menunggu Simpan atau Batal.
  useEffect(() => {
    if (!open || !empty) return;
    const click = (e: MouseEvent) => {
      const path = e.composedPath();
      const inPopover = document.querySelector('.apung') || path.some((n) => n instanceof Element && n.classList.contains('apung'));
      if (!inPopover && !path.includes(box.current!)) close();
    };
    window.addEventListener('click', click);
    return () => window.removeEventListener('click', click);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, empty]);

  function cancel() {
    close();
    requestAnimationFrame(() => trigger.current?.focus({ preventScroll: true }));
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (empty || busy) return;
    setBusy(true);
    const failed = await onSave(text.trim());
    setBusy(false);
    setError(failed || undefined);
    if (!failed) setText('');
    field.current?.focus({ preventScroll: true });
  }

  if (!open) {
    return (
      <div className="tempat-baru" ref={box}>
        <button type="button" className="tambah" ref={trigger} onClick={() => setOpen(true)}>
          <span className="tanda-plus">
            <Plus className="ic" aria-hidden />
          </span>
          {button}
        </button>
      </div>
    );
  }
  return (
    <div className="tempat-baru" ref={box}>
      <form className="tulis" onSubmit={submit} onKeyDown={(e) => e.key === 'Escape' && !e.nativeEvent.isComposing && cancel()}>
        <span className="tanda-plus">
          <Plus className="ic" aria-hidden />
        </span>
        <input
          maxLength={120}
          {...input}
          ref={field}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setError(undefined);
          }}
          autoComplete="off"
          enterKeyHint="done"
          aria-label={label}
          aria-invalid={!!error || undefined}
          aria-describedby={error ? 'tambah-keliru' : undefined}
        />
        {children && <span className="atur-cepat">{children}</span>}
        <span className="putus">
          <button type="button" className="btn polos" onClick={cancel}>
            Batal
          </button>
          <button type="submit" className={`btn primary polos${busy ? ' sibuk' : ''}`} disabled={empty || busy}>
            {busy && <BusyDots />}
            Simpan
          </button>
        </span>
      </form>
      {error && (
        <p className="salah" id="tambah-keliru" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
