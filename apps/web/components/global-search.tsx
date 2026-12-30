'use client';

import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import * as RD from '@radix-ui/react-dialog';
import { Bookmark, CheckSquare, FolderKanban, NotebookPen, Search, X } from 'lucide-react';
import { fetchSearchItems, type SearchItem } from '@/app/(app)/(dashboard)/search-actions';
import { groupBy } from '@/lib/task-sort';

const ICONS = { project: FolderKanban, note: NotebookPen, bookmark: Bookmark, task: CheckSquare };

export function GlobalSearch() {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [cursor, setCursor] = useState(0);
  const [items, setItems] = useState<SearchItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const router = useRouter();

  // Indeks pencarian diambil hanya saat modal dibuka, bukan tiap navigasi.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setQ('');
        setCursor(0);
        // Jendela lain sedang terbuka: jangan ditumpuk.
        setOpen((v) => !v && !document.querySelector('[role="dialog"]'));
      }
    }
    function onOpen() {
      setQ('');
      setCursor(0);
      setOpen(true);
    }
    window.addEventListener('keydown', onKey);
    window.addEventListener('pd-open-search', onOpen);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pd-open-search', onOpen);
    };
  }, []);

  // Indeks dipakai ulang antar-buka selama < 60 dtk: Ctrl+K berulang tidak menarik 4 tabel tiap kali.
  const fetchedAt = useRef(0);
  useEffect(() => {
    if (!open || Date.now() - fetchedAt.current < 60_000) return;
    let alive = true;
    setLoading(true);
    setFailed(false);
    fetchSearchItems()
      .then((r) => {
        if (!alive) return;
        setItems(r);
        fetchedAt.current = Date.now();
      })
      .catch(() => alive && setFailed(true))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [open]);

  const grouped = useMemo(() => {
    const qq = q.trim().toLowerCase();
    const found = qq ? items.filter((i) => i.label.toLowerCase().includes(qq) || i.sub.toLowerCase().includes(qq)) : [];
    return groupBy(found, (i) => i.group);
  }, [q, items]);
  const flat = grouped.flatMap(([, list]) => list);

  function go(r: SearchItem) {
    setOpen(false);
    router.push(r.href);
  }

  function onInputKey(e: React.KeyboardEvent) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setCursor((c) => Math.min(c + 1, flat.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setCursor((c) => Math.max(c - 1, 0));
    } else if (e.key === 'Enter' && flat[cursor]) {
      e.preventDefault();
      go(flat[cursor]);
    }
  }

  let n = -1;
  return (
    <RD.Root open={open} onOpenChange={setOpen}>
      <RD.Portal>
        <RD.Overlay className="tirai" />
        <div className="bingkai atas">
          <RD.Content className="jendela cari-semua" aria-describedby={undefined}>
            <RD.Title className="sr">Pencarian</RD.Title>
            <div className="cari-atas">
              <Search className="ic" aria-hidden />
              <input
                type="search"
                autoComplete="off"
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setCursor(0);
                }}
                onKeyDown={onInputKey}
                aria-label="Cari"
                placeholder="Cari tugas, proyek, catatan, bookmark"
              />
              <RD.Close className="icon-btn" aria-label="Tutup pencarian">
                <X className="ic" aria-hidden />
              </RD.Close>
            </div>
            <div className="hasil" aria-live="polite">
              {!q.trim() ? (
                <p>Ketik nama tugas, proyek, catatan, atau bookmark.</p>
              ) : loading ? (
                <p>Mengambil data...</p>
              ) : failed ? (
                <p>Pencarian gagal dimuat. Tutup, lalu buka lagi.</p>
              ) : flat.length === 0 ? (
                <p>Tidak ada hasil untuk &ldquo;{q.trim()}&rdquo;.</p>
              ) : (
                grouped.map(([group, list]) => (
                  <Fragment key={group}>
                    <h3>{group}</h3>
                    {list.map((r) => {
                      const i = ++n;
                      const Icon = ICONS[r.icon];
                      return (
                        <Link
                          key={r.id}
                          href={r.href}
                          className={i === cursor ? 'pilihan' : undefined}
                          ref={i === cursor ? keepVisible : undefined}
                          onClick={() => setOpen(false)}
                          onMouseMove={() => i !== cursor && setCursor(i)}
                        >
                          <Icon className="ic" aria-hidden />
                          <span className="potong">{r.label}</span>
                          <span className="potong">{r.sub}</span>
                        </Link>
                      );
                    })}
                  </Fragment>
                ))
              )}
            </div>
          </RD.Content>
        </div>
      </RD.Portal>
    </RD.Root>
  );
}

const keepVisible = (el: HTMLElement | null) => el?.scrollIntoView({ block: 'nearest' });
