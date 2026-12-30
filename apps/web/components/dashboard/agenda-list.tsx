'use client';

import Link from 'next/link';
import type { Project, Task } from '@repo/types';
import { DayGroup, TaskLine } from '@/components/tasks/task-line';
import { useTasks } from '@/components/tasks/use-tasks';
import { daysUntil } from '@/lib/date-label';
import { byDue, groupBy } from '@/lib/task-sort';

/**
 * Daftar bertanggal di dashboard: yang terlambat, hari ini, sampai tujuh hari ke depan, plus batas proyek.
 * Bisa langsung dicentang. Yang selesai hari ini tetap terlihat di bawah tanggal hari ini.
 */
export function AgendaList({ tasks: initial, projects, deadlines, today }: { tasks: Task[]; projects: Project[]; deadlines: Project[]; today: string }) {
  const { tasks, toggle } = useTasks(initial);
  const name = (t: Task) => projects.find((p) => p.id === t.projectId)?.name;

  const open = tasks.filter((t) => t.status === 'TODO').sort(byDue);
  const done = tasks.filter((t) => t.status === 'COMPLETED');
  const openByDay = new Map(groupBy(open, (t) => t.dueDate!));
  const days = [...new Set([today, ...openByDay.keys(), ...deadlines.map((p) => p.deadline!)])].sort();

  return days.map((iso) => {
    const list = openByDay.get(iso) ?? [];
    const ends = deadlines.filter((p) => p.deadline === iso);
    const finished = iso === today ? done : [];
    const line = (t: Task) => <TaskLine key={t.id} task={t} today={today} project={name(t)} onToggle={() => toggle(t)} />;
    return (
      <DayGroup key={iso} iso={iso} today={today}>
        {list.map(line)}
        {ends.map((p) => (
          <li key={p.id} className="row">
            <span />
            <Link className="title" href={`/projects/${p.id}`}>
              {p.name}
            </Link>
            <span className={iso < today ? 'kind late-text' : 'kind'}>
              {iso < today ? (
                `Lewat ${-daysUntil(iso, today)} hari`
              ) : (
                <>
                  <i className="sq project" />
                  Batas proyek
                </>
              )}
            </span>
          </li>
        ))}
        {finished.map(line)}
        {!list.length && !ends.length && !finished.length && (
          <li className="kosong pendek">
            <b>Hari ini kosong</b>
            Tugas bertanggal hari ini muncul di sini.
          </li>
        )}
      </DayGroup>
    );
  });
}
