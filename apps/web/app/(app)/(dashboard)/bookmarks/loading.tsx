import { PageHead } from '@/components/page-head';
import { BookmarksSkeleton } from '@/components/skeletons';

export default function Loading() {
  return (
    <>
      <PageHead title="Bookmark" sub="Memuat" />
      <BookmarksSkeleton />
    </>
  );
}
