'use client';

import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { Note } from '@repo/types';
import { Dialog } from '@/components/dialog';
import { Field, fieldProps, FormMessage } from '@/components/field';
import { Select } from '@/components/select';
import { SubmitButton } from '@/components/submit-button';
import { isoWIB } from '@/lib/day';
import { noteSchema, type NoteFormValues, NOTE_CATEGORIES, noteCategoryLabel } from './note-schema';

interface Props {
  open: boolean;
  initial?: Note | null;
  /** Mengembalikan pesan gagal; jendela tetap terbuka dan isiannya tidak hilang. Induk menutupnya bila berhasil. */
  onSubmit: (note: Note) => Promise<string | undefined>;
  onClose: () => void;
}

const defaults = (n?: Note | null): NoteFormValues => ({
  title: n?.title ?? '',
  category: n?.category ?? NOTE_CATEGORIES[0],
  tags: n?.tags?.join(', ') ?? '',
});

/** Judul, kategori, dan tag. Isinya ditulis langsung di halaman catatan. */
export function NoteFormModal({ open, initial, onSubmit, onClose }: Props) {
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<NoteFormValues>({ resolver: zodResolver(noteSchema), defaultValues: defaults(initial) });
  const [failed, setFailed] = useState<string>();

  useEffect(() => {
    if (!open) return;
    setFailed(undefined);
    reset(defaults(initial));
  }, [open, initial, reset]);

  if (!open) return null;

  async function submit(v: NoteFormValues) {
    setFailed(undefined);
    setFailed(
      await onSubmit({
        id: initial?.id ?? crypto.randomUUID(),
        title: v.title,
        content: initial?.content ?? '',
        category: v.category,
        tags: v.tags ? v.tags.split(',').map((s) => s.trim()).filter(Boolean) : undefined,
        pinned: initial?.pinned,
        archived: initial?.archived,
        updatedAt: isoWIB(),
      }),
    );
  }

  const known = NOTE_CATEGORIES as readonly string[];
  const categories = initial && !known.includes(initial.category) ? [initial.category, ...known] : known;

  return (
    <Dialog open={open} onClose={onClose} title={initial ? 'Ubah judul, kategori, tag' : 'Catatan baru'}>
      <form className="form" onSubmit={handleSubmit(submit)} noValidate>
        <Field id="n-title" label="Judul" full error={errors.title?.message}>
          <input {...fieldProps('n-title', errors.title)} {...register('title')} placeholder="Judul catatan" />
        </Field>
        <Field id="n-cat" label="Kategori" error={errors.category?.message}>
          <Controller
            control={control}
            name="category"
            render={({ field }) => (
              <Select id="n-cat" ariaLabel="Kategori" value={field.value} onValueChange={field.onChange} options={categories.map((c) => ({ value: c, label: noteCategoryLabel(c) }))} />
            )}
          />
        </Field>
        <Field id="n-tags" label="Tag">
          <input {...fieldProps('n-tags')} {...register('tags')} placeholder="Pisahkan dengan koma" />
        </Field>
        {failed && <FormMessage className="penuh">{failed}</FormMessage>}
        <div className="acts">
          <button type="button" className="btn polos" onClick={onClose}>
            Batal
          </button>
          <SubmitButton busy={isSubmitting} busyLabel="Menyimpan">
            {initial ? 'Simpan perubahan' : 'Simpan catatan'}
          </SubmitButton>
        </div>
      </form>
    </Dialog>
  );
}
