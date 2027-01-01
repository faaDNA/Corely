'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, Trash2 } from 'lucide-react';
import type { Habit } from '@repo/types';
import { ConfirmDelete } from '@/components/confirm-delete';
import { GrowText } from '@/components/grow-text';
import { useHabits } from '@/components/habits/use-habits';
import { PageHead } from '@/components/page-head';
import { QuickAdd } from '@/components/quick-add';
import { toast } from '@/components/toast';
import { attempt } from '@/lib/attempt';
import { addDays, weekday } from '@/lib/date-label';
import { addHabit } from './actions';

const IDEAS = ['Baca 20 menit', 'Olahraga pagi', 'Tidur sebelum 23.00'];

// today dari server (WIB): hindari hydration error 00.00 sampai 07.00 WIB (server UTC).
export function HabitsClient({ initialHabits, today }: { initialHabits: Habit[]; today: string }) {
  const { habits, toggle, rename, remove } = useHabits(initialHabits);
  const [busy, setBusy] = useState(false);
  /** Yang sudah ada saat halaman dibuka. Selain itu baru, disorot sebentar. */
  const [known] = useState(() => new Set(initialHabits.map((h) => h.id)));
  const [deleting, setDeleting] = useState<Habit | null>(null);

  const days = Array.from({ length: 14 }, (_, i) => addDays(today, i - 13));
  const marked = habits.filter((h) => h.completedToday).length;

  async function add(name: string): Promise<string | undefined> {
    const res = await attempt(addHabit(name));
    if (!res.ok) return res.error ?? 'Gagal menambah kebiasaan.';
    toast('Kebiasaan ditambahkan.');
  }
  async function addIdea(name: string) {
    setBusy(true);
    const failed = await add(name);
    setBusy(false);
    if (failed) toast(failed, 'error');
  }

  return (
    <>
      <PageHead
        title="Kebiasaan"
        sub={habits.length ? `${marked} dari ${habits.length} sudah ditandai hari ini` : 'Tandai tiap hari, hari beruntunnya dihitung sendiri'}
      />
      <main className="wrap page">
        <div className="tumpuk">
          <QuickAdd button="Tambah kebiasaan" label="Nama kebiasaan baru" placeholder="Contoh: Baca 20 menit" maxLength={80} onSave={add} />
          {habits.length === 0 ? (
            <div className="blok hijau kosong">
              <b>Belum ada kebiasaan</b>
              Pilih satu untuk mulai, atau tulis sendiri di atas.
              <div className="saran">
                {IDEAS.map((idea) => (
                  <button key={idea} type="button" className="btn polos" disabled={busy} onClick={() => void addIdea(idea)}>
                    {idea}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <>
              <section className={habits.length > 4 ? 'tombol-hari rapat' : 'tombol-hari'} aria-label="Tandai hari ini">
                {habits.map((h) => (
                  <button key={h.id} type="button" className={known.has(h.id) ? undefined : 'baru'} aria-pressed={!!h.completedToday} onClick={() => toggle(h)}>
                    <span className="nama">{h.name}</span>
                    <span className="angka">
                      <b>{h.streak}</b>hari beruntun, rekor {h.longestStreak}
                    </span>
                    <span className="bulat">
                      <Check className="ic" aria-hidden />
                    </span>
                  </button>
                ))}
              </section>

              <section className="lembar">
                <h2>Riwayat</h2>
                <div className="gulir">
                  <table className="habit">
                    <thead>
                      <tr>
                        <th scope="col">
                          <span className="sr">Kebiasaan</span>
                        </th>
                        {days.map((iso) => (
                          <th key={iso} scope="col" className={iso === today ? 'kini' : undefined}>
                            <b>{Number(iso.slice(8))}</b>
                            {weekday(iso)}
                          </th>
                        ))}
                        <th scope="col" className="fig">
                          Beruntun
                        </th>
                        <th scope="col" className="fig">
                          Rekor
                        </th>
                        <th scope="col">
                          <span className="sr">Hapus</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {habits.map((h) => (
                        <tr key={h.id}>
                          <th scope="row">
                            <HabitName habit={h} onRename={(name) => void rename(h, name)} />
                          </th>
                          {days.map((iso) => {
                            const on = !!h.recentDays?.includes(iso);
                            return (
                              <td key={iso} className={iso === today ? 'kini' : undefined}>
                                <span className={on ? 'kotak ya' : 'kotak'}>
                                  <Check className="ic" aria-hidden />
                                  <span className="sr">{on ? 'Dilakukan' : 'Belum'}</span>
                                </span>
                              </td>
                            );
                          })}
                          <td className="fig">
                            <b>{h.streak}</b> hari
                          </td>
                          <td className="fig muted">{h.longestStreak} hari</td>
                          <td>
                            <button type="button" className="icon-btn" onClick={() => setDeleting(h)} aria-label={`Hapus ${h.name}`}>
                              <Trash2 className="ic" aria-hidden />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )}
        </div>
      </main>

      <ConfirmDelete
        open={!!deleting}
        title={`Hapus ${deleting?.name}?`}
        description="Hari beruntun dan riwayat penandaan ikut terhapus. Tindakan ini tidak bisa dibatalkan."
        onClose={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) void remove(deleting);
          setDeleting(null);
        }}
      />
    </>
  );
}

/** Nama di tabel bisa langsung diganti. Enter atau klik di luar menyimpan, Esc membatalkan. */
function HabitName({ habit, onRename }: { habit: Habit; onRename: (name: string) => void }) {
  const [text, setText] = useState(habit.name);
  useEffect(() => setText(habit.name), [habit.name]);
  const cancelled = useRef(false);
  return (
    <GrowText
      className="nilai"
      value={text}
      maxLength={80}
      aria-label={`Nama kebiasaan ${habit.name}`}
      title="Klik untuk mengganti nama"
      onChange={(e) => setText(e.target.value.replace(/\n/g, ' '))}
      onBlur={() => {
        const name = text.trim();
        if (cancelled.current || !name) setText(habit.name);
        else if (name !== habit.name) onRename(name);
        cancelled.current = false;
      }}
      onKeyDown={(e) => {
        if (e.nativeEvent.isComposing || (e.key !== 'Enter' && e.key !== 'Escape')) return;
        e.preventDefault();
        cancelled.current = e.key === 'Escape';
        e.currentTarget.blur();
      }}
    />
  );
}
