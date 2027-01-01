'use client';

import { useEffect, useState } from 'react';
import type { Project, Task } from '@repo/types';
import { QuickAdd } from '@/components/quick-add';
import { noDate, type DateValue } from './task-date';
import { DateChip, PriorityButton } from './task-line';

export type TaskDraft = Pick<Task, 'priority' | 'projectId'> & DateValue;

/** Tambah tugas: cukup judulnya. Mulai dari prioritas sedang, tanpa tanggal (atau ikut tenggat proyek, atau `due`). */
export function TaskAdd({
  today,
  project,
  due,
  startOpen,
  onAdd,
}: {
  today: string;
  /** Tugasnya langsung masuk proyek ini. */
  project?: Project;
  /** Dari Kalender: dijadwalkan di tanggal yang sedang dibuka. */
  due?: string;
  startOpen?: boolean;
  onAdd: (title: string, draft: TaskDraft) => void;
}) {
  const start = (): TaskDraft => ({ priority: 'MEDIUM', projectId: project?.id, ...(due ? { dueDate: due, dateMode: 'schedule' } : noDate(project?.deadline)) });
  const [draft, setDraft] = useState(start);
  // Tanggal atau proyek yang dilihat berganti: yang sedang ditulis ikut pindah ke sana.
  useEffect(() => setDraft((d) => ({ ...start(), priority: d.priority })), [due, project?.id, project?.deadline]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <QuickAdd
      button="Tambah tugas"
      label="Judul tugas baru"
      placeholder="Apa yang harus dikerjakan?"
      startOpen={startOpen}
      onReset={() => setDraft(start())}
      onSave={(title) => {
        onAdd(title, draft);
        setDraft(start());
      }}
    >
      <PriorityButton value={draft.priority} name="tugas baru" onPick={(priority) => setDraft((d) => ({ ...d, priority }))} />
      <DateChip value={draft} name="tugas baru" today={today} project={project} showDate onSave={(date) => setDraft((d) => ({ ...d, ...date }))} />
    </QuickAdd>
  );
}
