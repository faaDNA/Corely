import { z } from 'zod';

export const noteSchema = z.object({
  title: z.string().trim().min(1, 'Judul wajib diisi.').max(120, 'Maksimal 120 karakter.'),
  category: z.string().trim().min(1, 'Kategori wajib diisi.').max(40),
  tags: z.string().optional(),
});

/** Batas isi catatan di editor. */
export const NOTE_MAX = 5000;

export type NoteFormValues = z.infer<typeof noteSchema>;

// Nilai disimpan di DB apa adanya (Inggris); tampilan lewat label.
export const NOTE_CATEGORIES = ['Programming', 'Career', 'University', 'Personal', 'Ideas', 'Other'] as const;

export const NOTE_CATEGORY_LABELS: Record<string, string> = {
  Programming: 'Pemrograman',
  Career: 'Karier',
  University: 'Kuliah',
  Personal: 'Pribadi',
  Ideas: 'Ide',
  Other: 'Lainnya',
};

// Kategori lama/kustom → tampil apa adanya.
export const noteCategoryLabel = (c: string) => NOTE_CATEGORY_LABELS[c] ?? c;

/** Cuplikan untuk daftar: tanda Markdown dibuang. */
export const notePeek = (content: string) =>
  content
    .slice(0, 400)
    .replace(/^\s*(?:[-*+]|\d+[.)]|#{1,6}|>)\s+/gm, '')
    .replace(/[*_`~]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 160);
