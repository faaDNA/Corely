import assert from 'node:assert/strict';
import { fromISO, monthCellsFor, shiftMonth, toISO, weekStartOf } from './calendar-range.ts';

// weekStartOf: selalu hari Senin dan memuat tanggal inputnya
const today = new Date(2026, 9, 19); // Senin 19 Okt 2026
assert.equal(weekStartOf(today).getDay(), 1);
assert.equal(toISO(weekStartOf(today)), '2026-10-19');
// Minggu = hari terakhir minggunya (bukan awal minggu baru)
assert.equal(toISO(weekStartOf(new Date(2026, 9, 25))), '2026-10-19');
assert.equal(toISO(weekStartOf(new Date(2026, 9, 21))), '2026-10-19');

// monthCellsFor: mulai Senin, kelipatan 7, memuat tanggal input
const cells = monthCellsFor(today);
assert.equal(cells.length % 7, 0);
assert.equal(cells[0].getDay(), 1);
assert.ok(cells.some((d) => toISO(d) === toISO(today)));
// jumlah baris menyesuaikan: Des 2026 (mulai Selasa) = 5 baris, berakhir Minggu 3 Jan — tanpa baris Januari penuh
const dec = monthCellsFor(new Date(2026, 11, 15));
assert.equal(dec.length, 35);
assert.equal(toISO(dec[0]), '2026-11-30');
assert.equal(toISO(dec[34]), '2027-01-03');
// Feb 2027 mulai Senin, 28 hari = pas 4 baris; Agu 2026 mulai Sabtu, 31 hari = 6 baris
assert.equal(monthCellsFor(new Date(2027, 1, 1)).length, 28);
assert.equal(monthCellsFor(new Date(2026, 7, 1)).length, 42);
// tak ada baris yang seluruhnya bulan lain
for (let m = 0; m < 24; m++) {
  const c = monthCellsFor(new Date(2026, m, 1));
  const month = new Date(2026, m, 1).getMonth();
  for (let r = 0; r < c.length; r += 7) assert.ok(c.slice(r, r + 7).some((d) => d.getMonth() === month));
}
assert.ok(cells.some((d) => toISO(d) === toISO(today)));
// dipanggil dari tanggal 1 pun tetap sama
assert.deepEqual(cells.map(toISO), monthCellsFor(new Date(2026, 9, 1)).map(toISO));

// shiftMonth: dinormalkan ke tanggal 1 supaya tidak melompat 2 bulan
assert.equal(toISO(shiftMonth(new Date(2026, 9, 31), 1)), '2026-11-01');
assert.equal(toISO(shiftMonth(new Date(2026, 0, 31), 1)), '2026-02-01');
assert.equal(toISO(shiftMonth(new Date(2026, 2, 30), -1)), '2026-02-01');
assert.equal(toISO(shiftMonth(new Date(2026, 11, 31), 1)), '2027-01-01');

// ISO lokal, bukan UTC
assert.equal(toISO(fromISO('2026-10-19')), '2026-10-19');

console.log('calendar-range.test.ts OK');