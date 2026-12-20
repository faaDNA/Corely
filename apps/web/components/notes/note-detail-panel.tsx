'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react';
import dynamic from 'next/dynamic';
const ReactMarkdown = dynamic(() => import('react-markdown'), { ssr: false });
import { ArrowLeft, PanelLeftClose, PanelLeftOpen, Pin, PinOff, Archive, Pencil, Trash2, Check, X } from 'lucide-react';
import { cn } from '@repo/ui';
import type { Note } from '@repo/types';
import { toast } from '@/components/toast';
import { TIGHT, withHardBreaks } from '@/lib/markdown';
import { caretFromRendered } from '@/lib/note-caret';
import { noteCategoryLabel } from './note-schema';

export const DISCARD_MSG = 'Ada perubahan yang belum disimpan. Buang perubahan?';

/** Kontainer yang benar-benar menggulung panel: sheet mobile (overflow-y-auto) atau dokumen. */
function scrollParent(el: HTMLElement | null): HTMLElement {
  for (let p = el?.parentElement; p; p = p.parentElement) {
    const { overflowY } = getComputedStyle(p);
    if ((overflowY === 'auto' || overflowY === 'scroll') && p.scrollHeight > p.clientHeight) return p;
  }
  return (document.scrollingElement as HTMLElement) ?? document.documentElement;
}

/**
 * Tinggi textarea = isi (tanpa scroll internal), posisi gulir dipertahankan.
 * `height='auto'` sesaat memendekkan halaman → browser memaksa gulir ke atas; kembalikan `top`
 * di task yang sama (sebelum paint). scroll-behavior smooth dimatikan sesaat agar instan.
 */
function autosize(el: HTMLTextAreaElement, scroller: HTMLElement, top = scroller.scrollTop) {
  const root = document.documentElement;
  const prev = root.style.scrollBehavior;
  root.style.scrollBehavior = 'auto';
  el.style.height = 'auto';
  el.style.height = `${el.scrollHeight}px`;
  scroller.scrollTop = top;
  root.style.scrollBehavior = prev;
}

/** Teks tampilan dari awal isi sampai titik klik (untuk menaruh kursor di posisi yang sama). */
function renderedTextBefore(container: HTMLElement, x: number, y: number): string | null {
  type CaretPos = { offsetNode: Node; offset: number };
  const doc = document as Document & {
    caretPositionFromPoint?: (x: number, y: number) => CaretPos | null;
    caretRangeFromPoint?: (x: number, y: number) => Range | null;
  };
  let node: Node | null = null;
  let offset = 0;
  const pos = doc.caretPositionFromPoint?.(x, y);
  if (pos) {
    node = pos.offsetNode;
    offset = pos.offset;
  } else {
    const r = doc.caretRangeFromPoint?.(x, y);
    if (r) {
      node = r.startContainer;
      offset = r.startOffset;
    }
  }
  if (!node || !container.contains(node)) return null;
  const range = document.createRange();
  range.setStart(container, 0);
  range.setEnd(node, offset);
  return range.toString();
}

interface Props {
  note: Note;
  onMetaEdit: (note: Note) => void;
  onDelete: (id: string) => void;
  onTogglePin: (id: string) => void;
  onToggleArchive: (id: string) => void;
  /** Resolve true bila tersimpan di server. */
  onSaveContent: (id: string, content: string) => Promise<boolean>;
  /** Laporan ke daftar: catatan mana yang sedang diedit & apakah ada perubahan belum disimpan. */
  onEditingChange?: (state: { id: string; dirty: boolean } | null) => void;
  /** Hanya panggil di mobile (sheet overlay): tutup panel dan kembali ke daftar. */
  onClose?: () => void;
  /** Desktop: sembunyikan/tampilkan daftar catatan di kiri. */
  listHidden?: boolean;
  onToggleList?: () => void;
}

// Satu set gaya teks untuk tampilan DAN editor: masuk mode edit tidak mengubah huruf/ukuran.
const textCls = 'text-sm leading-relaxed text-slate-700 dark:text-slate-300';

// List: list-OUTSIDE + pl-5. Item yang dipisah baris kosong ("loose list") dibungkus <p> oleh
// Markdown; dengan list-inside bullet tertinggal sendirian di baris atas teksnya.
const proseCls = `${textCls} [&_code]:rounded [&_code]:bg-slate-100 dark:[&_code]:bg-slate-800 [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:text-xs [&_code]:text-blue-600 dark:[&_code]:text-blue-400 [&_h1]:mb-3 [&_h1]:text-xl [&_h1]:font-bold [&_h1]:text-slate-900 dark:[&_h1]:text-white [&_h2]:mb-2 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-slate-900 dark:[&_h2]:text-white [&_ul]:list-disc [&_ul]:list-outside [&_ul]:pl-5 [&_ul]:mb-4 [&_ol]:list-decimal [&_ol]:list-outside [&_ol]:pl-5 [&_ol]:mb-4 [&_p]:mb-4 [&_li>p]:mb-2 [&_li>ul]:mb-0 [&_li>ol]:mb-0 [&_pre]:mb-3 [&_pre]:rounded-lg [&_pre]:bg-slate-100 dark:[&_pre]:bg-slate-950 [&_pre]:p-3 [&_pre]:font-mono [&_pre]:text-xs [&_pre]:text-slate-800 dark:[&_pre]:text-slate-100 [&_blockquote]:border-l [&_blockquote]:border-blue-500 [&_blockquote]:pl-3 [&_blockquote]:italic [&_blockquote]:text-slate-500 dark:[&_blockquote]:text-slate-400`;

/** Panel kanan notes: judul/meta via modal, isi edit inline tanpa scroll internal. */
export function NoteDetailPanel({ note, onMetaEdit, onDelete, onTogglePin, onToggleArchive, onSaveContent, onEditingChange, onClose, listHidden, onToggleList }: Props) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(note.content);
  const [saving, setSaving] = useState(false);
  const [mod, setMod] = useState('Ctrl');
  const areaRef = useRef<HTMLTextAreaElement>(null);
  const viewRef = useRef<HTMLDivElement>(null);
  // Diisi saat klik "masuk edit", dipakai sekali di layout effect: gulir & kursor dikunci sebelum paint.
  const entry = useRef<{ scroller: HTMLElement; top: number; caret: number } | null>(null);

  const dirty = editing && draft !== note.content;

  useEffect(() => {
    if (/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)) setMod('⌘');
  }, []);

  // Ganti catatan → keluar mode edit. Hanya saat id berubah: konten baru dari server (mis. setelah
  // sematkan/arsip) tidak boleh membuang draft yang sedang ditulis. Daftar meminta konfirmasi dulu.
  useEffect(() => {
    setEditing(false);
    setDraft(note.content);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [note.id]);

  useEffect(() => {
    onEditingChange?.(editing ? { id: note.id, dirty } : null);
  }, [editing, dirty, note.id, onEditingChange]);

  useLayoutEffect(() => {
    const el = areaRef.current;
    const e = entry.current;
    if (!editing || !el || !e) return;
    entry.current = null;
    autosize(el, e.scroller, e.top);
    el.setSelectionRange(e.caret, e.caret);
    el.focus({ preventScroll: true });
  }, [editing]);

  // Selama ada perubahan belum disimpan: tahan tutup tab/muat ulang & klik tautan ke halaman lain.
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    const onLinkClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
      if (!a || a.target === '_blank' || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (!window.confirm(DISCARD_MSG)) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    document.addEventListener('click', onLinkClick, true);
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload);
      document.removeEventListener('click', onLinkClick, true);
    };
  }, [dirty]);

  function startEdit(click?: { x: number; y: number }) {
    const scroller = scrollParent(viewRef.current);
    let caret = note.content.length;
    if (click && viewRef.current) {
      const before = renderedTextBefore(viewRef.current, click.x, click.y);
      const total = viewRef.current.textContent?.length || 1;
      if (before !== null) caret = caretFromRendered(note.content, before, before.length / total);
    }
    entry.current = { scroller, top: scroller.scrollTop, caret };
    setDraft(note.content);
    setEditing(true);
  }

  // klik pada teks yang sedang di-block/drag-select jangan masuk mode edit
  function startEditFromText(e: ReactMouseEvent) {
    if (window.getSelection()?.toString()) return;
    startEdit({ x: e.clientX, y: e.clientY });
  }

  function cancel() {
    if (dirty && !window.confirm(DISCARD_MSG)) return;
    setDraft(note.content);
    setEditing(false);
  }

  async function save() {
    if (saving) return;
    if (draft.length > 5000) {
      toast('Isi maksimal 5000 karakter.', 'error');
      return;
    }
    setSaving(true);
    const ok = await onSaveContent(note.id, draft);
    setSaving(false);
    // Gagal → tetap di mode edit, draft utuh (toast error dari pemanggil).
    if (!ok) return;
    setEditing(false);
    toast('Isi catatan disimpan.');
  }

  // Ctrl/⌘+S di mana pun selama mode edit (cegah dialog "Simpan halaman" browser), Esc = batal.
  const saveRef = useRef(save);
  const cancelRef = useRef(cancel);
  saveRef.current = save;
  cancelRef.current = cancel;
  useEffect(() => {
    if (!editing) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        void saveRef.current();
      } else if (e.key === 'Escape' && !document.querySelector('[role="dialog"]')) {
        e.preventDefault();
        cancelRef.current();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [editing]);

  const rendered = useMemo(() => withHardBreaks(note.content), [note.content]);

  return (
    <div className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900/60">
      <div className="flex items-start gap-1 border-b border-slate-200 p-3 dark:border-slate-800 sm:gap-3 sm:p-4">
        {onClose && (
          <button type="button" onClick={onClose} aria-label="Kembali ke daftar catatan" className="-ml-1 shrink-0 rounded-lg p-2.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 dark:text-slate-400 dark:hover:text-slate-200 lg:hidden">
            <ArrowLeft className="h-4 w-4" />
          </button>
        )}
        {onToggleList && (
          <button
            type="button"
            onClick={onToggleList}
            aria-label={listHidden ? 'Tampilkan daftar catatan' : 'Sembunyikan daftar catatan'}
            aria-pressed={listHidden}
            title={`${listHidden ? 'Tampilkan' : 'Sembunyikan'} daftar (Ctrl+\\)`}
            className="-ml-1 hidden shrink-0 rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200 lg:inline-flex"
          >
            {listHidden ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </button>
        )}
        <div className="min-w-0 flex-1">
          <h2 className="sm:text-base text-sm font-semibold text-slate-900 dark:text-white">{note.title}</h2>
          <div className="mt-1 flex flex-wrap gap-1">
            <span className="rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-600 dark:text-slate-400">{noteCategoryLabel(note.category)}</span>
            {note.tags?.map((t) => (
              <span key={t} className="rounded bg-purple-500/10 px-1.5 py-0.5 text-[10px] text-purple-600 dark:text-purple-400">#{t}</span>
            ))}
          </div>
        </div>
        <div className="flex shrink-0 gap-1">
          <button type="button" onClick={() => onTogglePin(note.id)} aria-label={note.pinned ? 'Lepas sematan' : 'Sematkan'} aria-pressed={note.pinned} className={cn('rounded-lg p-2.5 hover:bg-slate-100 dark:hover:bg-slate-800', note.pinned ? 'text-amber-500 dark:text-amber-400' : 'text-slate-500')}>
            {note.pinned ? <PinOff className="h-4 w-4" /> : <Pin className="h-4 w-4" />}
          </button>
          <button type="button" onClick={() => onToggleArchive(note.id)} aria-label={note.archived ? 'Keluarkan dari arsip' : 'Arsipkan'} className={cn('rounded-lg p-2.5 hover:bg-slate-100 dark:hover:bg-slate-800', note.archived ? 'text-amber-500 dark:text-amber-400' : 'text-slate-500')}>
            <Archive className="h-4 w-4" />
          </button>
          <button type="button" onClick={() => onMetaEdit(note)} aria-label="Ubah judul, kategori, tag" title="Ubah judul, kategori, tag" className="rounded-lg p-2.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 dark:hover:text-slate-200">
            <Pencil className="h-4 w-4" />
          </button>
          <button type="button" onClick={() => onDelete(note.id)} aria-label={`Hapus ${note.title}`} className="rounded-lg p-2.5 text-slate-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950 dark:hover:text-red-400">
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="p-4">
        {editing ? (
          <div>
            {/* Margin negatif = padding: huruf editor tepat di posisi huruf tampilan (tidak bergeser saat masuk edit). */}
            <textarea
              ref={areaRef}
              value={draft}
              onChange={(e) => {
                setDraft(e.target.value);
                autosize(e.currentTarget, scrollParent(e.currentTarget));
              }}
              rows={3}
              aria-label="Isi catatan"
              placeholder="Tulis isi catatan (Markdown)..."
              className={cn(
                textCls,
                '-mx-3 -mt-2 block w-[calc(100%+1.5rem)] resize-none overflow-hidden rounded-lg border border-blue-600 bg-white px-3 py-2 placeholder:text-slate-400 focus:outline-none dark:bg-slate-950 dark:placeholder:text-slate-500'
              )}
            />
            {/* Bar aksi menempel di bawah layar: tak perlu menggulir ke ujung catatan panjang untuk menyimpan. */}
            <div className="sticky bottom-0 z-10 -mx-4 -mb-4 mt-3 flex items-center gap-2 rounded-b-xl border-t border-slate-200 bg-white/95 px-4 py-2.5 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
              <span className={cn('text-[11px] tabular-nums', draft.length > 5000 ? 'text-red-600 dark:text-red-400' : 'text-slate-500 dark:text-slate-400')}>
                {draft.length}/5000
              </span>
              <span className="hidden text-[11px] text-slate-500 dark:text-slate-400 sm:inline">
                · {mod}+S simpan · Esc batal
              </span>
              <div className="ml-auto flex gap-2">
                <button
                  type="button"
                  onClick={cancel}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-medium text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  <X className="h-3.5 w-3.5" />Batal
                </button>
                <button
                  type="button"
                  onClick={save}
                  disabled={saving}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-blue-600 px-3 text-xs font-medium text-white transition hover:bg-blue-500 disabled:opacity-60"
                >
                  <Check className="h-3.5 w-3.5" />{saving ? 'Menyimpan…' : 'Simpan'}
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="group relative">
            <button
              type="button"
              onClick={() => startEdit()}
              aria-label="Ubah isi catatan"
              title="Klik untuk mengubah isi"
              className="absolute right-0 top-0 rounded-lg p-2.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 group-focus-within:opacity-100 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
            <div ref={viewRef} onClick={startEditFromText} title="Klik untuk mengubah isi" className="cursor-text">
              <div className={proseCls}>
                <ReactMarkdown
                  components={{
                    p: ({ children }) => {
                      const kids = Array.isArray(children) ? children : [children];
                      const head = kids[0];
                      if (typeof head === 'string' && head.startsWith(TIGHT)) {
                        return <p className="!mb-0">{[head.slice(1), ...kids.slice(1)]}</p>;
                      }
                      return <p>{children}</p>;
                    },
                  }}
                >
                  {rendered || '*Kosong — klik untuk menulis...*'}
                </ReactMarkdown>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
