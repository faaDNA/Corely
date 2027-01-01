'use client';

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Check } from 'lucide-react';
import { Popover, type PopoverProps } from './popover';

export interface MenuOption {
  value: string;
  label: string;
  /** Tanda kecil di depan label, mis. kotak warna proyek. */
  icon?: ReactNode;
  /** Keterangan di kanan, mis. tenggat proyek atau jumlah isinya. */
  hint?: string;
}

/** Daftar pilihan satu jawaban. Panah memilih, Enter mengambil. */
export function Menu({
  label,
  options,
  value,
  onPick,
  anchor,
  onClose,
  alignEnd,
}: PopoverProps & { label: string; options: MenuOption[]; value: string; onPick: (value: string) => void; alignEnd?: boolean }) {
  const [at, setAt] = useState(() => Math.max(0, options.findIndex((o) => o.value === value)));
  const items = useRef<(HTMLDivElement | null)[]>([]);
  useEffect(() => items.current[at]?.focus(), [at]);

  function pick(v: string) {
    onClose();
    anchor.current?.focus({ preventScroll: true });
    if (v !== value) onPick(v);
  }
  function key(e: KeyboardEvent) {
    const last = options.length - 1;
    const to = { ArrowDown: at === last ? 0 : at + 1, ArrowUp: at ? at - 1 : last, Home: 0, End: last }[e.key];
    if (to !== undefined) setAt(to);
    else if (e.key === 'Enter' || e.key === ' ') pick(options[at].value);
    else return;
    e.preventDefault();
  }

  return (
    <Popover anchor={anchor} onClose={onClose} label={label} role="menu" className="menu-isi" alignEnd={alignEnd} onKeyDown={key}>
      <p className="menu-judul" aria-hidden>
        {label}
      </p>
      {options.map((o, i) => (
        <div
          key={o.value}
          ref={(el) => void (items.current[i] = el)}
          role="menuitemradio"
          tabIndex={-1}
          aria-checked={o.value === value}
          data-state={o.value === value ? 'checked' : undefined}
          data-highlighted={i === at || undefined}
          onMouseMove={() => i !== at && setAt(i)}
          onClick={() => pick(o.value)}
        >
          {o.icon}
          <span className="potong">{o.label}</span>
          {o.hint && <small>{o.hint}</small>}
          {o.value === value && <Check className="ic centang" aria-hidden />}
        </div>
      ))}
    </Popover>
  );
}
