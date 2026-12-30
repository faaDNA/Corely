import { z } from 'zod';
import { isHttpUrl } from '@/lib/push-endpoint';

const link = z
  .string()
  .trim()
  .refine((v) => !v || (URL.canParse(v) && isHttpUrl(v)), 'Alamat harus diawali http:// atau https://.')
  .optional();

export const projectSchema = z.object({
  name: z.string().trim().min(1, 'Nama wajib diisi.').max(120, 'Maksimal 120 karakter.'),
  description: z.string().max(500, 'Maksimal 500 karakter.').optional(),
  deadline: z.string().optional(),
  technologies: z.string().optional(),
  repoUrl: link,
  deployUrl: link,
});

export type ProjectFormValues = z.infer<typeof projectSchema>;

export const PROJECT_STATUS_LABELS = {
  IN_PROGRESS: 'Berjalan',
  COMPLETED: 'Selesai',
  ON_HOLD: 'Dijeda',
  ARCHIVED: 'Diarsipkan',
} as const;
