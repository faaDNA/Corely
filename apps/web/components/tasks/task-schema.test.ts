import assert from 'node:assert/strict';
import { taskSchema, withProjectDeadline, dueDateIssue } from './task-schema.ts';

// tanpa tanggal → valid meski dateMode 'none'
assert.equal(taskSchema.safeParse({ title: 'Beli susu', priority: 'LOW', dateMode: 'none' }).success, true);

// tenggat/jadwal tanpa tanggal → ditolak di field dueDate
for (const mode of ['deadline', 'schedule']) {
  const r = taskSchema.safeParse({ title: 'Beli susu', priority: 'LOW', dateMode: mode });
  assert.equal(r.success, false);
  assert.equal(r.error.issues[0].path[0], 'dueDate');
}

// tenggat dengan tanggal, jadwal dengan tanggal + jam → valid
assert.equal(taskSchema.safeParse({ title: 'x', priority: 'HIGH', dateMode: 'deadline', dueDate: '2026-10-21' }).success, true);
assert.equal(taskSchema.safeParse({ title: 'x', priority: 'HIGH', dateMode: 'schedule', dueDate: '2026-10-21', dueTime: '08:30' }).success, true);

// tanpa tanggal + proyek ber-deadline → ikut deadline; mode jadwal dipertahankan; sudah ada tanggal → tak diubah
assert.deepEqual(withProjectDeadline({ dateMode: 'none', dueDate: '' }, '2026-12-30'), { dateMode: 'deadline', dueDate: '2026-12-30' });
assert.deepEqual(withProjectDeadline({ dateMode: 'none', dueDate: '2026-12-01' }, '2026-12-30'), { dateMode: 'deadline', dueDate: '2026-12-30' });
assert.deepEqual(withProjectDeadline({ dateMode: 'schedule', dueDate: '' }, '2026-12-30'), { dateMode: 'schedule', dueDate: '2026-12-30' });
assert.equal(withProjectDeadline({ dateMode: 'deadline', dueDate: '2026-12-27' }, '2026-12-30'), null);
assert.equal(withProjectDeadline({ dateMode: 'none', dueDate: '' }, undefined), null);

// rentang: hari ini .. deadline proyek (inklusif)
const o = { today: '2026-12-17', projectDeadline: '2026-12-30' };
assert.equal(dueDateIssue('2026-12-17', o), null);
assert.equal(dueDateIssue('2026-12-30', o), null);
assert.equal(dueDateIssue('2026-12-16', o), 'past');
assert.equal(dueDateIssue('2026-12-31', o), 'afterDeadline');
// tugas lama yang sudah lewat & tanggal tak diubah → boleh disimpan
assert.equal(dueDateIssue('2026-11-01', { ...o, initialDue: '2026-11-01' }), null);

console.log('task-schema.test.ts OK');