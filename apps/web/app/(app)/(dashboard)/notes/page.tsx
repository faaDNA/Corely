import { redirect } from 'next/navigation';
import { getUser } from '@/lib/auth';
import { getNotes } from '@/lib/mappers';
import { NotesClient } from './notes-client';

export const metadata = { title: 'Catatan' };

export default async function NotesPage() {
  const user = await getUser();
  if (!user) redirect('/login');
  return <NotesClient initialNotes={await getNotes(user.id)} />;
}
