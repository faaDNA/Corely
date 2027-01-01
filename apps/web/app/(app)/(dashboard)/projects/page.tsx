import { redirect } from 'next/navigation';
import { getProjects, getTasks } from '@/lib/mappers';
import { getUser } from '@/lib/auth';
import { isoWIB } from '@/lib/day';
import { countedTasks } from '@/lib/task-retention';
import { ProjectsClient } from './projects-client';

export const metadata = { title: 'Proyek' };

export default async function ProjectsPage(props: { searchParams: Promise<{ q?: string }> }) {
  const { q = '' } = await props.searchParams;
  const user = await getUser();
  if (!user) redirect('/login');

  const [projects, tasks] = await Promise.all([getProjects(user.id), getTasks(user.id)]);
  return <ProjectsClient initialProjects={projects} tasks={countedTasks(tasks)} initialQ={q} today={isoWIB()} key={q} />;
}
