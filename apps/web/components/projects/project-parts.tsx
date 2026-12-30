import type { CSSProperties } from 'react';
import type { Project, Task } from '@repo/types';
import { dayMonth, daysUntil, shortDate } from '@/lib/date-label';

/** Satu petak satu tugas, 16 per baris. Di atas 64 tugas petaknya terlalu kecil, jadi satu batang utuh. */
export function ProgressCells({ done, total }: { done: number; total: number }) {
  if (!total) return null;
  const whole = total > 64;
  return (
    <div
      className={whole ? 'petak utuh' : 'petak'}
      style={{ '--r': whole ? 1 : Math.ceil(total / 16) } as CSSProperties}
      role="img"
      aria-label={`${done} dari ${total} tugas selesai`}
    >
      {whole ? (
        <i style={{ '--v': done / total } as CSSProperties} />
      ) : (
        Array.from({ length: total }, (_, i) => <i key={i} className={i < done ? 'on' : undefined} />)
      )}
    </div>
  );
}

/** "12 hari lagi", "Hari ini", "Lewat 3 hari", "Tanpa tenggat". */
export function timeLeft(p: Project, today: string): string {
  if (!p.deadline) return 'Tanpa tenggat';
  const n = daysUntil(p.deadline, today);
  return n < 0 ? `Lewat ${-n} hari` : n ? `${n} hari lagi` : 'Hari ini';
}

export function TimeLeft({ project, today }: { project: Project; today: string }) {
  return (
    <p className="sisa">
      <b>{timeLeft(project, today)}</b>
      {project.deadline && <span className="small muted">{shortDate(project.deadline)}</span>}
    </p>
  );
}

/** Keterangan kanan untuk tugas di kartu proyek: kotak warna dan tanggal pendek. */
export function CardDate({ task }: { task: Task }) {
  return (
    <span className="kind">
      <i className={`sq ${task.dateMode ?? 'deadline'}`} />
      {dayMonth(task.dueDate!)}
    </span>
  );
}

const external = { target: '_blank', rel: 'noreferrer', className: 'link' };

export function ProjectLinks({ project: p }: { project: Project }) {
  return (
    <>
      {p.repoUrl && (
        <a href={p.repoUrl} {...external}>
          Repositori
        </a>
      )}
      {p.deployUrl && (
        <a href={p.deployUrl} {...external}>
          Situs
        </a>
      )}
    </>
  );
}
