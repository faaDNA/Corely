'use server';

import { revalidatePath } from 'next/cache';
import type { Project } from '@repo/types';
import { createClient } from '@/lib/supabase/server';
import { requireUserId } from '@/lib/auth';
import { toProjectRow } from '@/lib/mappers';
import { saveOwned } from '@/lib/save-owned';
import { firstError, isoDate, tagList, text } from '@/lib/validate';
import { isHttpUrl } from '@/lib/push-endpoint';

const COLS = 'id, name, description, on_hold, archived, deadline, technologies, repo_url, deploy_url';

// Satu sumber: lib/auth (getClaims, tanpa round trip Auth bila JWT asimetrik).
const requireUser = requireUserId;

function refresh() {
  revalidatePath('/projects');
  revalidatePath('/tasks');
  revalidatePath('/projects/[id]', 'page');
  revalidatePath('/dashboard');
  revalidatePath('/calendar');
}

export async function saveProject(project: Project): Promise<{ ok: boolean; error?: string }> {
  try {
    const invalid = firstError(
      text('Nama', project.name, 120, true),
      text('Deskripsi', project.description, 500),
      isoDate('Tenggat', project.deadline),
      tagList('Teknologi', project.technologies),
    );
    if (invalid) return { ok: false, error: invalid };
    const userId = await requireUser();
    // Dirender di <a href>: tolak javascript:/data: yang lolos z.string().url() di client.
    for (const u of [project.repoUrl, project.deployUrl]) {
      if (u && !isHttpUrl(u)) return { ok: false, error: 'Alamat harus diawali http:// atau https://.' };
    }
    const err = await saveOwned(await createClient(), 'projects', project.id, userId, toProjectRow(userId, project));
    if (err) return { ok: false, error: err };
    refresh();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Gagal menyimpan proyek.' };
  }
}

export async function deleteProject(projectId: string): Promise<{ ok: boolean; error?: string }> {
  try {
    const userId = await requireUser();
    const supabase = await createClient();
    const { error } = await supabase.from('projects').delete().eq('id', projectId).eq('user_id', userId);
    if (error) return { ok: false, error: error.message };
    refresh();
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Gagal menghapus proyek.' };
  }
}
