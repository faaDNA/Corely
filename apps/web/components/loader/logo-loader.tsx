'use client';

import { useEffect, useRef, useState } from 'react';
import { cn } from '@repo/ui';
import { LogoMark } from '@/components/logo-mark';

/** Frame saat logo utuh (lihat references/lottie/README.md) — awal animasi menyambung dari logo statis. */
const FULL_FRAME = 74;

/**
 * Logo Corely beranimasi (Lottie). Logo statis tampil dulu (SSR, tanpa menunggu JS);
 * player + JSON diunduh dinamis lalu mengambil alih. Reduced motion → tetap statis.
 */
export function LogoLoader({ className }: { className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let cancelled = false;
    let destroy: (() => void) | undefined;
    Promise.all([import('lottie-web/build/player/lottie_light'), import('./corely-loader.json')]).then(
      ([{ default: lottie }, { default: data }]) => {
        if (cancelled || !box.current) return;
        // lottie memodifikasi animationData; clone agar aman bila dipasang ulang.
        const anim = lottie.loadAnimation({
          container: box.current,
          renderer: 'svg',
          loop: true,
          autoplay: false,
          animationData: structuredClone(data),
        });
        anim.addEventListener('DOMLoaded', () => {
          anim.goToAndPlay(FULL_FRAME, true);
          setPlaying(true);
        });
        destroy = () => anim.destroy();
      },
    );
    return () => {
      cancelled = true;
      destroy?.();
    };
  }, []);

  return (
    <div className={cn('relative', className)} aria-hidden="true">
      {!playing && <LogoMark className="absolute inset-0 h-full w-full" />}
      <div ref={box} className="corely-lottie absolute inset-0" />
    </div>
  );
}
