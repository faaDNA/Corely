// Jalankan: node --test components/bookmarks/bookmark-schema.test.ts
import assert from 'node:assert/strict';
import { bookmarkCategoryLabel, byCategory, categoryFromLabel } from './bookmark-schema.ts';

assert.equal(categoryFromLabel(' pemrograman '), 'Programming'); // bawaan tetap tersimpan dengan nilai lamanya
assert.equal(categoryFromLabel('Resep'), 'Resep');
assert.equal(bookmarkCategoryLabel('Resep'), 'Resep');
assert.deepEqual(['Other', 'Resep', 'Anime', 'Programming', 'Personal'].sort(byCategory), ['Programming', 'Personal', 'Anime', 'Resep', 'Other']);
