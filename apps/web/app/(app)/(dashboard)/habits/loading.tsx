import { PageHead } from '@/components/page-head';
import { HabitsSkeleton } from '@/components/skeletons';

export default function Loading() {
  return (
    <>
      <PageHead title="Kebiasaan" sub="Memuat" />
      <HabitsSkeleton />
    </>
  );
}
