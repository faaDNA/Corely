import { useEffect, useRef, useState } from 'react';
import { attempt, type ActionResult } from './attempt';

/** Ganti, tambah (di depan), atau buang (null) satu isi. */
const withItem = <T extends { id: string }>(list: T[], id: string, item: T | null): T[] =>
  !item ? list.filter((x) => x.id !== id) : list.some((x) => x.id === id) ? list.map((x) => (x.id === id ? item : x)) : [item, ...list];

/**
 * Daftar di layar. Perubahan langsung terlihat, lalu dikirim ke server; kalau ditolak dikembalikan seperti semula.
 * Yang belum dijawab server tidak hilang saat data server untuk perubahan lain datang lebih dulu (menambah beberapa
 * tugas berturut-turut).
 */
export function useList<T extends { id: string }>(initial: T[]) {
  const [items, setItems] = useState(initial);
  const now = useRef(initial);
  const waiting = useRef(new Map<string, { item: T | null }>());

  function show(list: T[]) {
    now.current = list;
    setItems(list);
  }

  useEffect(() => {
    let list = initial;
    for (const [id, { item }] of waiting.current) list = withItem(list, id, item);
    show(list);
  }, [initial]); // eslint-disable-line react-hooks/exhaustive-deps

  /** `item` null = hapus. Mengembalikan pesan gagal, atau kosong bila tersimpan. */
  async function commit(id: string, item: T | null, action: () => Promise<ActionResult>): Promise<string | undefined> {
    const before = now.current.find((x) => x.id === id) ?? null;
    const mine = { item };
    waiting.current.set(id, mine);
    show(withItem(now.current, id, item));
    const res = await attempt(action());
    // Sudah ada perubahan yang lebih baru untuk isi yang sama: jangan ditimpa.
    if (waiting.current.get(id) === mine) {
      waiting.current.delete(id);
      if (!res.ok) show(withItem(now.current, id, before));
    }
    return res.ok ? undefined : (res.error ?? 'Gagal menyimpan. Coba lagi.');
  }

  /** Isi terbaru, juga di dalam fungsi yang dibuat sebelum perubahan terakhir. */
  const find = (id: string) => now.current.find((x) => x.id === id);

  return { items, find, commit };
}
