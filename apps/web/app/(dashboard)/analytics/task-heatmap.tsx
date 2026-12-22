'use client';

import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';
import Link from 'next/link';
import { Check } from 'lucide-react';
import { cn } from '@repo/ui';
import type { Project, Task } from '@repo/types';
import { humanDate } from '@/lib/date-label';
import { addDays, buildHeatmap, heatLevel, heatmapYears, levelLabel } from '@/lib/task-heatmap';

// Satu hue Hijau Selesai (#10b981): terang → tua di tema terang, tua → terang di tema gelap.
const LEVEL_CLASS = [
  'bg-slate-100 dark:bg-slate-800',
  'bg-emerald-200 dark:bg-emerald-900',
  'bg-emerald-400 dark:bg-emerald-700',
  'bg-emerald-600 dark:bg-emerald-500',
  'bg-emerald-800 dark:bg-emerald-300',
];
const DAY_LABELS = ['Sen', '', 'Rab', '', 'Jum', '', ''];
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

  const columns = { gridTemplateColumns: `28px repeat(${weeks.length}, minmax(11px, 1fr))` };

  return (
    <section
      aria-labelledby="heatmap-title"
      className="flex min-w-0 flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/60 lg:flex-row lg:gap-6"
    >
      <div className="min-w-0 flex-1">
        <h2 id="heatmap-title" className="mb-3 text-sm font-semibold text-slate-900 dark:text-white">
          {total} tugas selesai {year === thisYear ? 'dalam setahun terakhir' : `di tahun ${year}`}
        </h2>

        <div ref={scroller} className="overflow-x-auto pb-2">
          <div className="min-w-[780px] p-0.5">
            <div aria-hidden="true" className="mb-1 grid gap-[3px] text-[11px] text-slate-500 dark:text-slate-400" style={columns}>
              {months.map((m) => (
                <span key={m.col} className="row-start-1 whitespace-nowrap" style={{ gridColumn: `${m.col + 2} / span 2` }}>
                  {m.label}
                </span>
              ))}
            </div>
            <div
              role="group"
              aria-label="Tugas selesai per hari. Tombol panah untuk berpindah hari, Enter untuk melihat tugasnya."
              className="grid grid-flow-col gap-[3px]"
              style={{ ...columns, gridTemplateRows: 'repeat(7, auto)' }}
              onClick={onClick}
              onKeyDown={onKeyDown}
            >
              {DAY_LABELS.map((d, i) => (
                <span key={i} aria-hidden="true" className="flex h-0 items-center self-center text-[11px] text-slate-500 dark:text-slate-400">
                  {d}
                </span>
              ))}
              {weeks.flatMap((week, w) =>
                week.map((cell, d) => {
                  if (!cell) return <span key={`${w}-${d}`} />;
                  const label = `${humanDate(cell.date, today)}: ${cell.count} tugas selesai`;
                  return (
                    <button
                      key={cell.date}
                      type="button"
                      data-date={cell.date}
                      tabIndex={cell.date === cursor ? 0 : -1}
                      title={label}
                      aria-label={label}
                      aria-pressed={cell.date === selected}
                      className={cn(
                        'aspect-square rounded-[3px] transition-opacity motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600',
                        LEVEL_CLASS[heatLevel(cell.count, max)],
                        // Ala GitHub: hari terpilih tetap menyala, sisanya diredupkan.
                        selected && cell.date !== selected && 'opacity-40'
                      )}
                    />
                  );
                })
              )}
            </div>
          </div>
        </div>

        <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
          <p>Klik kotak untuk melihat tugas yang selesai hari itu.</p>
          <div className="flex items-center gap-1">
            <span className="mr-1">Sedikit</span>
            {LEVEL_CLASS.map((c, i) => (
              <span key={c} role="img" aria-label={levelLabel(i, max) || 'tidak terpakai'} title={levelLabel(i, max) || undefined} className={cn('h-3 w-3 rounded-[3px]', c)} />
            ))}
            <span className="ml-1">Banyak</span>
          </div>
        </div>

        <div aria-live="polite">
          {selected && <DayActivity date={selected} today={today} tasks={tasks} projects={projects} />}
        </div>
      </div>

      <div role="group" aria-label="Pilih tahun" className="order-first flex gap-1 overflow-x-auto lg:order-none lg:w-28 lg:shrink-0 lg:flex-col">
        {years.map((y) => (
          <button
            key={y}
            type="button"
            aria-pressed={year === y}
            onClick={() => pickYear(y)}
            className={cn(
              'rounded-lg px-4 py-2 text-left text-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600',
              year === y
                ? 'bg-blue-600 text-white focus-visible:ring-white'
                : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200'
            )}
          >
            {y}
          </button>
        ))}
      </div>
    </section>
  );
}

/** Tugas yang selesai pada satu hari, dikelompokkan per proyek dalam garis waktu. */
function DayActivity({ date, today, tasks, projects }: { date: string; today: string; tasks: Task[]; projects: Project[] }) {
  const groups = new Map<string, Task[]>();
  for (const t of tasks) {
    if (t.completedAt !== date) continue;
    const key = projects.some((p) => p.id === t.projectId) ? t.projectId! : '';
    groups.set(key, [...(groups.get(key) ?? []), t]);
  }

  return (
    <div className="mt-5">
      <h3 className="flex items-center gap-3 text-xs font-semibold text-slate-900 dark:text-white">
        {humanDate(date, today)}
        <span aria-hidden="true" className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
      </h3>
      {groups.size === 0 ? (
        <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">Tidak ada tugas yang selesai pada tanggal ini.</p>
      ) : (
        <ol className="ml-3 mt-3 border-l border-slate-200 dark:border-slate-800">
          {[...groups].map(([projectId, list]) => (
            <li key={projectId} className="relative pb-5 pl-7 last:pb-1">
              <span aria-hidden="true" className="absolute -left-3 top-0 flex h-6 w-6 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400">
                <Check className="h-3.5 w-3.5" />
              </span>
              <p className="pt-0.5 text-sm text-slate-900 dark:text-white">
                Menyelesaikan {list.length} tugas{' '}
                {projectId ? (
                  <>
                    di{' '}
                    <Link href={`/projects/${projectId}`} className="font-semibold underline hover:text-blue-600 dark:hover:text-blue-400">
                      {projects.find((p) => p.id === projectId)?.name}
                    </Link>
                  </>
                ) : (
                  'tanpa proyek'
                )}
              </p>
              <ul className="mt-2 divide-y divide-slate-200 dark:divide-slate-800">
                {list.map((t) => (
                  <li key={t.id} className="py-2 text-sm">
                    <p className="break-words text-slate-800 dark:text-slate-200">
                      {t.title}
                      {t.deletedAt && <span className="ml-2 text-xs text-slate-500 dark:text-slate-400">(sudah dihapus)</span>}
                    </p>
                    {t.description && (
                      <p className="mt-0.5 line-clamp-2 break-words text-xs text-slate-500 dark:text-slate-400">{t.description}</p>
                    )}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
