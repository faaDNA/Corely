'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FolderKanban } from 'lucide-react';
import type { Project, ProjectStatus, Task } from '@repo/types';
import { useOnePanel } from '@/components/detail-panel';
import { PageHead } from '@/components/page-head';
import { ProgressCells, ProjectLinks, TimeLeft } from '@/components/projects/project-parts';
import { PROJECT_STATUS_LABELS } from '@/components/projects/project-schema';
import { useProjects } from '@/components/projects/use-projects';
import { QuickAdd } from '@/components/quick-add';
import type { DateValue } from '@/components/tasks/task-date';
import { DateChip } from '@/components/tasks/task-line';
import { useTaskBoard } from '@/components/tasks/use-task-board';
import { attempt } from '@/lib/attempt';
import { daysUntil } from '@/lib/date-label';
import { deriveProjectStatus, projectCount } from '@/lib/project-status';
import { hashTags } from '@/lib/tags';
import { byDue } from '@/lib/task-sort';
import { saveProject } from './actions';

type Filter = 'all' | ProjectStatus;
type Item = { p: Project; status: ProjectStatus; open: Task[]; done: number; total: number };

const TABS: [Filter, string][] = [['all', 'Semua'], ...(Object.entries(PROJECT_STATUS_LABELS) as [ProjectStatus, string][])];

export function ProjectsClient({
  initialProjects,
  tasks,
  initialQ = '',
  today,
}: {
  initialProjects: Project[];
  tasks: Task[];
  initialQ?: string;
  today: string;
}) {
  const router = useRouter();
  const { projects, panel, actions, ...detail } = useProjects(initialProjects, today, {
    top: (p) => (
      <Link className="btn polos" href={`/projects/${p.id}`}>
        <FolderKanban className="ic" aria-hidden />
        Buka proyek
      </Link>
    ),
  });
  const board = useTaskBoard(tasks, projects, today);
  useOnePanel(detail, board);
  const [q, setQ] = useState(initialQ);
  const [filter, setFilter] = useState<Filter>('all');
  const [deadline, setDeadline] = useState<DateValue>({});

  const items = projects
    .map<Item>((p) => ({
      p,
      status: deriveProjectStatus(p, board.counted),
      open: board.tasks.filter((t) => t.projectId === p.id && board.isActive(t)).sort(byDue),
      ...projectCount(p.id, board.counted),
    }))
    // Tenggat terdekat dulu, tanpa tenggat di bawah.
    .sort((a, b) => (a.p.deadline ?? '9').localeCompare(b.p.deadline ?? '9'));

  // Yang diarsipkan hanya muncul di tabnya sendiri.
  const inTab = (x: Item, f: Filter) => (f === 'all' ? x.status !== 'ARCHIVED' : x.status === f);
  const qq = q.trim().toLowerCase();
  const shown = items.filter((x) => inTab(x, filter) && (!qq || `${x.p.name} ${x.p.description ?? ''} ${x.p.tags?.join(' ') ?? ''}`.toLowerCase().includes(qq)));
  // Yang tugasnya baru dicentang semua tetap di kartunya sampai centangnya selesai pindah.
  const isRunning = (x: Item) => x.status === 'IN_PROGRESS' || (x.status === 'COMPLETED' && x.open.length > 0);

  const active = items.filter((x) => x.status === 'IN_PROGRESS');
  const next = active.find((x) => x.p.deadline && x.p.deadline >= today)?.p.deadline;

  const foot = (p: Project) => (
    <div className="bawah">
      {!!p.tags?.length && <span className="muted potong">{hashTags(p.tags)}</span>}
      <ProjectLinks project={p} />
      {actions(p)}
    </div>
  );

  /** Langsung masuk ke proyeknya, kursornya sudah siap untuk tugas pertama. */
  async function add(name: string) {
    const p: Project = { id: crypto.randomUUID(), name, deadline: deadline.dueDate };
    const res = await attempt(saveProject(p));
    if (!res.ok) return res.error ?? 'Gagal menyimpan proyek.';
    setDeadline({});
    router.push(`/projects/${p.id}?tulis=1`);
  }

  return (
    <>
      <PageHead
        title="Proyek"
        sub={!active.length ? 'Tidak ada proyek yang berjalan' : `${active.length} berjalan${next ? `, tenggat terdekat ${next === today ? 'hari ini' : `${daysUntil(next, today)} hari lagi`}` : ''}`}
      />
      <main className="wrap page">
        {projects.length > 0 && (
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
        )}
        <div className="tumpuk">
          <QuickAdd button="Tambah proyek" label="Nama proyek baru" placeholder="Nama proyek" onSave={add} onReset={() => setDeadline({})}>
            <DateChip forProject showDate value={deadline} name="proyek baru" today={today} onSave={setDeadline} />
          </QuickAdd>

          {shown.length > 0 ? (
            <div className="papan-proyek">
              {shown.filter(isRunning).map(({ p, open, done, total }) => (
                <article key={p.id} className="blok ungu proyek">
                  <div className="atas">
                    <h2>
                      <Link href={`/projects/${p.id}`}>{p.name}</Link>
                    </h2>
                    {p.description && <p className="potong">{p.description}</p>}
                  </div>
                  <TimeLeft project={p} today={today} />
                  <div className="maju">
                    <ProgressCells done={done} total={total} />
                    <p className="small">{total ? `${done} dari ${total} tugas selesai` : 'Belum ada tugas'}</p>
                  </div>
                  <ul className="rows" aria-label="Tugas berikutnya">
                    {open[0] && board.row(open[0], { brief: true })}
                    <li className="lagi">
                      <Link className="link" href={total ? `/projects/${p.id}` : `/projects/${p.id}?tulis=2`}>
                        {!total ? 'Tulis tugas pertamanya' : open.length > 1 ? `${open.length - 1} tugas lagi` : 'Buka proyek'}
                      </Link>
                    </li>
                  </ul>
                  {foot(p)}
                </article>
              ))}
              {shown
                .filter((x) => !isRunning(x))
                .map(({ p, status, total }) => (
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
          ) : projects.length === 0 ? (
            <div className="blok ungu kosong">
              <b>Belum ada proyek</b>
              Kumpulkan tugas yang satu tujuan. Cukup tulis namanya di atas, yang lain boleh menyusul.
            </div>
          ) : (
            <p className="lembar kosong">
              <b>Tidak ada proyek di sini</b>
              {qq ? 'Ubah kata kunci atau pilih status lain.' : 'Pilih status lain atau tulis proyek baru.'}
            </p>
          )}
        </div>
      </main>
      {panel}
      {board.panel}
    </>
  );
}
