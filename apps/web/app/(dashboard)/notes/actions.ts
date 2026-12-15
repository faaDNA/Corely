'use server';

import { revalidatePath } from 'next/cache';
import type { Note } from '@repo/types';
import { createClient } from '@/lib/supabase/server';
import { requireUserId } from '@/lib/auth';
import { toNoteRow } from '@/lib/mappers';
import { saveOwned } from '@/lib/save-owned';
import { firstError, tagList, text } from '@/lib/validate';

// Satu sumber: lib/auth (getClaims, tanpa round trip Auth bila JWT asimetrik).
const requireUser = requireUserId;

function refresh() {
  revalidatePath('/notes');
  revalidatePath('/dashboard');
}

export async function saveNote(note: Note): Promise<{ ok: boolean; error?: string }> {
  try {
    const invalid = firstError(
      text('Judul', note.title, 120, true),
      text('Isi catatan', note.content, 50_000),
      text('Kategori', note.category, 40, true),
      tagList('Tag', note.tags),
    );
    if (invalid) return { ok: false, error: invalid };
    const userId = await requireUser();
    const err = await saveOwned(await createClient(), 'notes', note.id, userId, toNoteRow(userId, note));
    if (err) return { ok: false, error: err };
    refresh();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Gagal menyimpan catatan.' };
  }
}

export async function toggleNote(note: Note, field: 'pinned' | 'archived'): Promise<{ ok: boolean; error?: string }> {
  try {
    const userId = await requireUser();
    const supabase = await createClient();
    const { error } = await supabase
      .from('notes')
      .update({ [field]: !note[field] })
      .eq('id', note.id)
      .eq('user_id', userId);
    if (error) return { ok: false, error: error.message };
    refresh();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Gagal memperbarui catatan.' };
  }
}

export async function deleteNote(noteId: string): Promise<{ ok: boolean; error?: string }> {
  try {
    const userId = await requireUser();
    const supabase = await createClient();
    const { error } = await supabase.from('notes').delete().eq('id', noteId).eq('user_id', userId);
    if (error) return { ok: false, error: error.message };
    refresh();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Gagal menghapus catatan.' };
  }
}

/**
 * "Urungkan" setelah hapus: catatan dihapus permanen, jadi dimasukkan ulang dengan id yang sama
 * (tidak ada data turunan yang ikut terhapus). ponytail: updated_at ikut baru; kalau perlu waktu
 * asli dipertahankan, ganti ke soft delete seperti tugas.
 */
export async function restoreNote(note: Note): Promise<{ ok: boolean; error?: string }> {
  try {
    const userId = await requireUser();
    const { error } = await (await createClient()).from('notes').insert({ id: note.id, ...toNoteRow(userId, note) });
    if (error) return { ok: false, error: error.message };
    refresh();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Gagal memulihkan catatan.' };
  }
}
