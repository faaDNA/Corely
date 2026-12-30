'use client';

import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { Bookmark } from '@repo/types';
import { Dialog } from '@/components/dialog';
import { Field, fieldProps, FormMessage } from '@/components/field';
import { Select } from '@/components/select';
import { SubmitButton } from '@/components/submit-button';
import { bookmarkSchema, type BookmarkFormValues, BOOKMARK_CATEGORIES, bookmarkCategoryLabel } from './bookmark-schema';

interface Props {
  open: boolean;
  initial?: Bookmark | null;
  /** Mengembalikan pesan gagal; jendela tetap terbuka dan isiannya tidak hilang. Induk menutupnya bila berhasil. */
  onSubmit: (bookmark: Bookmark) => Promise<string | undefined>;
  onClose: () => void;
}

const defaults = (b?: Bookmark | null): BookmarkFormValues => ({
  title: b?.title ?? '',
  url: b?.url ?? '',
  description: b?.description ?? '',
  category: b?.category ?? BOOKMARK_CATEGORIES[0],
  tags: b?.tags?.join(', ') ?? '',
});

export function BookmarkFormModal({ open, initial, onSubmit, onClose }: Props) {
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<BookmarkFormValues>({ resolver: zodResolver(bookmarkSchema), defaultValues: defaults(initial) });
  const [failed, setFailed] = useState<string>();

  useEffect(() => {
    if (!open) return;
    setFailed(undefined);
    reset(defaults(initial));
  }, [open, initial, reset]);

  if (!open) return null;

  async function submit(v: BookmarkFormValues) {
    setFailed(undefined);
    setFailed(
      await onSubmit({
        id: initial?.id ?? crypto.randomUUID(),
        title: v.title,
        url: v.url,
        description: v.description || undefined,
        category: v.category,
        tags: v.tags ? v.tags.split(',').map((s) => s.trim()).filter(Boolean) : undefined,
        favorite: initial?.favorite,
      }),
    );
  }

  const known = BOOKMARK_CATEGORIES as readonly string[];
  const categories = initial && !known.includes(initial.category) ? [initial.category, ...known] : known;

  return (
    <Dialog open={open} onClose={onClose} title={initial ? 'Ubah bookmark' : 'Bookmark baru'}>
      <form className="form" onSubmit={handleSubmit(submit)} noValidate>
        <Field id="b-title" label="Judul" full error={errors.title?.message}>
          <input {...fieldProps('b-title', errors.title)} {...register('title')} placeholder="Nama situs" />
        </Field>
        <Field id="b-url" label="Alamat situs" full error={errors.url?.message}>
          <input {...fieldProps('b-url', errors.url)} type="url" {...register('url')} placeholder="https://" />
        </Field>
        <Field id="b-desc" label="Deskripsi" full error={errors.description?.message}>
          <textarea {...fieldProps('b-desc', errors.description)} {...register('description')} rows={2} placeholder="Boleh dikosongkan" />
        </Field>
        <Field id="b-cat" label="Kategori" error={errors.category?.message}>
          <Controller
            control={control}
            name="category"
            render={({ field }) => (
              <Select id="b-cat" ariaLabel="Kategori" value={field.value} onValueChange={field.onChange} options={categories.map((c) => ({ value: c, label: bookmarkCategoryLabel(c) }))} />
            )}
          />
        </Field>
        <Field id="b-tags" label="Tag">
          <input {...fieldProps('b-tags')} {...register('tags')} placeholder="Pisahkan dengan koma" />
        </Field>
        {failed && <FormMessage className="penuh">{failed}</FormMessage>}
        <div className="acts">
          <button type="button" className="btn polos" onClick={onClose}>
            Batal
          </button>
          <SubmitButton busy={isSubmitting} busyLabel="Menyimpan">
            {initial ? 'Simpan perubahan' : 'Simpan bookmark'}
          </SubmitButton>
        </div>
      </form>
    </Dialog>
  );
}
