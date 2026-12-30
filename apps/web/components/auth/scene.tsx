'use client';

import { useEffect, useRef } from 'react';
import { useTheme } from 'next-themes';
import { drawScene } from './draw-scene';

/** Kanvas latar. Pasang di dalam `.pintu`; `lit` = jumlah kolom form yang sudah benar. */
export function Scene({ lit = 0 }: { lit?: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const count = useRef(lit);
  const { resolvedTheme } = useTheme();

  useEffect(() => {
    count.current = lit;
  }, [lit]);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const find = (q: string) => el.parentElement?.querySelector<HTMLElement>(q) ?? null;
    return drawScene(el, { dark: resolvedTheme === 'dark', card: find('.kartu-masuk'), place: find('.tempat'), lit: () => count.current });
  }, [resolvedTheme]);

  return <canvas ref={canvas} aria-hidden />;
}
