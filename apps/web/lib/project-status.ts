import type { Project, ProjectStatus, Task } from '@repo/types';

/**
 * Hitungan tugas satu proyek. Yang sudah selesai lalu dihapus tetap dihitung (sampai purge), supaya kemajuannya tidak
 * mundur saat daftar dirapikan. Yang belum selesai lalu dihapus dianggap batal. Terlambat tetap dihitung.
 */
export function projectCount(projectId: string, tasks: Task[]): { done: number; total: number } {
  const own = tasks.filter((t) => t.projectId === projectId && (!t.deletedAt || t.status === 'COMPLETED'));
  return { done: own.filter((t) => t.status === 'COMPLETED').length, total: own.length };
}

/** Kemajuan dalam persen. Belum ada tugas = 0. */
export function projectProgress(p: Project, tasks: Task[]): number {
  const { done, total } = projectCount(p.id, tasks);
  return total ? Math.round((done / total) * 100) : 0;
}

/** Status diturunkan otomatis. User hanya menyentuh onHold / archived. */
export function deriveProjectStatus(p: Project, tasks: Task[]): ProjectStatus {
  if (p.archived) return 'ARCHIVED';
  if (p.onHold) return 'ON_HOLD';
  const { done, total } = projectCount(p.id, tasks);
  return total > 0 && done === total ? 'COMPLETED' : 'IN_PROGRESS';
}
