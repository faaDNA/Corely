import type { Task } from '@repo/types';

/** Window retensi = bulan yang ditampilkan analitik (5 bulan terakhir, termasuk bulan ini). */
export const RETENTION_MONTHS = 5;

const WIB_MS = 7 * 3_600_000;

/** Tanggal WIB 'YYYY-MM-DD' dari Date/ISO timestamp. Server jalan di UTC → jangan pakai getter lokal. */
function wibDay(at: Date): string {
  return new Date(at.getTime() + WIB_MS).toISOString().slice(0, 10);
}

/** Awal bulan (WIB) paling awal yang masih disimpan, 'YYYY-MM-01'. Sampah sebelum ini → purge permanen. */
export function retentionFloor(now: Date = new Date()): string {
  const [y, m] = wibDay(now).split('-').map(Number);
  const idx = y * 12 + (m - 1) - (RETENTION_MONTHS - 1);
  return `${Math.floor(idx / 12)}-${String((idx % 12) + 1).padStart(2, '0')}-01`;
}

/** deletedAt bisa timestamptz (dari DB) atau 'YYYY-MM-DD' (optimistik di client) → hari WIB. */
function deletedDay(v: string): string {
  return v.length > 10 ? wibDay(new Date(v)) : v;
}

/** Buang task sampah yang sudah keluar window bulan (cermin job pg_cron di schema.sql). */
export function purgeExpired(tasks: Task[], now: Date = new Date()): Task[] {
  const floor = retentionFloor(now);
  return tasks.filter((t) => !t.deletedAt || deletedDay(t.deletedAt) >= floor);
}

/** Yang dihitung di proyek: semua yang masih ada, plus yang sudah selesai lalu dihapus. */
export function countedTasks(tasks: Task[], now: Date = new Date()): Task[] {
  return purgeExpired(tasks, now).filter((t) => !t.deletedAt || t.status === 'COMPLETED');
}

/** Task yang masih "hidup" di tampilan kerja — bukan sampah, belum ter-purge. */
export function workingTasks(tasks: Task[], now: Date = new Date()): Task[] {
  return purgeExpired(tasks, now).filter((t) => !t.deletedAt);
}
