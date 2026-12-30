import { z } from 'zod';
import { isHttpUrl } from '@/lib/push-endpoint';

export const bookmarkSchema = z.object({
  title: z.string().trim().min(1, 'Judul wajib diisi.').max(120, 'Maksimal 120 karakter.'),
  url: z.string().trim().refine((v) => URL.canParse(v) && isHttpUrl(v), 'Alamat harus diawali http:// atau https://.'),
  description: z.string().max(300, 'Maksimal 300 karakter.').optional(),
  category: z.string().trim().min(1, 'Kategori wajib diisi.').max(40),
  tags: z.string().optional(),
});

export type BookmarkFormValues = z.infer<typeof bookmarkSchema>;

// Nilai disimpan di DB apa adanya (Inggris); tampilan lewat label.
export const BOOKMARK_CATEGORIES = ['Programming', 'Learning', 'Tools', 'Design', 'News', 'Personal', 'Other'] as const;

export const BOOKMARK_CATEGORY_LABELS: Record<string, string> = {
  Programming: 'Pemrograman',
  Learning: 'Belajar',
  Tools: 'Alat',
  Design: 'Desain',
  News: 'Berita',
  Personal: 'Pribadi',
  Other: 'Lainnya',
};

// Kategori lama/kustom → tampil apa adanya.
export const bookmarkCategoryLabel = (c: string) => BOOKMARK_CATEGORY_LABELS[c] ?? c;

/** "https://www.contoh.com/a" → "contoh.com". Alamat lama yang rusak tampil apa adanya. */
export function siteHost(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}
