import { PageHead } from '@/components/page-head';
import { NotesSkeleton } from '@/components/skeletons';

export default function Loading() {
  return (
    <>
      <PageHead title="Catatan" sub="Memuat" />
      <NotesSkeleton />
    </>
  );
}
