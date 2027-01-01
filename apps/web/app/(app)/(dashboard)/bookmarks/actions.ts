'use server';

import { revalidatePath } from 'next/cache';
import type { Bookmark } from '@repo/types';
import { createClient } from '@/lib/supabase/server';
import { requireUserId } from '@/lib/auth';
import { toBookmarkRow } from '@/lib/mappers';
import { isUuid, saveOwned } from '@/lib/save-owned';
import { firstError, tagList, text } from '@/lib/validate';
import { isHttpUrl } from '@/lib/push-endpoint';

// Satu sumber: lib/auth (getClaims, tanpa round trip Auth bila JWT asimetrik).
const requireUser = requireUserId;

function refresh() {
  revalidatePath('/bookmarks');
  revalidatePath('/dashboard');
}

export async function saveBookmark(bookmark: Bookmark): Promise<{ ok: boolean; error?: string }> {
  try {
    const invalid = firstError(
      text('Judul', bookmark.title, 120, true),
      text('Deskripsi', bookmark.description, 300),
      text('Kategori', bookmark.category, 40, true),
      text('URL', bookmark.url, 2000, true),
      tagList('Tag', bookmark.tags),
    );
    if (invalid) return { ok: false, error: invalid };
    const userId = await requireUser();
    // Dirender di <a href>: tolak javascript:/data: yang lolos z.string().url() di client.
    if (!isHttpUrl(bookmark.url)) return { ok: false, error: 'URL harus diawali http:// atau https://.' };
    const err = await saveOwned(await createClient(), 'bookmarks', bookmark.id, userId, toBookmarkRow(userId, bookmark));
    if (err) return { ok: false, error: err };
    refresh();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Gagal menyimpan bookmark.' };
  }
}

export async function toggleBookmark(bookmark: Bookmark): Promise<{ ok: boolean; error?: string }> {
  try {
    const userId = await requireUser();
    const supabase = await createClient();
    const { error } = await supabase
      .from('bookmarks')
      .update({ favorite: !bookmark.favorite })
      .eq('id', bookmark.id)
      .eq('user_id', userId);
    if (error) return { ok: false, error: error.message };
    refresh();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Gagal memperbarui bookmark.' };
  }
}

/** Pindahkan banyak bookmark sekaligus: mengganti nama kategori, dan membatalkannya. */
export async function moveBookmarks(ids: string[], category: string): Promise<{ ok: boolean; error?: string }> {
  try {
    const invalid = text('Kategori', category, 40, true);
    if (invalid) return { ok: false, error: invalid };
    if (!Array.isArray(ids) || ids.length > 5000 || !ids.every(isUuid)) return { ok: false, error: 'Bookmark tidak dikenal.' };
    const userId = await requireUser();
    const supabase = await createClient();
    // Bertahap: daftar id ikut di alamat permintaannya, yang panjangnya terbatas.
    for (let i = 0; i < ids.length; i += 100) {
      const { error } = await supabase.from('bookmarks').update({ category: category.trim() }).in('id', ids.slice(i, i + 100)).eq('user_id', userId);
      if (error) return { ok: false, error: error.message };
    }
    refresh();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Gagal mengganti kategori.' };
  }
}

export async function deleteBookmark(bookmarkId: string): Promise<{ ok: boolean; error?: string }> {
  try {
    const userId = await requireUser();
    const supabase = await createClient();
    const { error } = await supabase.from('bookmarks').delete().eq('id', bookmarkId).eq('user_id', userId);
    if (error) return { ok: false, error: error.message };
    refresh();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Gagal menghapus bookmark.' };
  }
}

/** "Urungkan" setelah hapus: bookmark dimasukkan ulang dengan id yang sama (tanpa data turunan). */
export async function restoreBookmark(bookmark: Bookmark): Promise<{ ok: boolean; error?: string }> {
  try {
    const userId = await requireUser();
    if (!isHttpUrl(bookmark.url)) return { ok: false, error: 'URL harus diawali http:// atau https://.' };
    const { error } = await (await createClient()).from('bookmarks').insert({ id: bookmark.id, ...toBookmarkRow(userId, bookmark) });
    if (error) return { ok: false, error: error.message };
    refresh();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Gagal memulihkan bookmark.' };
  }
}
