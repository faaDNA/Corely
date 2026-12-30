'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ChevronRight, Plus } from 'lucide-react';
import type { Project, Task } from '@repo/types';
import { PageHead } from '@/components/page-head';
import { ProjectFormModal } from '@/components/projects/project-form-modal';
import { ProgressCells, ProjectLinks, timeLeft } from '@/components/projects/project-parts';
import { PROJECT_STATUS_LABELS } from '@/components/projects/project-schema';
import { TaskFormModal, taskFromForm } from '@/components/tasks/task-form-modal';
import { DayGroup, TaskLine } from '@/components/tasks/task-line';
import { useTasks } from '@/components/tasks/use-tasks';
import { toast } from '@/components/toast';
import { attempt } from '@/lib/attempt';
import { monthYear, shortDate } from '@/lib/date-label';
import { deriveProjectStatus } from '@/lib/project-status';
import { byDue, groupBy } from '@/lib/task-sort';
import { saveProject } from '../actions';

export default function ProjectDetailClient({
  project,
  projects,
  tasks: initialTasks,
  today,
}: {
  project: Project;
  projects: Project[];
  tasks: Task[];
  today: string;
}) {
  const { tasks: all, toggle, save, remove } = useTasks(initialTasks);
  const [modal, setModal] = useState<{ open: boolean; initial?: Task | null }>({ open: false });
  const [editing, setEditing] = useState(false);

  // Tugas yang baru dipindah ke proyek lain langsung hilang dari sini.
  const tasks = all.filter((t) => t.projectId === project.id);
  const open = tasks.filter((t) => t.status === 'TODO').sort(byDue);
  const done = tasks.filter((t) => t.status === 'COMPLETED').sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? ''));
  const status = deriveProjectStatus(project, tasks);

  const byDay = new Map(groupBy(open.filter((t) => t.dueDate), (t) => t.dueDate!));
  const undated = open.filter((t) => !t.dueDate);
  const days = [...new Set([...byDay.keys(), ...(project.deadline && tasks.length ? [project.deadline] : [])])].sort();

  const line = (t: Task) => (
    <TaskLine
      key={t.id}
      task={t}
      today={today}
      aside={t.status === 'COMPLETED' && t.completedAt ? <span className="kind">{shortDate(t.completedAt)}</span> : undefined}
      onToggle={() => toggle(t)}
      onEdit={() => setModal({ open: true, initial: t })}
      onDelete={() => remove(t)}
    />
  );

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
          <>
            <button type="button" className="btn polos" onClick={() => setEditing(true)}>
              Ubah proyek
            </button>
            <button type="button" className="btn primary" onClick={() => setModal({ open: true })}>
              <Plus className="ic" aria-hidden />
              Tugas baru
            </button>
          </>
        }
      />
      <main className="wrap page">
        <section className="blok ungu ringkas" aria-label="Ringkasan proyek">
          <div>
            <p>
              <b className="angka">{tasks.length ? `${done.length} dari ${tasks.length} selesai` : 'Belum ada tugas'}</b>
            </p>
            <ProgressCells done={done.length} total={tasks.length} />
          </div>
          <div>
            <b className="angka kecil">{timeLeft(project, today)}</b>
            {project.deadline && <p className="small muted">Tenggat {shortDate(project.deadline)}</p>}
          </div>
          <dl>
            <dt>Status</dt>
            <dd>{PROJECT_STATUS_LABELS[status]}</dd>
            {!!project.technologies?.length && (
              <>
                <dt>Teknologi</dt>
                <dd>{project.technologies.join(', ')}</dd>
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
          {tasks.length === 0 && (
            <div className="lembar kosong">
              <b>Belum ada tugas</b>
              Tambahkan tugas supaya kemajuan proyek mulai terhitung.
              <div className="saran">
                <button type="button" className="btn polos" onClick={() => setModal({ open: true })}>
                  Tambah tugas
                </button>
              </div>
            </div>
          )}
          {groupBy(days, monthYear).map(([month, list]) => (
            <section key={month} className="lembar">
              <h2 className="kepala">{month}</h2>
              {list.map((iso) => (
                <DayGroup key={iso} iso={iso} today={today}>
                  {byDay.get(iso)?.map(line)}
                  {iso === project.deadline && (
                    <li className="row">
                      <span />
                      <span className="title">Batas proyek</span>
                      <span className={iso < today ? 'kind late-text' : 'kind'}>
                        {iso >= today && <i className="sq project" />}
                        {timeLeft(project, today)}
                      </span>
                    </li>
                  )}
                </DayGroup>
              ))}
            </section>
          ))}
          {undated.length > 0 && (
            <section className="blok pucat">
              <h2 className="kepala">Tanpa tanggal</h2>
              <ul className="rows">{undated.map(line)}</ul>
            </section>
          )}
        </div>
        {done.length > 0 && (
          <details className="blok hijau selesai">
            <summary>
              <ChevronRight className="ic" aria-hidden />
              Selesai ({done.length})
            </summary>
            <ul className="rows">{done.map(line)}</ul>
          </details>
        )}
      </main>

      <TaskFormModal
        open={modal.open}
        initial={modal.initial}
        defaultProjectId={project.id}
        projects={projects}
        onClose={() => setModal({ open: false })}
        onSubmit={async (values) => {
          const task = taskFromForm(values, modal.initial);
          const failed = await save(task);
          if (failed) return failed;
          setModal({ open: false });
          const target = projects.find((p) => p.id === task.projectId)?.name;
          if (task.projectId === project.id) toast(modal.initial ? 'Tugas diperbarui.' : 'Tugas ditambahkan.');
          else toast(target ? `Tugas dipindah ke ${target}.` : 'Tugas dikeluarkan dari proyek ini.');
        }}
      />
      <ProjectFormModal
        open={editing}
        initial={project}
        onClose={() => setEditing(false)}
        onSubmit={async (p) => {
          const res = await attempt(saveProject(p));
          if (!res.ok) return res.error ?? 'Gagal menyimpan proyek.';
          setEditing(false);
          toast('Proyek diperbarui.');
        }}
      />
    </>
  );
}
