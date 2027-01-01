'use client';

import type { Habit } from '@repo/types';
import { CheckButton } from '@/components/tasks/task-line';
import { useHabits } from '@/components/habits/use-habits';

/** Kebiasaan hari ini di dashboard. Sampai lima tampil semua, lebih dari itu empat dan sisanya dilipat. */
export function HabitList({ habits: initial }: { habits: Habit[] }) {
  const { habits, toggle } = useHabits(initial);
  // Yang belum ditandai di atas. Urutannya dari data server, jadi barisnya tidak melompat saat dicentang.
  const order = [...initial].sort((a, b) => Number(!!a.completedToday) - Number(!!b.completedToday)).map((h) => h.id);
  const sorted = order.map((id) => habits.find((h) => h.id === id)).filter((h): h is Habit => !!h);
  const fit = sorted.length > 5 ? 4 : 5;
  const list = (part: Habit[]) => (
    <ul className="lines">
      {part.map((h) => (
        <li key={h.id}>
          <CheckButton label={h.name} on={!!h.completedToday} onToggle={() => toggle(h)} />
          <span>{h.name}</span>
          <span className="small muted num">{h.streak ? `${h.streak} hari` : 'Mulai lagi'}</span>
        </li>
      ))}
    </ul>
  );
  return (
    <>
      {list(sorted.slice(0, fit))}
      {sorted.length > fit && (
        <details className="lebih">
          <summary>
            <span>Tampilkan {sorted.length - fit} lainnya</span>
            <span>Sembunyikan</span>
          </summary>
          {list(sorted.slice(fit))}
        </details>
      )}
    </>
  );
}
