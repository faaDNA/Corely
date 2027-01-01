'use client';

import { useEffect, useLayoutEffect, useRef, useState, type ButtonHTMLAttributes, type KeyboardEvent as ReactKeyboardEvent, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';

/** Batas yang sama dengan papan.css: di bawah ini jendela kecil naik dari bawah layar. */
export const isPhone = () => window.matchMedia('(max-width: 40rem)').matches;

export type PopoverProps = { anchor: RefObject<HTMLElement | null>; onClose: () => void };

/** Jendela kecil di dekat tombolnya. Menutup lewat klik di luar atau Esc, dan hanya satu yang terbuka. */
export function Popover({
  anchor,
  onClose,
  label,
  role = 'dialog',
  className,
  alignEnd,
  onKeyDown,
  children,
}: PopoverProps & {
  label: string;
  role?: 'dialog' | 'menu';
  className: string;
  /** Rata kanan dengan tombolnya. */
  alignEnd?: boolean;
  onKeyDown?: (e: ReactKeyboardEvent<HTMLDivElement>) => void;
  children: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;

  function place() {
    const el = box.current;
    const from = anchor.current?.getBoundingClientRect();
    if (!el || !from) return;
    const seen = window.visualViewport;
    // Ponsel: di atas papan ketik, bukan di baliknya.
    el.style.setProperty('--ketik', `${seen ? Math.max(0, innerHeight - seen.height - seen.offsetTop) : 0}px`);
    el.style.setProperty('--lebar', `${from.width}px`);
    if (isPhone()) return el.style.removeProperty('inset');
    const { offsetWidth: w, offsetHeight: h } = el;
    const below = from.bottom + 6 + h <= innerHeight - 8 || from.top < h + 14;
    const left = Math.max(8, Math.min(innerWidth - w - 8, alignEnd ? from.right - w : from.left));
    const top = Math.max(8, Math.min(innerHeight - h - 8, below ? from.bottom + 6 : from.top - h - 6));
    el.style.inset = `${top}px auto auto ${left}px`;
  }
  useLayoutEffect(() => void place());

  useEffect(() => {
    // composedPath: yang diklik di dalam bisa sudah digambar ulang sebelum sampai sini.
    const click = (e: MouseEvent) => {
      const path = e.composedPath();
      if (!path.includes(box.current!) && !path.includes(anchor.current!)) close.current();
    };
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.isComposing) return;
      e.preventDefault();
      e.stopPropagation();
      close.current();
      anchor.current?.focus({ preventScroll: true });
    };
    const move = () => place();
    window.addEventListener('click', click);
    window.addEventListener('keydown', key, true);
    window.addEventListener('resize', move);
    window.addEventListener('scroll', move, true);
    window.visualViewport?.addEventListener('resize', move);
    return () => {
      window.removeEventListener('click', click);
      window.removeEventListener('keydown', key, true);
      window.removeEventListener('resize', move);
      window.removeEventListener('scroll', move, true);
      window.visualViewport?.removeEventListener('resize', move);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Tab berputar di dalam. Menu tidak punya perhentian Tab: Tab menutupnya. */
  function tab(e: ReactKeyboardEvent<HTMLDivElement>) {
    onKeyDown?.(e);
    if (e.key !== 'Tab' || e.defaultPrevented) return;
    const stops = [...box.current!.querySelectorAll<HTMLElement>('button:not(:disabled):not([tabindex="-1"]), input')];
    const at = stops.indexOf(document.activeElement as HTMLElement);
    if (!stops.length) {
      e.preventDefault();
      onClose();
      anchor.current?.focus({ preventScroll: true });
    } else if (e.shiftKey ? at <= 0 : at === stops.length - 1) {
      e.preventDefault();
      stops[e.shiftKey ? stops.length - 1 : 0].focus();
    }
  }

  return createPortal(
    <>
      <div className="tirai-hp" />
      <div ref={box} className={`apung ${className}`} role={role} aria-label={label} tabIndex={-1} onKeyDown={tab}>
        {children}
      </div>
    </>,
    document.body,
  );
}

/** Tombol yang membuka jendela kecil. Klik sekali lagi untuk menutup. */
export function PopButton({
  popup,
  content,
  onClosed,
  children,
  ...button
}: {
  popup: 'menu' | 'dialog';
  content: (p: PopoverProps) => ReactNode;
  onClosed?: () => void;
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'popover' | 'content'>) {
  const anchor = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  function close() {
    setOpen(false);
    onClosed?.();
  }
  return (
    <>
      <button type="button" {...button} ref={anchor} aria-haspopup={popup} aria-expanded={open} data-terbuka={open || undefined} onClick={() => (open ? close() : setOpen(true))}>
        {children}
      </button>
      {open && content({ anchor, onClose: close })}
    </>
  );
}
