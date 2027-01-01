export const TAGS_MAX = 20;
export const TAG_LENGTH = 40;

export const lower = (s: string) => s.trim().toLowerCase();

/** "#skripsi #kuliah" */
export const hashTags = (tags?: string[]) => (tags ?? []).map((t) => `#${t}`).join(' ');

/** Tambah yang baru diketik (boleh beberapa, dipisah koma). Yang sudah ada tidak dobel walau beda huruf besar, ejaannya ikut yang pernah dipakai. */
export function addTags(current: string[], typed: string, known: string[] = []): string[] {
  const out = [...current];
  for (const raw of typed.split(',')) {
    const tag = raw.trim().replace(/^#+/, '').trim().slice(0, TAG_LENGTH);
    if (!tag || out.length >= TAGS_MAX || out.some((t) => lower(t) === lower(tag))) continue;
    out.push(known.find((k) => lower(k) === lower(tag)) ?? tag);
  }
  return out;
}

export type TagKind = 'tasks' | 'projects' | 'notes' | 'bookmarks';

/** Semua tag satu akun: yang dipakai di jenis yang sama dulu, lalu yang paling sering, lalu abjad. */
export function rankTags(used: Record<TagKind, string[][]>, kind: TagKind): string[] {
  const seen = new Map<string, { name: string; total: number; here: number }>();
  for (const [from, lists] of Object.entries(used)) {
    for (const tag of lists.flat()) {
      const t = seen.get(lower(tag)) ?? { name: tag, total: 0, here: 0 };
      t.total++;
      if (from === kind) t.here++;
      seen.set(lower(tag), t);
    }
  }
  return [...seen.values()].sort((a, b) => b.here - a.here || b.total - a.total || a.name.localeCompare(b.name)).map((t) => t.name);
}

export type Suggestion = { value: string; isNew?: boolean };

/**
 * Saran untuk yang sedang diketik: sama persis, lalu awalannya sama, lalu mengandung. Belum ada yang persis = tawarkan
 * membuat baru. `start` = yang tersorot lebih dulu, jadi Enter mengambil yang paling mungkin dimaksud.
 */
export function suggest(typed: string, all: string[]): { options: Suggestion[]; start: number } {
  const q = lower(typed);
  const rank = (v: string) => (lower(v) === q ? 0 : lower(v).startsWith(q) ? 1 : 2);
  const options: Suggestion[] = all
    .filter((v) => lower(v).includes(q))
    .sort((a, b) => rank(a) - rank(b))
    .map((value) => ({ value }));
  const first = options[0];
  if (q && (!first || lower(first.value) !== q)) options.push({ value: typed.trim(), isNew: true });
  return { options, start: first && lower(first.value).startsWith(q) ? 0 : options.length - 1 };
}
