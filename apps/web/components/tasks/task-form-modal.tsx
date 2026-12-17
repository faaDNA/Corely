'use client';

import { Dialog, DialogTitle } from '@/components/dialog';
import { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { X } from 'lucide-react';
import { Button, cn } from '@repo/ui';
import type { Project, Task } from '@repo/types';
import { Select } from '@/components/select';
import { taskSchema, type TaskFormValues, PRIORITY_LABELS } from './task-schema';
import { humanDate } from '@/lib/date-label';
import { isoWIB } from '@/lib/day';

interface Props {
  open: boolean;
  initial?: Task | null;
  defaultProjectId?: string;
  projects: Project[];
  /** Async: modal tetap terbuka sampai selesai; induk menutupnya hanya bila simpan berhasil. */
  onSubmit: (values: TaskFormValues) => void | Promise<void>;
  onClose: () => void;
}

const inputCls =
  'w-full rounded-lg border border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-blue-500 focus:outline-none';

/** `none` hanya untuk form — tugas lama tanpa tanggal jadi 'none' supaya tidak disangka 'deadline'. */
function initDateMode(t?: Task | null): 'none' | 'deadline' | 'schedule' {
  return t?.dueDate ? t.dateMode ?? 'deadline' : 'none';
}

/** Nilai awal form. Tugas baru di proyek ber-deadline → tenggat otomatis = deadline proyek. */
function initValues(initial: Task | null | undefined, projectId: string, projects: Project[]): TaskFormValues {
  const projectDeadline = projects.find((p) => p.id === projectId)?.deadline;
  const inherit = !initial && !!projectDeadline;
  return {
    title: initial?.title ?? '',
    description: initial?.description ?? '',
    status: initial?.status ?? 'TODO',
    priority: initial?.priority ?? 'MEDIUM',
    dateMode: inherit ? 'deadline' : initDateMode(initial),
    dueDate: inherit ? projectDeadline : initial?.dueDate ?? '',
    dueTime: initial?.dueTime ?? '',
    projectId,
    tags: initial?.tags?.join(', ') ?? '',
  };
}

export function TaskFormModal({ open, initial, defaultProjectId, projects, onSubmit, onClose }: Props) {
  const startProject = initial?.projectId ?? defaultProjectId ?? '';
  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    getValues,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<TaskFormValues>({
    resolver: zodResolver(taskSchema),
    defaultValues: initValues(initial, startProject, projects),
  });

  const dateMode = watch('dateMode');
  const projectDeadline = projects.find((p) => p.id === watch('projectId'))?.deadline;

  useEffect(() => {
    if (open) reset(initValues(initial, startProject, projects));
    // projects sengaja tak jadi dependensi: revalidasi daftar proyek tak boleh menimpa isian yang sedang diketik.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initial, startProject, reset]);

  /** Pindah proyek: tenggat ikut deadline proyek bila belum ada tanggal atau tanggal melewati batas baru. */
  function pickProject(pid: string) {
    setValue('projectId', pid);
    const deadline = projects.find((p) => p.id === pid)?.deadline;
    if (!deadline) return;
    const { dateMode: mode, dueDate } = getValues();
    if (mode === 'none' || !dueDate || dueDate > deadline) {
      if (mode === 'none') setValue('dateMode', 'deadline');
      setValue('dueDate', deadline);
    }
  }

  /** Tenggat/jadwal tugas tak boleh melewati deadline proyek (boleh lebih cepat). Server cek ulang. */
  async function submit(values: TaskFormValues) {
    if (projectDeadline && values.dateMode !== 'none' && values.dueDate && values.dueDate > projectDeadline) {
      setError('dueDate', { message: `Maksimal ${humanDate(projectDeadline, isoWIB())} (deadline proyek).` });
      return;
    }
    await onSubmit(values);
  }

  if (!open) return null;

  return (
    <Dialog open={open} onClose={onClose}>
      <form
        onSubmit={handleSubmit(submit)}
        className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 p-6 shadow-2xl"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-3 top-3 rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          aria-label="Tutup"
        >
          <X className="h-4 w-4" />
        </button>

        <DialogTitle className="text-lg font-semibold text-slate-900 dark:text-white">{initial ? 'Ubah Tugas' : 'Tugas Baru'}</DialogTitle>

        <div className="mt-4 space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="t-title" className="text-xs font-medium text-slate-600 dark:text-slate-300">Judul *</label>
            <input id="t-title" {...register('title')} className={inputCls} placeholder="Apa yang harus dikerjakan?" />
            {errors.title && <p className="text-xs text-red-600 dark:text-red-400">{errors.title.message}</p>}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="t-desc" className="text-xs font-medium text-slate-600 dark:text-slate-300">Deskripsi</label>
            <textarea id="t-desc" {...register('description')} rows={2} className={inputCls} placeholder="Detail opsional..." />
            {errors.description && <p className="text-xs text-red-600 dark:text-red-400">{errors.description.message}</p>}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="t-priority" className="text-xs font-medium text-slate-600 dark:text-slate-300">Prioritas</label>
            <Controller
              control={control}
              name="priority"
              render={({ field }) => (
                <Select
                  id="t-priority"
                  value={field.value}
                  onValueChange={field.onChange}
                  ariaLabel="Prioritas"
                  options={Object.entries(PRIORITY_LABELS).map(([v, l]) => ({ value: v, label: l }))}
                  className="w-full px-3 py-2 text-sm"
                />
              )}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-600 dark:text-slate-300">Tipe Waktu</label>
            <div className="flex flex-wrap gap-4 pt-1 text-xs text-slate-600 dark:text-slate-300">
              <label className="flex items-center gap-1.5">
                <input type="radio" value="none" {...register('dateMode')} className="text-blue-600" />
                Tanpa tanggal
              </label>
              <label className="flex items-center gap-1.5">
                <input type="radio" value="deadline" {...register('dateMode')} className="text-blue-600" />
                Tenggat (batas waktu)
              </label>
              <label className="flex items-center gap-1.5">
                <input type="radio" value="schedule" {...register('dateMode')} className="text-blue-600" />
                Jadwal (hari-H + jam)
              </label>
            </div>
          </div>

          {dateMode !== 'none' && (
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="t-due" className="text-xs font-medium text-slate-600 dark:text-slate-300">Tanggal *</label>
                <input id="t-due" type="date" max={projectDeadline} {...register('dueDate')} className={inputCls} />
                {errors.dueDate ? (
                  <p className="text-xs text-red-600 dark:text-red-400">{errors.dueDate.message}</p>
                ) : projectDeadline ? (
                  <p className="text-xs text-slate-500">Deadline proyek: {humanDate(projectDeadline, isoWIB())}</p>
                ) : null}
              </div>
              <div className="space-y-1.5">
                <label htmlFor="t-time" className="text-xs font-medium text-slate-600 dark:text-slate-300">Jam (WIB, opsional)</label>
                <input id="t-time" type="time" {...register('dueTime')} className={inputCls} />
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="t-project" className="text-xs font-medium text-slate-600 dark:text-slate-300">Proyek</label>
            <Controller
              control={control}
              name="projectId"
              render={({ field }) => (
                <Select
                  id="t-project"
                  value={field.value ?? ''}
                  onValueChange={pickProject}
                  ariaLabel="Proyek"
                  options={[
                    { value: '', label: 'Tanpa proyek' },
                    ...projects.map((p) => ({ value: p.id, label: p.name })),
                  ]}
                  className="w-full px-3 py-2 text-sm"
                />
              )}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="t-tags" className="text-xs font-medium text-slate-600 dark:text-slate-300">Tag (pisahkan koma, opsional)</label>
            <input id="t-tags" {...register('tags')} className={inputCls} placeholder="penting, kuliah" />
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>Batal</Button>
          <Button type="submit" disabled={isSubmitting}>{isSubmitting ? 'Menyimpan…' : initial ? 'Simpan Perubahan' : 'Tambah Tugas'}</Button>
        </div>
      </form>
    </Dialog>
  );
}