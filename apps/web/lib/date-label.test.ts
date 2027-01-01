import assert from 'node:assert/strict';
import { addDays, dayMonth, daysUntil, humanDate, longDate, mondayOf, monthYear, quickDates, shortDate } from './date-label.ts';

const today = '2026-11-29'; // Minggu
assert.equal(humanDate('2026-11-29', today), 'Hari ini');
assert.equal(humanDate('2026-11-30', today), 'Besok');
assert.equal(humanDate('2026-11-28', today), 'Kemarin');
assert.equal(humanDate('2026-12-01', today), 'Sel, 1 Des 2026'); // lintas bulan
assert.equal(humanDate('2027-01-04', today), 'Sen, 4 Jan 2027'); // lintas tahun
assert.equal(humanDate('2026-02-28', '2026-03-01'), 'Kemarin'); // Feb non-kabisat
assert.equal(shortDate(today), 'Min, 29 Nov 2026'); // selalu lengkap, tanpa "Hari ini"
assert.equal(longDate('2026-11-30'), 'Senin, 30 November 2026');
assert.equal(dayMonth('2026-08-05'), '5 Agu');
assert.equal(monthYear('2027-01-04'), 'Januari 2027');
assert.equal(daysUntil('2026-12-01', today), 2);
assert.equal(daysUntil('2026-11-28', today), -1);
assert.equal(addDays('2026-12-31', 1), '2027-01-01');
assert.equal(mondayOf(today), '2026-11-23'); // Minggu masih minggu yang sama
assert.equal(mondayOf('2026-11-30'), '2026-11-30');

// pilihan cepat: Jumat 1 Jan 2027, lalu hari Sabtu (akhir pekan = minggu depan)
assert.deepEqual(quickDates('2027-01-01').map(([, d]) => d), ['2027-01-01', '2027-01-02', '2027-01-02', '2027-01-04']);
assert.deepEqual(quickDates('2027-01-02').map(([, d]) => d), ['2027-01-02', '2027-01-03', '2027-01-09', '2027-01-04']);
// akhir bulan tidak meluap
assert.deepEqual(quickDates('2027-01-31', true).map(([, d]) => d), ['2027-02-07', '2027-02-14', '2027-02-28', '2027-04-30']);

console.log('date-label.test.ts OK');
