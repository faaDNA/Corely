'use client';

import type { ReactNode } from 'react';
import { Check, Pencil, Trash2 } from 'lucide-react';
import type { Task, TaskPriority } from '@repo/types';
import { daysUntil, shortDate, weekday, longDate } from '@/lib/date-label';
import { KIND_LABELS } from './kinds';
import { priorityLabel } from './task-schema';

/** Lingkaran centang. Dipakai tugas dan kebiasaan. */
export function CheckButton({ label, on, onToggle }: { label: string; on: boolean; onToggle: () => void }) {
  return (
    <button type="button" className="check" aria-pressed={on} aria-label={`Tandai selesai: ${label}`} onClick={onToggle}>
      <Check className="ic" aria-hidden />
    </button>
  );
}

const BARS: Record<TaskPriority, string> = { LOW: 'rendah', MEDIUM: 'sedang', HIGH: 'tinggi' };

/** Tanda prioritas: satu, dua, atau tiga batang. */
export function PriorityBars({ priority }: { priority: TaskPriority }) {
  return (
    <span className={`tk ${BARS[priority] ?? 'sedang'}`} aria-hidden>
      <i />
      <i />
      <i />
    </span>
  );
}

/** Keterangan di ujung kanan baris: terlambat, jenis tanggal dan jamnya, atau tanpa tanggal. */
export function TaskKind({ task, today }: { task: Task; today: string }) {
  if (!task.dueDate) return <span className="kind tgl">Tanpa tanggal</span>;
  const late = -daysUntil(task.dueDate, today);
  if (late > 0) return <span className="kind late-text">Terlambat {late} hari</span>;
  const kind = task.dateMode ?? 'deadline';
  return (
    <span className="kind">
      <i className={`sq ${kind}`} />
      {KIND_LABELS[kind]}
      {task.dueTime && ` ${task.dueTime}`}
    </span>
  );
}

/** Satu baris tugas. Dengan `onEdit`/`onDelete` tombolnya muncul saat baris disentuh. */
export function TaskLine({
  task,
  today,
  project,
  aside,
  onToggle,
  onEdit,
  onDelete,
}: {
  task: Task;
  today: string;
  /** Nama proyek; kosongkan di halaman proyeknya sendiri. */
  project?: string;
  /** Pengganti keterangan kanan, mis. tanggal di kartu proyek. */
  aside?: ReactNode;
  onToggle: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
}) {
  const done = task.status === 'COMPLETED';
  return (
    <li className={`row${onEdit ? ' aksi' : ''}${done ? ' done' : ''}`}>
      <CheckButton label={task.title} on={done} onToggle={onToggle} />
      <span className="title">
        {task.title}
        {onEdit && task.description && <small>{task.description}</small>}
        <small className="info">
          {task.dueDate && <span className="tgl">{shortDate(task.dueDate)}</span>}
          <span className="prio">
            <PriorityBars priority={task.priority} />
            <span className="sr">Prioritas </span>
            {priorityLabel(task.priority)}
          </span>
          {project && <span>{project}</span>}
          {!!task.tags?.length && <span>{task.tags.map((t) => `#${t}`).join(' ')}</span>}
        </small>
      </span>
      {onEdit && (
        <span className="acts">
          <button type="button" className="icon-btn" onClick={onEdit} aria-label={`Ubah ${task.title}`}>
            <Pencil className="ic" aria-hidden />
          </button>
          <button type="button" className="icon-btn" onClick={onDelete} aria-label={`Hapus ${task.title}`}>
            <Trash2 className="ic" aria-hidden />
          </button>
        </span>
      )}
      {aside ?? (done ? !onEdit && <span className="kind">Selesai</span> : <TaskKind task={task} today={today} />)}
    </li>
  );
}

/** Tanggal besar di kiri, isinya di kanan: tanda pengenal Corely. */
export function DayGroup({ iso, today, plain, children }: { iso: string; today: string; plain?: boolean; children: ReactNode }) {
  const tone = plain ? '' : iso === today ? ' today' : iso < today ? ' late' : '';
  return (
    <section className={`day${tone}`} aria-label={longDate(iso)}>
      <div className="date">
        <b>{Number(iso.slice(8))}</b>
        <span>{weekday(iso)}</span>
      </div>
      <ul className="rows">{children}</ul>
    </section>
  );
}
