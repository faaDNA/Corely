'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { Project, Task, TaskPriority } from '@repo/types';
import { Dialog } from '@/components/dialog';
import { Field, fieldProps, FormMessage, Segments } from '@/components/field';
import { Select } from '@/components/select';
import { SubmitButton } from '@/components/submit-button';
import { taskSchema, type TaskFormValues, PRIORITY_LABELS, withProjectDeadline, dueDateIssue } from './task-schema';
import { dayMonth, shortDate } from '@/lib/date-label';
import { isoWIB } from '@/lib/day';

interface Props {
  open: boolean;
  initial?: Task | null;
  defaultProjectId?: string;
  projects: Project[];
  /** Mengembalikan pesan gagal; jendela tetap terbuka dan isiannya tidak hilang. Induk menutupnya bila berhasil. */
  onSubmit: (values: TaskFormValues) => Promise<string | undefined>;
  onClose: () => void;
}

const DATE_MODES = [
  ['none', 'Tanpa tanggal'],
  ['deadline', 'Tenggat'],
  ['schedule', 'Jadwal'],
] as const;

/** `none` hanya untuk form: tugas lama tanpa tanggal jadi 'none' supaya tidak disangka 'deadline'. */
function initDateMode(t?: Task | null): 'none' | 'deadline' | 'schedule' {
  return t?.dueDate ? t.dateMode ?? 'deadline' : 'none';
}

function initValues(initial: Task | null | undefined, projectId: string): TaskFormValues {
  return {
    title: initial?.title ?? '',
    description: initial?.description ?? '',
    status: initial?.status ?? 'TODO',
    priority: initial?.priority ?? 'MEDIUM',
    dateMode: initDateMode(initial),
    dueDate: initial?.dueDate ?? '',
    dueTime: initial?.dueTime ?? '',
    dueInherited: initial?.dueInherited,
    projectId,
    tags: initial?.tags?.join(', ') ?? '',
  };
}

/** Isian form → Task untuk disimpan. Status dan tanggal selesai diurus halaman pemanggil. */
export function taskFromForm(values: TaskFormValues, initial?: Task | null): Task {
  const dated = values.dateMode !== 'none';
  return {
    id: initial?.id ?? crypto.randomUUID(), // dibuat di browser: id tetap sama setelah data server tiba
    title: values.title,
    description: values.description || undefined,
    status: initial?.status ?? 'TODO',
    priority: values.priority as TaskPriority,
    dueDate: (dated && values.dueDate) || undefined,
    dueTime: (dated && values.dueTime) || undefined,
    dateMode: values.dateMode === 'none' ? undefined : values.dateMode,
    dueInherited: values.dueInherited,
    projectId: values.projectId || undefined,
    tags: values.tags ? values.tags.split(',').map((s) => s.trim()).filter(Boolean) : undefined,
    completedAt: initial?.completedAt,
    createdAt: initial?.createdAt,
    createdAtTs: initial?.createdAtTs,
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
    defaultValues: initValues(initial, startProject),
  });
  const [failed, setFailed] = useState<string>();

  const dateMode = watch('dateMode');
  const projectDeadline = projects.find((p) => p.id === watch('projectId'))?.deadline;

  const today = isoWIB();
  /** Tanggal hasil warisan tenggat proyek: bertahan bila simpan gagal karena isian lain, agar tak dicek ulang. */
  const inherited = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (!open) return;
    inherited.current = undefined;
    setFailed(undefined);
    reset(initValues(initial, startProject));
  }, [open, initial, startProject, reset]);

  /** Saat simpan: tanpa tanggal + proyek bertenggat → isi tenggat proyek dulu, baru validasi form. */
  function onFormSubmit(e: FormEvent<HTMLFormElement>) {
    const v = getValues();
    // Tanggal warisan yang tak diubah tetap "ikut proyek": diisi ulang dari proyek terpilih (bisa pindah proyek).
    const untouched = !!initial?.dueInherited && v.dateMode !== 'none' && v.dueDate === initial.dueDate;
    const fill = withProjectDeadline(untouched ? { ...v, dueDate: '' } : v, projectDeadline);
    if (fill) {
      inherited.current = fill.dueDate;
      setValue('dateMode', fill.dateMode);
      setValue('dueDate', fill.dueDate);
    }
    // Ikut proyek hanya bila tanggal hasil warisan; tanggal yang diketik sendiri = manual (tak ikut berubah).
    setValue('dueInherited', fill ? true : !!v.dueDate && v.dueDate === inherited.current);
    return handleSubmit(submit)(e);
  }

  async function submit(values: TaskFormValues) {
    // Tanggal warisan tak dicek (tenggat proyek bisa sudah lewat). Server cek ulang batas atas.
    const issue =
      values.dueDate === inherited.current || values.dateMode === 'none'
        ? null
        : dueDateIssue(values.dueDate, { today, initialDue: initial?.dueDate, projectDeadline });
    if (issue) {
      setError('dueDate', {
        message: issue === 'past' ? 'Tanggal tidak boleh sebelum hari ini.' : `Maksimal ${shortDate(projectDeadline!)}, tenggat proyeknya.`,
      });
      return;
    }
    setFailed(await onSubmit(values));
  }

  if (!open) return null;

  return (
    <Dialog open={open} onClose={onClose} title={initial ? 'Ubah tugas' : 'Tugas baru'}>
      <form className="form tugas" onSubmit={onFormSubmit} noValidate>
        <Field id="t-title" label="Judul" full error={errors.title?.message}>
          <input {...fieldProps('t-title', errors.title)} {...register('title')} placeholder="Apa yang harus dikerjakan?" />
        </Field>
        <Field id="t-desc" label="Deskripsi" full error={errors.description?.message}>
          <textarea {...fieldProps('t-desc', errors.description)} {...register('description')} rows={2} placeholder="Boleh dikosongkan" />
        </Field>

        <Segments legend="Waktu">
          {DATE_MODES.map(([value, label]) => (
            <label key={value}>
              <input
                type="radio"
                className="sr"
                value={value}
                {...register('dateMode', {
                  // Tanggalnya langsung terisi hari ini, tinggal digeser.
                  onChange: () => !getValues('dueDate') && setValue('dueDate', today),
                })}
              />
              {label}
            </label>
          ))}
        </Segments>
        {dateMode !== 'none' && (
          <>
            <Field id="t-due" label="Tanggal" className="tanggal" error={errors.dueDate?.message}>
              <input
                {...fieldProps('t-due', errors.dueDate)}
                type="date"
                // Tugas lama yang sudah lewat tetap bisa dibuka tanpa dipaksa ganti tanggal.
                min={initial?.dueDate && initial.dueDate < today ? initial.dueDate : today}
                max={projectDeadline}
                {...register('dueDate')}
              />
            </Field>
            <Field id="t-time" label="Jam WIB (opsional)" className="tanggal">
              <input {...fieldProps('t-time')} type="time" {...register('dueTime')} />
            </Field>
          </>
        )}

        <Field id="t-project" label="Proyek">
          <Controller
            control={control}
            name="projectId"
            render={({ field }) => (
              <Select
                id="t-project"
                ariaLabel="Proyek"
                value={field.value ?? ''}
                onValueChange={field.onChange}
                options={[
                  { value: '', label: 'Tanpa proyek', icon: <i className="sq nihil" /> },
                  ...projects.map((p) => ({
                    value: p.id,
                    label: p.name,
                    icon: <i className="sq project" />,
                    hint: p.archived ? 'Diarsipkan' : p.onHold ? 'Dijeda' : p.deadline ? dayMonth(p.deadline) : 'Tanpa tenggat',
                  })),
                ]}
              />
            )}
          />
        </Field>
        <Segments legend="Prioritas" className="setengah">
          {Object.entries(PRIORITY_LABELS).map(([value, label]) => (
            <label key={value}>
              <input type="radio" className="sr" value={value} {...register('priority')} />
              {label}
            </label>
          ))}
        </Segments>
        <p className="small muted penuh ikut" aria-live="polite">
          {projectDeadline && `Tenggat proyek: ${shortDate(projectDeadline)}.${dateMode === 'none' ? ' Tugas tanpa tanggal otomatis ikut tenggat ini.' : ''}`}
        </p>

        <Field id="t-tags" label="Tag" full>
          <input {...fieldProps('t-tags')} {...register('tags')} placeholder="Pisahkan dengan koma" />
        </Field>

        {failed && <FormMessage className="penuh">{failed}</FormMessage>}
        <div className="acts">
          <button type="button" className="btn polos" onClick={onClose}>
            Batal
          </button>
          <SubmitButton busy={isSubmitting} busyLabel="Menyimpan">
            {initial ? 'Simpan perubahan' : 'Simpan tugas'}
          </SubmitButton>
        </div>
      </form>
    </Dialog>
  );
}
