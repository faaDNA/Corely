'use client';

import type { ReactNode } from 'react';
import { SunMoon } from 'lucide-react';
import { useTheme } from 'next-themes';
import { NotificationsBell } from './notifications-bell';

/** Kepala tiap halaman: judul, satu kalimat keadaan, tombol halaman, lalu notifikasi dan tema. */
export function PageHead({
  title,
  sub,
  crumb,
  tools,
  wideTitle,
}: {
  title: string;
  sub?: ReactNode;
  crumb?: ReactNode;
  tools?: ReactNode;
  /** Judul panjang (tanggal di dashboard) memakai baris sendiri di ponsel. */
  wideTitle?: boolean;
}) {
  const { resolvedTheme, setTheme } = useTheme();
  return (
    <header className={wideTitle ? 'bar hari' : 'bar'}>
      <div className="wrap">
        <div className="titles">
          {crumb}
          <h1>{title}</h1>
          {sub && <p>{sub}</p>}
        </div>
        <div className="tools">
          {tools}
          <NotificationsBell />
          <button
            type="button"
            className="icon-btn ganti-tema"
            onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
            aria-label="Ganti tema terang atau gelap"
          >
            <SunMoon className="ic" aria-hidden />
          </button>
        </div>
      </div>
    </header>
  );
}
