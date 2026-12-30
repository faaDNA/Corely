'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent, type RefObject } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { Archive, ArchiveRestore, PanelLeft, Pencil, Pin, Trash2 } from 'lucide-react';
import type { Note } from '@repo/types';
import { Dialog } from '@/components/dialog';
import { BusyDots } from '@/components/submit-button';
import { toast } from '@/components/toast';
import { shortDate } from '@/lib/date-label';
import { TIGHT, withHardBreaks } from '@/lib/markdown';
import { caretFromRendered } from '@/lib/note-caret';
import { NOTE_MAX, noteCategoryLabel } from './note-schema';

const ReactMarkdown = dynamic(() => import('react-markdown'), { ssr: false });

/** Jalankan `lanjut` sekarang, atau setelah user memutuskan nasib tulisan yang belum disimpan. */
export type LeaveGuard = (proceed: () => void) => void;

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
  onMetaEdit: () => void;
  onDelete: () => void;
  onTogglePin: () => void;
  onToggleArchive: () => void;
  /** Mengembalikan pesan gagal, atau kosong bila tersimpan di server. */
  onSaveContent: (content: string) => Promise<string | void>;
  /** Laporan ke daftar: catatan mana yang sedang diedit. */
  onEditingChange: (id: string | null) => void;
  /** Diisi panel ini. Daftar memanggilnya sebelum membuka catatan lain. */
  guard: RefObject<LeaveGuard>;
  /** Layar sempit: kembali ke daftar. */
  onBack: () => void;
  listHidden: boolean;
  onToggleList: () => void;
}

/** Lembar catatan: judul dan kategori lewat jendela, isinya diubah langsung di tempat. */
export function NoteDetailPanel({ note, onMetaEdit, onDelete, onTogglePin, onToggleArchive, onSaveContent, onEditingChange, guard, onBack, listHidden, onToggleList }: Props) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(note.content);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  /** Ada = jendela "Perubahan belum disimpan" terbuka; isinya yang dikerjakan setelah diputuskan. */
  const [pending, setPending] = useState<{ proceed: () => void } | null>(null);
  const [mod, setMod] = useState('Ctrl');
  const areaRef = useRef<HTMLTextAreaElement>(null);
  const viewRef = useRef<HTMLDivElement>(null);
  // Diisi saat klik "masuk edit", dipakai sekali di layout effect: gulir dan kursor dikunci sebelum paint.
  const entry = useRef<{ scroller: HTMLElement; top: number; caret: number } | null>(null);

  const dirty = editing && draft !== note.content;
  const tooLong = draft.length > NOTE_MAX;

  useEffect(() => {
    if (/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)) setMod('⌘');
  }, []);

  // Ganti catatan: keluar mode edit. Hanya saat id berubah: konten baru dari server (mis. setelah
  // sematkan/arsip) tidak boleh membuang draft yang sedang ditulis. Daftar bertanya dulu lewat `guard`.
  useEffect(() => {
    setEditing(false);
    setDraft(note.content);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [note.id]);

  useEffect(() => onEditingChange(editing ? note.id : null), [editing, note.id, onEditingChange]);

  useLayoutEffect(() => {
    const el = areaRef.current;
    const e = entry.current;
    if (!editing || !el || !e) return;
    entry.current = null;
    autosize(el, e.scroller, e.top);
    el.setSelectionRange(e.caret, e.caret);
    el.focus({ preventScroll: true });
  }, [editing]);

  function leave(proceed: () => void) {
    if (dirty) setPending({ proceed });
    else {
      setEditing(false);
      proceed();
    }
  }
  const leaveRef = useRef<LeaveGuard>(leave);
  useEffect(() => {
    leaveRef.current = leave;
    guard.current = leave;
  });
  useEffect(() => () => void (guard.current = (proceed) => proceed()), [guard]);

  // Selama ada perubahan belum disimpan: tahan tutup tab/muat ulang dan klik tautan ke halaman lain.
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    const onLinkClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
      if (!a || a.target === '_blank' || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      e.stopPropagation();
      leaveRef.current(() => router.push(a.pathname + a.search + a.hash));
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    document.addEventListener('click', onLinkClick, true);
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload);
      document.removeEventListener('click', onLinkClick, true);
    };
  }, [dirty, router]);

  function startEdit(click?: { x: number; y: number }) {
    const scroller = scrollParent(viewRef.current);
    let caret = note.content.length;
    if (click && viewRef.current && note.content) {
      const before = renderedTextBefore(viewRef.current, click.x, click.y);
      const total = viewRef.current.textContent?.length || 1;
      if (before !== null) caret = caretFromRendered(note.content, before, before.length / total);
    }
    entry.current = { scroller, top: scroller.scrollTop, caret };
    setDraft(note.content);
    setFailed(false);
    setEditing(true);
  }

  // Teks yang sedang disorot untuk disalin, atau tautan di dalam catatan, jangan masuk mode edit.
  function startEditFromText(e: ReactMouseEvent) {
    if (window.getSelection()?.toString() || (e.target as Element).closest('a')) return;
    startEdit({ x: e.clientX, y: e.clientY });
  }

  /** true = tersimpan. Gagal: tetap di mode edit, tulisan utuh. */
  async function save(): Promise<boolean> {
    if (saving || tooLong) return false;
    setSaving(true);
    setFailed(false);
    const error = await onSaveContent(draft);
    setSaving(false);
    if (error) {
      setFailed(true);
      return false;
    }
    setEditing(false);
    toast('Isi catatan disimpan.');
    return true;
  }

  // Ctrl/⌘+S di mana pun selama mode edit (cegah dialog "Simpan halaman" browser), Esc = batal.
  const saveRef = useRef(save);
  saveRef.current = save;
  useEffect(() => {
    if (!editing) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        void saveRef.current();
      } else if (e.key === 'Escape' && !document.querySelector('[role="dialog"]')) {
        e.preventDefault();
        leaveRef.current(() => {});
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [editing]);

  const rendered = useMemo(() => withHardBreaks(note.content), [note.content]);
  const listLabel = listHidden ? 'Tampilkan daftar catatan' : 'Sembunyikan daftar catatan';

  return (
    <article className="lembar halaman">
      <header>
        <button type="button" className="icon-btn lipat" onClick={onToggleList} aria-pressed={listHidden} aria-label={listLabel} title={`${listLabel} (${mod} + \\)`}>
          <PanelLeft className="ic" aria-hidden />
        </button>
        <button type="button" className="btn polos balik" onClick={() => leave(onBack)}>
          Semua catatan
        </button>
        <span className="acts">
          <button type="button" className="icon-btn peniti" onClick={onTogglePin} aria-pressed={!!note.pinned} aria-label={note.pinned ? 'Lepas sematan' : 'Sematkan'} title={note.pinned ? 'Lepas sematan' : 'Sematkan'}>
            <Pin className="ic" aria-hidden />
          </button>
          <button type="button" className="icon-btn" onClick={onToggleArchive} aria-label={note.archived ? 'Keluarkan dari arsip' : 'Arsipkan'} title={note.archived ? 'Keluarkan dari arsip' : 'Arsipkan'}>
            {note.archived ? <ArchiveRestore className="ic" aria-hidden /> : <Archive className="ic" aria-hidden />}
          </button>
          <button type="button" className="icon-btn" onClick={onMetaEdit} aria-label="Ubah judul, kategori, tag" title="Ubah judul, kategori, tag">
            <Pencil className="ic" aria-hidden />
          </button>
          <button type="button" className="icon-btn" onClick={onDelete} aria-label={`Hapus ${note.title}`} title="Hapus">
            <Trash2 className="ic" aria-hidden />
          </button>
        </span>
      </header>

      <div className="isi">
        <h2>{note.title}</h2>
        <p className="meta">
          <span className="cap">{noteCategoryLabel(note.category)}</span>
          {note.tags?.map((t) => <span key={t}>#{t}</span>)}
          {note.updatedAt && <span>Diubah {shortDate(note.updatedAt)}</span>}
        </p>

        {editing ? (
          <>
            {/* Kelas yang sama dengan tampilan jadinya: hurufnya tidak bergeser saat masuk mode edit. */}
            <textarea
              ref={areaRef}
              className="prosa tulis"
              value={draft}
              onChange={(e) => {
                setDraft(e.target.value);
                autosize(e.currentTarget, scrollParent(e.currentTarget));
              }}
              rows={3}
              aria-label="Isi catatan"
              placeholder="Tulis di sini"
            />
            <div className="simpan">
              <span className={failed || tooLong ? 'late-text' : undefined} role={failed ? 'alert' : undefined}>
                {failed
                  ? 'Gagal menyimpan. Tulisanmu masih ada di sini.'
                  : draft.length > NOTE_MAX * 0.9
                    ? `${draft.length.toLocaleString('id-ID')} dari ${NOTE_MAX.toLocaleString('id-ID')} karakter`
                    : `${mod} + S simpan, Esc batal`}
              </span>
              <button type="button" className="btn polos" onClick={() => leave(() => {})}>
                Batal
              </button>
              <button type="button" className={`btn primary polos${saving ? ' sibuk' : ''}`} onClick={() => void save()} disabled={saving || tooLong} aria-busy={saving || undefined}>
                {saving && <BusyDots />}
                {saving ? 'Menyimpan' : 'Simpan'}
              </button>
            </div>
          </>
        ) : (
          <>
            <div ref={viewRef} className="prosa" onClick={startEditFromText} title="Klik untuk mengubah isi">
              {note.content.trim() ? (
                <ReactMarkdown
                  components={{
                    p: ({ children }) => {
                      const kids = Array.isArray(children) ? children : [children];
                      const head = kids[0];
                      if (typeof head === 'string' && head.startsWith(TIGHT)) {
                        return <p className="rapat-bawah">{[head.slice(1), ...kids.slice(1)]}</p>;
                      }
                      return <p>{children}</p>;
                    },
                    a: ({ href, children }) => (
                      <a href={href} target="_blank" rel="noreferrer">
                        {children}
                      </a>
                    ),
                  }}
                >
                  {rendered}
                </ReactMarkdown>
              ) : (
                <p className="muted">Masih kosong. Klik di sini untuk mulai menulis.</p>
              )}
            </div>
            {/* Jalan masuk untuk papan ketik; tetikus cukup klik isinya. */}
            <button type="button" className="btn polos ubah-isi" onClick={() => startEdit()}>
              Ubah isi
            </button>
          </>
        )}
      </div>

      <Dialog open={!!pending} onClose={() => setPending(null)} title="Perubahan belum disimpan" description="Isi catatan ini sudah kamu ubah. Simpan dulu sebelum lanjut?">
        <div className="acts putusan">
          <button
            type="button"
            className="btn danger"
            onClick={() => {
              setEditing(false);
              setDraft(note.content);
              setPending(null);
              pending?.proceed();
            }}
          >
            Buang perubahan
          </button>
          <button type="button" className="btn polos" onClick={() => setPending(null)} data-autofocus>
            Lanjut menulis
          </button>
          <button
            type="button"
            className="btn primary polos"
            disabled={saving || tooLong}
            onClick={async () => {
              const ok = await save();
              setPending(null);
              if (ok) pending?.proceed();
            }}
          >
            {saving ? 'Menyimpan' : 'Simpan'}
          </button>
        </div>
      </Dialog>
    </article>
  );
}
