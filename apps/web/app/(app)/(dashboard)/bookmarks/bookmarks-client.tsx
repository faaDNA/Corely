'use client';

import { useRef, useState, useSyncExternalStore, type CSSProperties } from 'react';
import { ChevronDown, Pencil, Star } from 'lucide-react';
import type { Bookmark } from '@repo/types';
import { BookmarkDetail } from '@/components/bookmarks/bookmark-detail';
import { bookmarkCategoryLabel, byCategory, categoryFromLabel } from '@/components/bookmarks/bookmark-schema';
import { CategoryMenu } from '@/components/bookmarks/category-menu';
import { PageHead } from '@/components/page-head';
import { PopButton } from '@/components/popover';
import { QuickAdd } from '@/components/quick-add';
import { Select } from '@/components/select';
import { toast } from '@/components/toast';
import { siteHost, siteTitle, toLink } from '@/lib/link';
import { arrangeShelves, type Shelf } from '@/lib/shelves';
import { hashTags } from '@/lib/tags';
import { groupBy } from '@/lib/task-sort';
import { useList } from '@/lib/use-list';
import { deleteBookmark, moveBookmarks, restoreBookmark, saveBookmark, toggleBookmark } from './actions';

/** Judul aslinya dari halamannya. Gagal atau lama = null, judul sementaranya dipakai terus. */
async function realTitle(url: string): Promise<string | null> {
  try {
    const res = await fetch('/api/page-title', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ url }) });
    return res.ok ? ((await res.json()) as { title: string | null }).title : null;
  } catch {
    return null;
  }
}

/** Jumlah kolom rak, sama dengan batas di papan.css. Di server dianggap layar lebar. */
const WIDTHS = ['(max-width: 40rem)', '(max-width: 80rem)'];
function useColumns(): number {
  return useSyncExternalStore(
    (changed) => {
      const queries = WIDTHS.map((q) => matchMedia(q));
      queries.forEach((m) => m.addEventListener('change', changed));
      return () => queries.forEach((m) => m.removeEventListener('change', changed));
    },
    () => WIDTHS.findIndex((q) => matchMedia(q).matches) + 1 || 3,
    () => 3,
  );
}

export function BookmarksClient({ initialBookmarks, initialQ = '' }: { initialBookmarks: Bookmark[]; initialQ?: string }) {
  const { items: bookmarks, find, commit } = useList(initialBookmarks);
  const columns = useColumns();
  const [q, setQ] = useState(initialQ);
  const [filter, setFilter] = useState('all');
  const [favOnly, setFavOnly] = useState(false);
  /** Kategori untuk yang berikutnya: mengikuti yang terakhir disimpan. */
  const [category, setCategory] = useState(initialBookmarks[0]?.category ?? 'Other');
  const [openId, setOpenId] = useState<string>();
  const [flash, setFlash] = useState<string>();
  const [renaming, setRenaming] = useState<string>();

  const used = groupBy(bookmarks, (b) => b.category)
    .map(([c, list]) => [c, list.length] as [string, number])
    .sort((a, b) => byCategory(a[0], b[0]));
  // Kategori yang disaring sudah kosong: kembali ke semua.
  const shownCategory = used.some(([c]) => c === filter) ? filter : 'all';
  const qq = q.trim().toLowerCase();
  const matching = bookmarks
    .filter(
      (b) =>
        (shownCategory === 'all' || b.category === shownCategory) &&
        (!qq || `${b.title} ${b.url} ${b.description ?? ''} ${b.tags?.join(' ') ?? ''}`.toLowerCase().includes(qq)),
    )
    .sort((a, b) => Number(!!b.favorite) - Number(!!a.favorite));
  const favorites = matching.filter((b) => b.favorite);
  const shelves = groupBy(favOnly ? favorites : matching, (b) => b.category)
    .map(([key, items]) => ({ key, items }))
    .sort((a, b) => byCategory(a.key, b.key));

  const store = (b: Bookmark) => commit(b.id, b, () => saveBookmark(b));
  const retry = (message: string, again: () => void) => toast(message, 'error', { action: { label: 'Coba lagi', onClick: again } });

  async function create(b: Bookmark): Promise<void> {
    setFlash(b.id);
    setTimeout(() => setFlash((now) => (now === b.id ? undefined : now)), 1000);
    const title = realTitle(b.url);
    const failed = await store(b);
    if (failed) return retry(failed, () => void create(b));
    toast(`Tersimpan di ${bookmarkCategoryLabel(b.category)}.`, 'success', { action: { label: 'Atur', onClick: () => setOpenId(b.id) } });
    const real = await title;
    const now = find(b.id);
    // Judul yang sudah diganti sendiri tidak ditimpa.
    if (real && now?.title === b.title && real !== b.title) void store({ ...now, title: real });
  }

  function add(text: string) {
    const url = toLink(text);
    if (!url) return 'Itu belum berupa tautan. Contohnya github.com atau https://github.com';
    // Yang baru disimpan harus kelihatan, apa pun saringannya.
    setQ('');
    setFavOnly(false);
    if (shownCategory !== category) setFilter('all');
    void create({ id: crypto.randomUUID(), title: siteTitle(url), url, category });
  }

  async function toggleFavorite(id: string): Promise<void> {
    const b = find(id);
    if (!b) return;
    const failed = await commit(id, { ...b, favorite: !b.favorite }, () => toggleBookmark(b));
    if (failed) retry(failed, () => void toggleFavorite(id));
  }

  /** Hapus langsung tanpa konfirmasi; "Urungkan" memasukkan ulang bookmark yang sama. */
  async function remove(id: string): Promise<void> {
    const b = find(id);
    if (!b) return;
    setOpenId(undefined);
    const failed = await commit(id, null, () => deleteBookmark(id));
    if (failed) return retry(failed, () => void remove(id));
    const restore = async (): Promise<void> => {
      const again = await commit(id, b, () => restoreBookmark(b));
      if (again) retry(again, () => void restore());
    };
    toast('Bookmark dihapus.', 'success', { action: { label: 'Urungkan', onClick: () => void restore() } });
  }

  /** Semua sekaligus: satu permintaan ke server, dikembalikan semua bila ditolak. */
  async function move(ids: string[], to: string): Promise<string | undefined> {
    const sent = moveBookmarks(ids, to);
    const results = await Promise.all(ids.map((id) => commit(id, { ...find(id)!, category: to }, () => sent)));
    return results.find(Boolean);
  }

  /** Mengganti nama kategori = memindahkan semua isinya. Nama yang sudah ada = digabung. */
  async function rename(from: string, typed: string): Promise<void> {
    setRenaming(undefined);
    const label = typed.trim();
    const wanted = categoryFromLabel(label);
    const merged = used.find(([c]) => c !== from && c.toLowerCase() === wanted.toLowerCase())?.[0];
    const to = merged ?? wanted;
    if (!label || to === from) return;
    const ids = bookmarks.filter((b) => b.category === from).map((b) => b.id);
    const follow = (a: string, b: string) => {
      setFilter((f) => (f === a ? b : f));
      setCategory((c) => (c === a ? b : c));
    };
    follow(from, to);
    const failed = await move(ids, to);
    if (failed) {
      follow(to, from);
      return retry(failed, () => void rename(from, typed));
    }
    const undo = async (): Promise<void> => {
      follow(to, from);
      const again = await move(ids.filter((id) => find(id)?.category === to), from);
      if (again) retry(again, () => void undo());
    };
    toast(`${bookmarkCategoryLabel(from)} ${merged ? 'digabung ke' : 'diganti jadi'} ${bookmarkCategoryLabel(to)}.`, 'success', { action: { label: 'Urungkan', onClick: () => void undo() } });
  }

  const card = (b: Bookmark) => {
    const note = [b.description, hashTags(b.tags)].filter(Boolean).join(' ');
    return (
      <li key={b.id} className={`bm${b.id === flash ? ' baru' : ''}${b.id === openId ? ' dibuka' : ''}`}>
        <span className="huruf" aria-hidden>
          {b.title.charAt(0).toUpperCase()}
        </span>
        <p className="nama">
          <a href={b.url} target="_blank" rel="noreferrer">
            {b.title}
          </a>
          <small className="muted">{siteHost(b.url)}</small>
          {note && <small className="potong">{note}</small>}
        </p>
        <button type="button" className="icon-btn ubah" data-buka={b.id} onClick={() => setOpenId(b.id)} aria-label={`Ubah ${b.title}`} title="Ubah">
          <Pencil className="ic" aria-hidden />
        </button>
        <button type="button" className="icon-btn bintang" aria-pressed={!!b.favorite} aria-label={`Favoritkan ${b.title}`} title="Favorit" onClick={() => void toggleFavorite(b.id)}>
          <Star className="ic" aria-hidden />
        </button>
      </li>
    );
  };
  const shelf = ({ key, items }: Shelf<Bookmark>, across = 1) => {
    const label = bookmarkCategoryLabel(key);
    return (
      <section key={key} className="blok pucat" style={{ '--w': across } as CSSProperties}>
        <h2>
          {renaming === key ? (
            <ShelfName label={label} onDone={(typed) => void rename(key, typed)} />
          ) : (
            <button type="button" className="nama-rak" onClick={() => setRenaming(key)} title="Klik untuk mengganti nama">
              {label}
            </button>
          )}
          <span className="num">{items.length}</span>
        </h2>
        <ul>{items.map(card)}</ul>
      </section>
    );
  };
  const stack = (list: Shelf<Bookmark>[]) => (
    <div key={list.map((s) => s.key).join('|')} className="tumpuk">
      {list.map((s) => shelf(s))}
    </div>
  );
  const layout = arrangeShelves(shelves, columns);
  const opened = bookmarks.find((b) => b.id === openId);

  return (
    <>
      <PageHead title="Bookmark" sub={bookmarks.length ? `${bookmarks.length} tautan, ${bookmarks.filter((b) => b.favorite).length} favorit` : 'Belum ada tautan yang disimpan'} />
      <main className="wrap page">
        {bookmarks.length > 0 && (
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
              value={shownCategory}
              onValueChange={setFilter}
              options={[
                { value: 'all', label: 'Semua kategori', hint: String(bookmarks.length) },
                ...used.map(([c, n]) => ({ value: c, label: bookmarkCategoryLabel(c), hint: String(n) })),
              ]}
            />
          </div>
        )}
        <div className="tumpuk">
          <QuickAdd button="Tambah bookmark" label="Tautan bookmark baru" placeholder="Tempel tautan di sini" maxLength={2000} inputMode="url" onSave={add}>
            <PopButton
              popup="dialog"
              className="cepat kat"
              aria-label={`Kategori ${bookmarkCategoryLabel(category)}, ganti`}
              title="Ganti kategori"
              content={(p) => (
                <CategoryMenu
                  {...p}
                  value={category}
                  used={used}
                  onPick={(c) => {
                    setCategory(c);
                    document.querySelector<HTMLInputElement>('.tulis input')?.focus({ preventScroll: true });
                  }}
                />
              )}
            >
              <span className="potong">{bookmarkCategoryLabel(category)}</span>
              <ChevronDown className="ic" aria-hidden />
            </PopButton>
          </QuickAdd>

          {shelves.length > 0 ? (
            <div className="lemari" style={{ '--n': layout.wide ? columns : layout.side.length } as CSSProperties}>
              {layout.wide && (
                <div className="tumpuk" style={{ gridColumn: `span ${layout.across}` }}>
                  {shelf(layout.wide, layout.across)}
                  {layout.under.some((c) => c.length) && (
                    <div className="lemari" style={{ '--n': layout.across } as CSSProperties}>
                      {layout.under.map(stack)}
                    </div>
                  )}
                </div>
              )}
              {layout.side.map(stack)}
            </div>
          ) : bookmarks.length === 0 ? (
            <div className="blok pucat kosong">
              <b>Belum ada bookmark</b>
              Tempel tautan yang sering kamu buka di atas. Judulnya terisi sendiri.
            </div>
          ) : (
            <p className="lembar kosong">
              <b>{favOnly && !q && shownCategory === 'all' ? 'Belum ada favorit' : 'Tidak ada bookmark yang cocok'}</b>
              {favOnly && !q && shownCategory === 'all' ? 'Tekan tanda bintang di bookmark yang sering kamu buka.' : 'Ubah kata kunci atau pilih kategori lain.'}
            </p>
          )}
        </div>
      </main>
      {opened && <BookmarkDetail key={opened.id} bookmark={opened} used={used} onSave={store} onDelete={() => void remove(opened.id)} onClose={() => setOpenId(undefined)} />}
    </>
  );
}

/** Nama rak yang sedang diganti. Enter atau klik di luar menyimpan, Esc batal. */
function ShelfName({ label, onDone }: { label: string; onDone: (typed: string) => void }) {
  const done = useRef(false);
  const finish = (typed: string) => {
    if (done.current) return; // Enter membuang isiannya, yang memicu blur sekali lagi
    done.current = true;
    onDone(typed);
  };
  return (
    <input
      className="nama-rak"
      defaultValue={label}
      maxLength={40}
      autoComplete="off"
      autoFocus
      aria-label="Nama kategori"
      onFocus={(e) => e.target.select()}
      onBlur={(e) => finish(e.target.value)}
      onKeyDown={(e) => {
        if (e.nativeEvent.isComposing || (e.key !== 'Enter' && e.key !== 'Escape')) return;
        e.preventDefault();
        finish(e.key === 'Enter' ? e.currentTarget.value : '');
      }}
    />
  );
}
