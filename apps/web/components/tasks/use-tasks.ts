import { useEffect, useState } from 'react';
import type { Task } from '@repo/types';
import { deleteTask, restoreTask, saveTask, toggleTask } from '@/app/(app)/(dashboard)/tasks/actions';
import { toast } from '@/components/toast';
import { attempt } from '@/lib/attempt';
import { isoWIB } from '@/lib/day';

/**
 * Daftar tugas di layar beserta aksinya. Centang dan hapus langsung terlihat, lalu dikembalikan bila server menolak
 * (hanya tugas itu, perubahan lain yang sudah berhasil tetap). `tasks` tidak memuat yang sudah dihapus.
 */
export function useTasks(initial: Task[]) {
  const [tasks, setTasks] = useState(initial);
  // Sinkron ulang saat server mengirim data baru (revalidatePath di server action).
  useEffect(() => setTasks(initial), [initial]);

  const put = (task: Task) =>
    setTasks((prev) => (prev.some((t) => t.id === task.id) ? prev.map((t) => (t.id === task.id ? task : t)) : [...prev, task]));

  async function toggle(task: Task) {
    const done = task.status !== 'COMPLETED';
    put({ ...task, status: done ? 'COMPLETED' : 'TODO', completedAt: done ? isoWIB() : undefined });
    const res = await attempt(toggleTask(task.id, done));
    if (res.ok) return;
    put(task);
    toast(res.error ?? 'Gagal memperbarui tugas.', 'error', { action: { label: 'Coba lagi', onClick: () => void toggle(task) } });
  }

  /** Mengembalikan pesan gagal untuk ditampilkan di form. */
  async function save(task: Task): Promise<string | undefined> {
    const res = await attempt(saveTask(task));
    if (!res.ok) return res.error ?? 'Gagal menyimpan tugas.';
    put(task);
  }

  /** Hapus langsung tanpa konfirmasi; "Urungkan" memulihkannya (soft delete). */
  async function remove(task: Task) {
    put({ ...task, deletedAt: isoWIB() });
    const res = await attempt(deleteTask(task.id));
    if (!res.ok) {
      put(task);
      return toast(res.error ?? 'Gagal menghapus tugas.', 'error', { action: { label: 'Coba lagi', onClick: () => void remove(task) } });
    }
    toast('Tugas dihapus.', 'success', { action: { label: 'Urungkan', onClick: () => void restore(task) } });
  }

  async function restore(task: Task) {
    put(task);
    const res = await attempt(restoreTask(task.id));
    if (!res.ok) {
      put({ ...task, deletedAt: isoWIB() });
      return toast(res.error ?? 'Gagal memulihkan tugas.', 'error', { action: { label: 'Coba lagi', onClick: () => void restore(task) } });
    }
    toast('Tugas dipulihkan.');
  }

  return { tasks: tasks.filter((t) => !t.deletedAt), toggle, save, remove };
}
