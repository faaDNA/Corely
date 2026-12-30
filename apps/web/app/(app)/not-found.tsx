import Link from 'next/link';
import { Scene } from '@/components/auth/scene';
import { Logo } from '@/components/logo';

export const metadata = { title: 'Halaman tidak ada' };

/** 404. Angka nolnya jam weker yang menunjukkan jam sekarang (components/auth/draw-scene.ts). */
export default function NotFound() {
  return (
    <main className="pintu hilang">
      <Scene />
      <Link className="brand" href="/">
        <Logo mono />
      </Link>
      <p className="tempat">404</p>
      <h1>Halaman ini tidak ada</h1>
      <p>Alamatnya salah ketik, atau halamannya sudah dipindah.</p>
      <div className="dua-tombol">
        <Link className="btn polos besar" href="/dashboard">
          Ke dashboard
        </Link>
        <Link className="btn besar kaca" href="/">
          Ke beranda
        </Link>
      </div>
    </main>
  );
}
