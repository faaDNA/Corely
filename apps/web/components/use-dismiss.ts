import { useEffect, type RefObject } from 'react';

/** Tutup popover/drawer dengan Esc dan klik di luar `ref` (bila ref diberikan). Aktif hanya saat `open`. */
export function useDismiss(open: boolean, close: () => void, ref?: RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    const onDown = (e: MouseEvent) => ref?.current && !ref.current.contains(e.target as Node) && close();
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onDown);
    };
  }, [open, close, ref]);
}
