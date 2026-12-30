'use client';

import { useEffect, useRef, useState } from 'react';
import { Bell, BellOff } from 'lucide-react';
import { vapidKeyToBytes } from '@/lib/vapid';
import { removePushSubscription, savePushSubscription, sendTestNotification } from '@/app/(app)/(dashboard)/push-actions';
import { attempt } from '@/lib/attempt';
import { toast } from '@/components/toast';
import { BusyDots } from '@/components/submit-button';
import { FormMessage } from '@/components/field';

/** Keadaan terakhir, supaya lonceng tidak berkedip "mati" tiap pindah halaman. */
let lastSubscribed = false;

export function NotificationsBell() {
  const [supported, setSupported] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission>('default');
  const [subscribed, setSubscribedState] = useState(lastSubscribed);
  const [busy, setBusy] = useState(false);
  const bell = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  function setSubscribed(on: boolean) {
    lastSubscribed = on;
    setSubscribedState(on);
  }

  useEffect(() => {
    const ok = typeof Notification !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window;
    setSupported(ok);
    if (ok) setPermission(Notification.permission);
    (async () => {
      try {
        const reg = await navigator.serviceWorker?.ready;
        const sub = await reg?.pushManager?.getSubscription();
        setSubscribed(!!sub);
      } catch {
        // belum siap → tetap default.
      }
    })();
  }, []);

  async function enable() {
    if (!supported) return toast('Browser tidak mendukung notifikasi.', 'error');
    const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    if (!pub) return toast('Notifikasi belum tersedia. Hubungi pengelola aplikasi.', 'error');
    setBusy(true);
    try {
      const perm = await Notification.requestPermission();
      setPermission(perm);
      if (perm !== 'granted') {
        if (perm === 'default') toast('Izin belum diberikan. Pilih Izinkan di kotak dari browser.', 'error');
        return;
      }
      const reg = await navigator.serviceWorker.register('/sw.js');
      await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: vapidKeyToBytes(pub) as BufferSource,
      });
      const j = sub.toJSON() as { endpoint?: string; keys?: { p256dh?: string; auth?: string } };
      if (!j.endpoint || !j.keys?.p256dh || !j.keys?.auth) throw new Error('Langganan tidak lengkap.');
      const res = await savePushSubscription({ endpoint: j.endpoint, keys: { p256dh: j.keys.p256dh, auth: j.keys.auth } });
      if (!res.ok) throw new Error(res.error);
      setSubscribed(true);
      toast('Notifikasi diaktifkan di perangkat ini.');
      panel.current?.hidePopover();
    } catch (e) {
      // Pesan teknis browser/server (mis. DOMException) bukan untuk pengguna — cukup di console.
      console.error(e);
      toast('Gagal mengaktifkan notifikasi. Coba lagi.', 'error');
    } finally {
      setBusy(false);
    }
  }

  async function disable() {
    setBusy(true);
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        const endpoint = sub.endpoint;
        await sub.unsubscribe();
        const res = await removePushSubscription(endpoint);
        // Browser sudah berhenti langganan; data server tertinggal tidak fatal (endpoint mati dibersihkan saat kirim).
        if (!res.ok) console.warn('removePushSubscription:', res.error);
      }
      setSubscribed(false);
      toast('Notifikasi dimatikan di perangkat ini.');
      panel.current?.hidePopover();
    } catch (e) {
      console.error(e);
      toast('Gagal mematikan notifikasi. Coba lagi.', 'error');
    } finally {
      setBusy(false);
    }
  }

  async function test() {
    const res = await attempt(sendTestNotification());
    toast(res.ok ? 'Notifikasi uji dikirim.' : res.error ?? 'Gagal mengirim notifikasi uji.', res.ok ? 'success' : 'error');
  }

  if (!supported) return null;

  const blocked = permission === 'denied';
  // Menunggu jawaban di kotak izin browser.
  const asking = busy && permission === 'default';

  /** Layar lebar: panel tepat di bawah lonceng. Ponsel: menempel di bawah layar (papan.css). */
  function place() {
    if (!bell.current || !panel.current) return;
    const r = bell.current.getBoundingClientRect();
    panel.current.style.inset = innerWidth > 640 ? `${r.bottom + 8}px ${document.documentElement.clientWidth - r.right - 44}px auto auto` : '';
  }

  return (
    <>
      <button
        ref={bell}
        type="button"
        className={`icon-btn bel${blocked ? ' blokir' : subscribed ? ' nyala' : ''}`}
        popoverTarget="panel-notifikasi"
        aria-label={blocked ? 'Notifikasi diblokir' : subscribed ? 'Notifikasi aktif' : 'Notifikasi mati'}
      >
        {blocked ? <BellOff className="ic" aria-hidden /> : <Bell className="ic" aria-hidden />}
      </button>
      <div ref={panel} id="panel-notifikasi" className="panel" popover="auto" onBeforeToggle={place}>
        <h2>Notifikasi</h2>
        <p>
          Status: <b>{blocked ? 'diblokir' : asking ? 'menunggu izin' : subscribed ? 'aktif' : 'mati'}</b>
        </p>
        {blocked ? (
          <FormMessage className="jarak">Browser memblokir notifikasi Corely. Klik ikon di sebelah kiri alamat situs, lalu izinkan Notifikasi.</FormMessage>
        ) : (
          <p>
            {asking
              ? 'Pilih Izinkan di kotak yang muncul dari browser.'
              : subscribed
                ? 'Perangkat ini menerima pengingat.'
                : 'Pengingat dikirim ke perangkat ini sehari sebelum tenggat dan pada harinya.'}
          </p>
        )}
        <div className="acts">
          <button
            type="button"
            className={`btn polos${subscribed ? '' : ' primary'}${busy ? ' sibuk' : ''}`}
            disabled={busy || blocked}
            aria-busy={busy || undefined}
            onClick={subscribed ? disable : enable}
          >
            {busy && <BusyDots />}
            {asking ? 'Menunggu' : subscribed ? 'Matikan' : 'Aktifkan'}
          </button>
          {!asking && (
            <button type="button" className="btn polos" onClick={test} disabled={!subscribed || blocked}>
              Kirim uji
            </button>
          )}
        </div>
      </div>
    </>
  );
}
