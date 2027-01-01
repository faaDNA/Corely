'use client';

import { useState, type ReactNode } from 'react';
import { Archive, ArchiveRestore, CirclePause, CirclePlay, Pencil, Trash2 } from 'lucide-react';
import type { Project } from '@repo/types';
import { deleteProject, saveProject } from '@/app/(app)/(dashboard)/projects/actions';
import { ConfirmDelete } from '@/components/confirm-delete';
import { toast } from '@/components/toast';
import { useList } from '@/lib/use-list';
import { ProjectDetail } from './project-detail';

/** Proyek di layar beserta aksinya: panel rincian, jeda, arsip, dan hapus. Dipakai daftar proyek dan halaman proyeknya. */
export function useProjects(initial: Project[], today: string, { top, beforeDelete }: { top: (p: Project) => ReactNode; beforeDelete?: () => void }) {
  const { items: projects, find, commit } = useList(initial);
  const [openId, setOpenId] = useState<string>();
  const [deleting, setDeleting] = useState<Project>();

  const save = (p: Project) => commit(p.id, p, () => saveProject(p));

  /** Dijeda dan diarsipkan saling meniadakan: menyalakan satu mematikan yang lain. */
  async function toggleFlag(id: string, flag: 'onHold' | 'archived'): Promise<void> {
    const p = find(id);
    if (!p) return;
    const on = !p[flag];
    const failed = await save({ ...p, onHold: undefined, archived: undefined, ...(on && { [flag]: true }) });
    if (failed) return toast(failed, 'error', { action: { label: 'Coba lagi', onClick: () => void toggleFlag(id, flag) } });
    toast(flag === 'onHold' ? (on ? 'Proyek dijeda.' : 'Proyek dilanjutkan.') : on ? 'Proyek diarsipkan.' : 'Proyek dikeluarkan dari arsip.');
  }

  async function remove(p: Project) {
    setOpenId(undefined);
    beforeDelete?.();
    const failed = await commit(p.id, null, () => deleteProject(p.id));
    if (failed) toast(failed, 'error');
    else toast('Proyek dihapus.');
  }

  const actions = (p: Project) => (
    <span className="acts">
      <button type="button" className="icon-btn" onClick={() => void toggleFlag(p.id, 'onHold')} aria-label={`${p.onHold ? 'Lanjutkan' : 'Jeda'} ${p.name}`} title={p.onHold ? 'Lanjutkan' : 'Jeda'}>
        {p.onHold ? <CirclePlay className="ic" aria-hidden /> : <CirclePause className="ic" aria-hidden />}
      </button>
      <button
        type="button"
        className="icon-btn"
        onClick={() => void toggleFlag(p.id, 'archived')}
        aria-label={`${p.archived ? 'Keluarkan dari arsip' : 'Arsipkan'} ${p.name}`}
        title={p.archived ? 'Keluarkan dari arsip' : 'Arsipkan'}
      >
        {p.archived ? <ArchiveRestore className="ic" aria-hidden /> : <Archive className="ic" aria-hidden />}
      </button>
      <button type="button" className="icon-btn" data-buka={p.id} onClick={() => setOpenId(p.id)} aria-label={`Ubah ${p.name}`} title="Ubah">
        <Pencil className="ic" aria-hidden />
      </button>
      <button type="button" className="icon-btn" onClick={() => setDeleting(p)} aria-label={`Hapus ${p.name}`} title="Hapus">
        <Trash2 className="ic" aria-hidden />
      </button>
    </span>
  );

  const shown = projects.find((p) => p.id === openId);
  const panel = (
    <>
      {shown && (
        <ProjectDetail key={shown.id} project={shown} today={today} top={top(shown)} onSave={save} onDelete={() => setDeleting(shown)} onClose={() => setOpenId(undefined)} />
      )}
      <ConfirmDelete
        open={!!deleting}
        title={`Hapus ${deleting?.name}?`}
        description="Tugasnya tidak ikut terhapus, hanya dilepas dari proyek. Tindakan ini tidak bisa dibatalkan."
        onClose={() => setDeleting(undefined)}
        onConfirm={() => {
          if (deleting) void remove(deleting);
          setDeleting(undefined);
        }}
      />
    </>
  );

  return { projects, openId, open: setOpenId, toggleFlag: (id: string, flag: 'onHold' | 'archived') => void toggleFlag(id, flag), actions, panel };
}
