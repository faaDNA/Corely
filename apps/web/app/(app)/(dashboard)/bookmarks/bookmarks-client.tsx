'use client';

import { useEffect, useMemo, useState } from 'react';
import { Pencil, Plus, Star, Trash2 } from 'lucide-react';
import type { Bookmark } from '@repo/types';
import { BookmarkFormModal } from '@/components/bookmarks/bookmark-form-modal';
import { BOOKMARK_CATEGORIES, bookmarkCategoryLabel, siteHost } from '@/components/bookmarks/bookmark-schema';
import { PageHead } from '@/components/page-head';
import { Select } from '@/components/select';
import { toast } from '@/components/toast';
import { attempt } from '@/lib/attempt';
import { groupBy } from '@/lib/task-sort';
import { deleteBookmark, restoreBookmark, saveBookmark, toggleBookmark } from './actions';

export function BookmarksClient({ initialBookmarks, initialQ = '' }: { initialBookmarks: Bookmark[]; initialQ?: string }) {
  const [bookmarks, setBookmarks] = useState(initialBookmarks);
  // Sinkron ulang saat server mengirim data baru (revalidatePath di server action).
  useEffect(() => setBookmarks(initialBookmarks), [initialBookmarks]);
  const [q, setQ] = useState(initialQ);
  const [category, setCategory] = useState('all');
  const [favOnly, setFavOnly] = useState(false);
  const [modal, setModal] = useState<{ open: boolean; initial?: Bookmark | null }>({ open: false });

  /** Urutan rak: kategori bawaan dulu, lalu kategori lama atau buatan sendiri. */
  const categories = useMemo(() => [...new Set<string>([...BOOKMARK_CATEGORIES, ...bookmarks.map((b) => b.category)])], [bookmarks]);
  const matching = useMemo(() => {
    const qq = q.trim().toLowerCase();
    return bookmarks
      .filter(
        (b) =>
          (category === 'all' || b.category === category) &&
          (!qq || `${b.title} ${b.url} ${b.description ?? ''} ${b.tags?.join(' ') ?? ''}`.toLowerCase().includes(qq)),
      )
      .sort((a, b) => Number(!!b.favorite) - Number(!!a.favorite));
  }, [bookmarks, q, category]);
  const favorites = matching.filter((b) => b.favorite);
  const shelves = groupBy(favOnly ? favorites : matching, (b) => b.category).sort((a, b) => categories.indexOf(a[0]) - categories.indexOf(b[0]));

  const put = (b: Bookmark) => setBookmarks((prev) => (prev.some((x) => x.id === b.id) ? prev.map((x) => (x.id === b.id ? b : x)) : [b, ...prev]));
  const drop = (id: string) => setBookmarks((prev) => prev.filter((b) => b.id !== id));

  async function toggleFavorite(b: Bookmark) {
    put({ ...b, favorite: !b.favorite });
    const res = await attempt(toggleBookmark(b));
    if (res.ok) return;
    put(b);
    toast(res.error ?? 'Gagal memperbarui bookmark.', 'error', { action: { label: 'Coba lagi', onClick: () => void toggleFavorite(b) } });
  }

  /** Hapus langsung tanpa konfirmasi; "Urungkan" memasukkan ulang bookmark yang sama. */
  async function remove(b: Bookmark) {
    drop(b.id);
    const res = await attempt(deleteBookmark(b.id));
    if (!res.ok) {
      put(b);
      return toast(res.error ?? 'Gagal menghapus bookmark.', 'error', { action: { label: 'Coba lagi', onClick: () => void remove(b) } });
    }
    toast('Bookmark dihapus.', 'success', { action: { label: 'Urungkan', onClick: () => void restore(b) } });
  }

  async function restore(b: Bookmark) {
    put(b);
    const res = await attempt(restoreBookmark(b));
    if (!res.ok) {
      drop(b.id);
      return toast(res.error ?? 'Gagal memulihkan bookmark.', 'error', { action: { label: 'Coba lagi', onClick: () => void restore(b) } });
    }
    toast('Bookmark dipulihkan.');
  }

  const favTotal = bookmarks.filter((b) => b.favorite).length;
  const newButton = (
    <button type="button" className="btn primary" onClick={() => setModal({ open: true })}>
      <Plus className="ic" aria-hidden />
      Bookmark baru
    </button>
  );

  return (
    <>
      <PageHead title="Bookmark" sub={bookmarks.length ? `${bookmarks.length} tautan, ${favTotal} favorit` : 'Belum ada tautan yang disimpan'} tools={newButton} />
      <main className="wrap page">
        {bookmarks.length === 0 ? (
          <div className="blok pucat kosong">
            <b>Belum ada bookmark</b>
            Simpan tautan yang sering kamu buka.
            <div className="saran">{newButton}</div>
          </div>
        ) : (
          <>
            <div className="kendali">
              <div className="pilih" role="group" aria-label="Tampilkan">
                <button type="button" aria-pressed={!favOnly} onClick={() => setFavOnly(false)}>
                  Semua <span className="num">{matching.length}</span>
                </button>
                <button type="button" aria-pressed={favOnly} onClick={() => setFavOnly(true)}>
                  Favorit <span className="num">{favorites.length}</span>
                </button>
              </div>
              <input className="isian" type="search" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Cari bookmark" placeholder="Cari bookmark" />
              <Select
                ariaLabel="Kategori"
                value={category}
                onValueChange={setCategory}
                options={[{ value: 'all', label: 'Semua kategori' }, ...categories.map((c) => ({ value: c, label: bookmarkCategoryLabel(c) }))]}
              />
            </div>

            <div className="lemari">
              {shelves.map(([shelf, list]) => (
                <section key={shelf} className="blok pucat">
                  <h2>
                    {bookmarkCategoryLabel(shelf)}
                    <span className="num">{list.length}</span>
                  </h2>
                  <ul>
                    {list.map((b) => (
                      <li key={b.id} className="bm">
                        <span className="huruf" aria-hidden>
                          {b.title.charAt(0).toUpperCase()}
                        </span>
                        <p className="nama">
                          <a href={b.url} target="_blank" rel="noreferrer">
                            {b.title}
                          </a>
                          <small className="muted">{siteHost(b.url)}</small>
                        </p>
                        <button type="button" className="icon-btn bintang" aria-pressed={!!b.favorite} aria-label={`Favoritkan ${b.title}`} onClick={() => toggleFavorite(b)}>
                          <Star className="ic" aria-hidden />
                        </button>
                        <div className="ket">
                          <span className="muted">
                            {b.description} {b.tags?.map((t) => `#${t}`).join(' ')}
                          </span>
                          <span className="acts">
                            <button type="button" className="icon-btn" onClick={() => setModal({ open: true, initial: b })} aria-label={`Ubah ${b.title}`}>
                              <Pencil className="ic" aria-hidden />
                            </button>
                            <button type="button" className="icon-btn" onClick={() => remove(b)} aria-label={`Hapus ${b.title}`}>
                              <Trash2 className="ic" aria-hidden />
                            </button>
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
            {shelves.length === 0 && (
              <p className="lembar kosong">
                <b>{favOnly && !q && category === 'all' ? 'Belum ada favorit' : 'Tidak ada bookmark yang cocok'}</b>
                {favOnly && !q && category === 'all' ? 'Tekan tanda bintang di bookmark yang sering kamu buka.' : 'Ubah kata kunci atau pilih kategori lain.'}
              </p>
            )}
          </>
        )}
      </main>

      <BookmarkFormModal
        open={modal.open}
        initial={modal.initial}
        onClose={() => setModal({ open: false })}
        onSubmit={async (b) => {
          const res = await attempt(saveBookmark(b));
          if (!res.ok) return res.error ?? 'Gagal menyimpan bookmark.';
          put(b);
          setModal({ open: false });
          toast(modal.initial ? 'Bookmark diperbarui.' : 'Bookmark ditambahkan.');
        }}
      />
    </>
  );
}
