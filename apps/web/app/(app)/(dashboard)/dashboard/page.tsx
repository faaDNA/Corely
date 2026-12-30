import type { CSSProperties, ReactNode } from 'react';
import Link from 'next/link';
import type { Profile } from '@repo/types';
import { AgendaList } from '@/components/dashboard/agenda-list';
import { HabitList } from '@/components/dashboard/habit-list';
import { noteCategoryLabel } from '@/components/notes/note-schema';
import { PageHead } from '@/components/page-head';
import { KIND_LABELS, type AgendaKind } from '@/components/tasks/kinds';
import { NewTaskButton } from '@/components/tasks/new-task-button';
import { getUser } from '@/lib/auth';
import { addDays, daysUntil, longDate, mondayOf } from '@/lib/date-label';
import { isoWIB, wibNow } from '@/lib/day';
import { getHabits, getNotes, getProjects, getTasks } from '@/lib/mappers';
import { getProfile } from '@/lib/profile';
import { deriveProjectStatus } from '@/lib/project-status';
import { workingTasks } from '@/lib/task-retention';

export const metadata = { title: 'Dashboard' };

/** Yang terlambat dibatasi supaya hari ini tetap terlihat tanpa menggulir. */
const MAX_LATE = 5;

export default async function DashboardPage() {
  const user = await getUser();
  // Tanpa user (mode dummy tanpa env) tetap render kosong.
  const [profile, allTasks, projects, allNotes, habits] = await Promise.all([
    getProfile(),
    user ? getTasks(user.id) : [],
    user ? getProjects(user.id) : [],
    user ? getNotes(user.id) : [],
    user ? getHabits(user.id) : [],
  ]);

  // WIB, bukan getter lokal: server Vercel ber-TZ UTC (meleset sehari pukul 00.00 sampai 07.00 WIB).
  const today = isoWIB();
  const tasks = workingTasks(allTasks);
  const notes = allNotes.filter((n) => !n.archived);
  const open = tasks.filter((t) => t.status === 'TODO');
  const late = open.filter((t) => t.dueDate && t.dueDate < today).sort((a, b) => b.dueDate!.localeCompare(a.dueDate!));
  const dueToday = open.filter((t) => t.dueDate === today).length;
  const running = projects.filter((p) => deriveProjectStatus(p, tasks) === 'IN_PROGRESS').sort(byDeadline);

  const agendaTasks = [
    ...late.slice(0, MAX_LATE),
    ...open.filter((t) => t.dueDate && t.dueDate >= today && daysUntil(t.dueDate, today) <= 7),
    ...tasks.filter((t) => t.status === 'COMPLETED' && t.completedAt === today),
  ];
  const deadlines = running.filter((p) => p.deadline && daysUntil(p.deadline, today) <= 14);

  const marks = new Map<string, Set<AgendaKind>>();
  const mark = (iso: string | undefined, kind: AgendaKind) => {
    if (iso) marks.set(iso, (marks.get(iso) ?? new Set()).add(kind));
  };
  for (const t of open) mark(t.dueDate, t.dateMode ?? 'deadline');
  for (const p of running) mark(p.deadline, 'project');

  const isNew = !tasks.length && !projects.length && !habits.length && !notes.length;

  return (
    <>
      <PageHead wideTitle title={longDate(today)} sub={summary(profile, late.length, dueToday)} tools={<NewTaskButton projects={projects} />} />
      <main className="wrap page">
        {isNew ? (
          <div className="awal">
            <section className="blok kuning">
              <h2>Tulis tugas pertama</h2>
              <p className="small muted">Beri tanggal kalau ada tenggat atau jadwalnya.</p>
              <NewTaskButton projects={projects} />
            </section>
            <section className="blok ungu">
              <h2>Kelompokkan jadi proyek</h2>
              <p className="small muted">Tugas di dalamnya jadi hitungan kemajuan proyek.</p>
              <Link className="btn polos" href="/projects">
                Buat proyek
              </Link>
            </section>
            <section className="blok hijau">
              <h2>Mulai satu kebiasaan</h2>
              <p className="small muted">Tandai tiap hari, Corely menghitung hari beruntunnya.</p>
              <Link className="btn polos" href="/habits">
                Buat kebiasaan
              </Link>
            </section>
          </div>
        ) : (
          <div className="split">
            <div className="lembar">
              <AgendaList tasks={agendaTasks} projects={projects} deadlines={deadlines} today={today} />
              <p className="kaki">
                <Link className="link" href="/tasks">
                  {late.length > MAX_LATE
                    ? `Buka semua tugas, termasuk ${late.length - MAX_LATE} terlambat lainnya`
                    : open.length
                      ? `Buka semua ${open.length} tugas aktif`
                      : 'Buka halaman Tugas'}
                </Link>
              </p>
            </div>

            <div className="tumpuk">
              <Block tone="biru" title="Dua minggu ini" href="/calendar" more="Kalender">
                <div className="fort">
                  {['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map((d) => (
                    <span key={d} className="wd">
                      {d}
                    </span>
                  ))}
                  {Array.from({ length: 14 }, (_, i) => addDays(mondayOf(today), i)).map((iso) => {
                    const kinds = [...(marks.get(iso) ?? [])];
                    return (
                      <Link
                        key={iso}
                        href={`/calendar?tanggal=${iso}`}
                        className={iso < today ? 'past' : undefined}
                        aria-current={iso === today ? 'date' : undefined}
                        aria-label={`${longDate(iso)}, ${kinds.length ? kinds.map((k) => KIND_LABELS[k]).join(', ') : 'tidak ada agenda'}`}
                      >
                        {Number(iso.slice(8))}
                        <span className="marks">
                          {kinds.map((k) => (
                            <i key={k} className={`sq ${k}`} />
                          ))}
                        </span>
                      </Link>
                    );
                  })}
                </div>
                <div className="legend">
                  {Object.entries(KIND_LABELS).map(([k, label]) => (
                    <span key={k} className="kind">
                      <i className={`sq ${k}`} />
                      {label}
                    </span>
                  ))}
                </div>
              </Block>

              <Block tone="hijau" title="Kebiasaan hari ini" href="/habits" more={habits.length ? 'Riwayat' : 'Mulai satu'}>
                {habits.length ? <HabitList habits={habits} /> : <p className="kaki">Belum ada kebiasaan yang dipantau.</p>}
              </Block>

              <Block tone="ungu" title="Proyek berjalan" href="/projects" more={running.length ? `Semua (${running.length})` : 'Buat proyek'}>
                {running.length ? (
                  <ul className="lines">
                    {running.slice(0, 4).map((p) => {
                      const own = tasks.filter((t) => t.projectId === p.id);
                      const done = own.filter((t) => t.status === 'COMPLETED').length;
                      return (
                        <li key={p.id} className="stack">
                          <div className="baris">
                            <Link href={`/projects/${p.id}`}>{p.name}</Link>
                            <span className="small muted num">{own.length ? `${done} dari ${own.length}` : 'Belum ada tugas'}</span>
                          </div>
                          <div className="meter">
                            <i style={{ '--v': own.length ? done / own.length : 0 } as CSSProperties} />
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="kaki">Belum ada proyek yang berjalan.</p>
                )}
              </Block>

              <Block tone="pucat" title="Catatan terbaru" href="/notes" more={notes.length ? 'Semua' : 'Tulis catatan'}>
                {notes.length ? (
                  <ul className="lines">
                    {notes.slice(0, 3).map((n) => (
                      <li key={n.id}>
                        <Link href={`/notes?id=${n.id}`}>{n.title}</Link>
                        <span className="small muted">{noteCategoryLabel(n.category)}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="kaki">Belum ada catatan.</p>
                )}
              </Block>
            </div>
          </div>
        )}
      </main>
    </>
  );
}

/** Tenggat terdekat dulu, yang tanpa tenggat di bawah. */
const byDeadline = (a: { deadline?: string }, b: { deadline?: string }) => (a.deadline ?? '9').localeCompare(b.deadline ?? '9');

function summary(profile: Profile | null, late: number, dueToday: number) {
  const hour = wibNow().getUTCHours();
  const part = hour < 11 ? 'pagi' : hour < 15 ? 'siang' : hour < 18 ? 'sore' : 'malam';
  const who = profile?.nickname || profile?.name;
  const state =
    late && dueToday
      ? `${late} tugas terlambat, ${dueToday} menunggu hari ini.`
      : late
        ? `${late} tugas terlambat, tidak ada yang menunggu hari ini.`
        : dueToday
          ? `${dueToday} tugas menunggu hari ini.`
          : 'Tidak ada tugas yang menunggu hari ini.';
  return `Selamat ${part}${who ? `, ${who}` : ''}. ${state}`;
}

function Block({ tone, title, href, more, children }: { tone: string; title: string; href: string; more: string; children: ReactNode }) {
  return (
    <section className={`blok ${tone}`}>
      <header className="kepala">
        <h2>{title}</h2>
        <Link className="link" href={href}>
          {more}
        </Link>
      </header>
      {children}
    </section>
  );
}
