import { PageHead } from '@/components/page-head';
import { CalendarSkeleton } from '@/components/skeletons';

export default function Loading() {
  return (
    <>
      <PageHead title="Kalender" sub="Memuat" />
      <CalendarSkeleton />
    </>
  );
}
