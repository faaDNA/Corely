'use client';

import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent } from 'react';
import Link from 'next/link';
import { Check } from 'lucide-react';
import type { Project, Task } from '@repo/types';
import { longDate, shortDate } from '@/lib/date-label';
import { addDays, buildHeatmap, heatLevel, heatmapYears } from '@/lib/task-heatmap';
import { groupBy } from '@/lib/task-sort';

const ARROWS: Record<string, number> = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -7, ArrowRight: 7 };

/** `today` (WIB) dari server supaya HTML server = browser. */
export function TaskHeatmap({ tasks, projects, today }: { tasks: Task[]; projects: Project[]; today: string }) {
  const thisYear = Number(today.slice(0, 4));
  const [year, setYear] = useState(thisYear);
  const [selected, setSelected] = useState<string | null>(null);
  /** Satu-satunya kotak yang bisa dicapai Tab; sisanya lewat tombol panah. */
  const [cursor, setCursor] = useState(today);
  const scroller = useRef<HTMLDivElement>(null);

  const completedDates = useMemo(() => tasks.flatMap((t) => t.completedAt ?? []), [tasks]);
  const years = useMemo(() => heatmapYears(completedDates, today), [completedDates, today]);
  // Tahun ini = setahun terakhir (seperti GitHub), supaya awal Januari tidak tampil kosong.
  const { from, to, weeks, months, total, max } = useMemo(
    () => buildHeatmap(completedDates, year === thisYear ? 'last' : year, today),
    [completedDates, year, thisYear, today]
  );

  // Layar sempit: mulai dari ujung terbaru, bukan dari Januari.
  useEffect(() => {
    if (scroller.current) scroller.current.scrollLeft = scroller.current.scrollWidth;
  }, [year]);

  function pickYear(next: number) {
    setYear(next);
    setSelected(null);
    setCursor(next === thisYear ? today : `${next}-12-31`);
  }

  function onClick(e: MouseEvent) {
    const date = (e.target as HTMLElement).dataset.date;
    if (!date) return;
    setCursor(date);
    setSelected(date === selected ? null : date);
  }

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const step = ARROWS[e.key];
    if (!step) return;
    e.preventDefault();
    const next = addDays(cursor, step);
    if (next < from || next > to) return;
    setCursor(next);
    e.currentTarget.querySelector<HTMLElement>(`[data-date="${next}"]`)?.focus();
  }

  return (
    <section className="lembar b12 setahun" aria-labelledby="judul-setahun">
      <div>
        <h2 id="judul-setahun">
          {total} tugas selesai {year === thisYear ? 'dalam setahun terakhir' : `di tahun ${year}`}
        </h2>
        <div className="gulir" ref={scroller}>
          <div
            className={selected ? 'heat picked' : 'heat'}
            role="group"
            aria-label="Tugas selesai per hari. Tombol panah untuk berpindah hari, Enter untuk melihat tugasnya."
            onClick={onClick}
            onKeyDown={onKeyDown}
          >
            {['Sen', 'Rab', 'Jum'].map((d, i) => (
              <span key={d} className="w" style={{ gridRow: i * 2 + 2 }} aria-hidden>
                {d}
              </span>
            ))}
            {months.map((m) => (
              <span key={m.col} className="m" style={{ gridColumn: `${m.col + 2} / span 3` }} aria-hidden>
                {m.label}
              </span>
            ))}
            {weeks.flatMap((week, w) =>
              week.map((cell, d) => {
                if (!cell) return null;
                const label = `${shortDate(cell.date)}: ${cell.count} tugas selesai`;
                return (
                  <button
                    key={cell.date}
                    type="button"
                    className={`l${heatLevel(cell.count, max)}`}
                    style={{ gridArea: `${d + 2} / ${w + 2}` }}
                    data-date={cell.date}
                    tabIndex={cell.date === cursor ? 0 : -1}
                    title={label}
                    aria-label={label}
                    aria-pressed={cell.date === selected}
                  />
                );
              }),
            )}
          </div>
        </div>
        <div className="kunci">
          Klik kotak untuk melihat tugas yang selesai hari itu.
          <span>
            Sedikit
            {[0, 1, 2, 3, 4].map((level) => (
              <i key={level} style={{ '--c': `var(--heat-${level})` } as CSSProperties} />
            ))}
            Banyak
          </span>
        </div>
        <div aria-live="polite">{selected && <DayActivity date={selected} tasks={tasks} projects={projects} />}</div>
      </div>

      <div className="tahun" role="group" aria-label="Pilih tahun">
        {years.map((y) => (
          <button key={y} type="button" aria-pressed={year === y} onClick={() => pickYear(y)}>
            {y}
          </button>
        ))}
      </div>
    </section>
  );
}

/** Tugas yang selesai pada satu hari, dikelompokkan per proyek. */
function DayActivity({ date, tasks, projects }: { date: string; tasks: Task[]; projects: Project[] }) {
  const names = new Map(projects.map((p) => [p.id, p.name]));
  const groups = groupBy(
    tasks.filter((t) => t.completedAt === date),
    (t) => (t.projectId && names.has(t.projectId) ? t.projectId : ''),
  );
  return (
    <div className="harinya">
      <h3>{longDate(date)}</h3>
      {groups.length === 0 ? (
        <p>Tidak ada tugas yang selesai pada tanggal ini.</p>
      ) : (
        <ul>
          {groups.map(([id, list]) => (
            <li key={id}>
              <p>
                {list.length} tugas {id ? <>di <Link href={`/projects/${id}`}>{names.get(id)}</Link></> : 'tanpa proyek'}
              </p>
              <ul>
                {list.map((t) => (
                  <li key={t.id}>
                    <Check className="ic" aria-hidden />
                    <span>
                      {t.title}
                      {t.deletedAt && <span className="muted"> (sudah dihapus)</span>}
                    </span>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
