import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getProjects, getProjectTasks } from '@/lib/mappers';
import { getUser } from '@/lib/auth';
import { isUuid } from '@/lib/save-owned';
import ProjectDetailClient from './client';

export default async function ProjectDetailPage(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;
  const user = await getUser();
  if (!user) redirect('/login');

  // ID asal-asalan di URL → Postgres error cast uuid (halaman error). Lewati query tugas, tampilkan "tidak ditemukan".
  const valid = isUuid(id);
  const [projects, tasks] = await Promise.all([getProjects(user.id), valid ? getProjectTasks(user.id, id) : []]);
  const project = projects.find((p) => p.id === id);
  if (!project) {
    return (
      <div className="space-y-4">
        <Link href="/projects" className="inline-flex items-center gap-2 text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400">
          ← Kembali ke Proyek
        </Link>
        <div className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900/40 p-12 text-center text-sm text-slate-500">
          Proyek tidak ditemukan.
        </div>
      </div>
    );
  }

  return <ProjectDetailClient project={project} projects={projects} tasks={tasks} />;
}