import { z } from 'zod';

export const taskSchema = z
  .object({
    title: z.string().trim().min(1, 'Judul wajib diisi.').max(120, 'Maksimal 120 karakter.'),
    description: z.string().max(500, 'Maksimal 500 karakter.').optional(),
    // status tidak diisi dari form — tugas baru selalu TODO, ubah via centang di list
    status: z.enum(['TODO', 'COMPLETED']).optional().default('TODO'),
    priority: z.enum(['LOW', 'MEDIUM', 'HIGH']),
    // 'none' hanya untuk form — server simpan dateMode apa adanya (kolom DB default 'deadline')
    dateMode: z.enum(['none', 'deadline', 'schedule']),
    dueDate: z.string().optional(),
    dueTime: z.string().optional(),
    // diisi form saat simpan (bukan input user): tanggal ikut deadline proyek
    dueInherited: z.boolean().optional(),
    projectId: z.string().optional(),
    tags: z.string().optional(),
  })
  // tanggal opsional secara total, tapi kalau mode tenggat/jadwal dipilih, tanggalnya wajib diisi
  .superRefine((v, ctx) => {
    if (v.dateMode !== 'none' && !v.dueDate) {
      ctx.addIssue({ code: 'custom', path: ['dueDate'], message: 'Isi tanggal, atau pilih Tanpa tanggal.' });
    }
  });

export type TaskFormValues = z.infer<typeof taskSchema>;

/** Dipanggil saat simpan: tugas proyek tanpa tanggal → ikut deadline proyek. null = tak perlu diisi. */
export function withProjectDeadline(v: Pick<TaskFormValues, 'dateMode' | 'dueDate'>, deadline?: string) {
  if (!deadline || (v.dateMode !== 'none' && v.dueDate)) return null;
  return { dateMode: v.dateMode === 'none' ? ('deadline' as const) : v.dateMode, dueDate: deadline };
}

/**
 * Tanggal yang diisi user: tak boleh sebelum hari ini (kecuali tak diubah dari nilai lama, mis. tugas lama
 * yang sudah lewat) dan tak boleh melewati deadline proyek. Semua 'YYYY-MM-DD' → banding string aman.
 */
export function dueDateIssue(
  due: string | undefined,
  o: { today: string; initialDue?: string; projectDeadline?: string },
): 'past' | 'afterDeadline' | null {
  if (!due) return null;
  if (due !== o.initialDue && due < o.today) return 'past';
  if (o.projectDeadline && due > o.projectDeadline) return 'afterDeadline';
  return null;
}

export const STATUS_LABELS = {
  TODO: 'Belum',
  COMPLETED: 'Selesai',
} as const;

export const PRIORITY_LABELS = {
  LOW: 'Rendah',
  MEDIUM: 'Sedang',
  HIGH: 'Tinggi',
} as const;

// Nilai enum tak dikenal → tampil apa adanya.
export const priorityLabel = (p: string) => PRIORITY_LABELS[p as keyof typeof PRIORITY_LABELS] ?? p;
export const statusLabel = (s: string) => STATUS_LABELS[s as keyof typeof STATUS_LABELS] ?? s;