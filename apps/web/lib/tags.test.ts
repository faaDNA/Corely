// Jalankan: node --test lib/tags.test.ts
import assert from 'node:assert/strict';
import { addTags, rankTags, suggest } from './tags.ts';

// koma memisahkan, tanda # dibuang, yang sama tidak dobel, ejaan ikut yang pernah dipakai
assert.deepEqual(addTags(['skripsi'], ' #Kuliah, SKRIPSI ,, baca dulu', ['kuliah']), ['skripsi', 'kuliah', 'baca dulu']);
assert.equal(addTags(Array.from({ length: 20 }, (_, i) => `t${i}`), 'lebih').length, 20);
assert.equal(addTags([], 'x'.repeat(60))[0].length, 40);

// jenis yang sama dulu, lalu yang paling sering
const used = { tasks: [['klien'], ['rapat']], projects: [['klien', 'web']], notes: [['Web'], ['web'], ['ide']], bookmarks: [] };
assert.deepEqual(rankTags(used, 'tasks'), ['klien', 'rapat', 'web', 'ide']);
assert.deepEqual(rankTags(used, 'notes').slice(0, 2), ['web', 'ide']);

// awalan yang sama tersorot dulu, "Buat" ada di bawah; sudah ada yang persis = tidak ditawari membuat
const all = ['Pemrograman', 'Alat', 'Alam', 'Kalam'];
assert.deepEqual(suggest('ala', all), { options: [{ value: 'Alat' }, { value: 'Alam' }, { value: 'Kalam' }, { value: 'ala', isNew: true }], start: 0 });
assert.deepEqual(suggest('ALAT', all), { options: [{ value: 'Alat' }], start: 0 });
// hanya mengandung, atau tidak ada sama sekali: yang tersorot "Buat"
assert.equal(suggest('lam', all).start, 2);
assert.deepEqual(suggest('musik', all), { options: [{ value: 'musik', isNew: true }], start: 0 });
