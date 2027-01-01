'use client';

import { useEffect, useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import type { Suggestion } from '@/lib/tags';

/**
 * Yang tersorot di daftar saran. Fokus tetap di kotak ketiknya. `key` berganti = daftarnya baru, sorotan kembali ke `start`.
 */
export function useSuggest(id: string, key: string, options: Suggestion[], start: number) {
  const [state, setState] = useState({ key, at: start });
  const at = Math.min(state.key === key ? state.at : start, options.length - 1);
  const byKey = useRef(false);
  useEffect(() => {
    if (byKey.current) document.getElementById(`${id}-${at}`)?.scrollIntoView({ block: 'nearest' });
    byKey.current = false;
  }, [id, at]);
  return {
    at,
    hover: (i: number) => i !== at && setState({ key, at: i }),
    step(by: 1 | -1) {
      if (!options.length) return;
      byKey.current = true;
      setState({ key, at: at < 0 ? (by > 0 ? 0 : options.length - 1) : (at + by + options.length) % options.length });
    },
  };
}

export function SuggestList({
  id,
  label,
  options,
  at,
  hint,
  checked,
  onHover,
  onPick,
}: {
  id: string;
  label: string;
  options: Suggestion[];
  at: number;
  /** Keterangan di kanan, mis. jumlah isinya. */
  hint?: (value: string) => number | undefined;
  checked?: string;
  onHover: (i: number) => void;
  onPick: (value: string) => void;
}) {
  return (
    // Menahan mousedown: kotak ketiknya tidak kehilangan fokus saat sarannya diklik.
    <div id={id} role="listbox" aria-label={label} onMouseDown={(e) => e.preventDefault()}>
      {options.map((o, i) => (
        <div
          key={o.isNew ? '\n' : o.value}
          id={`${id}-${i}`}
          role="option"
          aria-selected={i === at}
          data-highlighted={i === at || undefined}
          data-state={o.value === checked ? 'checked' : undefined}
          onMouseMove={() => onHover(i)}
          onClick={() => onPick(o.value)}
        >
          {o.isNew && <Plus className="ic" aria-hidden />}
          <span className="potong">{o.isNew ? `Buat "${o.value}"` : o.value}</span>
          {!o.isNew && hint?.(o.value) ? <small>{hint(o.value)}</small> : null}
        </div>
      ))}
    </div>
  );
}
