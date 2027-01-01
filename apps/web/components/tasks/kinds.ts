/** Jenis tanggal di seluruh aplikasi. Warnanya: tenggat kuning, jadwal biru, batas proyek ungu (papan.css `.sq`). */
export const KIND_LABELS = { deadline: 'Tenggat', schedule: 'Jadwal', project: 'Batas proyek' } as const;
export type AgendaKind = keyof typeof KIND_LABELS;
