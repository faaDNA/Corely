'use client';

import { useFormStatus } from 'react-dom';
import { googleLogin } from '@/app/(app)/(auth)/actions';
import { GoogleIcon } from '@/components/google-icon';
import { BusyDots } from '@/components/submit-button';

/** Google dulu, lalu pemisah "atau" sebelum isian email. */
export function GoogleButton() {
  return (
    <form action={googleLogin}>
      <Button />
      <div className="atau">atau</div>
    </form>
  );
}

function Button() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={`btn besar${pending ? ' sibuk' : ''}`} disabled={pending} aria-busy={pending || undefined}>
      {pending ? <BusyDots /> : <GoogleIcon className="g" />}
      {pending ? 'Membuka Google' : 'Lanjutkan dengan Google'}
    </button>
  );
}
