import assert from 'node:assert/strict';
import { caretFromRendered } from './note-caret.ts';

const raw = '- perusahaan\nbidang **pengembangan** teknologi\n\n- kelebihan\nbelajar cepat, belajar terus';

// klik setelah "pengembangan" (tampilan tanpa "- " dan "**")
const at = caretFromRendered(raw, 'perusahaan\nbidang pengembangan');
assert.equal(raw.slice(0, at).endsWith('pengembangan'), true);

// kata kembar: kemunculan ke-2 "belajar" dipilih sesuai urutan di tampilan
const second = caretFromRendered(raw, 'perusahaan bidang pengembangan teknologi kelebihan belajar cepat, belajar');
assert.equal(raw.slice(0, second).endsWith('cepat, belajar'), true);

// awal isi → 0; tak cocok sama sekali → proporsional
assert.equal(caretFromRendered(raw, ''), 0);
assert.equal(caretFromRendered('abcdefghij', 'zzzz yyyy', 0.5), 5);

console.log('note-caret.test.ts OK');
