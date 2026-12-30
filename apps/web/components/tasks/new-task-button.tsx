'use client';

import { useState } from 'react';
import { Plus } from 'lucide-react';
import type { Project } from '@repo/types';
import { saveTask } from '@/app/(app)/(dashboard)/tasks/actions';
import { toast } from '@/components/toast';
import { attempt } from '@/lib/attempt';
import { TaskFormModal, taskFromForm } from './task-form-modal';

/** "Tugas baru" dari halaman mana pun tanpa pindah halaman. Datanya disegarkan server (revalidatePath). */
export function NewTaskButton({ projects, defaultProjectId }: { projects: Project[]; defaultProjectId?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="btn primary" onClick={() => setOpen(true)}>
        <Plus className="ic" aria-hidden />
        Tugas baru
      </button>
      <TaskFormModal
        open={open}
        projects={projects}
        defaultProjectId={defaultProjectId}
        onClose={() => setOpen(false)}
        onSubmit={async (values) => {
          const res = await attempt(saveTask(taskFromForm(values)));
          if (!res.ok) return res.error ?? 'Gagal menyimpan tugas.';
          setOpen(false);
          toast('Tugas ditambahkan.');
        }}
      />
    </>
  );
}
