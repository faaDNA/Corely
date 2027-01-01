import { PageHead } from '@/components/page-head';
import { TasksSkeleton } from '@/components/skeletons';

export default function Loading() {
  return (
    <>
      <PageHead title="Tugas" sub="Memuat" />
      <TasksSkeleton />
    </>
  );
}
