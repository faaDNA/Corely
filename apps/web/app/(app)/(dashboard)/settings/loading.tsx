import { PageHead } from '@/components/page-head';
import { SettingsSkeleton } from '@/components/skeletons';

export default function Loading() {
  return (
    <>
      <PageHead title="Pengaturan" sub="Memuat" />
      <SettingsSkeleton />
    </>
  );
}
