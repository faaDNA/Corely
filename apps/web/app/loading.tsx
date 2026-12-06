import { LogoLoader } from '@/components/loader/logo-loader';

export default function RootLoading() {
  return (
    <div
      className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950"
      role="status"
      aria-label="Memuat"
    >
      <div className="loader-delay flex flex-col items-center gap-3">
        <LogoLoader className="h-[72px] w-[72px] text-blue-600 dark:text-blue-500" />
        <p className="mt-1 text-xl font-bold tracking-tight text-slate-900 dark:text-white">Corely</p>
        <p className="text-sm text-slate-500 dark:text-slate-400">Menyiapkan ruang kerjamu…</p>
      </div>
    </div>
  );
}
