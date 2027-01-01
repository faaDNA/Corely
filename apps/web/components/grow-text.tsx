'use client';

import { useLayoutEffect, useRef, type TextareaHTMLAttributes } from 'react';

/** Kotak tulis yang tingginya ikut isinya, tanpa gulungan di dalam. */
export function GrowText({ value, ...rest }: { value: string } & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'value'>) {
  const ref = useRef<HTMLTextAreaElement>(null);
  function grow() {
    const el = ref.current!;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }
  useLayoutEffect(grow, [value]);
  // Lebar berubah (jendela, ponsel diputar) = jumlah barisnya berubah.
  useLayoutEffect(() => {
    let width = ref.current!.clientWidth;
    const watch = new ResizeObserver(() => {
      if (ref.current && ref.current.clientWidth !== width) {
        width = ref.current.clientWidth;
        grow();
      }
    });
    watch.observe(ref.current!);
    return () => watch.disconnect();
  }, []);
  return <textarea {...rest} ref={ref} rows={1} value={value} />;
}
