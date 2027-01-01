'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { fetchUsedTags } from '@/app/(app)/(dashboard)/tag-actions';
import { addTags, lower, rankTags, suggest, TAG_LENGTH, type TagKind } from '@/lib/tags';
import { isPhone } from './popover';
import { SuggestList, useSuggest } from './suggest';

/** Terakhir diambil: dipakai dulu sambil yang terbaru datang, jadi sarannya langsung ada. */
let latest: Awaited<ReturnType<typeof fetchUsedTags>> = null;

function useKnownTags(kind: TagKind): string[] {
  const [used, setUsed] = useState(latest);
  useEffect(() => {
    let here = true;
    fetchUsedTags()
      .then((found) => {
        if (found) latest = found;
        if (here && found) setUsed(found);
      })
      .catch(() => {}); // tanpa saran, mengetik sendiri tetap bisa
    return () => {
      here = false;
    };
  }, []);
  return useMemo(() => (used ? rankTags(used, kind) : []), [used, kind]);
}

/**
 * Tag sebagai kepingan. Enter atau koma menambah, Backspace di kotak kosong menghapus yang terakhir, dan yang pernah
 * dipakai muncul sebagai saran.
 */
export function TagField({ id, kind, tags, onChange }: { id: string; kind: TagKind; tags: string[]; onChange: (tags: string[]) => void }) {
  const known = useKnownTags(kind);
  const [text, setText] = useState('');
  const [open, setOpen] = useState(false);
  const field = useRef<HTMLInputElement>(null);

  const typed = text.trim().replace(/^#+/, '');
  const free = known.filter((k) => !tags.some((t) => lower(t) === lower(k)));
  let options = open && !typed ? free.slice(0, isPhone() ? 4 : 6).map((value) => ({ value })) : [];
  let start = -1;
  if (open && typed) {
    ({ options, start } = suggest(typed, free));
    // Sudah terpasang: tidak ditawari membuat lagi.
    if (tags.some((t) => lower(t) === lower(typed))) options = options.filter((o) => !('isNew' in o));
  }
  const list = useSuggest(`saran-${id}`, `${typed}|${tags.length}`, options, start);

  function add(value: string) {
    setText('');
    const next = addTags(tags, value, known);
    if (next.length !== tags.length) onChange(next);
  }
  function remove(i: number) {
    onChange(tags.filter((_, n) => n !== i));
    field.current?.focus({ preventScroll: true });
  }

  return (
    <div className="isian-tag" onClick={(e) => e.target === e.currentTarget && field.current?.focus()}>
      {tags.map((t, i) => (
        <span key={t} className="tag">
          {t}
          <button type="button" onClick={() => remove(i)} aria-label={`Hapus tag ${t}`} title="Hapus">
            <X className="ic" aria-hidden />
          </button>
        </span>
      ))}
      <input
        ref={field}
        id={id}
        value={text}
        maxLength={TAG_LENGTH}
        autoComplete="off"
        autoCapitalize="none"
        enterKeyHint="done"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={options.length > 0}
        aria-controls={`saran-${id}`}
        aria-activedescendant={list.at >= 0 ? `saran-${id}-${list.at}` : undefined}
        aria-label="Tambah tag"
        placeholder={tags.length ? 'Tambah lagi' : 'Ketik, lalu Enter'}
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
        // Yang sudah terketik tapi belum Enter tetap jadi tag, supaya tidak hilang diam-diam.
        onBlur={() => {
          if (typed) add(typed);
          setOpen(false);
        }}
        onChange={(e) => {
          setOpen(true);
          if (e.target.value.includes(',')) add(e.target.value);
          else setText(e.target.value);
        }}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing) return;
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            if (open) list.step(e.key === 'ArrowDown' ? 1 : -1);
            else setOpen(true);
          } else if (e.key === 'Enter') add(options[list.at]?.value ?? typed);
          else if (e.key === 'Backspace' && !text && tags.length) onChange(tags.slice(0, -1));
          else if (e.key === 'Escape' && options.length) {
            setOpen(false);
            e.stopPropagation();
          } else return;
          e.preventDefault();
        }}
      />
      {options.length > 0 && (
        <div className="menu-isi saran-tag">
          {!typed && (
            <p className="judul-saran" aria-hidden>
              Pernah kamu pakai
            </p>
          )}
          <SuggestList id={`saran-${id}`} label="Saran tag" options={options} at={list.at} onHover={list.hover} onPick={add} />
        </div>
      )}
    </div>
  );
}
