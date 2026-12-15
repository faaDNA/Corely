'use client';

import { Dialog, DialogDescription, DialogTitle } from '@/components/dialog';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Plus, Search, Pencil, Trash2, Github, ExternalLink, CirclePause, CirclePlay, Archive, ArchiveRestore, Calendar, ListChecks } from 'lucide-react';
import { Button, cn } from '@repo/ui';
import type { Project, Task } from '@repo/types';
import { ProjectFormModal } from '@/components/projects/project-form-modal';
import { PROJECT_STATUS_BADGE, PROJECT_STATUS_LABELS, type ProjectFormValues } from '@/components/projects/project-schema';
import { deriveProjectStatus, projectProgress } from '@/lib/project-status';
import { saveProject, deleteProject } from './actions';
import { toast } from '@/components/toast';
import { humanDate } from '@/lib/date-label';
import { isoWIB } from '@/lib/day';

export function ProjectsClient({ initialProjects, tasks, initialQ = '' }: { initialProjects: Project[]; tasks: Task[]; initialQ?: string }) {
  const [projects, setProjects] = useState(initialProjects);
  const [q, setQ] = useState(initialQ);
  const [status, setStatus] = useState('all');
  const [modal, setModal] = useState<{ open: boolean; initial?: Project | null }>({ open: false });
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);

  // Sinkron ulang saat server kirim data baru (revalidatePath di server action).
  useEffect(() => setProjects(initialProjects), [initialProjects]);

  const withStatus = useMemo(
    () => projects.map((p) => ({ p, status: deriveProjectStatus(p, tasks), progress: projectProgress(p, tasks) })),
    [projects, tasks]
  );

  const filtered = useMemo(() => {
    let out = withStatus;
    if (q) {
      const qq = q.toLowerCase();
      out = out.filter(({ p }) => p.name.toLowerCase().includes(qq) || p.description?.toLowerCase().includes(qq));
    }
    // Arsip disembunyikan dari All (kaya notes). On Hold tetap tampil tapi di bawah.
    if (status === 'all') out = out.filter((x) => x.status !== 'ARCHIVED');
    else out = out.filter((x) => x.status === status);
    return [...out].sort((a, b) => Number(a.status === 'ON_HOLD') - Number(b.status === 'ON_HOLD'));
  }, [withStatus, q, status]);

  const confirmCount: Record<string, number> = {
    all: withStatus.filter((x) => x.status !== 'ARCHIVED').length,
    IN_PROGRESS: withStatus.filter((x) => x.status === 'IN_PROGRESS').length,
    COMPLETED: withStatus.filter((x) => x.status === 'COMPLETED').length,
    ON_HOLD: withStatus.filter((x) => x.status === 'ON_HOLD').length,
    ARCHIVED: withStatus.filter((x) => x.status === 'ARCHIVED').length,
  };

  function relatedCount(id: string) {
    return tasks.filter((t) => t.projectId === id && !t.deletedAt).length;
  }

  // Status manual cuma lewat tombol di card. On Hold & Arsip saling eksklusif — nyalakan satu,
  // matikan yang lain. Optimistic — flag mati dikirim undefined (bukan false) supaya tidak tertimpa server.
  async function toggleFlag(p: Project, flag: 'onHold' | 'archived') {
    const on = !p[flag];
    const payload: Project = { ...p, onHold: undefined, archived: undefined };
    if (on) payload[flag] = true;
    setProjects((prev) => prev.map((x) => (x.id === p.id ? payload : x)));
    const res = await saveProject(payload);
    if (!res.ok) {
      toast(res.error ?? 'Gagal mengubah status proyek.', 'error');
      setProjects((prev) => prev.map((x) => (x.id === p.id ? p : x)));
      return;
    }
    toast(flag === 'onHold' ? (on ? 'Proyek dijeda.' : 'Proyek dilanjutkan.') : on ? 'Proyek diarsipkan.' : 'Proyek dikeluarkan dari arsip.');
  }

  async function handleFormSubmit(values: ProjectFormValues) {
    const payload: Project = {
      id: modal.initial?.id ?? crypto.randomUUID(),
      name: values.name,
      description: values.description || undefined,
      onHold: modal.initial?.onHold,
      archived: modal.initial?.archived,
      deadline: values.deadline || undefined,
      technologies: values.technologies ? values.technologies.split(',').map((s) => s.trim()).filter(Boolean) : undefined,
      repoUrl: values.repoUrl || undefined,
      deployUrl: values.deployUrl || undefined,
    };
    const before = modal.initial;
    setProjects((prev) => (before ? prev.map((p) => (p.id === before.id ? payload : p)) : [...prev, payload]));
    const res = await saveProject(payload);
    if (!res.ok) {
      toast(res.error ?? 'Gagal menyimpan proyek.', 'error');
      setProjects((prev) => (before ? prev.map((p) => (p.id === before.id ? before : p)) : prev.filter((p) => p.id !== payload.id)));
      return;
    }
    setModal({ open: false });
    toast(before ? 'Proyek diperbarui.' : 'Proyek ditambahkan.');
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    const id = pendingDelete;
    setPendingDelete(null);
    const removed = projects.find((p) => p.id === id);
    setProjects((prev) => prev.filter((p) => p.id !== id));
    const res = await deleteProject(id);
    if (!res.ok) {
      toast(res.error ?? 'Gagal menghapus proyek.', 'error');
      if (removed) setProjects((prev) => [...prev, removed]);
      return;
    }
    toast('Proyek dihapus.');
  }

  return (
    <div className="space-y-4">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Proyek</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Kelola proyek serta pantau progres dan tugasnya di satu tempat.</p>
        </div>
        <Button onClick={() => setModal({ open: true, initial: null })}><Plus className="mr-2 h-4 w-4" />Proyek Baru</Button>
      </header>

      {/* Toolbar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Cari proyek..."
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-500"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {(
            [
              ['all', 'Semua'],
              ['IN_PROGRESS', PROJECT_STATUS_LABELS.IN_PROGRESS],
              ['COMPLETED', PROJECT_STATUS_LABELS.COMPLETED],
              ['ON_HOLD', PROJECT_STATUS_LABELS.ON_HOLD],
              ['ARCHIVED', PROJECT_STATUS_LABELS.ARCHIVED],
            ] as const
          ).map(([v, l]) => (
            <button
              key={v}
              type="button"
              onClick={() => setStatus(v)}
              className={cn(
                'rounded-lg border px-2.5 py-2 text-xs font-medium transition sm:py-1',
                status === v ? 'border-blue-600 bg-blue-600/10 text-blue-600 dark:text-blue-400' : 'border-slate-300 text-slate-500 hover:border-slate-400 dark:border-slate-700 dark:text-slate-400 dark:hover:border-slate-600'
              )}
            >
              {l} ({confirmCount[v]})
            </button>
          ))}
        </div>
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white dark:border-slate-800 dark:bg-slate-900/40 p-12 text-center text-sm text-slate-500">
          Tidak ada proyek yang cocok.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map(({ p, status: st, progress: pr }) => (
            <div key={p.id} className={cn(
              'group relative flex flex-col rounded-xl border bg-white dark:bg-slate-900/60 p-4 transition',
              // On Hold ditandai border amber + redup — tetap tampil di All, bukan disembunyikan
              p.onHold
                ? 'border-amber-500/40 hover:border-amber-500/60 opacity-75 dark:border-amber-500/30'
                : 'border-slate-200 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700',
            )}>
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  <Link href={`/projects/${p.id}`} className="before:absolute before:inset-0 before:content-[''] hover:text-blue-400">{p.name}</Link>
                </h3>
                <span className={cn('shrink-0 rounded border px-1.5 py-0.5 text-[10px] font-medium', PROJECT_STATUS_BADGE[st])}>
                  {PROJECT_STATUS_LABELS[st as keyof typeof PROJECT_STATUS_LABELS]}
                </span>
              </div>

              {p.description && <p className="mt-1.5 text-xs leading-relaxed text-slate-500">{p.description}</p>}

              <div className="mt-3">
                <div className="mb-1 flex justify-between text-[11px]">
                  <span className="text-slate-500 dark:text-slate-400">Progres</span>
                  <span className={cn('font-mono', p.onHold ? 'text-amber-600 dark:text-amber-400' : 'text-blue-600 dark:text-blue-400')}>{pr}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <div className={cn('h-full rounded-full transition-all', p.onHold ? 'bg-amber-500' : 'bg-blue-500')} style={{ width: `${pr}%` }} />
                </div>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {p.technologies?.map((t) => (
                    <span key={t} className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600 dark:bg-slate-800 dark:text-slate-400">{t}</span>
                  ))}
                </div>
              </div>

              <div className="mt-3 flex items-center gap-3 text-xs text-slate-500">
                {p.deadline && <span className="inline-flex items-center gap-1"><Calendar className="h-3.5 w-3.5" />{humanDate(p.deadline, isoWIB())}</span>}
                <span className="ml-auto inline-flex items-center gap-1"><ListChecks className="h-3.5 w-3.5" />{relatedCount(p.id)} tugas</span>
              </div>

              {(p.repoUrl || p.deployUrl) && (
                <div className="relative mt-3 flex items-center gap-3 text-xs">
                  {p.repoUrl && <a href={p.repoUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"><Github className="h-3.5 w-3.5" />Repositori</a>}
                  {p.deployUrl && <a href={p.deployUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"><ExternalLink className="h-3.5 w-3.5" />Situs</a>}
                  <Link href={`/projects/${p.id}`} className="ml-auto text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300">Detail →</Link>
                </div>
              )}

              <div className="relative mt-3 flex justify-end gap-1 border-t border-slate-200 pt-3 transition group-focus-within:opacity-100 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 dark:border-slate-800">
                <button type="button" onClick={() => toggleFlag(p, 'onHold')} aria-label={p.onHold ? 'Lanjutkan proyek' : 'Jeda proyek'} title={p.onHold ? 'Lanjutkan proyek' : 'Jeda proyek'} className={cn('inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800', p.onHold ? 'text-amber-500 dark:text-amber-400' : 'text-slate-500')}>
                  {p.onHold ? <CirclePlay className="h-4 w-4" /> : <CirclePause className="h-4 w-4" />}
                </button>
                <button type="button" onClick={() => toggleFlag(p, 'archived')} aria-label={p.archived ? 'Keluarkan dari arsip' : 'Arsipkan proyek'} title={p.archived ? 'Keluarkan dari arsip' : 'Arsipkan proyek'} className={cn('inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800', p.archived ? 'text-slate-800 dark:text-slate-200' : 'text-slate-500')}>
                  {p.archived ? <ArchiveRestore className="h-4 w-4" /> : <Archive className="h-4 w-4" />}
                </button>
                <button type="button" onClick={() => setModal({ open: true, initial: p })} aria-label={`Ubah ${p.name}`} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"><Pencil className="h-4 w-4" /></button>
                <button type="button" onClick={() => setPendingDelete(p.id)} aria-label={`Hapus ${p.name}`} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950 dark:hover:text-red-400"><Trash2 className="h-4 w-4" /></button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ProjectFormModal
        open={modal.open}
        initial={modal.initial ?? null}
        onSubmit={handleFormSubmit}
        onClose={() => setModal({ open: false })}
      />

      {pendingDelete && (
        <Dialog open onClose={() => setPendingDelete(null)} withDescription>
          <div className="relative w-full max-w-sm rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 p-6 shadow-2xl">
            <DialogTitle className="text-sm font-semibold text-slate-900 dark:text-white">Hapus proyek ini?</DialogTitle>
            <DialogDescription className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">Tugas terkait akan dilepas dari proyek. Tindakan tidak bisa dibatalkan.</DialogDescription>
            <div className="mt-4 flex justify-end gap-2">
              <Button variant="ghost" size="sm" onClick={() => setPendingDelete(null)}>Batal</Button>
              <Button variant="danger" size="sm" onClick={confirmDelete}>Hapus</Button>
            </div>
          </div>
        </Dialog>
      )}
    </div>
  );
}