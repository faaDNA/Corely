import type { ProjectStatus } from '@repo/types';

export const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  IN_PROGRESS: 'Berjalan',
  COMPLETED: 'Selesai',
  ON_HOLD: 'Dijeda',
  ARCHIVED: 'Diarsipkan',
};
