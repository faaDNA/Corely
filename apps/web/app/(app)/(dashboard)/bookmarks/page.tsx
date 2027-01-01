import { redirect } from 'next/navigation';
import { getUser } from '@/lib/auth';
import { getBookmarks } from '@/lib/mappers';
import { BookmarksClient } from './bookmarks-client';

export const metadata = { title: 'Bookmark' };

export default async function BookmarksPage(props: { searchParams: Promise<{ q?: string }> }) {
  const { q = '' } = await props.searchParams;
  const user = await getUser();
  if (!user) redirect('/login');
  return <BookmarksClient initialBookmarks={await getBookmarks(user.id)} initialQ={q} key={q} />;
}
