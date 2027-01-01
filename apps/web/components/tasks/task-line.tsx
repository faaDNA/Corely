'use client';

import type { ReactNode } from 'react';
import { AlignLeft, CalendarPlus, Check, Trash2 } from 'lucide-react';
import type { Project, Task, TaskPriority } from '@repo/types';
import { DateButton } from '@/components/date-picker';
import { Menu } from '@/components/menu';
import { PopButton } from '@/components/popover';
import { dayMonth, daysUntil, longDate, weekday } from '@/lib/date-label';
import { hashTags } from '@/lib/tags';
import { KIND_LABELS } from './kinds';
import type { DateValue } from './task-date';
import { PRIORITIES, priorityLabel } from './task-schema';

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

export function PriorityButton({ value, name, className = 'cepat prio', onPick }: { value: TaskPriority; name: string; className?: string; onPick: (p: TaskPriority) => void }) {
  return (
    <PopButton
      popup="menu"
      className={className}
      aria-label={`Prioritas ${priorityLabel(value)}, ganti: ${name}`}
      title="Ganti prioritas"
      content={(p) => (
        <Menu
          {...p}
          label="Prioritas"
          value={value}
          options={PRIORITIES.map((v) => ({ value: v, label: priorityLabel(v), icon: <PriorityBars priority={v} /> }))}
          onPick={(v) => onPick(v as TaskPriority)}
        />
      )}
    >
      <PriorityBars priority={value} />
      <span>{priorityLabel(value)}</span>
    </PopButton>
  );
}

/** Tombol tanggal di baris. Di bawah tanggal besarnya cukup jenis dan jamnya; `showDate` untuk daftar tanpa tanggal besar. */
export function DateChip({
  value,
  name,
  today,
  project,
  forProject,
  showDate,
  onSave,
}: {
  value: DateValue;
  name: string;
  today: string;
  project?: Pick<Project, 'name' | 'deadline'>;
  forProject?: boolean;
  showDate?: boolean;
  onSave: (v: DateValue) => void;
}) {
  const give = forProject ? 'Beri tenggat' : 'Beri tanggal';
  const late = (v: DateValue, editing: boolean) => (!editing && v.dueDate ? Math.max(0, -daysUntil(v.dueDate, today)) : 0);
  return (
    <DateButton
      value={value}
      name={name}
      today={today}
      project={project}
      forProject={forProject}
      onSave={onSave}
      label={(v) => (v.dueDate ? 'Ganti tanggal' : give)}
      className={(v, editing) => `cepat${!v.dueDate ? ' kosongan' : late(v, editing) ? ' late-text' : ''}`}
    >
      {(v, editing) => {
        if (!v.dueDate) {
          return (
            <>
              <CalendarPlus className="ic" aria-hidden />
              <span>{give}</span>
            </>
          );
        }
        if (late(v, editing)) return `Terlambat ${late(v, editing)} hari`;
        const kind = forProject ? 'project' : (v.dateMode ?? 'deadline');
        return (
          <>
            <i className={`sq ${kind}`} />
            {showDate || editing ? dayMonth(v.dueDate) : KIND_LABELS[kind]}
            {v.dueTime && ` ${v.dueTime}`}
          </>
        );
      }}
    </DateButton>
  );
}

/** Satu baris tugas: judul membuka rincian, prioritas dan tanggal diganti di tempat. */
export function TaskLine({
  task,
  today,
  project,
  showProject,
  showDate,
  showFinished,
  brief,
  state,
  aside,
  onToggle,
  onOpen,
  onPriority,
  onDate,
}: {
  task: Task;
  today: string;
  project?: Project;
  /** Kosongkan di halaman proyeknya sendiri. */
  showProject?: boolean;
  showDate?: boolean;
  /** Yang sudah selesai: tampilkan tanggal selesainya. */
  showFinished?: boolean;
  /** Kartu proyek: hanya judul dan tanggalnya. */
  brief?: boolean;
  /** Kelas keadaan: `dibuka`, `baru`, `pergi`. */
  state?: string;
  /** Tombol di antara judul dan pilihannya: hapus, atau "Hari ini". */
  aside?: ReactNode;
  onToggle: () => void;
  onOpen: () => void;
  onPriority: (p: TaskPriority) => void;
  onDate: (v: DateValue) => void;
}) {
  const done = task.status === 'COMPLETED';
  const inProject = showProject && project;
  if (brief) {
    return (
      <li className={`row${done ? ' done' : ''}${state ? ` ${state}` : ''}`}>
        <CheckButton label={task.title} on={done} onToggle={onToggle} />
        <button type="button" className="title" data-buka={task.id} onClick={onOpen}>
          <span className="judul dua">{task.title}</span>
        </button>
        {!done && task.dueDate && <DateChip value={task} name={task.title} today={today} project={project} showDate onSave={onDate} />}
      </li>
    );
  }
  return (
    <li className={`row langsung${done ? ' done' : ''}${state ? ` ${state}` : ''}`}>
      <CheckButton label={task.title} on={done} onToggle={onToggle} />
      <button type="button" className="title" data-buka={task.id} onClick={onOpen}>
        <span className="judul">{task.title}</span>
        {task.description && (
          <span className="ada-isi" title="Ada deskripsi">
            <AlignLeft className="ic" aria-hidden />
            <span className="sr">Ada deskripsi</span>
          </span>
        )}
        {(inProject || !!task.tags?.length) && (
          <small className="info">
            {inProject && <span>{project.name}</span>}
            {!!task.tags?.length && <span>{hashTags(task.tags)}</span>}
          </small>
        )}
      </button>
      {aside}
      <span className="atur-cepat">
        {done ? (
          <span className="kind">{showFinished && task.completedAt ? dayMonth(task.completedAt) : 'Selesai'}</span>
        ) : (
          <>
            <PriorityButton value={task.priority} name={task.title} onPick={onPriority} />
            <DateChip value={task} name={task.title} today={today} project={project} showDate={showDate} onSave={onDate} />
          </>
        )}
      </span>
    </li>
  );
}

export function DeleteButton({ name, onDelete }: { name: string; onDelete: () => void }) {
  return (
    <button type="button" className="icon-btn buang" onClick={onDelete} aria-label={`Hapus ${name}`} title="Hapus">
      <Trash2 className="ic" aria-hidden />
    </button>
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
