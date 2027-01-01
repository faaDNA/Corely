// Jalankan: node --test components/tasks/task-date.test.ts
import assert from 'node:assert/strict';
import { canPick, dateAfterMove, noDate, sameDate } from './task-date.ts';

// tanpa tanggal + proyek bertenggat = ikut proyek
assert.deepEqual(noDate('2026-12-30'), { dueDate: '2026-12-30', dueTime: undefined, dateMode: 'deadline', dueInherited: true });
assert.equal(noDate().dueDate, undefined);

// pindah proyek: yang ikut tenggat ikut yang baru, yang dipilih sendiri bertahan selama belum lewat
const own = { dueDate: '2026-12-27', dueTime: '09:00', dateMode: 'schedule' as const };
assert.equal(dateAfterMove(noDate('2026-12-30'), '2027-01-10').dueDate, '2027-01-10');
assert.equal(dateAfterMove(noDate('2026-12-30')).dueDate, undefined);
assert.deepEqual(dateAfterMove(own, '2026-12-30'), { ...own, dueInherited: undefined });
assert.deepEqual(dateAfterMove(own, '2026-12-20'), noDate('2026-12-20'));
assert.equal(dateAfterMove(own).dueDate, '2026-12-27');

// hari ini sampai tenggat proyek, dua-duanya termasuk
assert.deepEqual(['2026-12-16', '2026-12-17', '2026-12-30', '2026-12-31'].map((d) => canPick(d, '2026-12-17', '2026-12-30')), [false, true, true, false]);

assert.ok(sameDate({}, { dateMode: 'schedule' }));
assert.ok(sameDate({ dueDate: '2026-12-27' }, { dueDate: '2026-12-27', dateMode: 'deadline', dueTime: '' }));
assert.ok(!sameDate(noDate('2026-12-30'), { dueDate: '2026-12-30' }));
