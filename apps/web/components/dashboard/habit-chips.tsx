'use client';

import { useEffect, useState } from 'react';
import { Check, Flame } from 'lucide-react';
import { cn } from '@repo/ui';
import type { Habit } from '@repo/types';
import { toggleHabitToday } from '@/app/(dashboard)/habits/actions';
import { toast } from '@/components/toast';

/** Chip kebiasaan di dashboard: tap untuk menandai/lepas hari ini. Beruntun dihitung ulang server. */
export function HabitChips({ habits }: { habits: Habit[] }) {
  const [done, setDone] = useState<Record<string, boolean>>({});
  useEffect(() => setDone({}), [habits]);

  async function toggle(h: Habit) {
    const current = done[h.id] ?? h.completedToday;
    setDone((d) => ({ ...d, [h.id]: !current }));
    const res = await toggleHabitToday(h.id, !current);
    if (!res.ok) {
      setDone((d) => ({ ...d, [h.id]: current }));
      toast(res.error ?? 'Gagal memperbarui kebiasaan.', 'error');
    }
  }

  return (
    <div className="flex flex-wrap gap-2">
      {habits.map((h) => {
        const on = done[h.id] ?? h.completedToday;
        return (
          <button
            key={h.id}
            type="button"
            onClick={() => toggle(h)}
            aria-pressed={on}
            aria-label={on ? `Batalkan tanda ${h.name} hari ini` : `Tandai ${h.name} hari ini`}
            className={cn(
              'inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs transition',
              on
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-400'
                : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-emerald-500/40 hover:text-emerald-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400 dark:hover:text-emerald-400'
            )}
          >
            {on ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Flame className="h-3.5 w-3.5" aria-hidden="true" />}
            {h.name} · {h.streak}
          </button>
        );
      })}
    </div>
  );
}
