'use client';

import { useState } from 'react';
import { Plus } from 'lucide-react';
import type { Project, Task, TaskPriority } from '@repo/types';
import { saveTask } from '@/app/(dashboard)/tasks/actions';
import { TaskFormModal } from '@/components/tasks/task-form-modal';
import type { TaskFormValues } from '@/components/tasks/task-schema';
import { toast } from '@/components/toast';

/** "+ Tugas" di dashboard: tulis tugas tanpa pindah ke halaman Tugas. /dashboard di-revalidate server. */
export function NewTaskButton({ projects }: { projects: Project[] }) {
  const [open, setOpen] = useState(false);

  async function submit(values: TaskFormValues) {
    const payload: Task = {
      id: crypto.randomUUID(),
      title: values.title,
      description: values.description || undefined,
      status: 'TODO',
      priority: values.priority as TaskPriority,
      dueDate: values.dateMode === 'none' ? undefined : values.dueDate || undefined,
      dueTime: values.dateMode === 'none' ? undefined : values.dueTime || undefined,
      dateMode: values.dateMode === 'none' ? undefined : values.dateMode,
      dueInherited: values.dueInherited,
      projectId: values.projectId || undefined,
      tags: values.tags ? values.tags.split(',').map((s) => s.trim()).filter(Boolean) : undefined,
    };
    const res = await saveTask(payload);
    if (!res.ok) {
      // Modal tetap terbuka: isian tidak hilang, pengguna bisa coba lagi.
      toast(res.error ?? 'Gagal menyimpan tugas.', 'error');
      return;
    }
    setOpen(false);
    toast('Tugas ditambahkan.');
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white transition hover:bg-blue-500"
      >
        <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
        Tugas
      </button>
      <TaskFormModal open={open} initial={null} projects={projects} onSubmit={submit} onClose={() => setOpen(false)} />
    </>
  );
}
