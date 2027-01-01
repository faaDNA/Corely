'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Project, Task } from '@repo/types';
import { PageHead } from '@/components/page-head';
import { KIND_LABELS, type AgendaKind } from '@/components/tasks/kinds';
import { useTaskBoard } from '@/components/tasks/use-task-board';
import { fromISO, monthCellsFor, shiftMonth, toISO } from '@/lib/calendar-range';
import { addDays, longDate, mondayOf, monthYear, shortDate, weekdayFull } from '@/lib/date-label';
import { groupBy } from '@/lib/task-sort';

type View = 'month' | 'week' | 'day';
type Agenda = { id: string; title: string; date: string; time?: string; kind: AgendaKind; project?: string };

const VIEWS: [View, string][] = [
  ['month', 'Bulan'],
  ['week', 'Minggu'],
  ['day', 'Hari'],
];

/** Kalender murni agregasi: turunan tugas aktif dan proyek yang belum diarsipkan. Yang berjam di atas, batas proyek di bawah. */
function deriveAgenda(tasks: Task[], projects: Project[]): Agenda[] {
  const names = new Map(projects.map((p) => [p.id, p.name]));
  return [
    ...tasks
      .filter((t) => t.dueDate && t.status !== 'COMPLETED')
      .map((t) => ({ id: t.id, title: t.title, date: t.dueDate!, time: t.dueTime, kind: t.dateMode ?? 'deadline', project: t.projectId && names.get(t.projectId) }) as Agenda)
      .sort((a, b) => (a.time ?? '99').localeCompare(b.time ?? '99')),
    ...projects.filter((p) => p.deadline && !p.archived).map((p) => ({ id: p.id, title: p.name, date: p.deadline!, kind: 'project' as const })),
  ];
}

// today dari server (WIB): new Date() saat render beda antara server UTC dan browser pukul 00.00 sampai 07.00 WIB.
export function CalendarClient({ tasks: initialTasks, projects, today, initialDate }: { tasks: Task[]; projects: Project[]; today: string; initialDate: string }) {
  const board = useTaskBoard(initialTasks, projects, today);
  const byDate = new Map(groupBy(deriveAgenda(board.tasks, projects), (a) => a.date));
  const [view, setView] = useState<View>('month');
  /** Satu tanggal di dalam bulan atau minggu yang tampil. */
  const [cursor, setCursor] = useState(initialDate);
  const [selected, setSelected] = useState(initialDate);
  const list = useRef<HTMLElement>(null);

  const cells =
    view === 'week' ? Array.from({ length: 7 }, (_, i) => addDays(mondayOf(cursor), i)) : view === 'month' ? monthCellsFor(fromISO(cursor)).map(toISO) : [];
  const agenda = byDate.get(selected) ?? [];

  function goTo(iso: string) {
    setCursor(iso);
    setSelected(iso);
  }
  function move(step: number) {
    if (view === 'day') goTo(addDays(selected, step));
    else setCursor(view === 'week' ? addDays(cursor, step * 7) : toISO(shiftMonth(fromISO(cursor), step)));
  }
  function pick(iso: string) {
    setSelected(iso);
    // Layar sempit: agendanya di bawah kalender, tunjukkan.
    if (innerWidth <= 896) requestAnimationFrame(() => list.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
  }

  return (
    <>
      <PageHead title="Kalender" sub="Terisi sendiri dari tanggal tugas dan proyek" />
      <main className={view === 'day' ? 'wrap page hari' : 'wrap page'}>
        <div className="split">
          <section className="lembar" aria-label="Kalender">
            <div className="cal-bar">
              <h2 aria-live="polite">{view === 'day' ? shortDate(selected) : monthYear(cursor)}</h2>
              <button type="button" className="icon-btn" onClick={() => move(-1)} aria-label="Sebelumnya">
                <ChevronLeft className="ic" aria-hidden />
              </button>
              <button type="button" className="icon-btn" onClick={() => move(1)} aria-label="Berikutnya">
                <ChevronRight className="ic" aria-hidden />
              </button>
              <button type="button" className="btn polos" onClick={() => goTo(today)}>
                Hari ini
              </button>
              <div className="pilih" role="group" aria-label="Tampilan">
                {VIEWS.map(([v, label]) => (
                  <button
                    key={v}
                    type="button"
                    aria-pressed={view === v}
                    onClick={() => {
                      setView(v);
                      setCursor(selected);
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            {view !== 'day' && (
              <div className={`cal ${view}`}>
                {['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map((d) => (
                  <div key={d} className="wd">
                    {d}
                  </div>
                ))}
                {cells.map((iso) => {
                  const items = byDate.get(iso) ?? [];
                  const max = view === 'week' ? items.length : 2;
                  const out = view === 'month' && iso.slice(0, 7) !== cursor.slice(0, 7);
                  return (
                    <button
                      key={iso}
                      type="button"
                      className={`cell${out ? ' out' : ''}${iso === today ? ' is-today' : ''}`}
                      aria-pressed={iso === selected}
                      aria-label={`${longDate(iso)}, ${items.length ? `${items.length} agenda` : 'tidak ada agenda'}`}
                      onClick={() => pick(iso)}
                    >
                      <span className="d">{Number(iso.slice(8))}</span>
                      {items.slice(0, max).map((a) => (
                        <span key={a.id} className={`ev ${a.kind}`}>
                          {view === 'week' && a.time && <b>{a.time}</b>}
                          {a.title}
                        </span>
                      ))}
                      {items.length > max && <span className="more">{items.length - max} lagi</span>}
                    </button>
                  );
                })}
              </div>
            )}
            <div className="legend">
              {Object.entries(KIND_LABELS).map(([k, label]) => (
                <span key={k} className="kind">
                  <i className={`sq ${k}`} />
                  {label}
                </span>
              ))}
            </div>
          </section>

          <section className="blok biru agenda" ref={list}>
            <h2 className="besar" aria-live="polite">
              <b>{Number(selected.slice(8))}</b>
              <span>
                {weekdayFull(selected)}
                <br />
                {monthYear(selected)}
              </span>
            </h2>
            {selected >= today && <div className="agenda-baru">{board.adder({ due: selected })}</div>}
            {agenda.length ? (
              <ul>
                {agenda.map((a) => (
                  <li key={a.id} className={a.id === board.flash ? 'baru' : undefined}>
                    {a.kind === 'project' ? (
                      <Link href={`/projects/${a.id}`}>{a.title}</Link>
                    ) : (
                      <button type="button" className="title" data-buka={a.id} onClick={() => board.open(a.id)}>
                        <span className="judul">{a.title}</span>
                      </button>
                    )}
                    <span className="kind">
                      <i className={`sq ${a.kind}`} />
                      {KIND_LABELS[a.kind]}
                      {a.time && ` ${a.time}`}
                      {a.project && `, ${a.project}`}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="kaki">Tidak ada agenda di tanggal ini.</p>
            )}
          </section>
        </div>
      </main>
      {board.panel}
    </>
  );
}
