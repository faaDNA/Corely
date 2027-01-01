import type { Task } from '@repo/types';

const RANK = { HIGH: 0, MEDIUM: 1, LOW: 2 };

const key = (t: Task) => `${t.dueDate ?? '9'}|${t.dueTime ?? '99'}|${RANK[t.priority] ?? 1}`;

/** Yang baru dibuat di atas. Tugas yang belum sampai server belum punya timestamp: dianggap paling baru. */
export function byNewest(a: Task, b: Task): number {
  const [x, y] = [a.createdAtTs ?? '\uffff', b.createdAtTs ?? '\uffff'];
  return x === y ? 0 : x < y ? 1 : -1;
}

/** Tanggal terdekat, lalu jam, lalu prioritas (Tinggi dulu), lalu yang terbaru dibuat. Tanpa tanggal paling bawah. */
export function byDue(a: Task, b: Task): number {
  const [x, y] = [key(a), key(b)];
  return x === y ? byNewest(a, b) : x < y ? -1 : 1;
}

/** Kelompokkan berurutan menurut kunci, urutan kemunculan dipertahankan. */
export function groupBy<T>(list: T[], keyOf: (item: T) => string): [string, T[]][] {
  const map = new Map<string, T[]>();
  for (const item of list) {
    const k = keyOf(item);
    const bucket = map.get(k);
    if (bucket) bucket.push(item);
    else map.set(k, [item]);
  }
  return [...map];
}
