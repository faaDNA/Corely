/** Profil user — 1:1 dengan auth.users (tabel public.profiles). */
export interface Profile {
  name: string;
  nickname: string;
  email: string;
}

export type TaskStatus = 'TODO' | 'COMPLETED';
export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH';
/** deadline = tenggat (tanpa jam) · schedule = jadwal hari-H (tanggal + jam) */
export type TaskDateMode = 'deadline' | 'schedule';

export interface Task {
  id: string;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate?: string;
  /** hanya untuk mode schedule */
  dueTime?: string;
  dateMode?: TaskDateMode;
  /** true = tanggal ikut deadline proyek (ikut berubah otomatis). false/kosong = diset user sendiri. */
  dueInherited?: boolean;
  projectId?: string;
  tags?: string[];
  completedAt?: string;
  /** tanggal buat (YYYY-MM-DD) — untuk deret analitik. */
  createdAt?: string;
  /** timestamp buat penuh (ISO) — untuk urutan "Terbaru". */
  createdAtTs?: string;
  /** terisi = masuk Tong Sampah (soft delete). Hilang permanen setelah keluar window retensi bulanan. */
  deletedAt?: string;
}

export type ProjectStatus = 'IN_PROGRESS' | 'COMPLETED' | 'ON_HOLD' | 'ARCHIVED';

export interface Project {
  id: string;
  name: string;
  description?: string;
  /** override manual — status lain diturunkan dari progress */
  onHold?: boolean;
  archived?: boolean;
  deadline?: string;
  technologies?: string[];
  repoUrl?: string;
  deployUrl?: string;
}

export interface Note {
  id: string;
  title: string;
  content: string;
  category: string;
  tags?: string[];
  pinned?: boolean;
  archived?: boolean;
  updatedAt: string;
}

export interface Bookmark {
  id: string;
  title: string;
  url: string;
  description?: string;
  category: string;
  tags?: string[];
  favorite?: boolean;
}

export interface Habit {
  id: string;
  name: string;
  frequency: string;
  streak: number;
  longestStreak: number;
  completedToday?: boolean;
  /** 14 tanggal terakhir yang tercatat (YYYY-MM-DD) — untuk heatmap. */
  recentDays?: string[];
}

export interface EventItem {
  id: string;
  title: string;
  startDate: string;
  endDate?: string;
  type: 'task' | 'schedule' | 'project';
}
