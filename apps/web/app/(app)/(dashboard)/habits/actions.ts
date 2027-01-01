'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { requireUserId } from '@/lib/auth';
import { isoWIB } from '@/lib/day';
import { text } from '@/lib/validate';

// Satu sumber: lib/auth (getClaims, tanpa round trip Auth bila JWT asimetrik).
const requireUser = requireUserId;

function refresh() {
  revalidatePath('/habits');
  revalidatePath('/dashboard');
}

export async function addHabit(name: string): Promise<{ ok: boolean; error?: string }> {
  try {
    const invalid = text('Nama kebiasaan', name, 80, true);
    if (invalid) return { ok: false, error: invalid };
    const userId = await requireUser();
    const supabase = await createClient();
    const { error } = await supabase.from('habits').insert({ user_id: userId, name: name.trim(), frequency: 'daily' });
    if (error) return { ok: false, error: error.message };
    refresh();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Gagal menambah kebiasaan.' };
  }
}

export async function renameHabit(habitId: string, name: string): Promise<{ ok: boolean; error?: string }> {
  try {
    const invalid = text('Nama kebiasaan', name, 80, true);
    if (invalid) return { ok: false, error: invalid };
    const userId = await requireUser();
    const supabase = await createClient();
    const { error } = await supabase.from('habits').update({ name: name.trim() }).eq('id', habitId).eq('user_id', userId);
    if (error) return { ok: false, error: error.message };
    refresh();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Gagal mengganti nama kebiasaan.' };
  }
}

export async function deleteHabit(habitId: string): Promise<{ ok: boolean; error?: string }> {
  try {
    const userId = await requireUser();
    const supabase = await createClient();
    const { error } = await supabase.from('habits').delete().eq('id', habitId).eq('user_id', userId);
    if (error) return { ok: false, error: error.message };
    refresh();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Gagal menghapus kebiasaan.' };
  }
}

/** Tandai/lepas hari ini di habit_logs. streak dihitung ulang di server (getHabits). */
export async function toggleHabitToday(habitId: string, done: boolean): Promise<{ ok: boolean; error?: string }> {
  try {
    const userId = await requireUser();
    const supabase = await createClient();
    const iso = isoWIB(); // WIB (GMT+7) — server UTC, jangan new Date() lokal

    if (done) {
      const { error } = await supabase
        .from('habit_logs')
        .upsert({ habit_id: habitId, user_id: userId, logged_date: iso }, { onConflict: 'habit_id,logged_date' });
      if (error) return { ok: false, error: error.message };
    } else {
      const { error } = await supabase
        .from('habit_logs')
        .delete()
        .eq('habit_id', habitId)
        .eq('user_id', userId)
        .eq('logged_date', iso);
      if (error) return { ok: false, error: error.message };
    }
    refresh();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Gagal memperbarui kebiasaan.' };
  }
}