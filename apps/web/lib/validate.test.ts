import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clock, firstError, isoDate, tagList, text } from './validate.ts';

test('validate', () => {
  assert.match(text('Judul', '   ', 120, true)!, /wajib/);
  assert.equal(text('Judul', 'Ok', 120, true), null);
  assert.match(text('Judul', 'x'.repeat(121), 120)!, /maksimal 120/);
  assert.equal(isoDate('Tanggal', '2026-12-01'), null);
  assert.match(isoDate('Tanggal', '01/12/2026')!, /YYYY-MM-DD/);
  assert.equal(clock('Jam', '09:30'), null);
  assert.match(clock('Jam', '25:00')!, /JJ:MM/);
  assert.match(tagList('Tag', Array(21).fill('a'))!, /maksimal 20/);
  assert.equal(firstError(null, null), null);
  assert.equal(firstError(null, 'a', 'b'), 'a');
});
