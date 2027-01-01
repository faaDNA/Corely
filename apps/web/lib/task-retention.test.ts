import assert from 'node:assert/strict';
import type { Task } from '@repo/types';
import { countedTasks, purgeExpired, retentionFloor, workingTasks } from './task-retention.ts';

const mockNow = new Date('2026-10-11T05:00:00Z'); // 11 Okt 2026 12:00 WIB

// RETENTION_MONTHS = 5 → floor = 1 Juni 2026
assert.equal(retentionFloor(mockNow), '2026-06-01');
// Lintas tahun: Feb 2026 → Okt 2025
assert.equal(retentionFloor(new Date('2026-02-15T05:00:00Z')), '2025-10-01');
// Tanggal 1, 01:00 WIB (= 18:00 UTC hari sebelumnya): server UTC tetap pakai bulan WIB
assert.equal(retentionFloor(new Date('2026-10-31T18:00:00Z')), '2026-07-01');

const sampleTasks: Task[] = [
  { id: '1', title: 'Live', status: 'TODO', priority: 'HIGH' },
  { id: '2', title: 'Deleted Oct', status: 'COMPLETED', priority: 'LOW', deletedAt: '2026-10-02' },
  { id: '3', title: 'Deleted Jun', status: 'TODO', priority: 'LOW', deletedAt: '2026-06-01' },
  { id: '4', title: 'Deleted May (expired)', status: 'COMPLETED', priority: 'LOW', deletedAt: '2026-05-31' },
  // 1 Juni 00:30 WIB = 31 Mei 17:30 UTC → masih disimpan (hari WIB = 1 Juni)
  { id: '5', title: 'Deleted Jun WIB', status: 'COMPLETED', priority: 'LOW', deletedAt: '2026-05-31T17:30:00+00:00' },
];

assert.deepEqual(
  purgeExpired(sampleTasks, mockNow).map((t) => t.id),
  ['1', '2', '3', '5'],
);
assert.deepEqual(
  workingTasks(sampleTasks, mockNow).map((t) => t.id),
  ['1'],
);
// Hitungan proyek: yang selesai tetap dihitung walau sudah dihapus, yang belum selesai tidak.
assert.deepEqual(
  countedTasks(sampleTasks, mockNow).map((t) => t.id),
  ['1', '2', '5'],
);

console.log('OK: task-retention tests passed');
