import assert from 'node:assert/strict';
import { humanDate, humanDateTime } from './date-label.ts';

const today = '2026-11-29'; // Minggu
assert.equal(humanDate('2026-11-29', today), 'Hari ini');
assert.equal(humanDate('2026-11-30', today), 'Besok');
assert.equal(humanDate('2026-11-28', today), 'Kemarin');
assert.equal(humanDate('2026-12-01', today), 'Sel, 1 Des 2026'); // lintas bulan
assert.equal(humanDate('2027-01-04', today), 'Sen, 4 Jan 2027'); // lintas tahun
assert.equal(humanDate('2026-02-28', '2026-03-01'), 'Kemarin'); // Feb non-kabisat
assert.equal(humanDateTime('2026-11-30', today, '14:00'), 'Besok · 14:00');
assert.equal(humanDateTime('2026-12-07', today), 'Sen, 7 Des 2026');

console.log('date-label.test.ts OK');
