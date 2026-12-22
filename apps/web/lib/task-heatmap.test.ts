import assert from 'node:assert/strict';
import { buildHeatmap, heatLevel, heatmapYears, levelLabel } from './task-heatmap.ts';

const today = '2026-12-22'; // Selasa
const done = ['2026-12-22', '2026-12-22', '2026-01-01', '2025-12-23', '2025-12-22', '2024-02-29'];

const last = buildHeatmap(done, 'last', today);
const cells = last.weeks.flat().filter((c) => c !== null);
assert.equal(last.from, '2025-12-23'); // tepat setahun, tanggal sama tahun lalu tidak ikut
assert.equal(cells.length, 365);
assert.equal(cells[cells.length - 1].date, today);
assert.equal(last.total, 4);
// baris = hari: Selasa di indeks 1 (minggu mulai Senin)
assert.deepEqual(last.weeks[last.weeks.length - 1][1], { date: today, count: 2 });
assert.equal(last.weeks[last.weeks.length - 1][2], null); // besok belum ada

const leap = buildHeatmap(done, 2024, today);
assert.equal(leap.weeks.flat().filter(Boolean).length, 366);
assert.equal(leap.total, 1);
assert.deepEqual(leap.months.map((m) => m.label).slice(0, 2), ['Jan', 'Feb']);
assert.equal(leap.months.length, 12);

// label bulan tidak pernah berdempetan
for (const r of ['last', 2024, 2025, 2026] as const) {
  const { months } = buildHeatmap(done, r, today);
  months.slice(1).forEach((m, i) => assert.ok(m.col - months[i].col >= 3));
}

assert.deepEqual(heatmapYears(done, today), [2026, 2025, 2024]);
assert.deepEqual(heatmapYears([], today), [2026]);
// hari tersibuk = 100%: 10 paling menyala saat max 10, turun tingkat saat max jadi 14
assert.equal(last.max, 2);
assert.equal(buildHeatmap([], 'last', today).max, 0);
assert.deepEqual([0, 1, 2, 3, 5, 6, 7, 8, 10].map((n) => heatLevel(n, 10)), [0, 1, 1, 2, 2, 3, 3, 4, 4]);
assert.deepEqual([10, 14].map((n) => heatLevel(n, 14)), [3, 4]);
assert.equal(heatLevel(1, 1), 4);
// legenda selalu cocok dengan tingkat warnanya
for (let max = 1; max <= 40; max++) {
  for (let n = 1; n <= max; n++) {
    const [lo, hi = lo] = levelLabel(heatLevel(n, max), max).replace(' tugas', '').split('–').map(Number);
    assert.ok(lo <= n && n <= hi, `max ${max}, n ${n}`);
  }
}
assert.equal(levelLabel(4, 14), '11–14 tugas');

console.log('task-heatmap.test.ts OK');
