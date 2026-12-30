'use client';

import { useEffect, useRef, useState } from 'react';
import { LogoMark } from '@/components/logo';

/**
 * Logo Corely beranimasi (Lottie). Logo diam tampil dulu (tanpa menunggu JS); pemutar dan berkasnya
 * diunduh belakangan lalu mengambil alih. Gerak dikurangi: tetap diam.
 */
export function LogoLoader() {
  const box = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let cancelled = false;
    let destroy: (() => void) | undefined;
    const dark = document.documentElement.classList.contains('dark');
    Promise.all([import('lottie-web/build/player/lottie_light'), dark ? import('./corely-loader-dark.json') : import('./corely-loader.json')])
      .then(([{ default: lottie }, { default: data }]) => {
        if (cancelled || !box.current) return;
        // lottie mengubah animationData; salin supaya aman bila dipasang ulang.
        const anim = lottie.loadAnimation({ container: box.current, renderer: 'svg', loop: true, autoplay: true, animationData: structuredClone(data) });
        anim.addEventListener('DOMLoaded', () => setPlaying(true));
        destroy = () => anim.destroy();
      })
      .catch(() => {}); // gagal diunduh: logo diamnya tetap tampil
    return () => {
      cancelled = true;
      destroy?.();
    };
  }, []);

  return (
    <div className="putar" aria-hidden>
      {!playing && <LogoMark />}
      <div ref={box} />
    </div>
  );
}
