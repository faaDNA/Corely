import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import { ThemeProvider } from '@/components/theme-provider';
import './papan.css';

const onest = localFont({ src: '../fonts/onest.woff2', weight: '100 900', variable: '--font-onest', display: 'swap' });

export const metadata: Metadata = {
  title: { default: 'Corely', template: '%s, Corely' },
  description: 'Tugas, proyek, jadwal, catatan, dan kebiasaan dalam satu tempat.',
  // Semua ikon berkas statis di public/ (lihat components/logo.tsx).
  icons: { icon: [{ url: '/favicon.ico', sizes: '32x32' }, { url: '/icon.svg', type: 'image/svg+xml' }], apple: '/apple-touch-icon.png' },
};

// Warna bilah browser di ponsel mengikuti --ground.
export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#edf1f7' },
    { media: '(prefers-color-scheme: dark)', color: '#080d19' },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={onest.variable} suppressHydrationWarning>
      <body>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
