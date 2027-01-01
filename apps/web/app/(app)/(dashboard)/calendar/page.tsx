import { redirect } from 'next/navigation';
import { getUser } from '@/lib/auth';
import { isoWIB } from '@/lib/day';
import { getProjects, getTasks } from '@/lib/mappers';
import { workingTasks } from '@/lib/task-retention';
import { isoDate } from '@/lib/validate';
import { CalendarClient } from './calendar-client';

export const metadata = { title: 'Kalender' };

export default async function CalendarPage(props: { searchParams: Promise<{ tanggal?: string }> }) {
  const { tanggal } = await props.searchParams;
  const user = await getUser();
  if (!user) redirect('/login');
  const [tasks, projects] = await Promise.all([getTasks(user.id, { activeOnly: true }), getProjects(user.id)]);
  const today = isoWIB();
  // Dibuka dari "Dua minggu ini" di dashboard: langsung ke tanggal itu. Isi alamat yang ngawur diabaikan.
  const date = typeof tanggal === 'string' && !isoDate('Tanggal', tanggal) ? tanggal : today;
  return <CalendarClient tasks={workingTasks(tasks)} projects={projects} today={today} initialDate={date || today} key={date} />;
}
