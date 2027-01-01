'use client';

import { CalendarPlus, Check } from 'lucide-react';
import type { Project, Task } from '@repo/types';
import { DateButton } from '@/components/date-picker';
import { DetailNotes, DetailPanel, DetailRow, DetailTitle, useAutosave } from '@/components/detail-panel';
import { Menu } from '@/components/menu';
import { PopButton } from '@/components/popover';
import { TagField } from '@/components/tag-field';
import { dayMonth, daysUntil, shortDate } from '@/lib/date-label';
import { KIND_LABELS } from './kinds';
import { dateAfterMove, type DateValue } from './task-date';
import { PriorityButton } from './task-line';

/** Rincian tugas. Semua isinya tersimpan sendiri. */
export function TaskDetail({
  task,
  projects,
  today,
  onSave,
  onDate,
  onToggle,
  onDelete,
  onClose,
}: {
  task: Task;
  projects: Project[];
  today: string;
  onSave: (task: Task) => Promise<string | undefined>;
  onDate: (v: DateValue) => void;
  onToggle: () => void;
  onDelete: () => void;
  onClose: () => void;
}) {
  const { status, change, flush } = useAutosave(task, onSave);
  const project = projects.find((p) => p.id === task.projectId);
  const done = task.status === 'COMPLETED';
  const late = task.dueDate && !done ? -daysUntil(task.dueDate, today) : 0;

  return (
    <DetailPanel
      id={task.id}
      name="tugas"
      status={status}
      onRetry={flush}
      onClose={onClose}
      onDelete={() => {
        void flush();
        onDelete();
      }}
      foot={task.createdAt && `Ditulis ${shortDate(task.createdAt)}`}
      top={
        <button type="button" className={done ? 'btn polos sudah' : 'btn polos'} aria-pressed={done} onClick={onToggle}>
          <Check className="ic" aria-hidden />
          {done ? 'Selesai' : 'Tandai selesai'}
        </button>
      }
    >
      <DetailTitle label="Judul" value={task.title} onChange={(title) => change({ title })} />
      <dl>
        <DetailRow label="Tanggal" note={task.dueInherited ? 'Ikut tenggat proyek.' : undefined}>
          <DateButton
            value={task}
            name={task.title}
            today={today}
            project={project}
            onSave={onDate}
            label={(v) => (v.dueDate ? 'Ganti tanggal' : 'Beri tanggal')}
            className={() => 'nilai'}
          >
            {(v, editing) =>
              v.dueDate ? (
                <>
                  <i className={`sq ${v.dateMode ?? 'deadline'}`} />
                  {KIND_LABELS[v.dateMode ?? 'deadline']} {shortDate(v.dueDate)}
                  {v.dueTime && `, ${v.dueTime}`}
                  {!editing && late > 0 && <span className="late-text">Terlambat {late} hari</span>}
                </>
              ) : (
                <>
                  <CalendarPlus className="ic" aria-hidden />
                  Beri tanggal
                </>
              )
            }
          </DateButton>
        </DetailRow>
        <DetailRow label="Prioritas">
          <PriorityButton className="nilai" value={task.priority} name={task.title} onPick={(priority) => change({ priority }, true)} />
        </DetailRow>
        <DetailRow label="Proyek">
          <PopButton
            popup="menu"
            className="nilai"
            aria-label={`Proyek ${project?.name ?? 'tidak ada'}, ganti`}
            content={(p) => (
              <Menu
                {...p}
                label="Proyek"
                value={task.projectId ?? ''}
                options={[
                  { value: '', label: 'Tanpa proyek', icon: <i className="sq nihil" /> },
                  ...projects.map((x) => ({
                    value: x.id,
                    label: x.name,
                    icon: <i className="sq project" />,
                    hint: x.archived ? 'Diarsipkan' : x.onHold ? 'Dijeda' : x.deadline ? dayMonth(x.deadline) : 'Tanpa tenggat',
                  })),
                ]}
                onPick={(id) => change({ projectId: id || undefined, ...dateAfterMove(task, projects.find((x) => x.id === id)?.deadline) }, true)}
              />
            )}
          >
            <i className={`sq ${project ? 'project' : 'nihil'}`} />
            {project?.name ?? 'Tanpa proyek'}
          </PopButton>
        </DetailRow>
        <DetailRow label="Tag" htmlFor={`tag-${task.id}`}>
          <TagField id={`tag-${task.id}`} kind="tasks" tags={task.tags ?? []} onChange={(tags) => change({ tags }, true)} />
        </DetailRow>
      </dl>
      <DetailNotes value={task.description ?? ''} max={500} placeholder="Langkah-langkah, tautan, atau catatan kecil" onChange={(v) => change({ description: v || undefined })} />
    </DetailPanel>
  );
}
