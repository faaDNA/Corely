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

const DAYS_FULL = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const MONTHS_FULL = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

const parts = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return { y, m, d, weekday: new Date(Date.UTC(y, m - 1, d)).getUTCDay() };
};

/** "Sen" */
export const weekday = (iso: string) => DAYS[parts(iso).weekday];
/** "Senin" */
export const weekdayFull = (iso: string) => DAYS_FULL[parts(iso).weekday];
/** "30 Nov" */
export const dayMonth = (iso: string) => `${parts(iso).d} ${MONTHS[parts(iso).m - 1]}`;
/** "November 2026" */
export const monthYear = (iso: string) => `${MONTHS_FULL[parts(iso).m - 1]} ${parts(iso).y}`;
/** "Sen, 30 Nov 2026", selalu lengkap (tanpa "Hari ini"). */
export const shortDate = (iso: string) => `${weekday(iso)}, ${dayMonth(iso)} ${parts(iso).y}`;
/** "Senin, 30 November 2026" */
export const longDate = (iso: string) => `${weekdayFull(iso)}, ${parts(iso).d} ${monthYear(iso)}`;
/** Selisih hari `iso - today`. Negatif = sudah lewat. */
export const daysUntil = (iso: string, today: string) => dayNumber(iso) - dayNumber(today);

/** Geser tanggal sekian hari. */
export const addDays = (iso: string, n: number) => new Date(Date.parse(`${iso}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
/** Hari Senin di minggu yang memuat tanggal ini. */
export const mondayOf = (iso: string) => addDays(iso, -((parts(iso).weekday + 6) % 7));
