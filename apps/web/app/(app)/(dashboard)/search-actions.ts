'use server';

import { getUser } from '@/lib/auth';
import { getBookmarks, getNotes, getProjects, getTasks } from '@/lib/mappers';
import { deriveProjectStatus } from '@/lib/project-status';
import { PROJECT_STATUS_LABELS } from '@/components/projects/project-schema';
import { siteHost } from '@/components/bookmarks/bookmark-schema';
import { noteCategoryLabel } from '@/components/notes/note-schema';

export interface SearchItem {
  id: string;
  label: string;
  sub: string;
  group: string;
  href: string;
  icon: 'project' | 'note' | 'bookmark' | 'task';
}

export async function fetchSearchItems(): Promise<SearchItem[]> {
  const user = await getUser();
  if (!user) return [];
  const [projects, notes, bookmarks, tasks] = await Promise.all([
    getProjects(user.id),
    getNotes(user.id),
    getBookmarks(user.id),
    getTasks(user.id, { activeOnly: true }),
  ]);
  const items: SearchItem[] = [];
  for (const p of projects) {
    items.push({
      id: `p-${p.id}`,
      label: p.name,
      sub: PROJECT_STATUS_LABELS[deriveProjectStatus(p, tasks)],
      group: 'Proyek',
      href: `/projects/${p.id}`,
      icon: 'project',
    });
  }
  for (const n of notes) {
    items.push({
      id: `n-${n.id}`,
      label: n.title,
      sub: noteCategoryLabel(n.category),
      group: 'Catatan',
      href: `/notes?id=${n.id}`,
      icon: 'note',
    });
  }
  for (const b of bookmarks) {
    items.push({
      id: `b-${b.id}`,
      label: b.title,
      sub: siteHost(b.url),
      group: 'Bookmark',
      href: `/bookmarks?q=${encodeURIComponent(b.title)}`,
      icon: 'bookmark',
    });
  }
  for (const t of tasks) {
    if (t.deletedAt) continue;
    items.push({
      id: `t-${t.id}`,
      label: t.title,
      sub: projects.find((p) => p.id === t.projectId)?.name ?? (t.status === 'COMPLETED' ? 'Selesai' : 'Tanpa proyek'),
      group: 'Tugas',
      href: `/tasks?q=${encodeURIComponent(t.title)}`,
      icon: 'task',
    });
  }
  return items;
}
