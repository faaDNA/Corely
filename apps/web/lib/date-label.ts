/**
 * Tanggal untuk dibaca manusia: "Hari ini", "Besok", "Kemarin", selain itu "Sen, 30 Nov 2026".
 * Input & `today` = 'YYYY-MM-DD'. Dihitung dari string (tanpa Date lokal) → hasil sama di server (UTC)
 * dan browser (WIB), tanpa hydration mismatch. Panggil dengan `today = isoWIB()`.
 */
const DAYS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

function dayNumber(iso: string): number {
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y, m - 1, d) / 86_400_000;
}

export function humanDate(iso: string, today: string): string {
  const diff = dayNumber(iso) - dayNumber(today);
  if (diff === 0) return 'Hari ini';
  if (diff === 1) return 'Besok';
  if (diff === -1) return 'Kemarin';
  const [y, m, d] = iso.split('-').map(Number);
  const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return `${DAYS[weekday]}, ${d} ${MONTHS[m - 1]} ${y}`;
}

/** humanDate + jam opsional: "Besok · 14:00". */
export function humanDateTime(iso: string, today: string, time?: string): string {
  return time ? `${humanDate(iso, today)} · ${time}` : humanDate(iso, today);
}
