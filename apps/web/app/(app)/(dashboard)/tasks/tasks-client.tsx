'use client';

import { useMemo, useState, type ReactNode } from 'react';
import { Calendar, Clock, Plus } from 'lucide-react';
import type { Project, Task, TaskPriority, TaskStatus } from '@repo/types';
import { PageHead } from '@/components/page-head';
import { Select } from '@/components/select';
import { TaskFormModal, taskFromForm } from '@/components/tasks/task-form-modal';
import { DayGroup, PriorityBars, TaskLine } from '@/components/tasks/task-line';
import { priorityLabel } from '@/components/tasks/task-schema';
import { useTasks } from '@/components/tasks/use-tasks';
import { toast } from '@/components/toast';
import { monthYear } from '@/lib/date-label';
import { byDue, byNewest, groupBy } from '@/lib/task-sort';

/** Riwayat ditampilkan bertahap: satu akun bisa punya ratusan tugas selesai. */
const PAGE = 50;
const PRIORITIES: TaskPriority[] = ['HIGH', 'MEDIUM', 'LOW'];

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
  const { tasks, toggle, save, remove } = useTasks(initialTasks);
  const [q, setQ] = useState(initialQ);
  /** Aktif = TODO, Selesai = riwayat. Dibuka dari pencarian untuk tugas yang sudah selesai → langsung ke riwayat. */
  const [status, setStatus] = useState<TaskStatus>(() => {
    const found = initialQ ? initialTasks.filter((t) => matches(t, initialQ)) : [];
    return found.length && found.every((t) => t.status === 'COMPLETED') ? 'COMPLETED' : 'TODO';
  });
  const [priority, setPriority] = useState('all');
  /** 'all' = semua, 'none' = tanpa proyek, selain itu id proyek. */
  const [project, setProject] = useState('all');
  const [sort, setSort] = useState('due');
  const [limit, setLimit] = useState(PAGE);
  const [modal, setModal] = useState<{ open: boolean; initial?: Task | null }>({ open: false });

  const names = useMemo(() => new Map(projects.map((p) => [p.id, p.name])), [projects]);
  const count = (o: { status?: TaskStatus; priority?: string; project?: string } = {}) =>
    pick({ status, priority, project, ...o }).length;
  function pick(f: { status: TaskStatus; priority: string; project: string }) {
    return tasks.filter(
      (t) =>
        t.status === f.status &&
        (f.priority === 'all' || t.priority === f.priority) &&
        (f.project === 'all' || (t.projectId ?? 'none') === f.project) &&
        matches(t, q),
    );
  }

  const shown = pick({ status, priority, project });
  const done = status === 'COMPLETED';
  if (done) shown.sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? ''));
  else shown.sort(sort === 'new' ? byNewest : byDue);

  const late = shown.filter((t) => t.dueDate && t.dueDate < today);
  const upcoming = shown.filter((t) => t.dueDate && t.dueDate >= today);
  const undated = shown.filter((t) => !t.dueDate);

  // Hanya proyek yang punya tugas di tab ini, supaya daftarnya tidak penuh angka nol.
  const used = new Set(tasks.filter((t) => t.status === status).map((t) => t.projectId ?? 'none'));
  const projectOptions = [
    ['all', 'Semua tugas'] as const,
    ...projects.filter((p) => used.has(p.id) || p.id === project).map((p) => [p.id, p.name] as const),
    ['none', 'Tanpa proyek'] as const,
  ];

  const active = tasks.filter((t) => t.status === 'TODO');
  const lateTotal = active.filter((t) => t.dueDate && t.dueDate < today).length;

  const line = (t: Task) => (
    <TaskLine
      key={t.id}
      task={t}
      today={today}
      project={t.projectId && names.get(t.projectId)}
      onToggle={() => toggle(t)}
      onEdit={() => setModal({ open: true, initial: t })}
      onDelete={() => remove(t)}
    />
  );
  const byDay = (list: Task[], dateOf: (t: Task) => string, plain?: boolean) =>
    groupBy(list, dateOf).map(([iso, group]) => (
      <DayGroup key={iso} iso={iso} today={today} plain={plain}>
        {group.map(line)}
      </DayGroup>
    ));
  const byMonth = (list: Task[], dateOf: (t: Task) => string, plain?: boolean) =>
    groupBy(list, (t) => monthYear(dateOf(t))).map(([month, group]) => (
      <section key={month} className="lembar">
        <h2 className="kepala">{month}</h2>
        {byDay(group, dateOf, plain)}
      </section>
    ));

  return (
    <>
      <PageHead
        title="Tugas"
        sub={active.length ? `${active.length} aktif${lateTotal ? `, ${lateTotal} di antaranya terlambat` : ''}` : 'Tidak ada tugas aktif'}
        tools={
          <button type="button" className="btn primary" onClick={() => setModal({ open: true })}>
            <Plus className="ic" aria-hidden />
            Tugas baru
          </button>
        }
      />
      <main className="wrap page">
        <div className="split">
          <div>
            <div className="kendali">
              <div className="pilih" role="group" aria-label="Status">
                <button type="button" aria-pressed={!done} onClick={() => setStatus('TODO')}>
                  Aktif <span className="num">{count({ status: 'TODO' })}</span>
                </button>
                <button type="button" aria-pressed={done} onClick={() => setStatus('COMPLETED')}>
                  Selesai <span className="num">{count({ status: 'COMPLETED' })}</span>
                </button>
              </div>
              <input
                className="isian"
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                aria-label="Cari tugas"
                placeholder="Cari judul atau deskripsi"
              />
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
            </div>

            <div className="tumpuk">
              {shown.length === 0 ? (
                <Empty>
                  {tasks.length === 0 ? (
                    <>
                      <b>Belum ada tugas</b>
                      Tulis satu dulu. Tanggalnya boleh menyusul.
                      <div className="saran">
                        <button type="button" className="btn primary" onClick={() => setModal({ open: true })}>
                          <Plus className="ic" aria-hidden />
                          Tugas baru
                        </button>
                      </div>
                    </>
                  ) : count({ priority: 'all', project: 'all' }) === 0 && !q ? (
                    <>
                      <b>{done ? 'Belum ada tugas selesai' : 'Semua tugas sudah selesai'}</b>
                      {done ? 'Tugas yang kamu centang terkumpul di sini.' : 'Tidak ada yang menunggu.'}
                    </>
                  ) : (
                    <>
                      <b>Tidak ada tugas yang cocok</b>
                      Ubah kata kunci atau pilihan proyek.
                    </>
                  )}
                </Empty>
              ) : done ? (
                <>
                  {byMonth(shown.slice(0, limit), (t) => t.completedAt ?? today, true)}
                  {shown.length > limit && (
                    <button type="button" className="btn polos besar" onClick={() => setLimit((n) => n + PAGE)}>
                      Tampilkan {Math.min(PAGE, shown.length - limit)} tugas lagi
                    </button>
                  )}
                </>
              ) : sort === 'new' ? (
                <section className="lembar rata">
                  <h2 className="kepala">Terbaru dibuat</h2>
                  <ul className="rows">{shown.map(line)}</ul>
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
                      <h2 className="kepala">Tanpa tanggal</h2>
                      <ul className="rows">{undated.map(line)}</ul>
                    </section>
                  )}
                </>
              )}
            </div>
          </div>

          <div className="tumpuk depan">
            <Filter title="Proyek" tone="ungu" value={project} onPick={setProject} options={projectOptions} count={(v) => count({ project: v })} />
            <Filter
              title="Prioritas"
              tone="pucat"
              value={priority}
              onPick={setPriority}
              options={[
                ['all', 'Semua prioritas'],
                ...PRIORITIES.map(
                  (p) =>
                    [
                      p,
                      <>
                        <PriorityBars priority={p} />
                        {priorityLabel(p)}
                      </>,
                    ] as const,
                ),
              ]}
              count={(v) => count({ priority: v })}
            />
          </div>
        </div>
      </main>

      <TaskFormModal
        open={modal.open}
        initial={modal.initial}
        projects={projects}
        onClose={() => setModal({ open: false })}
        onSubmit={async (values) => {
          const failed = await save(taskFromForm(values, modal.initial));
          if (failed) return failed;
          setModal({ open: false });
          toast(modal.initial ? 'Tugas diperbarui.' : 'Tugas ditambahkan.');
        }}
      />
    </>
  );
}

function matches(t: Task, q: string) {
  const qq = q.trim().toLowerCase();
  return !qq || `${t.title} ${t.description ?? ''}`.toLowerCase().includes(qq);
}

const Empty = ({ children }: { children: ReactNode }) => <div className="lembar kosong">{children}</div>;

function Filter({
  title,
  tone,
  value,
  options,
  count,
  onPick,
}: {
  title: string;
  tone: 'ungu' | 'pucat';
  value: string;
  options: (readonly [string, ReactNode])[];
  count: (value: string) => number;
  onPick: (value: string) => void;
}) {
  return (
    <section className={`blok ${tone}`} role="group" aria-label={title}>
      <h2 className="kepala">{title}</h2>
      <div className="saring">
        {options.map(([v, label]) => (
          <button key={v} type="button" aria-pressed={v === value} onClick={() => onPick(v)}>
            <span>{label}</span>
            <span className="num">{count(v)}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
