/** Helper tanggal kalender (lokal, bukan UTC). */

export function toISO(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function fromISO(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** Kolom hari dengan Senin = 0 … Minggu = 6 (minggu mulai Senin). */
const mondayIndex = (d: Date) => (d.getDay() + 6) % 7;

/** Minggu (Sen–Min) yang memuat `d`. */
export function weekStartOf(d: Date): Date {
  const out = new Date(d);
  out.setDate(out.getDate() - mondayIndex(out));
  return out;
}

/**
 * Sel bulan yang memuat `d`, mulai Senin. Jumlah baris menyesuaikan bulan (4–6):
 * tak ada baris yang seluruhnya milik bulan lain.
 */
export function monthCellsFor(d: Date): Date[] {
  const start = new Date(d.getFullYear(), d.getMonth(), 1);
  const offset = mondayIndex(start);
  const daysInMonth = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  start.setDate(1 - offset);
  return Array.from({ length: Math.ceil((offset + daysInMonth) / 7) * 7 }, (_, i) => {
    const cell = new Date(start);
    cell.setDate(start.getDate() + i);
    return cell;
  });
}

/** Geser bulan dinormalkan ke tanggal 1 — tanpa ini 31 Januari + 1 bulan jadi 3 Maret. */
export function shiftMonth(d: Date, delta: number): Date {
  const out = new Date(d);
  out.setDate(1);
  out.setMonth(out.getMonth() + delta);
  return out;
}
