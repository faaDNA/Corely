import type { CSSProperties } from 'react';
import Link from 'next/link';
import type { Project } from '@repo/types';
import { daysUntil, shortDate } from '@/lib/date-label';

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

/** Batas proyek di daftar bertanggal. Dengan `href`: nama proyeknya, bisa dibuka. */
export function DeadlineLine({ project, today, href }: { project: Project; today: string; href?: string }) {
  const late = project.deadline! < today;
  return (
    <li className="row">
      <span />
      {href ? (
        <Link className="title" href={href}>
          {project.name}
        </Link>
      ) : (
        <span className="title">Batas proyek</span>
      )}
      <span className={late ? 'kind late-text' : 'kind'}>
        {!late && <i className="sq project" />}
        {href && !late ? 'Batas proyek' : timeLeft(project, today)}
      </span>
    </li>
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
