import Link from 'next/link';
import { redirect } from 'next/navigation';
import { PageHead } from '@/components/page-head';
import { getUser } from '@/lib/auth';
import { isoWIB } from '@/lib/day';
import { getProjects, getProjectTasks } from '@/lib/mappers';
import { isUuid } from '@/lib/save-owned';
import { countedTasks } from '@/lib/task-retention';
import ProjectDetailClient from './client';

export const metadata = { title: 'Proyek' };

export default async function ProjectDetailPage(props: { params: Promise<{ id: string }>; searchParams: Promise<{ tulis?: string }> }) {
  const [{ id }, { tulis }] = await Promise.all([props.params, props.searchParams]);
  const user = await getUser();
  if (!user) redirect('/login');

  // ID asal-asalan di URL membuat Postgres error cast uuid (halaman error). Lewati query tugas, tampilkan "tidak ditemukan".
  const [projects, tasks] = await Promise.all([getProjects(user.id), isUuid(id) ? getProjectTasks(user.id, id) : []]);
  const project = projects.find((p) => p.id === id);
  if (project) {
    const write = tulis === '1' ? 'new' : tulis ? 'first' : undefined;
    return <ProjectDetailClient key={id} project={project} projects={projects} tasks={countedTasks(tasks)} today={isoWIB()} write={write} />;
  }

  return (
    <>
      <PageHead
        title="Proyek tidak ditemukan"
        sub="Mungkin sudah dihapus, atau alamatnya salah."
        crumb={
          <Link className="link crumb" href="/projects">
            Semua proyek
          </Link>
        }
      />
      <main className="wrap page">
        <section className="blok ungu lenyap">
          <div className="petak" style={{ '--r': 2 } as React.CSSProperties} aria-hidden>
            {Array.from({ length: 32 }, (_, i) => (
              <i key={i} />
            ))}
          </div>
          <div className="acts">
            <Link className="btn primary polos" href="/projects">
              Lihat semua proyek
            </Link>
          </div>
        </section>
      </main>
    </>
  );
}
