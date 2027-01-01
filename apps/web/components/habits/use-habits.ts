import { useEffect, useState } from 'react';
import type { Habit } from '@repo/types';
import { deleteHabit, renameHabit, toggleHabitToday } from '@/app/(app)/(dashboard)/habits/actions';
import { toast } from '@/components/toast';
import { attempt } from '@/lib/attempt';
import { isoWIB } from '@/lib/day';

/** Daftar kebiasaan di layar beserta aksinya. Tanda hari ini langsung terlihat, dikembalikan bila server menolak. */
export function useHabits(initial: Habit[]) {
  const [habits, setHabits] = useState(initial);
  // Sinkron ulang saat server mengirim data baru (revalidatePath di server action).
  useEffect(() => setHabits(initial), [initial]);

  const put = (h: Habit) => setHabits((prev) => prev.map((x) => (x.id === h.id ? h : x)));

  async function toggle(h: Habit) {
    const on = !h.completedToday;
    const today = isoWIB();
    const days = (h.recentDays ?? []).filter((d) => d !== today);
    const streak = Math.max(0, h.streak + (on ? 1 : -1));
    put({ ...h, completedToday: on, streak, longestStreak: Math.max(h.longestStreak, streak), recentDays: on ? [today, ...days] : days });
    const res = await attempt(toggleHabitToday(h.id, on));
    if (res.ok) return;
    put(h);
    toast(res.error ?? 'Gagal memperbarui kebiasaan.', 'error', { action: { label: 'Coba lagi', onClick: () => void toggle(h) } });
  }

  async function rename(h: Habit, name: string): Promise<void> {
    put({ ...h, name });
    const res = await attempt(renameHabit(h.id, name));
    if (!res.ok) {
      put(h);
      return toast(res.error ?? 'Gagal mengganti nama kebiasaan.', 'error', { action: { label: 'Coba lagi', onClick: () => void rename(h, name) } });
    }
    toast('Nama kebiasaan diganti.');
  }

  async function remove(h: Habit) {
    setHabits((prev) => prev.filter((x) => x.id !== h.id));
    const res = await attempt(deleteHabit(h.id));
    if (!res.ok) {
      setHabits((prev) => [...prev, h]);
      return toast(res.error ?? 'Gagal menghapus kebiasaan.', 'error');
    }
    toast('Kebiasaan dihapus.');
  }

  return { habits, toggle, rename, remove };
}
