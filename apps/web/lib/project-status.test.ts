// Jalankan: node --test lib/project-status.test.ts
import assert from 'node:assert/strict';
import type { Project, Task } from '@repo/types';
import { deriveProjectStatus, projectCount } from './project-status.ts';

const t = (status: Task['status'], deletedAt?: string, projectId = 'p') => ({ id: Math.random().toString(), status, deletedAt, projectId }) as Task;
const p = { id: 'p', name: 'P' } as Project;
const tasks = [t('COMPLETED'), t('COMPLETED', '2026-12-30'), t('TODO'), t('TODO', '2026-12-30'), t('TODO', undefined, 'lain')];

// selesai lalu dihapus tetap dihitung, belum selesai lalu dihapus tidak
assert.deepEqual(projectCount('p', tasks), { done: 2, total: 3 });
assert.equal(deriveProjectStatus(p, tasks), 'IN_PROGRESS');
assert.equal(deriveProjectStatus(p, tasks.slice(0, 2)), 'COMPLETED');
assert.equal(deriveProjectStatus(p, []), 'IN_PROGRESS');
assert.equal(deriveProjectStatus({ ...p, onHold: true }, tasks), 'ON_HOLD');
