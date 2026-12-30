import { requireProfile } from '@/lib/profile';
import { createClient } from '@/lib/supabase/server';
import { hasPassword } from '@/lib/has-password';
import { SettingsClient } from './settings-client';

export const metadata = { title: 'Pengaturan' };

export default async function SettingsPage() {
  const profile = await requireProfile();
  // getUser (bukan getClaims): metadata di JWT bisa basi setelah password baru dibuat.
  // Mode dummy tanpa env → anggap punya password (form lama).
  let withPassword = true;
  if (process.env.NEXT_PUBLIC_SUPABASE_URL) {
    const { data } = await (await createClient()).auth.getUser();
    if (data.user) withPassword = hasPassword(data.user);
  }
  return <SettingsClient initialProfile={profile} hasPassword={withPassword} />;
}
