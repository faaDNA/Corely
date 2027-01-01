import { PageHead } from '@/components/page-head';
import { DashboardSkeleton } from '@/components/skeletons';
import { longDate } from '@/lib/date-label';
import { isoWIB } from '@/lib/day';

export default function Loading() {
  return (
    <>
      <PageHead wideTitle title={longDate(isoWIB())} sub="Memuat" />
      <DashboardSkeleton />
    </>
  );
}
