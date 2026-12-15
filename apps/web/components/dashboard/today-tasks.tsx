'use client';

import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Circle } from 'lucide-react';
import { cn } from '@repo/ui';
import type { Task, TaskStatus } from '@repo/types';
import { toggleTask } from '@/app/(dashboard)/tasks/actions';
import { priorityLabel } from '@/components/tasks/task-schema';
import { toast } from '@/components/toast';
import { daysLate } from '@/lib/day';

const PRIORITY_BADGE: Record<string, string> = {
  HIGH: 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20',
  MEDIUM: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20',
  LOW: 'bg-slate-500/10 text-slate-500 dark:text-slate-400 border-slate-500/20',
};

/**
 * "Tugas Hari Ini" di dashboard yang bisa langsung dicentang (tanpa pindah ke halaman Tugas).
 * Status optimistik lokal; server action me-revalidate /dashboard → props baru menggantikannya.
 */
export function TodayTasks({ overdue, today, todayISO }: { overdue: Task[]; today: Task[]; todayISO: string }) {
  const [status, setStatus] = useState<Record<string, TaskStatus>>({});
  useEffect(() => setStatus({}), [overdue, today]);

  const statusOf = (t: Task) => status[t.id] ?? t.status;

  async function toggle(t: Task) {
    const current = statusOf(t);
    setStatus((s) => ({ ...s, [t.id]: current === 'COMPLETED' ? 'TODO' : 'COMPLETED' }));
    const res = await toggleTask(t.id, current !== 'COMPLETED');
    if (!res.ok) {
      setStatus((s) => ({ ...s, [t.id]: current }));
      toast(res.error ?? 'Gagal memperbarui tugas.', 'error');
    }
  }

  if (overdue.length === 0 && today.length === 0) {
    return <p className="py-4 text-center text-sm text-slate-500">Belum ada tugas untuk hari ini.</p>;
  }

  return (
    <>
      {overdue.map((t) => {
        const done = statusOf(t) === 'COMPLETED';
        return (
          <div key={t.id} className={cn('flex items-center gap-3 rounded-lg border p-2.5 text-xs', done ? 'border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950' : 'border-red-500/30 bg-red-500/5')}>
            <Toggle task={t} done={done} onToggle={() => toggle(t)} late />
            <span className={cn('min-w-0 flex-1 truncate text-slate-800 dark:text-slate-200', done && 'text-slate-500 line-through dark:text-slate-400')}>{t.title}</span>
            {!done && (
              <span className="inline-flex shrink-0 items-center gap-1 font-medium text-red-600 dark:text-red-400">
                <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                Terlambat {daysLate(t.dueDate!, todayISO)} hari
              </span>
            )}
          </div>
        );
      })}
      {today.map((t) => {
        const done = statusOf(t) === 'COMPLETED';
        return (
          <div key={t.id} className="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs dark:border-slate-800 dark:bg-slate-950">
            <Toggle task={t} done={done} onToggle={() => toggle(t)} />
            <span className={cn('min-w-0 flex-1 truncate text-slate-800 dark:text-slate-200', done && 'text-slate-500 line-through dark:text-slate-400')}>{t.title}</span>
            <span className={cn('shrink-0 rounded border px-2 py-0.5 text-[10px]', PRIORITY_BADGE[t.priority])}>{priorityLabel(t.priority)}</span>
          </div>
        );
      })}
    </>
  );
}

function Toggle({ task, done, onToggle, late }: { task: Task; done: boolean; onToggle: () => void; late?: boolean }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={done ? `Tandai belum selesai: ${task.title}` : `Tandai selesai: ${task.title}`}
      aria-pressed={done}
      className="-m-2.5 shrink-0 p-2.5"
    >
      {done ? (
        <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
      ) : (
        <Circle className={cn('h-4 w-4 transition hover:text-emerald-600 dark:hover:text-emerald-400', late ? 'text-red-500 dark:text-red-400' : 'text-slate-400 dark:text-slate-500')} />
      )}
    </button>
  );
}
