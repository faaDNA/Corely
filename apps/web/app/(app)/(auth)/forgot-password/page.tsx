import { ForgotPasswordForm } from './forgot-password-form';

export const metadata = { title: 'Lupa password' };

export default async function ForgotPasswordPage(props: { searchParams: Promise<{ expired?: string }> }) {
  return <ForgotPasswordForm expired={(await props.searchParams).expired === '1'} />;
}
