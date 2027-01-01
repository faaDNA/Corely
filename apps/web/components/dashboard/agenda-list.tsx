'use client';

import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import type { Project, Task } from '@repo/types';
import { DeadlineLine } from '@/components/projects/project-parts';
import { DayGroup } from '@/components/tasks/task-line';
import { useTaskBoard } from '@/components/tasks/use-task-board';
import { byDue, byNewest, groupBy } from '@/lib/task-sort';

/** Yang terlambat dibatasi supaya hari ini tetap terlihat tanpa menggulir. */
const MAX_LATE = 5;
const MAX_NEXT = 5;
const MAX_UNDATED = 5;
const WEIGHT = { HIGH: 0, MEDIUM: 1, LOW: 2 };

/**
 * Kolom kiri dashboard: tambah tugas, lalu yang terlambat, hari ini, dan yang terdekat berikutnya, plus batas proyek.
 * Di bawahnya tugas tanpa tanggal, yang bisa langsung dijadwalkan hari ini.
 */
export function AgendaList({ tasks: initial, projects, deadlines, today }: { tasks: Task[]; projects: Project[]; deadlines: Project[]; today: string }) {
  const board = useTaskBoard(initial, projects, today);
  const { row, isNew } = board;

  const active = board.tasks.filter(board.isActive);
  const dated = active.filter((t) => t.dueDate).sort(byDue);
  const late = dated.filter((t) => t.dueDate! < today);
  const byDay = new Map(
    groupBy([...late.slice(-MAX_LATE), ...dated.filter((t) => t.dueDate === today), ...dated.filter((t) => t.dueDate! > today).slice(0, MAX_NEXT)], (t) => t.dueDate!),
  );
  const days = [...new Set([today, ...byDay.keys(), ...deadlines.map((p) => p.deadline!)])].sort();
  // Yang baru ditulis di atas, sisanya menurut prioritas.
  const undated = active
    .filter((t) => !t.dueDate)
    .sort((a, b) => Number(isNew(b)) - Number(isNew(a)) || (isNew(a) ? 0 : WEIGHT[a.priority] - WEIGHT[b.priority]) || byNewest(a, b));
  const finished = board.tasks.filter((t) => !board.isActive(t));
  const total = board.tasks.filter((t) => t.status === 'TODO').length;
  const hiddenLate = late.length - MAX_LATE;

  return (
    <div className="tumpuk">
      <div className="lembar">
        {board.adder()}
        {days.map((iso) => {
          const list = byDay.get(iso) ?? [];
          const ends = deadlines.filter((p) => p.deadline === iso);
          return (
            <DayGroup key={iso} iso={iso} today={today}>
              {list.map((t) => row(t, { showProject: true }))}
              {ends.map((p) => (
                <DeadlineLine key={p.id} project={p} today={today} href={`/projects/${p.id}`} />
              ))}
              {!list.length && !ends.length && (
                <li className="kosong pendek">
                  <b>Hari ini kosong</b>
                  {undated.length ? 'Pilih satu dari daftar di bawah, atau tulis yang baru.' : 'Tulis yang baru di atas.'}
                </li>
              )}
            </DayGroup>
          );
        })}
        {finished.length > 0 && (
          <details className="kelar">
            <summary>
              <ChevronRight className="ic" aria-hidden />
              {finished.length} selesai hari ini
            </summary>
            <ul className="rows">{finished.map((t) => row(t, { showProject: true }))}</ul>
          </details>
        )}
        {hiddenLate > 0 && (
          <p className="kaki">
            <Link className="link" href="/tasks">
              {hiddenLate} tugas terlambat lainnya
            </Link>
          </p>
        )}
      </div>

      {undated.length > 0 ? (
        <section className="blok pucat">
          <header className="kepala">
            <h2>Tanpa tanggal</h2>
            <Link className="link" href="/tasks">
              {total ? `Semua ${total} tugas aktif` : 'Semua tugas'}
            </Link>
          </header>
          <ul className="rows">{undated.slice(0, MAX_UNDATED).map((t) => row(t, { showProject: true, aside: 'today' }))}</ul>
          {undated.length > MAX_UNDATED && (
            <p className="kaki">
              <Link className="link" href="/tasks">
                {undated.length - MAX_UNDATED} lagi tanpa tanggal
              </Link>
            </p>
          )}
        </section>
      ) : (
        total > 0 && (
          <p className="kaki">
            <Link className="link" href="/tasks">
              Semua {total} tugas aktif
            </Link>
          </p>
        )
      )}
      {board.panel}
    </div>
  );
}
