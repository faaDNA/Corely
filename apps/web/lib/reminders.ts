export type ReminderKind = 'H' | 'H1';

/** Jam kirim default (WIB) untuk tugas tanpa jam. */
export const DEFAULT_REMINDER_TIME = '08:00';

/**
 * Waktu kirim pengingat sebagai epoch "dinding WIB" (jam WIB dilabeli Z —
 * bandingkan dengan wibNow().getTime(), lihat lib/day.ts).
 * - H-1: jam yang sama, sehari sebelum.
 * - H: 1 jam sebelum jadwal. Tanpa jam → 08:00 WIB di hari H (dan 08:00 sehari sebelum).
 */
export function reminderTargets(dueDate: string, dueTime?: string): Record<ReminderKind, number> {
  // Kolom Postgres `time` datang sebagai 'HH:MM:SS' → potong ke 'HH:MM' (tanpa ini Date.parse = NaN, pengingat tak pernah terpicu).
  const hm = dueTime?.slice(0, 5);
  const due = Date.parse(`${dueDate}T${hm ?? DEFAULT_REMINDER_TIME}:00Z`);
  return { H: hm ? due - 3_600_000 : due, H1: due - 86_400_000 };
}
