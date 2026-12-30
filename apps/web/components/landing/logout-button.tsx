'use client';

import { useState } from 'react';
import { logoutAndReleasePush } from '@/lib/logout-client';

export function LogoutButton() {
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      className="keluar"
      disabled={busy}
      onClick={() => {
        setBusy(true);
        logoutAndReleasePush().catch(() => setBusy(false));
      }}
    >
      {busy ? 'Sebentar' : 'Keluar'}
    </button>
  );
}
