import type { Project, Task, Note, Habit, Bookmark } from '@repo/types';
import { createClient } from '@/lib/supabase/server';
import { isoWIB, wibNow } from '@/lib/day';
import { deriveProjectStatus } from '@/lib/project-status';
import { noteTags } from '@/lib/note-tags';
import type { TagKind } from '@/lib/tags';

// DB snake_case → app camelCase

export function taskFromRow(row: {
  id: string;
  title: string;
  description: string | null;
  status: string;
  priority: string;
  due_date: string | null;
  due_time: string | null;
  date_mode: string;
  due_inherited: boolean | null;
  project_id: string | null;
  tags: string[] | null;
  completed_at: string | null;
  created_at: string | null;
  deleted_at: string | null;
}): Task {
  return {
    id: row.id,
    title: row.title,
    description: row.description ?? undefined,
    status: row.status as Task['status'],
    priority: row.priority as Task['priority'],
    dueDate: row.due_date ?? undefined,
    // DB time → 'HH:MM:SS' → ambil HH:MM
    dueTime: row.due_time ? row.due_time.slice(0, 5) : undefined,
    dateMode: row.date_mode as Task['dateMode'],
    dueInherited: row.due_inherited ?? undefined,
    projectId: row.project_id ?? undefined,
    tags: row.tags ?? undefined,
    completedAt: row.completed_at ?? undefined,
    // timestamptz → tanggal WIB. Server Vercel ber-TZ UTC: getter lokal bergeser sehari pukul 00–07 WIB.
    createdAt: row.created_at ? isoWIB(new Date(row.created_at)) : undefined,
    // timestamp penuh: urutan "Terbaru" (UUID v4 acak, tidak kronologis)
    createdAtTs: row.created_at ?? undefined,
    deletedAt: row.deleted_at ?? undefined,
  };
}

export function projectFromRow(row: {
  id: string;
  name: string;
  description: string | null;
  on_hold: boolean;
  archived: boolean;
  deadline: string | null;
  technologies: string[] | null;
  repo_url: string | null;
  deploy_url: string | null;
}): Project {
  return {
    id: row.id,
    name: row.name,
    description: row.description ?? undefined,
    onHold: row.on_hold || undefined,
    archived: row.archived || undefined,
    deadline: row.deadline ?? undefined,
    // Kolomnya masih bernama technologies dari sebelum jadi tag bebas.
    tags: row.technologies ?? undefined,
    repoUrl: row.repo_url ?? undefined,
    deployUrl: row.deploy_url ?? undefined,
  };
}

export function toTaskRow(userId: string, t: Task) {
  return {
    user_id: userId,
    title: t.title,
    description: t.description ?? null,
    status: t.status,
    priority: t.priority,
    due_date: t.dueDate ?? null,
    // Postgres time tanpa TZ → slice HH:MM[:SS]
    due_time: t.dueTime ?? null,
    date_mode: t.dateMode ?? 'deadline',
    due_inherited: !!t.dueInherited,
    project_id: t.projectId ?? null,
    tags: t.tags ?? null,
    completed_at: t.completedAt ?? null,
    // deleted_at sengaja tidak ada: hapus/pulihkan hanya lewat deleteTask/restoreTask,
    // supaya simpan dari tampilan basi tidak menghidupkan lagi tugas yang sudah dihapus.
  };
}

export function toProjectRow(userId: string, p: Project) {
  return {
    user_id: userId,
    name: p.name,
    description: p.description ?? null,
    on_hold: !!p.onHold,
    archived: !!p.archived,
    deadline: p.deadline ?? null,
    technologies: p.tags ?? null,
    repo_url: p.repoUrl ?? null,
    deploy_url: p.deployUrl ?? null,
  };
}

export function toNoteRow(userId: string, n: Note) {
  return {
    user_id: userId,
    title: n.title,
    content: n.content,
    // Kategori sudah jadi tag (lihat lib/note-tags.ts). Kolomnya wajib terisi, jadi diberi nilai netral.
    category: 'Other',
    tags: n.tags ?? null,
    pinned: !!n.pinned,
    archived: !!n.archived,
  };
}

export function toBookmarkRow(userId: string, b: Bookmark) {
  return {
    user_id: userId,
    title: b.title,
    url: b.url,
    description: b.description ?? null,
    category: b.category,
    tags: b.tags ?? null,
    favorite: !!b.favorite,
  };
}

// Queries

/** Fetch gagal harus jadi error (ditangkap error.tsx), bukan daftar kosong yang dikira data hilang. */
function rows<T>({ data, error }: { data: T[] | null; error: { message: string } | null }): T[] {
  if (error) throw new Error(error.message);
  return data ?? [];
}

const TASK_COLUMNS = 'id, title, description, status, priority, due_date, due_time, date_mode, due_inherited, project_id, tags, completed_at, created_at, deleted_at';

/**
 * `activeOnly`: tanpa tugas di Tong Sampah — untuk Kalender yang memang tidak memerlukannya (payload lebih
 * kecil, index tasks_user_active_idx). Selain itu versi lengkap: COMPLETED yang dihapus tetap dihitung sampai
 * purge (aturan domain), lewat `countedTasks` di lib/task-retention.ts.
 */
export async function getTasks(userId: string, opts: { activeOnly?: boolean } = {}): Promise<Task[]> {
  const supabase = await createClient();
  let q = supabase.from('tasks').select(TASK_COLUMNS).eq('user_id', userId);
  if (opts.activeOnly) q = q.is('deleted_at', null);
  const res = await q.order('due_date', { ascending: true, nullsFirst: false });
  return rows(res).map(taskFromRow);
}

/** Tugas satu proyek saja — index tasks_project_idx, tanpa memuat seluruh tabel. */
export async function getProjectTasks(userId: string, projectId: string): Promise<Task[]> {
  const supabase = await createClient();
  const res = await supabase
    .from('tasks')
    .select(TASK_COLUMNS)
    .eq('user_id', userId)
    .eq('project_id', projectId)
    .order('due_date', { ascending: true, nullsFirst: false });
  return rows(res).map(taskFromRow);
}

export async function getProjects(userId: string): Promise<Project[]> {
  const supabase = await createClient();
  const res = await supabase
    .from('projects')
    .select('id, name, description, on_hold, archived, deadline, technologies, repo_url, deploy_url')
    .eq('user_id', userId)
    .order('created_at', { ascending: true });
  return rows(res).map(projectFromRow);
}

export async function getNotes(userId: string): Promise<Note[]> {
  const supabase = await createClient();
  const res = await supabase
    .from('notes')
    .select('id, title, content, category, tags, pinned, archived, updated_at')
    .eq('user_id', userId)
    .order('updated_at', { ascending: false });
  return rows(res).map((r) => ({
    id: r.id as string,
    title: r.title as string,
    content: (r.content as string) ?? '',
    tags: noteTags(r.category as string, r.tags as string[] | null),
    pinned: (r.pinned as boolean) || undefined,
    archived: (r.archived as boolean) || undefined,
    updatedAt: r.updated_at ? isoWIB(new Date(r.updated_at as string)) : '',
  }));
}

/** Tag yang pernah dipakai akun ini, per jenis. Hanya kolom tagnya yang diambil. */
export async function getUsedTags(userId: string): Promise<Record<TagKind, string[][]>> {
  const supabase = await createClient();
  const [tasks, projects, notes, bookmarks] = await Promise.all([
    supabase.from('tasks').select('tags').eq('user_id', userId).is('deleted_at', null),
    supabase.from('projects').select('technologies').eq('user_id', userId),
    supabase.from('notes').select('category, tags').eq('user_id', userId),
    supabase.from('bookmarks').select('tags').eq('user_id', userId),
  ]);
  return {
    tasks: rows(tasks).map((r) => (r.tags as string[] | null) ?? []),
    projects: rows(projects).map((r) => (r.technologies as string[] | null) ?? []),
    notes: rows(notes).map((r) => noteTags(r.category as string, r.tags as string[] | null) ?? []),
    bookmarks: rows(bookmarks).map((r) => (r.tags as string[] | null) ?? []),
  };
}

/** Habit + streak dihitung dari habit_logs (bukan kolom). */
export async function getHabits(userId: string): Promise<Habit[]> {
  const supabase = await createClient();
  const res = await supabase
    .from('habits')
    .select('id, name, frequency, habit_logs(logged_date)')
    .eq('user_id', userId)
    .order('created_at', { ascending: true });

  // 'hari ini' menurut wibNow() — baca dengan getter UTC, lihat lib/day.ts
  const today = wibNow();
  return rows(res).map((h) => {
    const logs = ((h.habit_logs as { logged_date: string }[] | null) ?? [])
      .map((l) => l.logged_date)
      .sort()
      .reverse();
    const { streak, longest } = streaks(logs, today);
    return {
      id: h.id as string,
      name: h.name as string,
      frequency: (h.frequency as string) ?? 'daily',
      streak,
      longestStreak: longest,
      completedToday: logs.includes(isoDay(today)),
      recentDays: logs.slice(0, 14),
    };
  });
}

export async function getBookmarks(userId: string): Promise<Bookmark[]> {
  const supabase = await createClient();
  const res = await supabase
    .from('bookmarks')
    .select('id, title, url, description, category, tags, favorite, created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  return rows(res).map((r) => ({
    id: r.id as string,
    title: r.title as string,
    url: r.url as string,
    description: (r.description as string | null) ?? undefined,
    category: r.category as string,
    tags: (r.tags as string[] | null) ?? undefined,
    favorite: (r.favorite as boolean) || undefined,
  }));
}

export type NavCounts = { tasks: number; projects: number; notes: number; bookmarks: number };

/**
 * Angka di menu samping: tugas aktif, proyek berjalan, catatan aktif, bookmark. Hanya hiasan: gagal = menu tanpa angka.
 * ponytail: tugas ditarik dua kolom saja karena status proyek diturunkan dari tugasnya. Pindah ke RPC hitung di
 * Postgres kalau satu akun punya ribuan tugas.
 */
export async function getNavCounts(userId: string): Promise<NavCounts | null> {
  try {
    const supabase = await createClient();
    const count = (table: 'notes' | 'bookmarks') => supabase.from(table).select('id', { count: 'exact', head: true }).eq('user_id', userId);
    const [taskRes, projectRes, notes, bookmarks] = await Promise.all([
      supabase.from('tasks').select('status, project_id, deleted_at').eq('user_id', userId),
      supabase.from('projects').select('id, on_hold, archived').eq('user_id', userId),
      count('notes').eq('archived', false),
      count('bookmarks'),
    ]);
    const tasks = rows(taskRes).map((t) => ({ status: t.status, projectId: t.project_id, deletedAt: t.deleted_at }) as Task);
    const projects = rows(projectRes).map((p) => ({ id: p.id, onHold: p.on_hold, archived: p.archived }) as Project);
    return {
      tasks: tasks.filter((t) => t.status === 'TODO' && !t.deletedAt).length,
      projects: projects.filter((p) => deriveProjectStatus(p, tasks) === 'IN_PROGRESS').length,
      notes: notes.count ?? 0,
      bookmarks: bookmarks.count ?? 0,
    };
  } catch {
    return null;
  }
}

/** d = jam WIB (lihat wibNow) — getter UTC, bukan lokal. */
function isoDay(d: Date): string {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
}

/** Streak berjalan (berakhir hari ini/kemarin) + rekor, dari daftar tanggal urut menurun. */
function streaks(daysDesc: string[], now: Date): { streak: number; longest: number } {
  if (daysDesc.length === 0) return { streak: 0, longest: 0 };
  const days = [...new Set(daysDesc)].sort().reverse();
  const set = new Set(days);
  const day = (offset: number) => {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - offset));
    return isoDay(d);
  };

  // streak berjalan
  let streak = 0;
  let start = 0;
  if (!set.has(day(0)) && set.has(day(1))) start = 1; // belum hari ini, tapi kemarin → lanjut
  for (let i = start; set.has(day(i)); i++) streak++;

  // rekor
  let longest = 1;
  let run = 1;
  for (let i = 1; i < days.length; i++) {
    const prev = new Date(days[i - 1] + 'T00:00:00');
    const cur = new Date(days[i] + 'T00:00:00');
    const diff = Math.round((prev.getTime() - cur.getTime()) / 86_400_000);
    run = diff === 1 ? run + 1 : 1;
    if (run > longest) longest = run;
  }

  return { streak, longest: Math.max(longest, streak) };
}
