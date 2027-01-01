'use client';

import { useState, type ReactNode } from 'react';
import { Calendar, ChevronDown, Clock } from 'lucide-react';
import type { Project, Task, TaskStatus } from '@repo/types';
import { PageHead } from '@/components/page-head';
import { Select } from '@/components/select';
import { DayGroup, PriorityBars } from '@/components/tasks/task-line';
import { PRIORITIES, priorityLabel } from '@/components/tasks/task-schema';
import { useTaskBoard } from '@/components/tasks/use-task-board';
import { monthYear } from '@/lib/date-label';
import { byDue, byNewest, groupBy } from '@/lib/task-sort';

/** Riwayat ditampilkan bertahap: satu akun bisa punya ratusan tugas selesai. */
const PAGE = 50;
/** Lebih dari ini daftar proyeknya dilipat, supaya Prioritas di bawahnya tetap terlihat. */
const MAX_PROJECTS = 6;

type Option = { value: string; label: string; icon?: ReactNode };
/** 'all' = semua. Proyek: 'none' = tanpa proyek, selain itu id-nya. */
type Filters = { project: string; priority: string };

export function TasksClient({
  initialTasks,
  projects,
  initialQ = '',
  today,
}: {
  initialTasks: Task[];
  projects: Project[];
  initialQ?: string;
  today: string;
}) {
  const board = useTaskBoard(initialTasks, projects, today);
  const { tasks, row, isActive } = board;
  const [q, setQ] = useState(initialQ);
  /** Aktif = TODO, Selesai = riwayat. Dibuka dari pencarian untuk tugas yang sudah selesai → langsung ke riwayat. */
  const [status, setStatus] = useState<TaskStatus>(() => {
    const found = initialQ ? initialTasks.filter((t) => !t.deletedAt && matches(t, initialQ)) : [];
    return found.length && found.every((t) => t.status === 'COMPLETED') ? 'COMPLETED' : 'TODO';
  });
  const [filters, setFilters] = useState<Filters>({ project: 'all', priority: 'all' });
  const [sort, setSort] = useState('due');
  const [limit, setLimit] = useState(PAGE);
  const [allProjects, setAllProjects] = useState(false);

  const done = status === 'COMPLETED';
  const fits = (t: Task, f: Filters) =>
    (f.priority === 'all' || t.priority === f.priority) && (f.project === 'all' || (t.projectId ?? 'none') === f.project) && matches(t, q);
  const count = (s: TaskStatus, f: Partial<Filters> = {}) => tasks.filter((t) => t.status === s && fits(t, { ...filters, ...f })).length;

  const inTab = tasks.filter((t) => isActive(t) !== done);
  const shown = inTab.filter((t) => fits(t, filters));
  if (done) shown.sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? ''));
  else shown.sort(sort === 'new' ? byNewest : byDue);

  const late = shown.filter((t) => t.dueDate && t.dueDate < today);
  const upcoming = shown.filter((t) => t.dueDate && t.dueDate >= today);
  const undated = shown.filter((t) => !t.dueDate).sort(byNewest);

  const active = tasks.filter((t) => t.status === 'TODO');
  const lateTotal = active.filter((t) => t.dueDate && t.dueDate < today).length;

  // Hanya proyek yang punya tugas di tab ini, supaya daftarnya tidak penuh angka nol.
  const used = projects.filter((p) => p.id === filters.project || inTab.some((t) => t.projectId === p.id));
  const many = used.length > MAX_PROJECTS + 1;
  const biggest = [...used]
    .sort((a, b) => Number(b.id === filters.project) - Number(a.id === filters.project) || count(status, { project: b.id }) - count(status, { project: a.id }))
    .slice(0, MAX_PROJECTS);
  const side = many && !allProjects ? used.filter((p) => biggest.includes(p)) : used;
  const projectOptions = (list: Project[], all: string): Option[] => [
    { value: 'all', label: all },
    ...list.map((p) => ({ value: p.id, label: p.name })),
    { value: 'none', label: 'Tanpa proyek' },
  ];
  const priorityOptions: Option[] = [
    { value: 'all', label: 'Semua prioritas' },
    ...PRIORITIES.map((p) => ({ value: p, label: priorityLabel(p), icon: <PriorityBars priority={p} /> })),
  ];

  /** Layar sempit: satu tombol pilihan, isinya terbuka dari bawah. */
  const phoneFilter = (label: string, key: keyof Filters, options: Option[]) => (
    <Select
      ariaLabel={label}
      className={filters[key] === 'all' ? 'saring-hp' : 'saring-hp aktif'}
      value={filters[key]}
      onValueChange={(v) => setFilters((f) => ({ ...f, [key]: v }))}
      options={options.map((o) => ({ ...o, hint: String(count(status, { [key]: o.value })) }))}
    />
  );
  const sideFilter = (title: string, tone: 'ungu' | 'pucat', key: keyof Filters, options: Option[], more?: ReactNode) => (
    <section className={`blok ${tone}`} role="group" aria-label={title}>
      <h2 className="kepala">{title}</h2>
      <div className="saring">
        {options.map((o) => (
          <button key={o.value} type="button" aria-pressed={o.value === filters[key]} onClick={() => setFilters((f) => ({ ...f, [key]: o.value }))}>
            <span className="potong">
              {o.icon}
              {o.label}
            </span>
            <span className="num">{count(status, { [key]: o.value })}</span>
          </button>
        ))}
        {more}
      </div>
    </section>
  );

  const line = (t: Task) => row(t, { showProject: true, showFinished: done, aside: 'delete' });
  const byDay = (list: Task[], dateOf: (t: Task) => string) =>
    groupBy(list, dateOf).map(([iso, group]) => (
      <DayGroup key={iso} iso={iso} today={today} plain={done}>
        {group.map(line)}
      </DayGroup>
    ));
  const byMonth = (list: Task[], dateOf: (t: Task) => string) =>
    groupBy(list, (t) => monthYear(dateOf(t))).map(([month, group]) => (
      <section key={month} className="lembar">
        <h2 className="kepala">{month}</h2>
        {byDay(group, dateOf)}
      </section>
    ));

  return (
    <>
      <PageHead title="Tugas" sub={active.length ? `${active.length} aktif${lateTotal ? `, ${lateTotal} di antaranya terlambat` : ''}` : 'Tidak ada tugas aktif'} />
      <main className="wrap page">
        <div className="split">
          <div>
            <div className="kendali">
              <div className="pilih" role="group" aria-label="Status">
                <button type="button" aria-pressed={!done} onClick={() => setStatus('TODO')}>
                  Aktif <span className="num">{count('TODO')}</span>
                </button>
                <button type="button" aria-pressed={done} onClick={() => setStatus('COMPLETED')}>
                  Selesai <span className="num">{count('COMPLETED')}</span>
                </button>
              </div>
              <input className="isian" type="search" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Cari tugas" placeholder="Cari judul, isi, atau tag" />
              {!done && (
                <Select
                  ariaLabel="Urutan"
                  value={sort}
                  onValueChange={setSort}
                  options={[
                    { value: 'due', label: 'Tanggal terdekat', icon: <Calendar className="ic" aria-hidden /> },
                    { value: 'new', label: 'Terbaru dibuat', icon: <Clock className="ic" aria-hidden /> },
                  ]}
                />
              )}
              {phoneFilter('Proyek', 'project', projectOptions(used, 'Semua proyek'))}
              {phoneFilter('Prioritas', 'priority', priorityOptions)}
            </div>

            <div className="tumpuk">
              {!done &&
                board.adder({
                  project: projects.find((p) => p.id === filters.project),
                  // Yang baru ditulis harus kelihatan, apa pun saringannya.
                  onAdded: () => {
                    setQ('');
                    setFilters((f) => ({ project: f.project === 'none' ? 'all' : f.project, priority: 'all' }));
                  },
                })}
              {shown.length === 0 ? (
                <div className="lembar kosong">
                  {tasks.length === 0 && !done ? (
                    <>
                      <b>Belum ada tugas</b>
                      Tulis satu dulu di atas. Tanggalnya boleh menyusul.
                    </>
                  ) : inTab.length === 0 ? (
                    <>
                      <b>{done ? 'Belum ada tugas selesai' : 'Semua tugas sudah selesai'}</b>
                      {done ? 'Tugas yang kamu centang terkumpul di sini.' : 'Tidak ada yang menunggu.'}
                    </>
                  ) : (
                    <>
                      <b>Tidak ada tugas yang cocok</b>
                      Ubah kata kunci atau saringannya.
                    </>
                  )}
                </div>
              ) : done ? (
                <>
                  {byMonth(shown.slice(0, limit), (t) => t.completedAt ?? today)}
                  {shown.length > limit && (
                    <button type="button" className="btn polos besar" onClick={() => setLimit((n) => n + PAGE)}>
                      Tampilkan {Math.min(PAGE, shown.length - limit)} tugas lagi
                    </button>
                  )}
                </>
              ) : sort === 'new' ? (
                <section className="lembar">
                  <ul className="rows">{shown.map((t) => row(t, { showProject: true, showDate: true, aside: 'delete' }))}</ul>
                </section>
              ) : (
                <>
                  {late.length > 0 && (
                    <section className="blok merah">
                      <h2 className="kepala">Terlambat</h2>
                      {byDay(late, (t) => t.dueDate!)}
                    </section>
                  )}
                  {byMonth(upcoming, (t) => t.dueDate!)}
                  {undated.length > 0 && (
                    <section className="blok pucat">
                      <h2 className="kepala">
                        Tanpa tanggal<span className="small muted num">{undated.length}</span>
                      </h2>
                      <ul className="rows">{undated.map(line)}</ul>
                    </section>
                  )}
                </>
              )}
            </div>
          </div>

          <div className="tumpuk depan">
            {sideFilter(
              'Proyek',
              'ungu',
              'project',
              projectOptions(side, 'Semua tugas'),
              many && (
                <button type="button" className="lagi-proj" aria-expanded={allProjects} onClick={() => setAllProjects((v) => !v)}>
                  <span>{allProjects ? 'Lebih sedikit' : `${used.length - MAX_PROJECTS} proyek lagi`}</span>
                  <ChevronDown className="ic" aria-hidden />
                </button>
              ),
            )}
            {sideFilter('Prioritas', 'pucat', 'priority', priorityOptions)}
          </div>
        </div>
      </main>
      {board.panel}
    </>
  );
}

function matches(t: Task, q: string) {
  const qq = q.trim().toLowerCase();
  return !qq || `${t.title} ${t.description ?? ''} ${t.tags?.join(' ') ?? ''}`.toLowerCase().includes(qq);
}
