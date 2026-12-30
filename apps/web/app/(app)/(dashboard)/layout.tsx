import { Suspense, type ReactNode } from 'react';
import { AppShell } from '@/components/app-shell';
import { LogoLoader } from '@/components/loader/logo-loader';
import { getUser } from '@/lib/auth';
import { getNavCounts } from '@/lib/mappers';
import { getProfile } from '@/lib/profile';

/** Layar pembuka tampil selama akunnya dibaca. Setelah itu tiap halaman punya kerangka memuatnya sendiri. */
export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <main className="layar" role="status">
          <LogoLoader />
          <p>Menyiapkan ruang kerjamu</p>
        </main>
      }
    >
      <Shell>{children}</Shell>
    </Suspense>
  );
}

async function Shell({ children }: { children: ReactNode }) {
  // Data pencarian (Ctrl+K) diambil saat jendelanya dibuka, lihat components/global-search.tsx
  const user = await getUser();
  const counts = user ? getNavCounts(user.id) : Promise.resolve(null);
  return (
    <AppShell profile={await getProfile()} counts={counts}>
      {children}
    </AppShell>
  );
}
