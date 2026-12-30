'use client';

import { useMemo, useState, type CSSProperties } from 'react';
import Link from 'next/link';
import type { Habit, Project, Task } from '@repo/types';
import { PageHead } from '@/components/page-head';
import { NewTaskButton } from '@/components/tasks/new-task-button';
import { fromISO } from '@/lib/calendar-range';
import { mondayOf } from '@/lib/date-label';
import { deriveProjectStatus, projectProgress } from '@/lib/project-status';
import { taskSeries, type Period } from '@/lib/task-series';
import { TaskChart } from './task-chart';
import { TaskHeatmap } from './task-heatmap';

const PERIODS: [Period, string][] = [
  ['daily', 'Harian'],
  ['weekly', 'Mingguan'],
  ['monthly', 'Bulanan'],
];

export function AnalyticsClient({
  tasks,
  workingTasks,
  projects,
  habits,
  today,
}: {
  /** Termasuk yang sudah dihapus tapi masih dalam masa simpan: yang pernah selesai tetap dihitung. */
  tasks: Task[];
  workingTasks: Task[];
  projects: Project[];
  habits: Habit[];
  today: string;
}) {
  const [period, setPeriod] = useState<Period>('daily');
  // Hari ini dari server (WIB), supaya grafik server dan browser sama.
  const series = useMemo(() => taskSeries(tasks, period, fromISO(today)), [tasks, period, today]);

  const completed = tasks.filter((t) => t.status === 'COMPLETED').length;
  const open = workingTasks.filter((t) => t.status !== 'COMPLETED');
  const late = open.filter((t) => t.dueDate && t.dueDate < today).length;
  const rate = completed + open.length ? Math.round((completed / (completed + open.length)) * 100) : 0;
  const thisWeek = tasks.filter((t) => t.completedAt && t.completedAt >= mondayOf(today)).length;

  const running = projects
    .filter((p) => deriveProjectStatus(p, workingTasks) === 'IN_PROGRESS')
    .map((p) => ({ id: p.id, name: p.name, progress: projectProgress(p, workingTasks) }))
    .sort((a, b) => b.progress - a.progress);
  const average = running.length ? Math.round(running.reduce((sum, p) => sum + p.progress, 0) / running.length) : 0;
  const longest = Math.max(1, ...habits.map((h) => h.longestStreak));

  return (
    <>
      <PageHead title="Analitik" sub={thisWeek ? `${thisWeek} tugas selesai minggu ini` : 'Belum ada tugas selesai minggu ini'} />
      <main className="wrap page">
        {completed + open.length === 0 ? (
          <section className="lembar">
            <h2>Tugas selesai dan dibuat</h2>
            <div className="hantu diam">
              {[40, 72, 56, 100, 34, 84, 62].map((h) => (
                <i key={h} style={{ height: `${h}%` }} />
              ))}
              <div className="tengah kosong">
                <b>Grafiknya belum ada isinya</b>
                Muncul setelah kamu membuat tugas pertama.
                <div className="saran">
                  <NewTaskButton projects={projects} />
                </div>
              </div>
            </div>
          </section>
        ) : (
          <div className="bento">
            <section className="lembar b8">
              <div className="judul-grafik">
                <h2>Tugas selesai dan dibuat</h2>
                <span className="kind">
                  <i className="sq selesai" />
                  Selesai
                </span>
                <span className="kind">
                  <i className="sq dibuat" />
                  Dibuat
                </span>
                <div className="pilih" role="group" aria-label="Rentang">
                  {PERIODS.map(([value, label]) => (
                    <button key={value} type="button" aria-pressed={period === value} onClick={() => setPeriod(value)}>
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              <TaskChart series={series} period={period} />
            </section>

            <div className="tumpuk b4 dua-baris">
              <section className="blok hijau fakta">
                <h2>Tugas selesai</h2>
                <p className="angka">{completed}</p>
                <p>{rate}% dari semua tugas yang masih tersimpan</p>
                <div className="banding" aria-hidden>
                  <i style={{ '--v': completed } as CSSProperties} />
                  <i style={{ '--v': open.length } as CSSProperties} />
                </div>
              </section>
              <section className="blok kuning fakta">
                <h2>Belum selesai</h2>
                <p className="angka">{open.length}</p>
                <p>
                  {late ? `${late} sudah lewat tanggalnya. ` : open.length ? 'Tidak ada yang terlambat. ' : 'Semua sudah beres. '}
                  {open.length > 0 && (
                    <Link className="link" href="/tasks">
                      Buka daftarnya
                    </Link>
                  )}
                </p>
              </section>
            </div>

            <section className="blok ungu b6">
              <h2>{running.length ? `Proyek berjalan, rata-rata ${average}%` : 'Proyek berjalan'}</h2>
              {running.length ? (
                <div className="jalur">
                  {running.map((p) => (
                    <div key={p.id}>
                      <div className="baris">
                        <Link href={`/projects/${p.id}`}>{p.name}</Link>
                        <span className="num">{p.progress}%</span>
                      </div>
                      <div className="meter">
                        <i style={{ '--v': p.progress / 100 } as CSSProperties} />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="kaki">Belum ada proyek yang berjalan.</p>
              )}
            </section>
            <section className="blok hijau b6">
              <h2>Hari beruntun dan rekornya</h2>
              {habits.length ? (
                <div className="jalur">
                  {habits.map((h) => (
                    <div key={h.id}>
                      <div className="baris">
                        <span>{h.name}</span>
                        <span className="num">
                          {h.streak} dari {h.longestStreak} hari
                        </span>
                      </div>
                      <div className="rekor" style={{ '--w': `${Math.max(4, (h.longestStreak / longest) * 100)}%` } as CSSProperties}>
                        <i style={{ '--v': h.longestStreak ? h.streak / h.longestStreak : 0 } as CSSProperties} />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="kaki">Belum ada kebiasaan yang dipantau.</p>
              )}
            </section>

            <TaskHeatmap tasks={tasks} projects={projects} today={today} />
          </div>
        )}
      </main>
    </>
  );
}
