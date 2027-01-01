/** Kategori catatan dari sebelum semuanya jadi tag. Yang buatan sendiri tampil apa adanya. */
const OLD_CATEGORIES: Record<string, string> = {
  Programming: 'Pemrograman',
  Career: 'Karier',
  University: 'Kuliah',
  Personal: 'Pribadi',
  Ideas: 'Ide',
};

/**
 * Kategori lama ikut tampil sebagai tag, jadi tidak ada yang hilang. Pindahnya permanen saat catatannya disimpan lagi.
 * ponytail: tanpa migrasi SQL supaya versi lama di production tetap jalan. Hapus kolom `category` kalau semua catatan
 * sudah 'Other'.
 */
export function noteTags(category: string, tags: string[] | null): string[] | undefined {
  const old = category === 'Other' ? '' : (OLD_CATEGORIES[category] ?? category);
  const own = tags ?? [];
  const all = old && !own.some((t) => t.toLowerCase() === old.toLowerCase()) ? [old, ...own] : own;
  return all.length ? all : undefined;
}
