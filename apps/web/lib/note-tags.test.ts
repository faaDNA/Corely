// Jalankan: node --test lib/note-tags.test.ts
import assert from 'node:assert/strict';
import { noteTags } from './note-tags.ts';

assert.deepEqual(noteTags('University', ['skripsi']), ['Kuliah', 'skripsi']);
assert.deepEqual(noteTags('University', ['kuliah']), ['kuliah']); // sudah ada: tidak dobel
assert.deepEqual(noteTags('Resep', null), ['Resep']); // kategori buatan sendiri
assert.deepEqual(noteTags('Other', ['a']), ['a']);
assert.equal(noteTags('Other', null), undefined);
