import { PageHead } from '@/components/page-head';
import { AnalyticsSkeleton } from '@/components/skeletons';

export default function Loading() {
  return (
    <>
      <PageHead title="Analitik" sub="Memuat" />
      <AnalyticsSkeleton />
    </>
  );
}
