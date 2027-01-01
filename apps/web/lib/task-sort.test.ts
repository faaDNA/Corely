// Jalankan: node --test lib/task-sort.test.ts
import assert from 'node:assert/strict';
import type { Task } from '@repo/types';
import { byDue, byNewest, groupBy } from './task-sort.ts';

const t = (id: string, o: Partial<Task> = {}) => ({ id, title: id, status: 'TODO', priority: 'MEDIUM', ...o }) as Task;
const ids = (l: Task[]) => l.map((x) => x.id).join(' ');

const list = [
  t('tanpa-tanggal', { priority: 'HIGH' }),
  t('besok', { dueDate: '2026-12-31' }),
  t('siang', { dueDate: '2026-12-30', dueTime: '13:30' }),
  t('tanpa-jam-rendah', { dueDate: '2026-12-30', priority: 'LOW' }),
  t('tanpa-jam-tinggi', { dueDate: '2026-12-30', priority: 'HIGH' }),
  t('pagi', { dueDate: '2026-12-30', dueTime: '08:00', priority: 'LOW' }),
  t('lama', { dueDate: '2026-12-29', createdAtTs: '2026-12-01T00:00:00Z' }),
  t('baru', { dueDate: '2026-12-29', createdAtTs: '2026-12-02T00:00:00Z' }),
];
assert.equal(ids([...list].sort(byDue)), 'baru lama pagi siang tanpa-jam-tinggi tanpa-jam-rendah besok tanpa-tanggal');

// Yang baru ditambahkan (belum punya timestamp) di paling atas
assert.equal(ids([t('a', { createdAtTs: '2026-12-01' }), t('b'), t('c', { createdAtTs: '2026-12-05' })].sort(byNewest)), 'b c a');

assert.deepEqual(groupBy([3, 1, 4, 5], (n) => (n % 2 ? 'ganjil' : 'genap')), [['ganjil', [3, 1, 5]], ['genap', [4]]]);

console.log('task-sort.test.ts OK');
