'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent, type RefObject } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { Archive, ArchiveRestore, PanelLeft, Pin, Trash2 } from 'lucide-react';
import type { Note } from '@repo/types';
import { Dialog } from '@/components/dialog';
import { GrowText } from '@/components/grow-text';
import { BusyDots } from '@/components/submit-button';
import { TagField } from '@/components/tag-field';
import { toast } from '@/components/toast';
import { shortDate } from '@/lib/date-label';
import { TIGHT, withHardBreaks } from '@/lib/markdown';
import { caretFromRendered } from '@/lib/note-caret';
import { lower } from '@/lib/tags';
import { NOTE_MAX, noteTitle } from './note-schema';

const ReactMarkdown = dynamic(() => import('react-markdown'), { ssr: false });

/** Jalankan `proceed` sekarang, atau setelah user memutuskan nasib tulisan yang belum disimpan. */
export type LeaveGuard = (proceed: () => void) => void;

/** Yang benar-benar menggulung lembarnya: pembungkus ber-overflow, atau dokumen. */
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

type Draft = { title: string; tags: string[]; content: string };
const draftOf = (n: Note): Draft => ({ title: n.title, tags: n.tags ?? [], content: n.content });

/**
 * Lembar catatan. Judul, tag, dan isi ditulis langsung di tempatnya, lalu disimpan sekali. Pasang dengan `key` id
 * catatannya: ganti catatan = lembar baru. Daftar bertanya dulu lewat `guard` sebelum menggantinya.
 */
export function NoteSheet({
  note,
  isNew,
  activeTag,
  guard,
  listHidden,
  onSave,
  onTag,
  onDelete,
  onTogglePin,
  onToggleArchive,
  onEditingChange,
  onDiscard,
  onBack,
  onCancelNew,
  onToggleList,
}: {
  note: Note;
  /** Belum pernah disimpan. */
  isNew: boolean;
  /** Tag yang sedang disaring di daftar. */
  activeTag: string;
  /** Diisi lembar ini. Daftar memanggilnya sebelum membuka catatan lain. */
  guard: RefObject<LeaveGuard>;
  listHidden: boolean;
  /** Mengembalikan pesan gagal, atau kosong bila tersimpan di server. */
  onSave: (note: Note) => Promise<string | undefined>;
  onTag: (tag: string) => void;
  onDelete: () => void;
  onTogglePin: () => void;
  onToggleArchive: () => void;
  /** Laporan ke daftar: catatan mana yang sedang ditulis. */
  onEditingChange: (id: string | null) => void;
  /** Catatan baru ditinggalkan tanpa disimpan. */
  onDiscard: () => void;
  /** Layar sempit: kembali ke daftar. */
  onBack: () => void;
  /** Catatan baru dibatalkan: kembali ke yang terbuka sebelumnya. */
  onCancelNew: () => void;
  onToggleList: () => void;
}) {
  const router = useRouter();
  const [editing, setEditing] = useState(isNew);
  const [draft, setDraft] = useState(() => draftOf(note));
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  /** Ada = jendela "Perubahan belum disimpan" terbuka; isinya yang dikerjakan setelah diputuskan. */
  const [pending, setPending] = useState<{ proceed: () => void } | null>(null);
  const [mod, setMod] = useState('Ctrl');
  const titleRef = useRef<HTMLDivElement>(null);
  const areaRef = useRef<HTMLTextAreaElement>(null);
  const viewRef = useRef<HTMLDivElement>(null);
  // Diisi saat klik "masuk edit", dipakai sekali di layout effect: gulir dan kursor dikunci sebelum paint.
  const entry = useRef<{ scroller: HTMLElement; top: number; caret: number | null } | null>(null);
  /** Isian terakhir, juga sebelum layar sempat digambar ulang (tag yang baru jadi saat Ctrl + S). */
  const latest = useRef(draft);

  const filled = !!(draft.title.trim() || draft.content.trim());
  const dirty =
    editing && (isNew ? filled : draft.title !== note.title || draft.content !== note.content || draft.tags.join('\n') !== (note.tags ?? []).join('\n'));
  const tooLong = draft.content.length > NOTE_MAX;

  function change(edit: Partial<Draft>) {
    latest.current = { ...latest.current, ...edit };
    setDraft(latest.current);
  }

  useEffect(() => {
    if (/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)) setMod('⌘');
  }, []);

  useEffect(() => {
    onEditingChange(editing ? note.id : null);
    return () => onEditingChange(null);
  }, [editing, note.id, onEditingChange]);

  useLayoutEffect(() => {
    const area = areaRef.current;
    const e = entry.current;
    if (!editing || !area || !e) return;
    entry.current = null;
    autosize(area, e.scroller, e.top);
    const field = e.caret === null ? titleRef.current!.querySelector('textarea')! : area;
    const at = e.caret ?? field.value.length;
    field.setSelectionRange(at, at);
    field.focus({ preventScroll: true });
  }, [editing]);

  function stop() {
    setEditing(false);
    if (isNew) onDiscard();
  }
  function leave(proceed: () => void) {
    if (dirty) setPending({ proceed });
    else {
      stop();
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

  /** Kursor di titik isi yang diklik, di akhir isi, atau di judul. */
  function startEdit(at: { x: number; y: number } | 'end' | 'title') {
    const scroller = scrollParent(viewRef.current);
    let caret: number | null = at === 'title' ? null : note.content.length;
    if (typeof at === 'object' && viewRef.current && note.content) {
      const before = renderedTextBefore(viewRef.current, at.x, at.y);
      const total = viewRef.current.textContent?.length || 1;
      if (before !== null) caret = caretFromRendered(note.content, before, before.length / total);
    }
    entry.current = { scroller, top: scroller.scrollTop, caret };
    change(draftOf(note));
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
    // Tag yang sudah diketik tapi belum Enter ikut tersimpan: isiannya jadi tag saat ditinggalkan.
    const field = document.activeElement;
    if (field instanceof HTMLInputElement && field.closest('.isian-tag')) field.blur();
    const { title, tags, content } = latest.current;
    if (saving || tooLong || !(title.trim() || content.trim())) return false;
    setSaving(true);
    setFailed(false);
    const error = await onSave({ ...note, title: noteTitle(title, content), content, tags: tags.length ? tags : undefined });
    setSaving(false);
    if (error) {
      setFailed(true);
      return false;
    }
    setEditing(false);
    toast('Catatan disimpan.');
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
        leaveRef.current(() => isNew && onCancelNew());
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [editing, isNew, onCancelNew]);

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
        {!isNew && (
          <span className="acts">
            <button type="button" className="icon-btn peniti" onClick={onTogglePin} aria-pressed={!!note.pinned} aria-label={note.pinned ? 'Lepas sematan' : 'Sematkan'} title={note.pinned ? 'Lepas sematan' : 'Sematkan'}>
              <Pin className="ic" aria-hidden />
            </button>
            <button type="button" className="icon-btn" onClick={onToggleArchive} aria-label={note.archived ? 'Keluarkan dari arsip' : 'Arsipkan'} title={note.archived ? 'Keluarkan dari arsip' : 'Arsipkan'}>
              {note.archived ? <ArchiveRestore className="ic" aria-hidden /> : <Archive className="ic" aria-hidden />}
            </button>
            <button type="button" className="icon-btn" onClick={onDelete} aria-label={`Hapus ${note.title}`} title="Hapus">
              <Trash2 className="ic" aria-hidden />
            </button>
          </span>
        )}
      </header>

      {editing ? (
        <div className="isi">
          <div ref={titleRef}>
            <GrowText
              className="c-judul"
              id="c-judul"
              value={draft.title}
              maxLength={120}
              aria-label="Judul catatan"
              placeholder="Judul"
              onChange={(e) => change({ title: e.target.value.replace(/\n/g, ' ') })}
              onKeyDown={(e) => {
                if (e.key !== 'Enter' || e.nativeEvent.isComposing) return;
                e.preventDefault();
                areaRef.current?.focus();
              }}
            />
          </div>
          <div className="meta">
            <TagField id="tag-catatan" kind="notes" tags={draft.tags} onChange={(tags) => change({ tags })} />
          </div>
          {/* Kelas yang sama dengan tampilan jadinya: hurufnya tidak bergeser saat masuk mode edit. */}
          <textarea
            ref={areaRef}
            className="prosa tulis-isi"
            value={draft.content}
            onChange={(e) => {
              change({ content: e.target.value });
              autosize(e.currentTarget, scrollParent(e.currentTarget));
            }}
            aria-label="Isi catatan"
            placeholder="Tulis di sini"
          />
          <div className="simpan">
            <span className={failed || tooLong ? 'late-text' : 'petunjuk'} role={failed ? 'alert' : undefined}>
              {failed
                ? 'Gagal menyimpan. Tulisanmu masih ada di sini.'
                : draft.content.length > NOTE_MAX * 0.9
                  ? `${draft.content.length.toLocaleString('id-ID')} dari ${NOTE_MAX.toLocaleString('id-ID')} karakter`
                  : `${mod} + S simpan, Esc batal`}
            </span>
            <button type="button" className="btn polos" onClick={() => leave(() => isNew && onCancelNew())}>
              Batal
            </button>
            <button type="button" className={`btn primary polos${saving ? ' sibuk' : ''}`} onClick={() => void save()} disabled={saving || tooLong || !filled} aria-busy={saving || undefined}>
              {saving && <BusyDots />}
              {saving ? 'Menyimpan' : 'Simpan'}
            </button>
          </div>
        </div>
      ) : (
        <div className="isi">
          <h2>
            <button type="button" className="ubah-judul" onClick={() => startEdit('title')} title="Klik untuk mengubah">
              {note.title}
            </button>
          </h2>
          <p className="meta">
            {note.tags?.map((t) => (
              <button key={t} type="button" className="tag" aria-pressed={lower(t) === lower(activeTag)} onClick={() => onTag(t)} title={`Lihat semua catatan bertag ${t}`}>
                {t}
              </button>
            ))}
            {note.updatedAt && <span>Diubah {shortDate(note.updatedAt)}</span>}
          </p>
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
          <button type="button" className="btn polos ubah-isi" onClick={() => startEdit('end')}>
            Ubah isi
          </button>
        </div>
      )}

      <Dialog open={!!pending} onClose={() => setPending(null)} title="Perubahan belum disimpan" description={isNew ? 'Catatan ini belum tersimpan. Simpan dulu sebelum lanjut?' : 'Catatan ini sudah kamu ubah. Simpan dulu sebelum lanjut?'}>
        <div className="acts putusan">
          <button
            type="button"
            className="btn danger"
            onClick={() => {
              setPending(null);
              stop();
              pending?.proceed();
            }}
          >
            {isNew ? 'Buang catatan' : 'Buang perubahan'}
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
