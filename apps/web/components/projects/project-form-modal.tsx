'use client';

import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { Project } from '@repo/types';
import { Dialog } from '@/components/dialog';
import { Field, fieldProps, FormMessage } from '@/components/field';
import { SubmitButton } from '@/components/submit-button';
import { projectSchema, type ProjectFormValues } from './project-schema';

interface Props {
  open: boolean;
  initial?: Project | null;
  /** Mengembalikan pesan gagal; jendela tetap terbuka dan isiannya tidak hilang. Induk menutupnya bila berhasil. */
  onSubmit: (project: Project) => Promise<string | undefined>;
  onClose: () => void;
}

const defaults = (p?: Project | null): ProjectFormValues => ({
  name: p?.name ?? '',
  description: p?.description ?? '',
  deadline: p?.deadline ?? '',
  technologies: p?.technologies?.join(', ') ?? '',
  repoUrl: p?.repoUrl ?? '',
  deployUrl: p?.deployUrl ?? '',
});

export function ProjectFormModal({ open, initial, onSubmit, onClose }: Props) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ProjectFormValues>({ resolver: zodResolver(projectSchema), defaultValues: defaults(initial) });
  const [failed, setFailed] = useState<string>();

  useEffect(() => {
    if (!open) return;
    setFailed(undefined);
    reset(defaults(initial));
  }, [open, initial, reset]);

  if (!open) return null;

  async function submit(v: ProjectFormValues) {
    setFailed(undefined);
    setFailed(
      await onSubmit({
        id: initial?.id ?? crypto.randomUUID(),
        onHold: initial?.onHold,
        archived: initial?.archived,
        name: v.name,
        description: v.description || undefined,
        deadline: v.deadline || undefined,
        technologies: v.technologies ? v.technologies.split(',').map((s) => s.trim()).filter(Boolean) : undefined,
        repoUrl: v.repoUrl || undefined,
        deployUrl: v.deployUrl || undefined,
      }),
    );
  }

  return (
    <Dialog open={open} onClose={onClose} title={initial ? 'Ubah proyek' : 'Proyek baru'}>
      <form className="form" onSubmit={handleSubmit(submit)} noValidate>
        <Field id="p-name" label="Nama" full error={errors.name?.message}>
          <input {...fieldProps('p-name', errors.name)} {...register('name')} placeholder="Nama proyek" />
        </Field>
        <Field id="p-desc" label="Deskripsi" full error={errors.description?.message}>
          <textarea {...fieldProps('p-desc', errors.description)} {...register('description')} rows={2} placeholder="Boleh dikosongkan" />
        </Field>
        <Field id="p-due" label="Tenggat" className="tanggal" error={errors.deadline?.message}>
          <input {...fieldProps('p-due', errors.deadline)} type="date" {...register('deadline')} />
        </Field>
        <Field id="p-tech" label="Teknologi" error={errors.technologies?.message}>
          <input {...fieldProps('p-tech', errors.technologies)} {...register('technologies')} placeholder="Pisahkan dengan koma" />
        </Field>
        <Field id="p-repo" label="Tautan repositori" error={errors.repoUrl?.message}>
          <input {...fieldProps('p-repo', errors.repoUrl)} type="url" {...register('repoUrl')} placeholder="https://" />
        </Field>
        <Field id="p-site" label="Tautan situs" error={errors.deployUrl?.message}>
          <input {...fieldProps('p-site', errors.deployUrl)} type="url" {...register('deployUrl')} placeholder="https://" />
        </Field>
        {failed && <FormMessage className="penuh">{failed}</FormMessage>}
        <div className="acts">
          <button type="button" className="btn polos" onClick={onClose}>
            Batal
          </button>
          <SubmitButton busy={isSubmitting} busyLabel="Menyimpan">
            {initial ? 'Simpan perubahan' : 'Simpan proyek'}
          </SubmitButton>
        </div>
      </form>
    </Dialog>
  );
}
