'use client';

import type { ReactNode } from 'react';
import { CalendarPlus } from 'lucide-react';
import type { Project } from '@repo/types';
import { DateButton } from '@/components/date-picker';
import { DetailInput, DetailNotes, DetailPanel, DetailRow, DetailTitle, useAutosave } from '@/components/detail-panel';
import { TagField } from '@/components/tag-field';
import { daysUntil, shortDate } from '@/lib/date-label';
import { toLink } from '@/lib/link';

/** Kosong boleh, selain itu harus berupa tautan. */
const optionalLink = (typed: string) => (typed.trim() ? toLink(typed) : '');

/** Rincian proyek. Semua isinya tersimpan sendiri. */
export function ProjectDetail({
  project,
  today,
  top,
  onSave,
  onDelete,
  onClose,
}: {
  project: Project;
  today: string;
  /** Aksi utama di kiri atas. */
  top: ReactNode;
  onSave: (project: Project) => Promise<string | undefined>;
  onDelete: () => void;
  onClose: () => void;
}) {
  const { status, change, flush } = useAutosave(project, onSave);
  return (
    <DetailPanel id={project.id} name="proyek" top={top} status={status} onRetry={flush} onDelete={onDelete} onClose={onClose}>
      <DetailTitle label="Nama" value={project.name} onChange={(name) => change({ name })} />
      <dl>
        <DetailRow label="Tenggat" note={project.deadline ? 'Tugas yang ikut tenggat proyek otomatis menyesuaikan.' : undefined}>
          <DateButton
            forProject
            value={{ dueDate: project.deadline }}
            name={project.name}
            today={today}
            onSave={(v) => change({ deadline: v.dueDate }, true)}
            label={(v) => (v.dueDate ? 'Ganti tenggat' : 'Beri tenggat')}
            className={() => 'nilai'}
          >
            {(v, editing) =>
              v.dueDate ? (
                <>
                  <i className="sq project" />
                  {shortDate(v.dueDate)}
                  {!editing && v.dueDate < today && <span className="late-text">Lewat {-daysUntil(v.dueDate, today)} hari</span>}
                </>
              ) : (
                <>
                  <CalendarPlus className="ic" aria-hidden />
                  Beri tenggat
                </>
              )
            }
          </DateButton>
        </DetailRow>
        <DetailRow label="Tag" htmlFor={`tag-${project.id}`}>
          <TagField id={`tag-${project.id}`} kind="projects" tags={project.tags ?? []} onChange={(tags) => change({ tags }, true)} />
        </DetailRow>
        <DetailInput id="r-repo" label="Repositori" placeholder="Tempel tautan" inputMode="url" value={project.repoUrl ?? ''} check={optionalLink} onChange={(v) => change({ repoUrl: v || undefined })} />
        <DetailInput id="r-situs" label="Situs" placeholder="Tempel tautan" inputMode="url" value={project.deployUrl ?? ''} check={optionalLink} onChange={(v) => change({ deployUrl: v || undefined })} />
      </dl>
      <DetailNotes value={project.description ?? ''} max={500} placeholder="Proyek ini tentang apa" onChange={(v) => change({ description: v || undefined })} />
    </DetailPanel>
  );
}
