'use server';

import { revalidatePath } from 'next/cache';
import type { Task } from '@repo/types';
import { createClient } from '@/lib/supabase/server';
import { requireUserId } from '@/lib/auth';
import { toTaskRow } from '@/lib/mappers';
import { isoWIB } from '@/lib/day';
import { humanDate } from '@/lib/date-label';
import { saveOwned } from '@/lib/save-owned';
import { clock, firstError, isoDate, oneOf, tagList, text } from '@/lib/validate';

// Satu sumber: lib/auth (getClaims, tanpa round trip Auth bila JWT asimetrik).
const requireUser = requireUserId;

function refresh() {
  revalidatePath('/tasks');
  revalidatePath('/projects');
  revalidatePath('/dashboard');
  // Detail proyek ikut di-render ulang dalam respons action → client tak perlu router.refresh().
  revalidatePath('/projects/[id]', 'page');
}

export async function saveTask(task: Task): Promise<{ ok: boolean; error?: string }> {
  try {
    const invalid = firstError(
      text('Judul', task.title, 120, true),
      text('Deskripsi', task.description, 500),
      oneOf('Status', task.status, ['TODO', 'COMPLETED']),
      oneOf('Prioritas', task.priority, ['LOW', 'MEDIUM', 'HIGH']),
      oneOf('Mode tanggal', task.dateMode, ['deadline', 'schedule']),
      isoDate('Tanggal', task.dueDate),
      clock('Jam', task.dueTime),
      tagList('Tag', task.tags),
    );
    if (invalid) return { ok: false, error: invalid };
    const userId = await requireUser();
    const supabase = await createClient();
    // Tenggat/jadwal tugas proyek tak boleh melewati deadline proyek (lebih cepat boleh).
    if (task.projectId && task.dueDate) {
      const { data: proj } = await supabase
        .from('projects')
        .select('deadline')
        .eq('id', task.projectId)
        .eq('user_id', userId)
        .maybeSingle();
      if (proj?.deadline && task.dueDate > proj.deadline) {
        return { ok: false, error: `Tanggal tugas melewati deadline proyek (${humanDate(proj.deadline, isoWIB())}).` };
      }
    }
    const row = toTaskRow(userId, task);
    // Selesai tanpa tanggal selesai (mis. status diubah lewat form) → tetap masuk "selesai hari ini".
    row.completed_at = task.status === 'COMPLETED' ? (task.completedAt ?? isoWIB()) : null;
    const err = await saveOwned(supabase, 'tasks', task.id, userId, row, { activeOnly: true });
    if (err) return { ok: false, error: err };
    refresh();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Gagal menyimpan tugas.' };
  }
}

/** Set status eksplisit (bukan membalik status kiriman client) → klik ganda / tab basi tetap konsisten. */
export async function toggleTask(taskId: string, done: boolean): Promise<{ ok: boolean; error?: string }> {
  try {
    const userId = await requireUser();
    const { data, error } = await (await createClient())
      .from('tasks')
      .update({ status: done ? 'COMPLETED' : 'TODO', completed_at: done ? isoWIB() : null })
      .eq('id', taskId)
      .eq('user_id', userId)
      .is('deleted_at', null)
      .select('id');
    if (error) return { ok: false, error: error.message };
    if (!data.length) return { ok: false, error: 'Tugas tidak ditemukan atau sudah dihapus.' };
    refresh();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Gagal memperbarui tugas.' };
  }
}

export async function deleteTask(taskId: string): Promise<{ ok: boolean; error?: string }> {
  try {
    const userId = await requireUser();
    const supabase = await createClient();
    const { error } = await supabase
      .from('tasks')
      .update({ deleted_at: new Date().toISOString() })
      .eq('id', taskId)
      .eq('user_id', userId);
    if (error) return { ok: false, error: error.message };
    refresh();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Gagal menghapus tugas.' };
  }
}

/** "Urungkan" setelah hapus: tugas di Tong Sampah kembali aktif. */
export async function restoreTask(taskId: string): Promise<{ ok: boolean; error?: string }> {
  try {
    const userId = await requireUser();
    const { error } = await (await createClient())
      .from('tasks')
      .update({ deleted_at: null })
      .eq('id', taskId)
      .eq('user_id', userId);
    if (error) return { ok: false, error: error.message };
    refresh();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Gagal memulihkan tugas.' };
  }
}
