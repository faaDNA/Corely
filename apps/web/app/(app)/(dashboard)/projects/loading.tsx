import { PageHead } from '@/components/page-head';
import { ProjectsSkeleton } from '@/components/skeletons';

export default function Loading() {
  return (
    <>
      <PageHead title="Proyek" sub="Memuat" />
      <ProjectsSkeleton />
    </>
  );
}
