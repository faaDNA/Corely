'use client';

import { useRef, useState } from 'react';
import type { Project, Task } from '@repo/types';
import { deleteTask, restoreTask, saveTask, toggleTask } from '@/app/(app)/(dashboard)/tasks/actions';
import { toast } from '@/components/toast';
import { shortDate } from '@/lib/date-label';
import { isoWIB } from '@/lib/day';
import { projectCount } from '@/lib/project-status';
import { useList } from '@/lib/use-list';
import { KIND_LABELS } from './kinds';
import { TaskAdd, type TaskDraft } from './task-add';
import type { DateValue } from './task-date';
import { TaskDetail } from './task-detail';
import { DeleteButton, TaskLine } from './task-line';

/** Yang baru dicentang diam dulu di tempatnya, supaya salah centang mudah dibatalkan. */
const HOLD_MS = 1600;
const LEAVE_MS = 180;

/**
 * Papan tugas: daftar, baris, kotak tambah, dan panel rincian beserta semua aksinya. Dipakai Dashboard, Tugas, Proyek,
 * dan Kalender supaya tugas berperilaku sama di mana pun. Perubahan langsung terlihat dan dikembalikan bila server menolak.
 */
export function useTaskBoard(initial: Task[], projects: Project[], today: string) {
  const { items, find, commit } = useList(initial);
  const [held, setHeld] = useState<Record<string, 'tahan' | 'pergi'>>({});
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const [flash, setFlash] = useState<string>();
  const [openId, setOpenId] = useState<string>();
  /** Dibuat sejak halaman ini dibuka. */
  const fresh = useRef(new Set<string>());

  const tasks = items.filter((t) => !t.deletedAt);
  /** Masih di daftar aktif, termasuk yang baru dicentang dan belum pindah. */
  const isActive = (t: Task) => t.status === 'TODO' || t.id in held;

  function release(id: string) {
    clearTimeout(timers.current.get(id));
    setHeld(({ [id]: _, ...rest }) => rest);
  }
  function hold(id: string) {
    setHeld((h) => ({ ...h, [id]: 'tahan' }));
    timers.current.set(
      id,
      setTimeout(() => {
        setHeld((h) => ({ ...h, [id]: 'pergi' }));
        timers.current.set(id, setTimeout(() => release(id), LEAVE_MS));
      }, HOLD_MS),
    );
  }
  function blink(id: string) {
    setFlash(id);
    setTimeout(() => setFlash((now) => (now === id ? undefined : now)), 1000);
  }
  const retry = (message: string, again: () => void) => toast(message, 'error', { action: { label: 'Coba lagi', onClick: again } });

  /** Tanpa pesan: pemanggilnya yang memberi tahu bila gagal. */
  const store = (task: Task) => commit(task.id, task, () => saveTask(task));

  async function toggle(id: string) {
    const task = find(id);
    if (!task) return;
    const done = task.status !== 'COMPLETED';
    if (done) hold(id);
    else release(id);
    const failed = await commit(id, { ...task, status: done ? 'COMPLETED' : 'TODO', completedAt: done ? isoWIB() : undefined }, () => toggleTask(id, done));
    if (failed) {
      release(id);
      return retry(failed, () => void toggle(id));
    }
    const isDone = () => find(id)?.status === 'COMPLETED';
    if (done && isDone()) toast('Selesai. Dipindah ke daftar Selesai.', 'success', { action: { label: 'Urungkan', onClick: () => isDone() && void toggle(id) } });
  }

  async function patch(id: string, change: Partial<Task>): Promise<void> {
    const task = find(id);
    if (!task) return;
    const failed = await store({ ...task, ...change });
    if (failed) retry(failed, () => void patch(id, change));
  }

  async function setDate(id: string, next: DateValue, message?: string): Promise<void> {
    const task = find(id);
    if (!task) return;
    const old: DateValue = { dueDate: task.dueDate, dueTime: task.dueTime, dateMode: task.dateMode, dueInherited: task.dueInherited };
    const date: DateValue = { dueDate: next.dueDate, dueTime: next.dueTime, dateMode: next.dateMode, dueInherited: next.dueInherited };
    blink(id);
    const failed = await store({ ...task, ...date });
    if (failed) return retry(failed, () => void setDate(id, next, message));
    const says = date.dueDate ? `${KIND_LABELS[date.dateMode ?? 'deadline']} ${shortDate(date.dueDate)}${date.dueTime ? `, ${date.dueTime}` : ''}.` : 'Tanggal dihapus.';
    toast(message ?? says, 'success', { action: { label: 'Urungkan', onClick: () => void patch(id, old) } });
  }

  async function create(task: Task): Promise<void> {
    fresh.current.add(task.id);
    blink(task.id);
    const failed = await store(task);
    if (failed) return retry(failed, () => void create(task));
    toast(`Tersimpan di ${task.dueDate ? shortDate(task.dueDate) : 'Tanpa tanggal'}.`, 'success', { action: { label: 'Atur', onClick: () => setOpenId(task.id) } });
  }

  /** Hapus langsung tanpa konfirmasi; "Urungkan" memulihkannya (soft delete). */
  async function remove(id: string): Promise<void> {
    const task = find(id);
    if (!task) return;
    const gone = { ...task, deletedAt: isoWIB() };
    setOpenId((now) => (now === id ? undefined : now));
    const failed = await commit(id, gone, () => deleteTask(id));
    if (failed) return retry(failed, () => void remove(id));
    const restore = async (): Promise<void> => {
      const again = await commit(id, task, () => restoreTask(id));
      if (again) retry(again, () => void restore());
    };
    const counted = task.projectId && task.status === 'COMPLETED';
    const { done, total } = counted ? projectCount(task.projectId!, [...items.filter((t) => t.id !== id), gone]) : { done: 0, total: 0 };
    toast(counted ? `Tugas dihapus. Hitungan proyek tetap ${done} dari ${total}.` : 'Tugas dihapus.', 'success', { action: { label: 'Urungkan', onClick: () => void restore() } });
  }

  const projectOf = (t: Task) => projects.find((p) => p.id === t.projectId);

  function row(task: Task, o: { showProject?: boolean; showDate?: boolean; showFinished?: boolean; brief?: boolean; aside?: 'delete' | 'today' } = {}) {
    const state = [openId === task.id && 'dibuka', flash === task.id && 'baru', held[task.id] === 'pergi' && 'pergi'].filter(Boolean).join(' ');
    return (
      <TaskLine
        key={task.id}
        task={task}
        today={today}
        project={projectOf(task)}
        showProject={o.showProject}
        showDate={o.showDate}
        showFinished={o.showFinished}
        brief={o.brief}
        state={state}
        aside={
          o.aside === 'delete' ? (
            <DeleteButton name={task.title} onDelete={() => void remove(task.id)} />
          ) : o.aside === 'today' && task.status === 'TODO' ? (
            <button type="button" className="btn mini-btn" onClick={() => void setDate(task.id, { dueDate: today, dateMode: 'schedule' }, 'Dijadwalkan hari ini.')}>
              Hari ini
            </button>
          ) : undefined
        }
        onToggle={() => void toggle(task.id)}
        onOpen={() => setOpenId(task.id)}
        onPriority={(priority) => void patch(task.id, { priority })}
        onDate={(v) => void setDate(task.id, v)}
      />
    );
  }

  const adder = (o: { project?: Project; due?: string; startOpen?: boolean; onAdded?: () => void } = {}) => (
    <TaskAdd
      today={today}
      project={o.project}
      due={o.due}
      startOpen={o.startOpen}
      onAdd={(title, draft: TaskDraft) => {
        void create({ id: crypto.randomUUID(), title, status: 'TODO', createdAt: today, ...draft });
        o.onAdded?.();
      }}
    />
  );

  const shown = tasks.find((t) => t.id === openId);
  const panel = shown && (
    <TaskDetail
      key={shown.id}
      task={shown}
      projects={projects}
      today={today}
      onSave={store}
      onDate={(v) => void setDate(shown.id, v)}
      onToggle={() => void toggle(shown.id)}
      onDelete={() => void remove(shown.id)}
      onClose={() => setOpenId(undefined)}
    />
  );

  return {
    tasks,
    /** Termasuk yang sudah dihapus: untuk hitungan proyek. */
    counted: items,
    isActive,
    isNew: (t: Task) => fresh.current.has(t.id),
    flash,
    row,
    adder,
    panel,
    toggle: (id: string) => void toggle(id),
    setDate: (id: string, v: DateValue) => void setDate(id, v),
    open: setOpenId,
    openId,
  };
}
