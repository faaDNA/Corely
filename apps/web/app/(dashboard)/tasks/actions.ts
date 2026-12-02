'use server';

import { revalidatePath } from 'next/cache';
import type { Task } from '@repo/types';
import { createClient } from '@/lib/supabase/server';
import { requireUserId } from '@/lib/auth';
import { getTasks, toTaskRow } from '@/lib/mappers';
import { isoWIB } from '@/lib/day';

const COLS =
  'id, title, description, status, priority, due_date, due_time, date_mode, project_id, tags, completed_at, deleted_at';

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
    const userId = await requireUser();
    const supabase = createClient();
    const row = toTaskRow(userId, task);
    const exists = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(task.id);

    if (exists) {
      const { error } = await supabase.from('tasks').update(row).eq('id', task.id).eq('user_id', userId).select(COLS);
      if (error) return { ok: false, error: error.message };
      refresh();
      return { ok: true };
    }

    const { error } = await supabase.from('tasks').insert(row);
    if (error) return { ok: false, error: error.message };
    refresh();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Gagal menyimpan tugas.' };
  }
}

export async function toggleTask(task: Task): Promise<{ ok: boolean; error?: string }> {
  try {
    const userId = await requireUser();
    const supabase = createClient();
    const next = task.status === 'COMPLETED' ? 'TODO' : 'COMPLETED';
    const { error } = await supabase
      .from('tasks')
      .update({
        status: next,
        completed_at: next === 'COMPLETED' ? isoWIB() : null,
      })
      .eq('id', task.id)
      .eq('user_id', userId);
    if (error) return { ok: false, error: error.message };
    refresh();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Gagal memperbarui tugas.' };
  }
}

export async function deleteTask(taskId: string): Promise<{ ok: boolean; error?: string }> {
  try {
    const userId = await requireUser();
    const supabase = createClient();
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

export async function fetchTasks(): Promise<Task[]> {
  try {
    const userId = await requireUser();
    return await getTasks(userId);
  } catch {
    return [];
  }
}

/** "Urungkan" setelah hapus: tugas di Tong Sampah kembali aktif. */
export async function restoreTask(taskId: string): Promise<{ ok: boolean; error?: string }> {
  try {
    const userId = await requireUser();
    const { error } = await createClient()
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
