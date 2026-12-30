'use client';

import { Suspense, use, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BarChart3, Bookmark, Calendar, CheckSquare, Flame, FolderKanban, LayoutDashboard, Menu, NotebookPen, Search, X } from 'lucide-react';
import type { Profile } from '@repo/types';
import type { NavCounts } from '@/lib/mappers';
import { Logo } from './logo';
import { GlobalSearch } from './global-search';
import { ToastHost } from './toast';

/** null = garis pemisah. `count` = angka di kanan menu. */
const NAV_ITEMS = [
  { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { label: 'Tugas', href: '/tasks', icon: CheckSquare, count: 'tasks' },
  { label: 'Proyek', href: '/projects', icon: FolderKanban, count: 'projects' },
  { label: 'Kalender', href: '/calendar', icon: Calendar },
  null,
  { label: 'Catatan', href: '/notes', icon: NotebookPen, count: 'notes' },
  { label: 'Bookmark', href: '/bookmarks', icon: Bookmark, count: 'bookmarks' },
  { label: 'Kebiasaan', href: '/habits', icon: Flame },
  null,
  { label: 'Analitik', href: '/analytics', icon: BarChart3 },
] as const;

function Count({ counts, name }: { counts: Promise<NavCounts | null>; name: keyof NavCounts }) {
  const n = use(counts)?.[name];
  return n ? <span className="num">{n}</span> : null;
}

export function AppShell({
  children,
  profile,
  counts,
}: {
  children: React.ReactNode;
  profile: Profile | null;
  /** Tidak ditunggu: menunya tampil dulu, angkanya menyusul. */
  counts: Promise<NavCounts | null>;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  // "Ctrl K" saat SSR, Mac dikenali setelah terpasang supaya HTML server dan browser sama.
  const [shortcut, setShortcut] = useState('Ctrl K');
  useEffect(() => {
    if (/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)) setShortcut('⌘ K');
  }, []);
  useEffect(() => setOpen(false), [pathname]);
  const here = (href: string) => (pathname === href || pathname.startsWith(`${href}/`) ? ('page' as const) : undefined);

  return (
    <div className="app">
      <aside className={open ? 'side open' : 'side'}>
        <Link href="/dashboard" className="brand">
          <Logo />
        </Link>
        <button type="button" className="icon-btn menu-btn" onClick={() => setOpen((v) => !v)} aria-label={open ? 'Tutup menu' : 'Buka menu'} aria-expanded={open}>
          {open ? <X className="ic" aria-hidden /> : <Menu className="ic" aria-hidden />}
        </button>
        <button type="button" className="cari" onClick={() => window.dispatchEvent(new Event('pd-open-search'))}>
          <Search className="ic" aria-hidden />
          Cari
          <kbd>{shortcut}</kbd>
        </button>
        <nav className="nav" aria-label="Menu utama">
          {NAV_ITEMS.map((item, i) =>
            item ? (
              <Link key={item.href} href={item.href} aria-current={here(item.href)} onClick={() => setOpen(false)}>
                <item.icon className="ic" aria-hidden />
                {item.label}
                {'count' in item && (
                  <Suspense>
                    <Count counts={counts} name={item.count} />
                  </Suspense>
                )}
              </Link>
            ) : (
              <hr key={i} />
            ),
          )}
        </nav>
        <Link href="/settings" className="who" aria-current={here('/settings')} onClick={() => setOpen(false)}>
          <span className="avatar" aria-hidden>
            {(profile?.nickname || profile?.name || 'K').charAt(0).toUpperCase()}
          </span>
          <span className="siapa">
            <b>{profile?.name || 'Pengguna'}</b>
            <span className="muted">Pengaturan</span>
          </span>
        </Link>
      </aside>

      <div className="main">{children}</div>

      <GlobalSearch />
      <ToastHost />
    </div>
  );
}
