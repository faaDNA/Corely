import type { Task } from '@repo/types';

export type DateValue = Pick<Task, 'dueDate' | 'dueTime' | 'dateMode' | 'dueInherited'>;

/** Tanpa tanggal sendiri: di proyek bertenggat ikut tenggat proyeknya, selain itu benar-benar tanpa tanggal. */
export function noDate(projectDeadline?: string): DateValue {
  return { dueDate: projectDeadline, dueTime: undefined, dateMode: 'deadline', dueInherited: !!projectDeadline || undefined };
}

/** Tanggal setelah pindah proyek. Yang dipilih sendiri bertahan, kecuali melewati tenggat proyek barunya. */
export function dateAfterMove(task: DateValue, projectDeadline?: string): DateValue {
  const follows = task.dueInherited || !task.dueDate || (!!projectDeadline && task.dueDate > projectDeadline);
  return follows ? noDate(projectDeadline) : { dueDate: task.dueDate, dueTime: task.dueTime, dateMode: task.dateMode, dueInherited: undefined };
}

/** Yang boleh dipilih: mulai hari ini sampai tenggat proyek. Semua 'YYYY-MM-DD', jadi cukup dibandingkan sebagai teks. */
export const canPick = (iso: string, today: string, max?: string) => iso >= today && (!max || iso <= max);

export function sameDate(a: DateValue, b: DateValue): boolean {
  if (!a.dueDate && !b.dueDate) return true;
  return a.dueDate === b.dueDate && (a.dueTime || '') === (b.dueTime || '') && (a.dateMode ?? 'deadline') === (b.dateMode ?? 'deadline') && !!a.dueInherited === !!b.dueInherited;
}
