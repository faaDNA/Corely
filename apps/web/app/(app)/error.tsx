'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { AuthCard } from '@/components/auth/auth-card';

/** Kegagalan di luar halaman dashboard (dashboard punya error.tsx sendiri supaya menunya tetap ada). */
export default function RootError({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <AuthCard title="Halaman ini gagal dibuka" sub="Yang sudah tersimpan tetap aman. Coba muat ulang halamannya.">
      <div className="dua-tombol">
        <button type="button" className="btn primary polos besar" onClick={() => location.reload()}>
          Muat ulang
        </button>
        <Link className="btn besar" href="/">
          Ke beranda
        </Link>
      </div>
    </AuthCard>
  );
}
