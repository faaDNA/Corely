'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronRight, CirclePause, CirclePlay } from 'lucide-react';
import type { Project, Task } from '@repo/types';
import { useOnePanel } from '@/components/detail-panel';
import { PageHead } from '@/components/page-head';
import { DeadlineLine, ProgressCells, ProjectLinks, timeLeft } from '@/components/projects/project-parts';
import { PROJECT_STATUS_LABELS } from '@/components/projects/project-schema';
import { useProjects } from '@/components/projects/use-projects';
import { DayGroup } from '@/components/tasks/task-line';
import { useTaskBoard } from '@/components/tasks/use-task-board';
import { toast } from '@/components/toast';
import { monthYear, shortDate } from '@/lib/date-label';
import { deriveProjectStatus, projectCount } from '@/lib/project-status';
import { hashTags } from '@/lib/tags';
import { byDue, byNewest, groupBy } from '@/lib/task-sort';

export default function ProjectDetailClient({
  project: initial,
  projects: all,
  tasks: initialTasks,
  today,
  write,
}: {
  project: Project;
  projects: Project[];
  tasks: Task[];
  today: string;
  /** Kotak tugasnya langsung terbuka. 'new' = proyeknya baru saja dibuat. */
  write?: 'new' | 'first';
}) {
  const router = useRouter();
  const { projects, panel, openId, open, toggleFlag } = useProjects(all, today, {
    top: (p) => (
      <button type="button" className="btn polos" onClick={() => toggleFlag(p.id, 'onHold')}>
        {p.onHold ? <CirclePlay className="ic" aria-hidden /> : <CirclePause className="ic" aria-hidden />}
        {p.onHold ? 'Lanjutkan proyek' : 'Jeda proyek'}
      </button>
    ),
    // Pindah dulu, supaya halamannya tidak sempat berubah jadi "tidak ditemukan".
    beforeDelete: () => router.push('/projects'),
  });
  const project = projects.find((p) => p.id === initial.id) ?? initial;
  const board = useTaskBoard(initialTasks, projects, today);
  useOnePanel({ openId, open }, board);
  const line = (t: Task) => board.row(t, { showFinished: true, aside: 'delete' });

  useEffect(() => {
    if (!write) return;
    // Dibersihkan dari alamat: muat ulang atau kembali tidak mengulang sapaannya.
    window.history.replaceState(null, '', `/projects/${initial.id}`);
    if (write === 'new') toast('Proyek dibuat.', 'success', { action: { label: 'Atur', onClick: () => open(initial.id) } });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Tugas yang baru dipindah ke proyek lain langsung hilang dari sini.
  const own = board.tasks.filter((t) => t.projectId === project.id);
  const active = own.filter(board.isActive).sort(byDue);
  const finished = own.filter((t) => !board.isActive(t)).sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? ''));
  const { done, total } = projectCount(project.id, board.counted);
  const status = deriveProjectStatus(project, board.counted);

  const byDay = new Map(groupBy(active.filter((t) => t.dueDate), (t) => t.dueDate!));
  const undated = active.filter((t) => !t.dueDate).sort(byNewest);
  const days = [...new Set([...byDay.keys(), ...(project.deadline ? [project.deadline] : [])])].sort();

  return (
    <>
      <PageHead
        title={project.name}
        sub={project.description}
        crumb={
          <Link className="link crumb" href="/projects">
            Semua proyek
          </Link>
        }
        tools={
          <button type="button" className="btn polos" data-buka={project.id} onClick={() => open(project.id)}>
            Ubah proyek
          </button>
        }
      />
      <main className="wrap page">
        <section className="blok ungu ringkas" aria-label="Ringkasan proyek">
          <div>
            <p>
              <b className="angka">{total ? `${done} dari ${total} selesai` : 'Belum ada tugas'}</b>
            </p>
            <ProgressCells done={done} total={total} />
          </div>
          <div>
            <b className="angka kecil">{timeLeft(project, today)}</b>
            {project.deadline && <p className="small muted">Tenggat {shortDate(project.deadline)}</p>}
          </div>
          <dl>
            <dt>Status</dt>
            <dd>{PROJECT_STATUS_LABELS[status]}</dd>
            {!!project.tags?.length && (
              <>
                <dt>Tag</dt>
                <dd>{hashTags(project.tags)}</dd>
              </>
            )}
            {(project.repoUrl || project.deployUrl) && (
              <>
                <dt>Tautan</dt>
                <dd className="tautan">
                  <ProjectLinks project={project} />
                </dd>
              </>
            )}
          </dl>
        </section>

        <div className="tumpuk">
          {board.adder({ project, startOpen: !!write })}
          {groupBy(days, monthYear).map(([month, list]) => (
            <section key={month} className="lembar">
              <h2 className="kepala">{month}</h2>
              {list.map((iso) => (
                <DayGroup key={iso} iso={iso} today={today}>
                  {byDay.get(iso)?.map(line)}
                  {iso === project.deadline && <DeadlineLine project={project} today={today} />}
                </DayGroup>
              ))}
            </section>
          ))}
          {undated.length > 0 && (
            <section className="blok pucat">
              <h2 className="kepala">
                Tanpa tanggal<span className="small muted num">{undated.length}</span>
              </h2>
              <ul className="rows">{undated.map(line)}</ul>
            </section>
          )}
          {!total && !project.deadline && (
            <div className="lembar kosong">
              <b>Proyeknya sudah jadi</b>
              Tulis tugas pertamanya di atas. Tenggat dan yang lain bisa diatur kapan saja lewat Ubah proyek.
            </div>
          )}
        </div>
        {finished.length > 0 && (
          <details className="blok hijau selesai">
            <summary>
              <ChevronRight className="ic" aria-hidden />
              Selesai ({finished.length})
            </summary>
            <ul className="rows">{finished.map(line)}</ul>
          </details>
        )}
      </main>
      {panel}
      {board.panel}
    </>
  );
}
