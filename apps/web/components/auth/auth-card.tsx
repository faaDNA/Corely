import type { ReactNode } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { LogoMark } from '@/components/logo';
import { Scene } from './scene';

/** Kartu di atas latar biru: dipakai masuk, daftar, lupa password, password baru, dan halaman gagal. */
export function AuthCard({ title, sub, lit, children }: { title: string; sub: ReactNode; lit?: number; children: ReactNode }) {
  return (
    <main className="pintu">
      <Scene lit={lit} />
      <Link className="pulang" href="/">
        <ArrowLeft className="ic" aria-hidden />
        Kembali ke beranda
      </Link>
      <div className="kartu-masuk">
        <div className="lembar">
          <LogoMark />
          <h1>{title}</h1>
          <p>{sub}</p>
          {children}
        </div>
      </div>
    </main>
  );
}
