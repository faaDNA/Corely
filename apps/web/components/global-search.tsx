'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search, CheckSquare, FolderKanban, NotebookPen, Bookmark, CornerDownLeft, X, Loader2 } from 'lucide-react';
import { cn } from '@repo/ui';
import type { SearchItem } from '@/components/app-shell';
import { fetchSearchItems } from '@/app/(dashboard)/search-actions';

interface Result {
  id: string;
  label: string;
  sub: string;
  group: string;
  href: string;
  icon: React.ReactNode;
}

const ICONS: Record<string, React.ReactNode> = {
  project: <FolderKanban className="h-4 w-4" />,
  note: <NotebookPen className="h-4 w-4" />,
  bookmark: <Bookmark className="h-4 w-4" />,
  task: <CheckSquare className="h-4 w-4" />,
};

export function GlobalSearch() {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [cursor, setCursor] = useState(0);
  const [items, setItems] = useState<SearchItem[]>([]);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  // Indeks pencarian diambil hanya saat modal dibuka, bukan tiap navigasi.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setQ('');
        setCursor(0);
        setOpen((v) => !v);
      }
      if (e.key === 'Escape') setOpen(false);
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
    fetchSearchItems()
      .then((r) => {
        if (!alive) return;
        setItems(r);
        fetchedAt.current = Date.now();
      })
      .catch(() => { if (alive) setItems([]); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [open]);

  const results = useMemo<Result[]>(() => {
    const qq = q.trim().toLowerCase();
    if (!qq) return [];
    return items
      .filter((i) => i.label.toLowerCase().includes(qq) || i.sub.toLowerCase().includes(qq))
      .map((i) => ({ id: i.id, label: i.label, sub: i.sub, group: i.group, href: i.href, icon: ICONS[i.icon] }));
  }, [q, items]);

  const grouped = useMemo(() => {
    const map = new Map<string, Result[]>();
    results.forEach((r) => {
      const arr = map.get(r.group) ?? [];
      arr.push(r);
      map.set(r.group, arr);
    });
    return [...map.entries()];
  }, [results]);

  const flat = grouped.flatMap(([, items]) => items);

  function go(r: Result) {
    setOpen(false);
    setQ('');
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

  if (!open) return null;

  return (
    // role="dialog": editor catatan melewatkan Esc saat ada dialog terbuka → satu Esc hanya menutup pencarian.
    <div role="dialog" aria-modal="true" aria-label="Pencarian" className="fixed inset-0 z-[70] flex items-start justify-center p-4 pt-[12vh]">
      <div className="absolute inset-0 bg-black/60" onClick={() => setOpen(false)} />
      <div className="relative w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 shadow-2xl">
        <div className="flex items-center gap-3 border-b border-slate-200 dark:border-slate-800 px-4 py-3">
          <Search className="h-4 w-4 text-slate-500" />
          <input
            autoFocus
            value={q}
            onChange={(e) => { setQ(e.target.value); setCursor(0); }}
            onKeyDown={onInputKey}
            aria-label="Cari"
            placeholder="Cari tugas, proyek, catatan, bookmark..."
            className="flex-1 bg-transparent text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none"
          />
          <kbd className="hidden rounded border border-slate-300 bg-white px-1.5 py-0.5 text-[10px] text-slate-500 dark:border-slate-700 dark:bg-slate-950 md:inline-block">Esc</kbd>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Tutup pencarian"
            className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 md:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[50vh] overflow-y-auto p-2">
          {loading && (
            <p className="p-4 flex items-center justify-center gap-2 text-center text-xs text-slate-500">
              <Loader2 className="h-3.5 w-3.5 animate-spin" /> Mengambil data...
            </p>
          )}
          {!loading && !q.trim() && (
            <p className="p-4 text-center text-xs text-slate-500">
              Ketik untuk mencari di seluruh data...<span className="hidden md:inline"> (Ctrl+K)</span>
            </p>
          )}
          {!loading && q.trim() && flat.length === 0 && (
            <p className="p-4 text-center text-xs text-slate-500">Tidak ada hasil untuk &ldquo;{q}&rdquo;</p>
          )}
          {grouped.map(([group, items]) => (
            <div key={group} className="mb-2">
              <p className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">{group}</p>
              {items.map((r) => {
                const idx = flat.indexOf(r);
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => go(r)}
                    onMouseEnter={() => setCursor(idx)}
                    className={cn(
                      'flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm transition',
                      idx === cursor ? 'bg-blue-600/15 text-blue-700 dark:text-blue-300' : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/60'
                    )}
                  >
                    <span className="text-slate-500">{r.icon}</span>
                    <span className="min-w-0 flex-1 truncate font-medium">{r.label}</span>
                    <span className="truncate text-xs text-slate-500">{r.sub}</span>
                    {idx === cursor && <CornerDownLeft className="h-3.5 w-3.5 text-slate-500" />}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}