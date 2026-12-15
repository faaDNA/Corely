import { LogoMark } from '@/components/logo-mark';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { ForgotPasswordForm } from './forgot-password-form';

export default async function ForgotPasswordPage(props: { searchParams: Promise<{ expired?: string }> }) {
  const { expired } = await props.searchParams;
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 dark:bg-slate-950">
      <div className="w-full max-w-md space-y-6">
        <Link
          href="/login"
          className="inline-flex items-center gap-2 text-xs font-medium text-slate-500 transition hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali ke Masuk
        </Link>
        <div className="flex items-center justify-center gap-3">
          <LogoMark className="h-10 w-10 text-blue-600 dark:text-blue-500" />
          <span className="font-bold text-lg text-slate-900 dark:text-white">Corely</span>
        </div>
        <ForgotPasswordForm expired={expired === '1'} />
      </div>
    </div>
  );
}