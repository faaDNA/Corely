'use client';

import { useEffect, useRef, useState, type InputHTMLAttributes, type ReactNode } from 'react';
import { Trash2, X } from 'lucide-react';
import { GrowText } from './grow-text';
import { toast } from './toast';

type Status = 'saving' | 'saved' | 'failed';

/**
 * Isian di rincian tersimpan sendiri setengah detik setelah berhenti mengetik, dan saat panelnya ditutup.
 * Kalau gagal ketikannya tetap di layar dan bisa dicoba lagi.
 */
export function useAutosave<T extends object>(item: T, save: (item: T) => Promise<string | undefined>) {
  const [status, setStatus] = useState<Status>();
  const edits = useRef<Partial<T>>({});
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const now = useRef({ item, save });
  now.current = { item, save };

  async function flush(): Promise<string | undefined> {
    clearTimeout(timer.current);
    const sent = edits.current;
    if (!Object.keys(sent).length) return;
    edits.current = {};
    const failed = await now.current.save({ ...now.current.item, ...sent });
    if (failed) {
      edits.current = { ...sent, ...edits.current };
      setStatus('failed');
    } else if (!Object.keys(edits.current).length) setStatus('saved');
    return failed;
  }
  /** `atOnce`: pilihan (bukan ketikan) tidak perlu ditunggu. */
  function change(edit: Partial<T>, atOnce = false) {
    edits.current = { ...edits.current, ...edit };
    setStatus('saving');
    clearTimeout(timer.current);
    if (atOnce) void flush();
    else timer.current = setTimeout(flush, 500);
  }
  useEffect(() => () => void flush().then((failed) => failed && toast(failed, 'error')), []); // eslint-disable-line react-hooks/exhaustive-deps

  return { status, change, flush };
}

/** Panel di kanan (di ponsel: lembar dari bawah). Daftar di belakangnya tetap bisa dipakai. */
export function DetailPanel({
  id,
  name,
  top,
  foot,
  status,
  onRetry,
  onDelete,
  onClose,
  children,
}: {
  /** Judul barisnya bertanda `data-buka={id}`: fokus kembali ke sana setelah ditutup. */
  id: string;
  name: string;
  /** Aksi utamanya, kiri atas. */
  top: ReactNode;
  foot?: string;
  status?: Status;
  onRetry: () => void;
  onDelete: () => void;
  onClose: () => void;
  children: ReactNode;
}) {
  const closeButton = useRef<HTMLButtonElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  // Menggantikan panel lain: isinya langsung berganti, tanpa masuk lagi dari samping.
  const [still] = useState(() => !!document.querySelector('.rincian'));

  useEffect(() => {
    closeButton.current?.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => e.key === 'Escape' && !e.defaultPrevented && !e.isComposing && close.current();
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('keydown', key);
      // Hanya bila fokusnya ikut hilang bersama panelnya, bukan saat sudah pindah ke tempat lain.
      if (document.activeElement === document.body) document.querySelector<HTMLElement>(`[data-buka="${id}"]`)?.focus({ preventScroll: true });
    };
  }, [id]);

  return (
    <>
      <div className="tirai-hp" onClick={onClose} />
      <aside className={still ? 'rincian diam' : 'rincian'} role="dialog" aria-label={`Rincian ${name}`}>
        <header>
          {top}
          <span className="acts">
            <button type="button" className="icon-btn" onClick={onDelete} aria-label={`Hapus ${name}`} title="Hapus">
              <Trash2 className="ic" aria-hidden />
            </button>
            <button type="button" className="icon-btn" ref={closeButton} onClick={onClose} aria-label="Tutup rincian" title="Tutup">
              <X className="ic" aria-hidden />
            </button>
          </span>
        </header>
        {children}
        <p className="small muted r-kaki">
          <span>{foot}</span>
          <span role="status">
            {status === 'saving' && 'Menyimpan'}
            {status === 'saved' && 'Tersimpan'}
            {status === 'failed' && (
              <>
                <span className="late-text">Belum tersimpan. </span>
                <button type="button" className="link" onClick={onRetry}>
                  Coba lagi
                </button>
              </>
            )}
          </span>
        </p>
      </aside>
    </>
  );
}

type Opener = { openId?: string; open: (id: string | undefined) => void };

/** Dua jenis rincian di satu halaman (proyek dan tugasnya): yang baru dibuka menutup yang lain. */
export function useOnePanel(a: Opener, b: Opener) {
  useEffect(() => void (a.openId && b.open(undefined)), [a.openId]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => void (b.openId && a.open(undefined)), [b.openId]); // eslint-disable-line react-hooks/exhaustive-deps
}

/** Ketikan dipegang di sini, jadi jawaban server tidak mengubah teks yang sedang ditulis. */
function useTyped(value: string) {
  const [text, setText] = useState(value);
  const typing = useRef(false);
  useEffect(() => {
    if (!typing.current) setText(value);
  }, [value]);
  return { text, setText, onFocus: () => void (typing.current = true), onBlur: () => void (typing.current = false) };
}

/** Judul di atas panel. Tidak boleh kosong: dikosongkan lalu ditinggalkan = kembali seperti semula. */
export function DetailTitle({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const { text, setText, ...focus } = useTyped(value);
  const before = useRef(value);
  return (
    <GrowText
      className="r-judul"
      aria-label={label}
      maxLength={120}
      value={text}
      onFocus={() => {
        before.current = text;
        focus.onFocus();
      }}
      onBlur={() => {
        focus.onBlur();
        if (text.trim()) return;
        setText(before.current);
        onChange(before.current);
      }}
      onChange={(e) => {
        const next = e.target.value.replace(/\n/g, ' ');
        setText(next);
        if (next.trim()) onChange(next.trim());
      }}
      onKeyDown={(e) => {
        if (e.key !== 'Enter' || e.nativeEvent.isComposing) return;
        e.preventDefault();
        document.getElementById('r-desc')?.focus();
      }}
    />
  );
}

export function DetailNotes({ value, max, placeholder, onChange }: { value: string; max: number; placeholder: string; onChange: (v: string) => void }) {
  const { text, setText, ...focus } = useTyped(value);
  return (
    <>
      <label className="r-label" htmlFor="r-desc">
        Deskripsi
      </label>
      <textarea
        id="r-desc"
        className="isian"
        maxLength={max}
        placeholder={placeholder}
        value={text}
        {...focus}
        onChange={(e) => {
          setText(e.target.value);
          onChange(e.target.value);
        }}
      />
    </>
  );
}

/** Satu baris di panel: nama di kiri, isinya di kanan. */
export function DetailRow({ label, htmlFor, note, children }: { label: string; htmlFor?: string; note?: string; children: ReactNode }) {
  return (
    <>
      <dt>{htmlFor ? <label htmlFor={htmlFor}>{label}</label> : label}</dt>
      <dd>
        {children}
        {note && <small className="muted">{note}</small>}
      </dd>
    </>
  );
}

/** Isian satu baris yang harus lolos `check` dulu. Yang ditolak tidak disimpan, pesannya di bawah. */
export function DetailInput({
  id,
  label,
  value,
  check,
  onChange,
  ...input
}: {
  id: string;
  label: string;
  value: string;
  /** Isi yang disimpan, atau null bila belum benar. */
  check: (typed: string) => string | null;
  onChange: (v: string) => void;
} & Pick<InputHTMLAttributes<HTMLInputElement>, 'placeholder' | 'inputMode'>) {
  const { text, setText, ...focus } = useTyped(value);
  const wrong = check(text) === null;
  return (
    <DetailRow label={label} htmlFor={id}>
      <input
        {...input}
        id={id}
        className="nilai"
        autoComplete="off"
        value={text}
        aria-invalid={wrong || undefined}
        aria-describedby={wrong ? `${id}-salah` : undefined}
        {...focus}
        onChange={(e) => {
          setText(e.target.value);
          const good = check(e.target.value);
          if (good !== null) onChange(good);
        }}
      />
      {wrong && (
        <small className="late-text" id={`${id}-salah`}>
          Belum berupa tautan, jadi belum disimpan.
        </small>
      )}
    </DetailRow>
  );
}
