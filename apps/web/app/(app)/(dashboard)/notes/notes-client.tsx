'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Pin, Plus } from 'lucide-react';
import type { Note } from '@repo/types';
import { notePeek } from '@/components/notes/note-schema';
import { NoteSheet, type LeaveGuard } from '@/components/notes/note-sheet';
import { PageHead } from '@/components/page-head';
import { Select } from '@/components/select';
import { toast } from '@/components/toast';
import { shortDate } from '@/lib/date-label';
import { isoWIB } from '@/lib/day';
import { hashTags, lower, rankTags } from '@/lib/tags';
import { useList } from '@/lib/use-list';
import { deleteNote, restoreNote, saveNote, toggleNote } from './actions';

const LIST_KEY = 'corely:notes-list-hidden';

/**
 * Catatan yang terbuka ada di alamat (?id=...): bisa dibuka dari pencarian dan dashboard, dan di ponsel tombol
 * kembali menutup catatannya, bukan meninggalkan halaman.
 */
function openInUrl(id: string | null, replace = true) {
  const url = id ? `/notes?id=${id}` : '/notes';
  if (replace) window.history.replaceState(null, '', url);
  else window.history.pushState(null, '', url);
}

export function NotesClient({ initialNotes }: { initialNotes: Note[] }) {
  const { items: notes, find, commit } = useList(initialNotes);
  const openId = useSearchParams().get('id');
  const opened = notes.find((n) => n.id === openId);
  const [q, setQ] = useState('');
  const [tag, setTag] = useState('');
  const [archived, setArchived] = useState(!!opened?.archived);
  /** Catatan baru yang belum disimpan. */
  const [blank, setBlank] = useState<Note | null>(null);
  /** Yang terbuka sebelum catatan baru ditulis: batal = kembali ke sana. */
  const before = useRef<string | null>(null);
  const guard = useRef<LeaveGuard>((proceed) => proceed());

  // Dibuka lewat alamat (pencarian, dashboard): pindah ke tab tempat catatan itu berada.
  const openedArchived = opened?.archived;
  useEffect(() => {
    if (openId) setArchived(!!openedArchived);
  }, [openId, openedArchived]);

  const tags = rankTags({ tasks: [], projects: [], bookmarks: [], notes: notes.filter((n) => !!n.archived === archived).map((n) => n.tags ?? []) }, 'notes');
  // Tag yang disaring sudah tidak dipakai: kembali ke semua.
  const shownTag = tags.find((t) => lower(t) === lower(tag)) ?? '';
  const hasTag = (n: Note, t: string) => !!n.tags?.some((x) => lower(x) === lower(t));
  const qq = q.trim().toLowerCase();
  const inTab = notes.filter((n) => !!n.archived === archived);
  const visible = inTab
    .filter((n) => (!shownTag || hasTag(n, shownTag)) && (!qq || `${n.title} ${n.content} ${n.tags?.join(' ') ?? ''}`.toLowerCase().includes(qq)))
    .sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned));

  // Catatan yang sedang ditulis tetap tampil walau saringan berubah, supaya tulisannya tidak hilang diam-diam.
  const [editingId, setEditingId] = useState<string | null>(null);
  const isNew = !!blank && !notes.some((n) => n.id === blank.id);
  const selected = blank ?? notes.find((n) => n.id === editingId) ?? opened ?? visible[0];
  const reading = !!opened || (!!blank && openId === blank.id);

  // Layar lebar: daftar bisa disembunyikan, diingat per browser. Dibaca setelah mount (hindari hydration mismatch).
  const [listHidden, setListHidden] = useState(false);
  useEffect(() => setListHidden(localStorage.getItem(LIST_KEY) === '1'), []);
  function toggleList() {
    setListHidden((h) => {
      localStorage.setItem(LIST_KEY, h ? '0' : '1');
      return !h;
    });
  }
  useEffect(() => {
    // Ctrl/⌘ + \ seperti Notion dan VS Code.
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === '\\') {
        e.preventDefault();
        toggleList();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Ponsel: daftar dan catatan bergantian mengisi layar. Posisi gulir daftar dikembalikan saat kembali.
  const listTop = useRef(0);
  useLayoutEffect(() => {
    if (matchMedia('(max-width: 64rem)').matches) window.scrollTo(0, reading ? 0 : listTop.current);
  }, [reading]);
  // Catatan baru: kursor di judulnya, setelah lembarnya terlihat.
  const blankId = blank?.id;
  useEffect(() => {
    if (blankId) document.getElementById('c-judul')?.focus({ preventScroll: true });
  }, [blankId, reading]);

  function open(id: string) {
    const change = () => {
      if (!reading) listTop.current = window.scrollY;
      openInUrl(id, reading);
    };
    if (id === selected?.id) change();
    else guard.current(change);
  }

  function write() {
    guard.current(() => {
      const note: Note = { id: crypto.randomUUID(), title: '', content: '', updatedAt: '', tags: shownTag ? [shownTag] : undefined };
      if (!reading) listTop.current = window.scrollY;
      before.current = openId;
      setArchived(false);
      setBlank(note);
      openInUrl(note.id, reading);
    });
  }

  const back = useCallback(() => openInUrl(null), []);
  const cancelNew = useCallback(() => openInUrl(before.current), []);
  const retry = (message: string, again: () => void) => toast(message, 'error', { action: { label: 'Coba lagi', onClick: again } });

  async function save(note: Note): Promise<string | undefined> {
    const failed = await commit(note.id, { ...note, updatedAt: isoWIB() }, () => saveNote(note));
    if (!failed) setBlank((b) => (b?.id === note.id ? null : b));
    return failed;
  }

  async function toggleFlag(id: string, flag: 'pinned' | 'archived'): Promise<void> {
    const note = find(id);
    if (!note) return;
    const on = !note[flag];
    if (flag === 'archived') openInUrl(null);
    const failed = await commit(id, { ...note, [flag]: on }, () => toggleNote(note, flag));
    if (failed) return retry(failed, () => void toggleFlag(id, flag));
    if (flag === 'archived') toast(on ? 'Catatan diarsipkan.' : 'Catatan dikeluarkan dari arsip.');
  }

  /** Hapus langsung tanpa konfirmasi; "Urungkan" memasukkan ulang catatan yang sama. */
  async function remove(id: string): Promise<void> {
    const note = find(id);
    if (!note) return;
    openInUrl(null);
    const failed = await commit(id, null, () => deleteNote(id));
    if (failed) return retry(failed, () => void remove(id));
    const restore = async (): Promise<void> => {
      const again = await commit(id, note, () => restoreNote(note));
      if (again) retry(again, () => void restore());
    };
    toast('Catatan dihapus.', 'success', { action: { label: 'Urungkan', onClick: () => void restore() } });
  }

  const activeCount = notes.filter((n) => !n.archived).length;
  const pinnedCount = notes.filter((n) => n.pinned && !n.archived).length;
  const addButton = (
    <div className="tempat-baru">
      <button type="button" className="tambah" onClick={write}>
        <span className="tanda-plus">
          <Plus className="ic" aria-hidden />
        </span>
        Tulis catatan
      </button>
    </div>
  );

  return (
    <>
      <PageHead title="Catatan" sub={activeCount ? `${activeCount} catatan${pinnedCount ? `, ${pinnedCount} disematkan` : ''}` : 'Belum ada catatan aktif'} />
      <main className="wrap page">
        {notes.length === 0 && !blank ? (
          <div className="tumpuk">
            {addButton}
            <div className="lembar kosong">
              <b>Belum ada catatan</b>
              Tulis hasil kuliah, rapat, atau ide yang lewat.
            </div>
          </div>
        ) : (
          <div className={`buku${listHidden && selected ? ' lebar' : ''}${reading ? ' baca' : ''}`}>
            <div className="rak">
              <div className="kendali">
                <div className="pilih" role="group" aria-label="Status">
                  <button type="button" aria-pressed={!archived} onClick={() => setArchived(false)}>
                    Aktif <span className="num">{activeCount}</span>
                  </button>
                  <button type="button" aria-pressed={archived} onClick={() => setArchived(true)}>
                    Arsip <span className="num">{notes.length - activeCount}</span>
                  </button>
                </div>
                <input className="isian" type="search" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Cari catatan" placeholder="Cari judul, isi, atau tag" />
                {tags.length > 0 && (
                  <Select
                    ariaLabel="Saring tag"
                    className={shownTag ? 'aktif' : undefined}
                    value={shownTag}
                    onValueChange={setTag}
                    options={[{ value: '', label: 'Semua tag', hint: String(inTab.length) }, ...tags.map((t) => ({ value: t, label: t, hint: String(inTab.filter((n) => hasTag(n, t)).length) }))]}
                  />
                )}
              </div>
              {addButton}
              {isNew && !archived && (
                <div className="kartu">
                  <button type="button" aria-pressed onClick={() => open(blank.id)}>
                    <span className="top">Catatan baru</span>
                    <time>Belum disimpan</time>
                  </button>
                </div>
              )}
              {visible.map((n) => (
                <div key={n.id} className="kartu">
                  <button type="button" aria-pressed={n.id === selected?.id} onClick={() => open(n.id)}>
                    <span className="top">
                      {n.pinned && <Pin className="ic" aria-label="Disematkan" />}
                      {n.title}
                    </span>
                    <span className="peek">{notePeek(n.content) || 'Masih kosong'}</span>
                    <time dateTime={n.updatedAt}>
                      {n.updatedAt && shortDate(n.updatedAt)}
                      {n.tags && <span className="potong">{hashTags(n.tags)}</span>}
                    </time>
                  </button>
                </div>
              ))}
              {visible.length === 0 && !isNew && (
                <p className="lembar kosong">
                  <b>{archived && !q && !shownTag ? 'Arsip masih kosong' : 'Tidak ada catatan di sini'}</b>
                  {q || shownTag ? 'Ubah kata kunci atau pilih tag lain.' : archived ? 'Catatan yang kamu arsipkan pindah ke sini.' : 'Tulis yang baru di atas.'}
                </p>
              )}
            </div>

            <div className="meja">
              {selected && (
                <NoteSheet
                  key={selected.id}
                  note={selected}
                  isNew={selected === blank}
                  activeTag={shownTag}
                  guard={guard}
                  listHidden={listHidden}
                  onSave={save}
                  onTag={(t) => {
                    setTag(lower(t) === lower(shownTag) ? '' : t);
                    setArchived(!!selected.archived);
                    setListHidden(false);
                    // Ponsel: daftarnya ada di balik catatan ini. Layar lebar: catatannya tetap terbuka.
                    openInUrl(matchMedia('(max-width: 64rem)').matches ? null : selected.id);
                  }}
                  onDelete={() => void remove(selected.id)}
                  onTogglePin={() => void toggleFlag(selected.id, 'pinned')}
                  onToggleArchive={() => void toggleFlag(selected.id, 'archived')}
                  onEditingChange={setEditingId}
                  onDiscard={() => setBlank(null)}
                  onBack={back}
                  onCancelNew={cancelNew}
                  onToggleList={toggleList}
                />
              )}
            </div>
          </div>
        )}
      </main>
    </>
  );
}
