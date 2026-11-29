/**
 * Perkirakan posisi kursor di teks MENTAH (Markdown) dari titik yang diklik pada tampilan jadi.
 *
 * `renderedBefore` = teks tampilan dari awal isi sampai titik klik. Sintaks Markdown (`-`, `**`, `#`)
 * tidak muncul di tampilan, jadi kita cocokkan potongan kata terakhir sebelum klik ke teks mentah,
 * memakai kemunculan ke-n yang sama. Gagal cocok → perkiraan proporsional dari `ratio` (0–1).
 */
export function caretFromRendered(raw: string, renderedBefore: string, ratio = 0): number {
  const before = renderedBefore.replace(/​/g, '').replace(/\s+/g, ' ');
  if (!before.trim()) return 0;

  for (const len of [32, 16, 8, 4]) {
    const tail = before.slice(-len).trimStart();
    if (tail.trim().length < 3) continue;
    // spasi di tampilan bisa berupa spasi/baris baru/indentasi di teks mentah
    const pattern = new RegExp(escapeRegExp(tail).replace(/ /g, '\\s+'), 'g');
    const nth = countMatches(pattern, before);
    if (nth === 0) continue;
    const ends = matchEnds(pattern, raw);
    if (ends.length >= nth) return ends[nth - 1];
    if (ends.length > 0) return ends[ends.length - 1];
  }
  return Math.max(0, Math.min(raw.length, Math.round(raw.length * ratio)));
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function countMatches(re: RegExp, s: string): number {
  return matchEnds(re, s).length;
}

function matchEnds(re: RegExp, s: string): number[] {
  const out: number[] = [];
  re.lastIndex = 0;
  for (let m = re.exec(s); m; m = re.exec(s)) {
    out.push(m.index + m[0].length);
    if (m[0].length === 0) re.lastIndex++;
  }
  return out;
}
