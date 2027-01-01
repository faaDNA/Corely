import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import localFont from 'next/font/local';
import { bidang, gambarPembuka, pasangPembuka } from '@/components/landing/pembuka';
import './landing.css';

const onest = localFont({ src: '../fonts/onest.woff2', weight: '100 900', variable: '--font-onest', display: 'swap' });

export const metadata: Metadata = {
  icons: { icon: [{ url: '/favicon.ico', sizes: '32x32' }, { url: '/icon.svg', type: 'image/svg+xml' }], apple: '/apple-touch-icon.png' },
};

export const viewport: Viewport = { themeColor: '#edf1f7' };

// Dijalankan sebelum halaman tergambar. Halaman selalu mulai dari atas; saat dimuat ulang, #bagian di alamat ikut dibuang.
// `gerak` hanya kalau perangkat tidak meminta gerakan dikurangi. `buka` (layar pembuka) sekali per tab, selain itu `masuk` (muncul pelan).
const BEFORE_PAINT = `(() => {
  history.scrollRestoration = 'manual';
  if (location.hash && performance.getEntriesByType('navigation')[0]?.type === 'reload') history.replaceState(history.state, '', location.pathname + location.search);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let buka = false; try { buka = !location.hash && !sessionStorage.getItem('corely-pembuka'); } catch {}
  document.documentElement.classList.add('gerak', buka ? 'buka' : 'masuk');
  if (buka) (${pasangPembuka})(${bidang}, ${gambarPembuka});
})();`;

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
