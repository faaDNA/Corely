import type { SupabaseClient } from '@supabase/supabase-js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const isUuid = (id: string) => UUID.test(id);

/**
 * Simpan baris milik user. ID dibuat di client (crypto.randomUUID), jadi item baru dan lama
 * sama-sama ber-UUID: update dulu; 0 baris → insert dengan id itu.
 * `activeOnly`: baris soft-deleted tidak ikut di-update → insert bentrok PK → pesan "sudah dihapus"
 * (bukan sukses palsu, bukan menghidupkan lagi item yang dihapus di tab lain).
 * Mengembalikan pesan error, atau null bila sukses.
 */
export async function saveOwned(
  supabase: SupabaseClient,
  table: string,
  id: string,
  userId: string,
  row: Record<string, unknown>,
  opts: { activeOnly?: boolean } = {},
): Promise<string | null> {
  if (!isUuid(id)) return 'ID item tidak valid. Muat ulang halaman.';
  let q = supabase.from(table).update(row).eq('id', id).eq('user_id', userId);
  if (opts.activeOnly) q = q.is('deleted_at', null);
  const { data, error } = await q.select('id');
  if (error) return error.message;
  if (data.length > 0) return null;

  const ins = await supabase.from(table).insert({ id, ...row });
  if (!ins.error) return null;
  // 23505 = PK bentrok: baris ada tapi tidak bisa di-update (terhapus, atau bukan milik user).
  return ins.error.code === '23505' ? 'Item ini sudah dihapus. Muat ulang halaman.' : ins.error.message;
}
