'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Archive, ArchiveRestore, CirclePause, CirclePlay, Pencil, Plus, Trash2 } from 'lucide-react';
import type { Project, ProjectStatus, Task } from '@repo/types';
import { ConfirmDelete } from '@/components/confirm-delete';
import { PageHead } from '@/components/page-head';
import { ProjectFormModal } from '@/components/projects/project-form-modal';
import { CardDate, ProgressCells, ProjectLinks, TimeLeft } from '@/components/projects/project-parts';
import { PROJECT_STATUS_LABELS } from '@/components/projects/project-schema';
import { TaskKind, TaskLine } from '@/components/tasks/task-line';
import { useTasks } from '@/components/tasks/use-tasks';
import { toast } from '@/components/toast';
import { attempt } from '@/lib/attempt';
import { daysUntil } from '@/lib/date-label';
import { deriveProjectStatus } from '@/lib/project-status';
import { byDue } from '@/lib/task-sort';
import { deleteProject, saveProject } from './actions';

type Filter = 'all' | ProjectStatus;
type Item = { p: Project; status: ProjectStatus; open: Task[]; done: number; total: number };

const TABS: [Filter, string][] = [['all', 'Semua'], ...(Object.entries(PROJECT_STATUS_LABELS) as [ProjectStatus, string][])];
/** Yang tenggatnya paling dekat jadi kartu besar, sisanya baris ringkas. */
const CARDS = 3;

export function ProjectsClient({
  initialProjects,
  tasks: initialTasks,
  initialQ = '',
  today,
}: {
  initialProjects: Project[];
  tasks: Task[];
  initialQ?: string;
  today: string;
}) {
  const [projects, setProjects] = useState(initialProjects);
  // Sinkron ulang saat server mengirim data baru (revalidatePath di server action).
  useEffect(() => setProjects(initialProjects), [initialProjects]);
  const { tasks, toggle } = useTasks(initialTasks);
  const [q, setQ] = useState(initialQ);
  const [filter, setFilter] = useState<Filter>('all');
  const [modal, setModal] = useState<{ open: boolean; initial?: Project | null }>({ open: false });
  const [deleting, setDeleting] = useState<Project | null>(null);

  const items = useMemo<Item[]>(
    () =>
      projects
        .map((p) => {
          const own = tasks.filter((t) => t.projectId === p.id);
          const open = own.filter((t) => t.status === 'TODO').sort(byDue);
          return { p, status: deriveProjectStatus(p, tasks), open, done: own.length - open.length, total: own.length };
        })
        // Tenggat terdekat dulu, tanpa tenggat di bawah.
        .sort((a, b) => (a.p.deadline ?? '9').localeCompare(b.p.deadline ?? '9')),
    [projects, tasks],
  );

  // Yang diarsipkan hanya muncul di tabnya sendiri.
  const inTab = (x: Item, f: Filter) => (f === 'all' ? x.status !== 'ARCHIVED' : x.status === f);
  const qq = q.trim().toLowerCase();
  const shown = items.filter((x) => inTab(x, filter) && (!qq || `${x.p.name} ${x.p.description ?? ''}`.toLowerCase().includes(qq)));
  const running = shown.filter((x) => x.status === 'IN_PROGRESS');
  const cards = running.slice(0, CARDS);
  const rest = running.slice(CARDS);
  const still = shown.filter((x) => x.status !== 'IN_PROGRESS');

  const active = items.filter((x) => x.status === 'IN_PROGRESS');
  const next = active.find((x) => x.p.deadline && x.p.deadline >= today)?.p.deadline;

  const put = (p: Project) => setProjects((prev) => (prev.some((x) => x.id === p.id) ? prev.map((x) => (x.id === p.id ? p : x)) : [...prev, p]));

  /** Dijeda dan diarsipkan saling meniadakan: menyalakan satu mematikan yang lain. */
  async function toggleFlag(p: Project, flag: 'onHold' | 'archived') {
    const on = !p[flag];
    const changed: Project = { ...p, onHold: undefined, archived: undefined, ...(on && { [flag]: true }) };
    put(changed);
    const res = await attempt(saveProject(changed));
    if (!res.ok) {
      put(p);
      return toast(res.error ?? 'Gagal mengubah status proyek.', 'error', { action: { label: 'Coba lagi', onClick: () => void toggleFlag(p, flag) } });
    }
    toast(flag === 'onHold' ? (on ? 'Proyek dijeda.' : 'Proyek dilanjutkan.') : on ? 'Proyek diarsipkan.' : 'Proyek dikeluarkan dari arsip.');
  }

  async function remove(p: Project) {
    setProjects((prev) => prev.filter((x) => x.id !== p.id));
    const res = await attempt(deleteProject(p.id));
    if (!res.ok) {
      put(p);
      return toast(res.error ?? 'Gagal menghapus proyek.', 'error');
    }
    toast('Proyek dihapus.');
  }

  const actions = (p: Project) => (
    <span className="acts">
      <button type="button" className="icon-btn" onClick={() => toggleFlag(p, 'onHold')} aria-label={`${p.onHold ? 'Lanjutkan' : 'Jeda'} ${p.name}`} title={p.onHold ? 'Lanjutkan' : 'Jeda'}>
        {p.onHold ? <CirclePlay className="ic" aria-hidden /> : <CirclePause className="ic" aria-hidden />}
      </button>
      <button
        type="button"
        className="icon-btn"
        onClick={() => toggleFlag(p, 'archived')}
        aria-label={`${p.archived ? 'Keluarkan dari arsip' : 'Arsipkan'} ${p.name}`}
        title={p.archived ? 'Keluarkan dari arsip' : 'Arsipkan'}
      >
        {p.archived ? <ArchiveRestore className="ic" aria-hidden /> : <Archive className="ic" aria-hidden />}
      </button>
      <button type="button" className="icon-btn" onClick={() => setModal({ open: true, initial: p })} aria-label={`Ubah ${p.name}`} title="Ubah">
        <Pencil className="ic" aria-hidden />
      </button>
      <button type="button" className="icon-btn" onClick={() => setDeleting(p)} aria-label={`Hapus ${p.name}`} title="Hapus">
        <Trash2 className="ic" aria-hidden />
      </button>
    </span>
  );
  const foot = (p: Project) => (
    <div className="bawah">
      <ProjectLinks project={p} />
      {!!p.technologies?.length && <span className="muted">{p.technologies.join(', ')}</span>}
      {actions(p)}
    </div>
  );
  const newButton = (
    <button type="button" className="btn primary" onClick={() => setModal({ open: true })}>
      <Plus className="ic" aria-hidden />
      Proyek baru
    </button>
  );

  return (
    <>
      <PageHead
        title="Proyek"
        sub={!active.length ? 'Tidak ada proyek yang berjalan' : `${active.length} berjalan${next ? `, tenggat terdekat ${next === today ? 'hari ini' : `${daysUntil(next, today)} hari lagi`}` : ''}`}
        tools={newButton}
      />
      <main className="wrap page">
        {projects.length === 0 ? (
          <div className="blok ungu kosong">
            <b>Belum ada proyek</b>
            Kumpulkan tugas yang satu tujuan. Satu petak menyala tiap satu tugas selesai.
            <div className="saran">{newButton}</div>
          </div>
        ) : (
          <>
            <div className="kendali">
              <div className="pilih" role="group" aria-label="Status">
                {TABS.map(([value, label]) => (
                  <button key={value} type="button" aria-pressed={filter === value} onClick={() => setFilter(value)}>
                    {label} <span className="num">{items.filter((x) => inTab(x, value)).length}</span>
                  </button>
                ))}
              </div>
              <input className="isian" type="search" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Cari proyek" placeholder="Cari proyek" />
            </div>

            <div className={`papan-proyek n${cards.length}`}>
              {cards.map(({ p, open, done, total }, i) => {
                const upcoming = open.slice(0, i ? 1 : 3);
                return (
                  <article key={p.id} className={i ? 'blok ungu proyek' : 'blok ungu proyek utama'}>
                    <div className="atas">
                      <h2>
                        <Link href={`/projects/${p.id}`}>{p.name}</Link>
                      </h2>
                      {p.description && <p>{p.description}</p>}
                    </div>
                    <TimeLeft project={p} today={today} />
                    <div className="maju">
                      <ProgressCells done={done} total={total} />
                      <p className="small">{total ? `${done} dari ${total} tugas selesai` : 'Belum ada tugas'}</p>
                    </div>
                    {upcoming.length > 0 && (
                      <ul className="rows" aria-label="Tugas berikutnya">
                        {upcoming.map((t) => (
                          <TaskLine
                            key={t.id}
                            task={t}
                            today={today}
                            aside={!t.dueDate || t.dueDate < today ? <TaskKind task={t} today={today} /> : <CardDate task={t} />}
                            onToggle={() => toggle(t)}
                          />
                        ))}
                        {open.length > upcoming.length && (
                          <li className="lagi">
                            <Link className="link" href={`/projects/${p.id}`}>
                              {open.length - upcoming.length} tugas lagi
                            </Link>
                          </li>
                        )}
                      </ul>
                    )}
                    {foot(p)}
                  </article>
                );
              })}

              {rest.length > 0 && (
                <section className="blok ungu lainnya">
                  <h2 className="kepala">
                    Berjalan lainnya<span className="small muted">Tenggat terdekat di atas</span>
                  </h2>
                  <ul>
                    {rest.map(({ p, done, total }) => (
                      <li key={p.id} className="baris-proyek">
                        <div>
                          <h3>
                            <Link href={`/projects/${p.id}`}>{p.name}</Link>
                          </h3>
                          {p.description && <p className="small muted">{p.description}</p>}
                        </div>
                        <div className="maju">
                          <ProgressCells done={done} total={total} />
                          <p className="small">{total ? `${done} dari ${total} tugas selesai` : 'Belum ada tugas'}</p>
                        </div>
                        <TimeLeft project={p} today={today} />
                        {actions(p)}
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {still.map(({ p, status, total }) => (
                <article key={p.id} className="lembar proyek jeda">
                  <div className="atas">
                    <h2>
                      <Link href={`/projects/${p.id}`}>{p.name}</Link>
                    </h2>
                    <p>
                      {PROJECT_STATUS_LABELS[status]}
                      {status === 'COMPLETED' && `, ${total} tugas`}. {p.description}
                    </p>
                  </div>
                  {foot(p)}
                </article>
              ))}
            </div>

            {shown.length === 0 && (
              <p className="lembar kosong">
                <b>Tidak ada proyek di sini</b>
                {qq ? 'Ubah kata kunci atau pilih status lain.' : 'Pilih status lain atau buat proyek baru.'}
              </p>
            )}
          </>
        )}
      </main>

      <ProjectFormModal
        open={modal.open}
        initial={modal.initial}
        onClose={() => setModal({ open: false })}
        onSubmit={async (p) => {
          const res = await attempt(saveProject(p));
          if (!res.ok) return res.error ?? 'Gagal menyimpan proyek.';
          put(p);
          setModal({ open: false });
          toast(modal.initial ? 'Proyek diperbarui.' : 'Proyek ditambahkan.');
        }}
      />
      <ConfirmDelete
        open={!!deleting}
        title={`Hapus ${deleting?.name}?`}
        description="Tugasnya tidak ikut terhapus, hanya dilepas dari proyek. Tindakan ini tidak bisa dibatalkan."
        onClose={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) void remove(deleting);
          setDeleting(null);
        }}
      />
    </>
  );
}
