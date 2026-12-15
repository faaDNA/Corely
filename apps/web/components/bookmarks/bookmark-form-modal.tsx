'use client';

import { Dialog, DialogTitle } from '@/components/dialog';
import { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { X } from 'lucide-react';
import { Button } from '@repo/ui';
import type { Bookmark } from '@repo/types';
import { Select } from '@/components/select';
import { bookmarkSchema, type BookmarkFormValues, BOOKMARK_CATEGORIES, bookmarkCategoryLabel } from './bookmark-schema';

interface Props {
  open: boolean;
  initial?: Bookmark | null;
  /** Async: modal tetap terbuka sampai selesai; induk menutupnya hanya bila simpan berhasil. */
  onSubmit: (values: BookmarkFormValues) => void | Promise<void>;
  onClose: () => void;
}

const inputCls =
  'w-full rounded-lg border border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-blue-500 focus:outline-none';

export function BookmarkFormModal({ open, initial, onSubmit, onClose }: Props) {
  const { register, control, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<BookmarkFormValues>({
    resolver: zodResolver(bookmarkSchema),
    defaultValues: {
      title: initial?.title ?? '',
      url: initial?.url ?? '',
      description: initial?.description ?? '',
      category: initial?.category ?? BOOKMARK_CATEGORIES[0],
      tags: initial?.tags?.join(', ') ?? '',
    },
  });

  useEffect(() => {
    if (open) {
      reset({
        title: initial?.title ?? '',
        url: initial?.url ?? '',
        description: initial?.description ?? '',
        category: initial?.category ?? BOOKMARK_CATEGORIES[0],
        tags: initial?.tags?.join(', ') ?? '',
      });
    }
  }, [open, initial, reset]);

  if (!open) return null;

  return (
    <Dialog open={open} onClose={onClose}>
      <form onSubmit={handleSubmit(onSubmit)} className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 p-6 shadow-2xl">
        <button type="button" onClick={onClose} className="absolute right-3 top-3 rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200" aria-label="Tutup">
          <X className="h-4 w-4" />
        </button>
        <DialogTitle className="text-lg font-semibold text-slate-900 dark:text-white">{initial ? 'Ubah Bookmark' : 'Bookmark Baru'}</DialogTitle>
        <div className="mt-4 space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="b-title" className="text-xs font-medium text-slate-600 dark:text-slate-300">Judul *</label>
            <input id="b-title" {...register('title')} className={inputCls} placeholder="Nama situs / sumber" />
            {errors.title && <p className="text-xs text-red-600 dark:text-red-400">{errors.title.message}</p>}
          </div>
          <div className="space-y-1.5">
            <label htmlFor="b-url" className="text-xs font-medium text-slate-600 dark:text-slate-300">URL *</label>
            <input id="b-url" {...register('url')} className={inputCls} placeholder="https://..." />
            {errors.url && <p className="text-xs text-red-600 dark:text-red-400">{errors.url.message}</p>}
          </div>
          <div className="space-y-1.5">
            <label htmlFor="b-desc" className="text-xs font-medium text-slate-600 dark:text-slate-300">Deskripsi</label>
            <textarea id="b-desc" {...register('description')} rows={2} className={inputCls} placeholder="Catatan singkat..." />
            {errors.description && <p className="text-xs text-red-600 dark:text-red-400">{errors.description.message}</p>}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="b-cat" className="text-xs font-medium text-slate-600 dark:text-slate-300">Kategori</label>
              <Controller
                control={control}
                name="category"
                render={({ field }) => (
                  <Select
                    id="b-cat"
                    value={field.value}
                    onValueChange={field.onChange}
                    ariaLabel="Kategori"
                    options={BOOKMARK_CATEGORIES.map((c) => ({ value: c, label: bookmarkCategoryLabel(c) }))}
                    className="w-full px-3 py-2 text-sm"
                  />
                )}
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="b-tags" className="text-xs font-medium text-slate-600 dark:text-slate-300">Tag (pisahkan koma)</label>
              <input id="b-tags" {...register('tags')} className={inputCls} placeholder="dokumentasi, react" />
            </div>
          </div>
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>Batal</Button>
          <Button type="submit" disabled={isSubmitting}>{isSubmitting ? 'Menyimpan…' : initial ? 'Simpan' : 'Tambah'}</Button>
        </div>
      </form>
    </Dialog>
  );
}