'use server';

import { getUser } from '@/lib/auth';
import { getUsedTags } from '@/lib/mappers';
import type { TagKind } from '@/lib/tags';

/** Semua tag yang pernah dipakai akun ini, untuk saran saat mengetik tag. Gagal = tanpa saran. */
export async function fetchUsedTags(): Promise<Record<TagKind, string[][]> | null> {
  const user = await getUser();
  return user && getUsedTags(user.id);
}
