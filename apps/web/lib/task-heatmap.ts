/**
 * Heatmap "tugas selesai per hari" ala GitHub: kolom = minggu (Sen–Min), baris = hari.
 * Semua tanggal 'YYYY-MM-DD' dan dihitung lewat UTC → sama di server (UTC) dan browser (WIB).
 */

/** 'last' = setahun terakhir s/d hari ini; angka = satu tahun kalender. */
export type HeatmapRange = 'last' | number;
/** null = di luar rentang (sel kosong di ujung minggu pertama/terakhir). */
export type HeatmapCell = { date: string; count: number } | null;

const DAY_MS = 86_400_000;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

export function addDays(iso: string, days: number): string {
  return new Date(Date.parse(iso) + days * DAY_MS).toISOString().slice(0, 10);
}

function bounds(range: HeatmapRange, today: string): [string, string] {
  if (range !== 'last') return [`${range}-01-01`, `${range}-12-31`];
  const [y, m, d] = today.split('-').map(Number);
  // Sehari setelah tanggal yang sama tahun lalu; Date.UTC merapikan luapan akhir bulan.
  return [new Date(Date.UTC(y - 1, m - 1, d + 1)).toISOString().slice(0, 10), today];
}

/** 0 = kosong; 1–4 = s/d 25%, 50%, 75%, 100% dari hari tersibuk (`max`) di rentang yang tampil. */
export function heatLevel(count: number, max: number): number {
  return count <= 0 ? 0 : Math.ceil((count / max) * 4);
}

/** Keterangan legenda per tingkat, mis. max 14 → "1–3 tugas", …, "11–14 tugas". Kosong = tingkat tak terpakai (max < 4). */
export function levelLabel(level: number, max: number): string {
  if (level === 0) return '0 tugas';
  const lo = Math.floor(((level - 1) * max) / 4) + 1;
  const hi = Math.floor((level * max) / 4);
  if (lo > hi) return '';
  return lo === hi ? `${hi} tugas` : `${lo}–${hi} tugas`;
}

/** Tahun yang bisa dipilih: tahun ini + semua tahun yang punya tugas selesai, terbaru dulu. */
export function heatmapYears(completedDates: string[], today: string): number[] {
  return [...new Set([today, ...completedDates].map((d) => Number(d.slice(0, 4))))].sort((a, b) => b - a);
}

export function buildHeatmap(completedDates: string[], range: HeatmapRange, today: string) {
  const [from, to] = bounds(range, today);
  const counts = new Map<string, number>();
  for (const d of completedDates) counts.set(d, (counts.get(d) ?? 0) + 1);

  const offset = (new Date(from).getUTCDay() + 6) % 7; // Senin = 0
  const start = addDays(from, -offset);
  const weeks: HeatmapCell[][] = [];
  let total = 0;
  let max = 0;
  for (let monday = start; monday <= to; monday = addDays(monday, 7)) {
    weeks.push(
      Array.from({ length: 7 }, (_, i) => {
        const date = addDays(monday, i);
        if (date < from || date > to) return null;
        const count = counts.get(date) ?? 0;
        total += count;
        max = Math.max(max, count);
        return { date, count };
      })
    );
  }

  // Label bulan di kolom pertama yang memuat bulan itu; yang terlalu rapat (< 3 kolom) dibuang.
  const months: { col: number; label: string }[] = [];
  let prev = '';
  weeks.forEach((week, col) => {
    const month = week.find((c) => c)?.date.slice(0, 7) ?? prev;
    if (month === prev) return;
    prev = month;
    const last = months[months.length - 1];
    if (last && col - last.col < 3) months.pop();
    if (weeks.length - col >= 2) months.push({ col, label: MONTHS[Number(month.slice(5)) - 1] });
  });

  return { from, to, weeks, months, total, max };
}
