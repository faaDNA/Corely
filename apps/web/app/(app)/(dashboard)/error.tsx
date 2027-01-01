'use client';

import { startTransition, useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { PageHead } from '@/components/page-head';

const PAGES: Record<string, string> = {
  dashboard: 'Dashboard',
  tasks: 'Tugas',
  projects: 'Proyek',
  calendar: 'Kalender',
  notes: 'Catatan',
  bookmarks: 'Bookmark',
  habits: 'Kebiasaan',
  analytics: 'Analitik',
  settings: 'Pengaturan',
};

/**
 * Fetch gagal (Supabase/jaringan) dilempar dari lib/mappers dan tampil di sini, bukan sebagai daftar kosong
 * yang dikira datanya hilang. Menu samping tetap bisa dipakai.
 */
export default function DashboardError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const router = useRouter();
  const page = PAGES[usePathname().split('/')[1]] ?? 'Halaman';
  useEffect(() => {
    console.error(error);
  }, [error]);

  // reset() saja hanya merender ulang client; refresh() mengambil ulang data server component.
  function retry() {
    startTransition(() => {
      router.refresh();
      reset();
    });
  }

  return (
    <>
      <PageHead title={page} />
      <main className="wrap page">
        <div className="blok merah kosong" role="alert">
          <b>{page} gagal dimuat</b>
          Periksa koneksi internet, lalu coba lagi. Data yang sudah tersimpan aman.
          <div className="saran">
            <button type="button" className="btn polos" onClick={retry}>
              Coba lagi
            </button>
          </div>
        </div>
      </main>
    </>
  );
}
