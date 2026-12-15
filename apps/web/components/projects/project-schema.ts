import { z } from 'zod';
import { isHttpUrl } from '@/lib/push-endpoint';

export const projectSchema = z.object({
  name: z.string().trim().min(1, 'Nama wajib diisi').max(120, 'Maksimal 120 karakter'),
  description: z.string().max(500, 'Maksimal 500 karakter').optional(),
  deadline: z.string().optional(),
  technologies: z.string().optional(),
  repoUrl: z.string().url('URL tidak valid').refine(isHttpUrl, 'URL harus diawali http:// atau https://').optional().or(z.literal('')),
  deployUrl: z.string().url('URL tidak valid').refine(isHttpUrl, 'URL harus diawali http:// atau https://').optional().or(z.literal('')),
});

export type ProjectFormValues = z.infer<typeof projectSchema>;

export const PROJECT_STATUS_LABELS = {
  IN_PROGRESS: 'Berjalan',
  COMPLETED: 'Selesai',
  ON_HOLD: 'Dijeda',
  ARCHIVED: 'Diarsipkan',
} as const;

export const PROJECT_STATUS_BADGE: Record<string, string> = {
  IN_PROGRESS: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20',
  COMPLETED: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
  ON_HOLD: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
  ARCHIVED: 'bg-slate-200 text-slate-600 dark:bg-slate-700/30 dark:text-slate-500 border-slate-300 dark:border-slate-700/40',
};