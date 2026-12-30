import { notFound } from 'next/navigation';

export const metadata = { title: 'Halaman tidak ada' };

/** Alamat yang tidak dikenal. Perlu ada karena aplikasi dan landing punya layout akar masing-masing. */
export default function Unknown() {
  notFound();
}
