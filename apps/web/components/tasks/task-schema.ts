import type { TaskPriority } from '@repo/types';

export const PRIORITY_LABELS: Record<TaskPriority, string> = { HIGH: 'Tinggi', MEDIUM: 'Sedang', LOW: 'Rendah' };
export const PRIORITIES = Object.keys(PRIORITY_LABELS) as TaskPriority[];

// Nilai enum tak dikenal → tampil apa adanya.
export const priorityLabel = (p: string) => PRIORITY_LABELS[p as TaskPriority] ?? p;
