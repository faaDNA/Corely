import { redirect } from 'next/navigation';
import { getTasks, getProjects } from '@/lib/mappers';
import { getUser } from '@/lib/auth';
import { isoWIB } from '@/lib/day';
import { countedTasks } from '@/lib/task-retention';
import { TasksClient } from './tasks-client';

export const metadata = { title: 'Tugas' };

export default async function TasksPage(props: { searchParams: Promise<{ q?: string }> }) {
  const { q = '' } = await props.searchParams;
  const user = await getUser();
  if (!user) redirect('/login');

  const [tasks, projects] = await Promise.all([getTasks(user.id), getProjects(user.id)]);

  return <TasksClient initialTasks={countedTasks(tasks)} projects={projects} initialQ={q} today={isoWIB()} key={q} />;
}
