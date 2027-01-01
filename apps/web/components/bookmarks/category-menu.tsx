'use client';

import { useEffect, useRef, useState } from 'react';
import { Popover, isPhone, type PopoverProps } from '@/components/popover';
import { SuggestList, useSuggest } from '@/components/suggest';
import { suggest } from '@/lib/tags';
import { BOOKMARK_CATEGORIES, bookmarkCategoryLabel, categoryFromLabel } from './bookmark-schema';

/** Pilih kategori yang ada, atau ketik nama baru. Kategori buatan sendiri ada selama masih dipakai. */
export function CategoryMenu({ value, used, onPick, ...popover }: PopoverProps & { value: string; used: [category: string, count: number][]; onPick: (category: string) => void }) {
  const [text, setText] = useState('');
  const field = useRef<HTMLInputElement>(null);
  const counts = new Map(used.map(([c, n]) => [bookmarkCategoryLabel(c), n]));
  const current = bookmarkCategoryLabel(value);
  const all = [...new Set([...counts.keys(), current, ...BOOKMARK_CATEGORIES.map(bookmarkCategoryLabel)])];
  const typed = text.trim();
  const { options, start } = typed ? suggest(typed, all) : { options: all.map((v) => ({ value: v })), start: all.indexOf(current) };
  const list = useSuggest('daftar-kat', typed, options, start);

  useEffect(() => {
    // Di ponsel papan ketik baru muncul kalau kotaknya disentuh, supaya daftarnya tidak tertutup.
    (isPhone() ? field.current?.closest<HTMLElement>('.apung') : field.current)?.focus({ preventScroll: true });
  }, []);

  function pick(label: string) {
    popover.onClose();
    popover.anchor.current?.focus({ preventScroll: true });
    onPick(categoryFromLabel(label));
  }

  return (
    <Popover {...popover} label="Kategori" className="menu-isi menu-kat">
      <p className="menu-judul" aria-hidden>
        Kategori
      </p>
      <input
        ref={field}
        className="isian"
        value={text}
        maxLength={40}
        autoComplete="off"
        enterKeyHint="done"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded
        aria-controls="daftar-kat"
        aria-activedescendant={list.at >= 0 ? `daftar-kat-${list.at}` : undefined}
        aria-label="Cari atau buat kategori"
        placeholder="Cari atau buat baru"
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing) return;
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') list.step(e.key === 'ArrowDown' ? 1 : -1);
          else if (e.key === 'Enter' && options[list.at]) pick(options[list.at].value);
          else return;
          e.preventDefault();
        }}
      />
      <SuggestList id="daftar-kat" label="Kategori" options={options} at={list.at} checked={current} hint={(v) => counts.get(v)} onHover={list.hover} onPick={pick} />
    </Popover>
  );
}
