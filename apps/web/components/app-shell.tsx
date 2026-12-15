'use client';

import { LogoMark } from '@/components/logo-mark';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useDismiss } from '@/components/use-dismiss';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTheme } from 'next-themes';
import {
  LayoutDashboard,
  CheckSquare,
  FolderKanban,
  NotebookPen,
  Bookmark,
  Flame,
  Calendar,
  BarChart3,
  Settings,
  LogOut,
  Sun,
  Moon,
  Monitor,
  Check,
  Menu,
  X,
  Search,
  ChevronUp,
  ChevronDown,
} from 'lucide-react';
import { cn } from '@repo/ui';
import type { Profile } from '@repo/types';
import { GlobalSearch } from './global-search';
import { NotificationsBell } from './notifications-bell';
import { SubmitButton } from './submit-button';
import { ToastHost } from './toast';
import { logoutAndReleasePush } from '@/lib/logout-client';

export const NAV_ITEMS = [
  { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { label: 'Tugas', href: '/tasks', icon: CheckSquare },
  { label: 'Proyek', href: '/projects', icon: FolderKanban },
  { label: 'Catatan', href: '/notes', icon: NotebookPen },
  { label: 'Bookmark', href: '/bookmarks', icon: Bookmark },
  { label: 'Kebiasaan', href: '/habits', icon: Flame },
  { label: 'Kalender', href: '/calendar', icon: Calendar },
  { label: 'Analitik', href: '/analytics', icon: BarChart3 },
];

export function ThemeToggle() {
  const { theme, resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => setMounted(true), []);
  useEffect(() => {
    function onDoc(e: MouseEvent) { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); }
    if (open) document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [open]);

  if (!mounted) {
    return (
      <button className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
        <Sun className="h-4 w-4" />
      </button>
    );
  }

  const effective = theme === 'system' ? resolvedTheme : theme;
  const Icon = effective === 'dark' ? Moon : theme === 'system' ? Monitor : Sun;
  const opts = [
    { key: 'light', label: 'Terang', icon: Sun },
    { key: 'dark', label: 'Gelap', icon: Moon },
    { key: 'system', label: 'Sistem', icon: Monitor },
  ] as const;

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        aria-label="Pilih tema"
        title={theme === 'system' ? `Sistem (${resolvedTheme === 'dark' ? 'Gelap' : 'Terang'})` : theme === 'dark' ? 'Gelap' : 'Terang'}
        className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:border-slate-300 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-700 dark:hover:text-white"
        type="button"
      >
        <Icon className="h-4 w-4" />
      </button>
      {open && (
        <div className="absolute right-0 top-full z-50 mt-2 w-40 rounded-xl border border-slate-200 bg-white p-1 shadow-xl dark:border-slate-800 dark:bg-slate-900">
          {opts.map(({ key, label, icon: I }) => (
            <button
              key={key}
              type="button"
              onClick={() => { setTheme(key); setOpen(false); }}
              className={cn('flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium transition', theme === key ? 'bg-blue-600/10 text-blue-600 dark:bg-blue-600/15 dark:text-blue-400' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800')}
            >
              <I className="h-4 w-4" />{label}
              {theme === key && <Check className="ml-auto h-3.5 w-3.5" />}
            </button>
          ))}
          <p className="px-3 pb-1 pt-1 text-[10px] text-slate-500 dark:text-slate-400">Sistem = ikuti tema OS</p>
        </div>
      )}
    </div>
  );
}

function SidebarContent({
  onNavigate,
  profile,
}: {
  onNavigate?: () => void;
  profile?: Profile | null;
}) {
  const pathname = usePathname();
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);
  // Default "Ctrl K" saat SSR; deteksi Mac setelah mount agar tak hydration mismatch.
  const [shortcut, setShortcut] = useState('Ctrl K');
  useEffect(() => {
    if (/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)) setShortcut('⌘ K');
  }, []);

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) setProfileOpen(false);
    }
    if (profileOpen) document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [profileOpen]);

  const displayName = profile?.name || 'Pengguna';
  const displayEmail = profile?.email || '—';
  const initial = (profile?.nickname || profile?.name || 'U').charAt(0).toUpperCase();

  return (
    <div className="flex h-full flex-col">
      <Link href="/dashboard" className="flex items-center gap-3 px-3 py-4" onClick={onNavigate}>
        <LogoMark className="h-9 w-9 text-blue-600 dark:text-blue-500" />
        <div className="leading-tight">
          <p className="font-bold text-slate-900 dark:text-white">Corely</p>
          <p className="text-[11px] text-slate-500">Ruang produktivitasmu</p>
        </div>
      </Link>

      <button
        className="mx-3 mb-3 flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-500 transition hover:border-slate-300 hover:text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:border-slate-700 dark:hover:text-slate-200"
        type="button"
        onClick={() => window.dispatchEvent(new Event('pd-open-search'))}
      >
        <Search className="h-4 w-4" />
        <span>Cari...</span>
        <kbd className="ml-auto hidden rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] md:inline-block dark:border-slate-800 dark:bg-slate-950">{shortcut}</kbd>
      </button>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3">
        <p className="px-2 pb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
          Menu Utama
        </p>
        {NAV_ITEMS.map((item) => {
          const active = pathname === item.href;
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={cn(
                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition',
                active
                  ? 'bg-blue-600/10 text-blue-600 dark:text-blue-400'
                  : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800/50 dark:hover:text-slate-200'
              )}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div ref={profileRef} className="relative border-t border-slate-200 p-3 dark:border-slate-800">
        <button
          type="button"
          onClick={() => setProfileOpen((v) => !v)}
          className="flex w-full items-center gap-3 rounded-lg p-2 text-left transition hover:bg-slate-100 dark:hover:bg-slate-800"
          aria-haspopup="menu"
          aria-expanded={profileOpen}
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
            {initial}
          </div>
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate text-sm font-medium text-slate-900 dark:text-white">{displayName}</p>
            <p className="truncate text-[11px] text-slate-500">{displayEmail}</p>
          </div>
          <span className="text-slate-400">{profileOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}</span>
        </button>

        {profileOpen && (
          <div className="absolute bottom-full left-3 right-3 z-50 mb-2 rounded-xl border border-slate-200 bg-white p-1 shadow-xl dark:border-slate-800 dark:bg-slate-900">
            <Link
              href="/settings"
              onClick={() => { setProfileOpen(false); onNavigate?.(); }}
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              role="menuitem"
            >
              <Settings className="h-4 w-4" />
              Pengaturan
            </Link>
            <form action={logoutAndReleasePush} className="mt-1">
              <SubmitButton
                type="submit"
                role="menuitem"
                variant="ghost"
                className="w-full justify-start rounded-lg px-3 py-2 text-red-600 hover:bg-red-50 hover:text-red-600 dark:text-red-400 dark:hover:bg-red-950/40 dark:hover:text-red-400"
              >
                <LogOut className="h-4 w-4" />
                Keluar
              </SubmitButton>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}

export interface SearchItem {
  id: string;
  label: string;
  sub: string;
  group: string;
  href: string;
  icon: 'project' | 'note' | 'bookmark' | 'task';
}

export function AppShell({
  children,
  profile,
}: {
  children: React.ReactNode;
  profile?: Profile | null;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  useDismiss(mobileOpen, useCallback(() => setMobileOpen(false), []));
  // Drawer terbuka → halaman di belakang tidak ikut menggulung.
  useEffect(() => {
    if (!mobileOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileOpen]);

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 border-r border-slate-200 bg-white/80 dark:border-slate-800 dark:bg-slate-900/60 md:block">
        <SidebarContent profile={profile} />
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div className="absolute inset-0 bg-black/60" onClick={() => setMobileOpen(false)} />
          <aside className="absolute left-0 top-0 h-full w-72 border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
            <SidebarContent profile={profile} onNavigate={() => setMobileOpen(false)} />
          </aside>
        </div>
      )}

      {/* Main */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="glass sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-slate-200 px-4 dark:border-slate-800 sm:px-6">
          <button
            className="flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 md:hidden"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Tutup menu' : 'Buka menu'}
            aria-expanded={mobileOpen}
            type="button"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>

          <button
            className="flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:border-slate-300 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 md:hidden"
            onClick={() => window.dispatchEvent(new Event('pd-open-search'))}
            aria-label="Cari global"
            type="button"
          >
            <Search className="h-4 w-4" />
          </button>

          <div className="ml-auto flex items-center gap-2">
            <NotificationsBell />
            <ThemeToggle />
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">{children}</main>
      </div>

      <GlobalSearch />
      <ToastHost />
    </div>
  );
}
