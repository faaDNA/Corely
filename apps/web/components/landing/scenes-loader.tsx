'use client';

import { useEffect } from 'react';

let started = false; // sekali per halaman (React memanggil efek dua kali saat pengembangan)

/** Memasang gerak landing setelah halamannya siap. Halaman tetap utuh kalau skripnya gagal diunduh. */
export function Scenes() {
  useEffect(() => {
    if (started) return;
    started = true;
    import('./scenes').then((m) => m.start()).catch((e) => {
      console.error(e);
      document.documentElement.classList.remove('gerak', 'buka');
    });
  }, []);
  return null;
}
