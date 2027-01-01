// Jalankan: node --test lib/shelves.test.ts
import assert from 'node:assert/strict';
import { arrangeShelves, type ShelfLayout } from './shelves.ts';

const rak = (...sizes: number[]) => sizes.map((n, i) => ({ key: String(i), items: Array.from({ length: n }, () => ({})) }));
const all = (l: ShelfLayout<object>) => [...(l.wide ? [l.wide] : []), ...l.under.flat(), ...l.side.flat()].map((s) => s.key).sort().join('');

// satu kategori: selebar halaman
assert.equal(arrangeShelves(rak(7), 3).across, 3);
assert.equal(arrangeShelves(rak(7), 3).wide?.key, '0');

// empat kategori 5/2/4/3: tiga kolom, 2 dan 3 bertumpuk, tidak ada yang dilebarkan
const empat = arrangeShelves(rak(5, 2, 4, 3), 3);
assert.equal(empat.wide, undefined);
assert.deepEqual(empat.side.map((c) => c.map((s) => s.key).join('')), ['0', '13', '2']);

// satu kategori jauh lebih besar: dilebarkan supaya halamannya tidak memanjang ke bawah
const besar = arrangeShelves(rak(9, 1, 1), 3);
assert.equal(besar.wide?.key, '0');
assert.ok(besar.across >= 2);

// tidak ada rak yang hilang, termasuk saat kategorinya banyak
for (const sizes of [[6, 1, 1], [1, 1], [3, 9, 2, 2, 1, 1, 4], Array(25).fill(2)]) {
  for (const n of [1, 2, 3]) assert.equal(all(arrangeShelves(rak(...sizes), n)).length, sizes.map((_, i) => String(i)).join('').length);
}
