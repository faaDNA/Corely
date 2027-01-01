// Jalankan: node --test components/notes/note-schema.test.ts
import assert from 'node:assert/strict';
import { notePeek, noteTitle } from './note-schema.ts';

assert.equal(noteTitle(' Rapat ', 'isi'), 'Rapat');
assert.equal(noteTitle('', '\n## **Rapat** mingguan\nsisa'), 'Rapat mingguan');
assert.equal(noteTitle(' ', '***'), 'Tanpa judul');
assert.equal(notePeek('- satu\n- dua'), 'satu dua');
