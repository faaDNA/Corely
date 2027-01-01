import { LoginForm } from './login-form';

export const metadata = { title: 'Masuk' };

export default async function LoginPage(props: { searchParams: Promise<{ gagal?: string }> }) {
  return <LoginForm googleFailed={(await props.searchParams).gagal === 'google'} />;
}
