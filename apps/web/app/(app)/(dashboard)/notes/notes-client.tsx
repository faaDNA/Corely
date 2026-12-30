'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Pin, Plus } from 'lucide-react';
import type { Note } from '@repo/types';
import { NoteDetailPanel, type LeaveGuard } from '@/components/notes/note-detail-panel';
import { NoteFormModal } from '@/components/notes/note-form-modal';
import { NOTE_CATEGORIES, noteCategoryLabel, notePeek } from '@/components/notes/note-schema';
import { PageHead } from '@/components/page-head';
import { Select } from '@/components/select';
import { toast } from '@/components/toast';
import { attempt } from '@/lib/attempt';
import { shortDate } from '@/lib/date-label';
import { isoWIB } from '@/lib/day';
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
  const [notes, setNotes] = useState(initialNotes);
  // Sinkron ulang saat server mengirim data baru (revalidatePath di server action).
  useEffect(() => setNotes(initialNotes), [initialNotes]);

  const openId = useSearchParams().get('id');
  const opened = notes.find((n) => n.id === openId);
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('all');
  const [archived, setArchived] = useState(!!opened?.archived);
  const [modal, setModal] = useState<{ open: boolean; initial?: Note | null }>({ open: false });
  const guard = useRef<LeaveGuard>((proceed) => proceed());

  // Dibuka lewat alamat (pencarian, dashboard): pindah ke tab tempat catatan itu berada.
  const openedArchived = opened?.archived;
  useEffect(() => {
    if (openId) setArchived(!!openedArchived);
  }, [openId, openedArchived]);

  const visible = useMemo(() => {
    const qq = q.trim().toLowerCase();
    return notes
      .filter(
        (n) =>
          !!n.archived === archived &&
          (category === 'all' || n.category === category) &&
          (!qq || `${n.title} ${n.content} ${n.tags?.join(' ') ?? ''}`.toLowerCase().includes(qq)),
      )
      .sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned));
  }, [notes, q, category, archived]);

  // Catatan yang sedang ditulis tetap tampil walau saringan berubah, supaya tulisannya tidak hilang diam-diam.
  const [editingId, setEditingId] = useState<string | null>(null);
  const selected = notes.find((n) => n.id === editingId) ?? opened ?? visible[0];
  const reading = !!opened;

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

  function open(id: string) {
    const change = () => {
      if (!reading) listTop.current = window.scrollY;
      openInUrl(id, reading);
    };
    if (id === selected?.id) change();
    else guard.current(change);
  }

  const put = (n: Note) => setNotes((prev) => (prev.some((x) => x.id === n.id) ? prev.map((x) => (x.id === n.id ? n : x)) : [n, ...prev]));
  const drop = (id: string) => setNotes((prev) => prev.filter((n) => n.id !== id));

  async function saveContent(note: Note, content: string): Promise<string | void> {
    const res = await attempt(saveNote({ ...note, content }));
    if (!res.ok) return res.error ?? 'Gagal menyimpan isi catatan.';
    put({ ...note, content, updatedAt: isoWIB() });
  }

  async function toggleFlag(note: Note, flag: 'pinned' | 'archived') {
    const on = !note[flag];
    put({ ...note, [flag]: on });
    if (flag === 'archived') openInUrl(null);
    const res = await attempt(toggleNote(note, flag));
    if (!res.ok) {
      put(note);
      return toast(res.error ?? 'Gagal memperbarui catatan.', 'error', { action: { label: 'Coba lagi', onClick: () => void toggleFlag(note, flag) } });
    }
    if (flag === 'archived') toast(on ? 'Catatan diarsipkan.' : 'Catatan dikeluarkan dari arsip.');
  }

  /** Hapus langsung tanpa konfirmasi; "Urungkan" memasukkan ulang catatan yang sama. */
  async function remove(note: Note) {
    drop(note.id);
    openInUrl(null);
    const res = await attempt(deleteNote(note.id));
    if (!res.ok) {
      put(note);
      return toast(res.error ?? 'Gagal menghapus catatan.', 'error', { action: { label: 'Coba lagi', onClick: () => void remove(note) } });
    }
    toast('Catatan dihapus.', 'success', { action: { label: 'Urungkan', onClick: () => void restore(note) } });
  }

  async function restore(note: Note) {
    put(note);
    const res = await attempt(restoreNote(note));
    if (!res.ok) {
      drop(note.id);
      return toast(res.error ?? 'Gagal memulihkan catatan.', 'error', { action: { label: 'Coba lagi', onClick: () => void restore(note) } });
    }
    toast('Catatan dipulihkan.');
  }

  const activeCount = notes.filter((n) => !n.archived).length;
  const pinnedCount = notes.filter((n) => n.pinned && !n.archived).length;
  const newButton = (
    <button type="button" className="btn primary" onClick={() => guard.current(() => setModal({ open: true }))}>
      <Plus className="ic" aria-hidden />
      Catatan baru
    </button>
  );

  return (
    <>
      <PageHead title="Catatan" sub={activeCount ? `${activeCount} catatan${pinnedCount ? `, ${pinnedCount} disematkan` : ''}` : 'Belum ada catatan aktif'} tools={newButton} />
      <main className="wrap page">
        {notes.length === 0 ? (
          <div className="lembar kosong">
            <b>Belum ada catatan</b>
            Tulis hasil kuliah, rapat, atau ide yang lewat.
            <div className="saran">{newButton}</div>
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
                <Select
                  ariaLabel="Kategori"
                  value={category}
                  onValueChange={setCategory}
                  options={[{ value: 'all', label: 'Semua kategori' }, ...[...new Set([...NOTE_CATEGORIES, ...notes.map((n) => n.category)])].map((c) => ({ value: c, label: noteCategoryLabel(c) }))]}
                />
              </div>
              {visible.map((n) => (
                <div key={n.id} className="kartu">
                  <button type="button" aria-pressed={n.id === selected?.id} onClick={() => open(n.id)}>
                    <span className="top">
                      {n.pinned && <Pin className="ic" aria-label="Disematkan" />}
                      {n.title}
                    </span>
                    <span className="peek">{notePeek(n.content) || 'Masih kosong'}</span>
                    <time dateTime={n.updatedAt}>
                      {n.updatedAt && `${shortDate(n.updatedAt)}, `}
                      {noteCategoryLabel(n.category)}
                    </time>
                  </button>
                </div>
              ))}
              {visible.length === 0 && (
                <p className="lembar kosong">
                  <b>{archived && !q && category === 'all' ? 'Arsip masih kosong' : 'Tidak ada catatan di sini'}</b>
                  {q || category !== 'all' ? 'Ubah kata kunci atau pilih kategori lain.' : archived ? 'Catatan yang kamu arsipkan pindah ke sini.' : 'Buat catatan baru untuk mulai menulis.'}
                </p>
              )}
            </div>

            <div className="meja">
              {selected && (
                <NoteDetailPanel
                  note={selected}
                  guard={guard}
                  onMetaEdit={() => setModal({ open: true, initial: selected })}
                  onDelete={() => void remove(selected)}
                  onTogglePin={() => void toggleFlag(selected, 'pinned')}
                  onToggleArchive={() => void toggleFlag(selected, 'archived')}
                  onSaveContent={(content) => saveContent(selected, content)}
                  onEditingChange={setEditingId}
                  onBack={() => openInUrl(null)}
                  listHidden={listHidden}
                  onToggleList={toggleList}
                />
              )}
            </div>
          </div>
        )}
      </main>

      <NoteFormModal
        open={modal.open}
        initial={modal.initial}
        onClose={() => setModal({ open: false })}
        onSubmit={async (note) => {
          const res = await attempt(saveNote(note));
          if (!res.ok) return res.error ?? 'Gagal menyimpan catatan.';
          put(note);
          setModal({ open: false });
          if (!modal.initial) openInUrl(note.id, reading);
          toast(modal.initial ? 'Catatan diperbarui.' : 'Catatan ditambahkan.');
        }}
      />
    </>
  );
}
