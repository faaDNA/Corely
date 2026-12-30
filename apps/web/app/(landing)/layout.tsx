import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import localFont from 'next/font/local';
import './landing.css';

const onest = localFont({ src: '../fonts/onest.woff2', weight: '100 900', variable: '--font-onest', display: 'swap' });

export const metadata: Metadata = {
  icons: { icon: [{ url: '/favicon.ico', sizes: '32x32' }, { url: '/icon.svg', type: 'image/svg+xml' }], apple: '/apple-touch-icon.png' },
};

export const viewport: Viewport = { themeColor: '#edf1f7' };

// Dijalankan sebelum halaman tergambar: `gerak` hanya kalau perangkat tidak meminta gerakan dikurangi,
// `buka` (layar pembuka) hanya di kunjungan pertama.
const BEFORE_PAINT = `(() => { const r = document.documentElement; if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; r.classList.add('gerak'); try { if (!location.hash && !localStorage.getItem('corely-pembuka')) r.classList.add('buka'); } catch { r.classList.remove('buka'); } })();`;

/** Layout akar landing, terpisah dari aplikasi: CSS dan mesin scroll-nya tidak boleh terbawa ke dashboard. */
export default function LandingLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id" className={onest.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: BEFORE_PAINT }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
