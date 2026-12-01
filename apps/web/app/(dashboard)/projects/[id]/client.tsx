'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Github, ExternalLink, Calendar, Cpu } from 'lucide-react';
import { cn } from '@repo/ui';
import type { Project, Task } from '@repo/types';
import { PROJECT_STATUS_BADGE, PROJECT_STATUS_LABELS } from '@/components/projects/project-schema';
import { deriveProjectStatus, projectProgress } from '@/lib/project-status';
import { humanDate } from '@/lib/date-label';
import { isoWIB } from '@/lib/day';
import { ProjectTasksPanel } from '@/components/projects/project-tasks-panel';

export default function ProjectDetailClient({
  project,
  projects,
  tasks: initialTasks,
}: {
  project: Project;
  projects: Project[];
  tasks: Task[];
}) {
  const router = useRouter();
  const [tasks, setTasks] = useState(initialTasks);

  // Sinkron ulang saat server kirim data baru (router.refresh) — ganti ID sementara dengan UUID asli.
  useEffect(() => setTasks(initialTasks), [initialTasks]);

  const pct = projectProgress(project, tasks);
  const status = deriveProjectStatus(project, tasks);
  const others = projects.filter((p) => p.id !== project.id);

  return (
    <div className="space-y-4">
      <Link href="/projects" className="inline-flex items-center gap-2 text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300">
        <ArrowLeft className="h-4 w-4" />Kembali ke Proyek
      </Link>

      <div className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900/60 p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="break-words text-xl font-bold text-slate-900 dark:text-white">{project.name}</h1>
            {project.description && <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">{project.description}</p>}
          </div>
          <span className={cn('shrink-0 rounded border px-2 py-1 text-[11px] font-medium', PROJECT_STATUS_BADGE[status])}>
            {PROJECT_STATUS_LABELS[status as keyof typeof PROJECT_STATUS_LABELS]}
          </span>
        </div>

        <div className="mt-4">
          <div className="mb-1 flex justify-between text-xs">
            <span className="text-slate-500 dark:text-slate-400">Progres</span>
            <span className="font-mono text-blue-600 dark:text-blue-400">{pct}%</span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
            <div className="h-full rounded-full bg-blue-500 transition-all" style={{ width: `${pct}%` }} />
          </div>
        </div>

        <div className="mt-4 grid gap-4 text-xs sm:grid-cols-2">
          {project.deadline && (
            <span className="inline-flex items-center gap-2 text-slate-600 dark:text-slate-300"><Calendar className="h-4 w-4 text-blue-600 dark:text-blue-400" />Tenggat: {humanDate(project.deadline, isoWIB())}</span>
          )}
          {project.repoUrl && (
            <a href={project.repoUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300">
              <Github className="h-4 w-4" />Repositori
            </a>
          )}
          {project.deployUrl && (
            <a href={project.deployUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300">
              <ExternalLink className="h-4 w-4" />Situs
            </a>
          )}
          {project.technologies?.length ? (
            <span className="inline-flex items-center gap-2 text-slate-600 dark:text-slate-300"><Cpu className="h-4 w-4 text-slate-500 dark:text-slate-400" />{project.technologies.join(', ')}</span>
          ) : null}
        </div>
      </div>

      <ProjectTasksPanel
        projectId={project.id}
        projectName={project.name}
        projects={[project, ...others]}
        tasks={tasks}
        setTasks={setTasks}
        onChanged={() => router.refresh()}
      />
    </div>
  );
}