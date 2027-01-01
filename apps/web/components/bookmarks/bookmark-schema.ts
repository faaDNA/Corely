// Nilai disimpan di DB apa adanya (Inggris); tampilan lewat label. Yang buatan sendiri tersimpan seperti diketik.
const LABELS: Record<string, string> = {
  Programming: 'Pemrograman',
  Learning: 'Belajar',
  Tools: 'Alat',
  Design: 'Desain',
  News: 'Berita',
  Personal: 'Pribadi',
  Other: 'Lainnya',
};
export const BOOKMARK_CATEGORIES = Object.keys(LABELS);

export const bookmarkCategoryLabel = (c: string) => LABELS[c] ?? c;

/** Kebalikannya: yang diketik atau dipilih jadi nilai yang disimpan. */
export const categoryFromLabel = (label: string) => BOOKMARK_CATEGORIES.find((c) => LABELS[c].toLowerCase() === label.trim().toLowerCase()) ?? label.trim();

/** Urutan rak: bawaan dulu, lalu buatan sendiri menurut abjad, "Lainnya" paling akhir. */
export function byCategory(a: string, b: string): number {
  const order = (c: string) => (BOOKMARK_CATEGORIES.includes(c) ? BOOKMARK_CATEGORIES.indexOf(c) : BOOKMARK_CATEGORIES.length - 1.5);
  return order(a) - order(b) || a.localeCompare(b);
}
