import { redirect } from 'next/navigation';
import { getProjects, getTasks } from '@/lib/mappers';
import { getUser } from '@/lib/auth';
import { ProjectsClient } from './projects-client';

export default async function ProjectsPage(props: { searchParams: Promise<{ q?: string }> }) {
  const { q = '' } = await props.searchParams;
  const user = await getUser();
  if (!user) redirect('/login');

  const [projects, tasks] = await Promise.all([getProjects(user.id), getTasks(user.id, { activeOnly: true })]);
  return <ProjectsClient initialProjects={projects} tasks={tasks} initialQ={q} key={q} />;
}