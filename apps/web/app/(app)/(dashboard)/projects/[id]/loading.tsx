import { PageHead } from '@/components/page-head';
import { ProjectSkeleton } from '@/components/skeletons';

export default function Loading() {
  return (
    <>
      <PageHead title="Proyek" sub="Memuat" />
      <ProjectSkeleton />
    </>
  );
}
