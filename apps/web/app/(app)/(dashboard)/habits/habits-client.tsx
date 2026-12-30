'use client';

import { useState, type FormEvent } from 'react';
import { Check, Plus, Trash2 } from 'lucide-react';
import type { Habit } from '@repo/types';
import { ConfirmDelete } from '@/components/confirm-delete';
import { Dialog } from '@/components/dialog';
import { Field, fieldProps, FormMessage } from '@/components/field';
import { useHabits } from '@/components/habits/use-habits';
import { PageHead } from '@/components/page-head';
import { SubmitButton } from '@/components/submit-button';
import { toast } from '@/components/toast';
import { attempt } from '@/lib/attempt';
import { addDays, weekday } from '@/lib/date-label';
import { addHabit } from './actions';

const IDEAS = ['Baca 20 menit', 'Olahraga pagi', 'Tidur sebelum 23.00'];

// today dari server (WIB): hindari hydration error 00.00 sampai 07.00 WIB (server UTC).
export function HabitsClient({ initialHabits, today }: { initialHabits: Habit[]; today: string }) {
  const { habits, toggle, remove } = useHabits(initialHabits);
  /** null = tertutup, selain itu isian awalnya. */
  const [adding, setAdding] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<Habit | null>(null);

  const days = Array.from({ length: 14 }, (_, i) => addDays(today, i - 13));
  const marked = habits.filter((h) => h.completedToday).length;
  const newButton = (
    <button type="button" className="btn primary" onClick={() => setAdding('')}>
      <Plus className="ic" aria-hidden />
      Kebiasaan baru
    </button>
  );

  return (
    <>
      <PageHead
        title="Kebiasaan"
        sub={habits.length ? `${marked} dari ${habits.length} sudah ditandai hari ini` : 'Tandai tiap hari, hari beruntunnya dihitung sendiri'}
        tools={newButton}
      />
      <main className="wrap page">
        {habits.length === 0 ? (
          <div className="blok hijau kosong">
            <b>Belum ada kebiasaan</b>
            Pilih satu untuk mulai, atau tulis sendiri.
            <div className="saran">
              {IDEAS.map((idea) => (
                <button key={idea} type="button" className="btn polos" onClick={() => setAdding(idea)}>
                  {idea}
                </button>
              ))}
              {newButton}
            </div>
          </div>
        ) : (
          <>
            <section className={habits.length > 4 ? 'tombol-hari rapat' : 'tombol-hari'} aria-label="Tandai hari ini">
              {habits.map((h) => (
                <button key={h.id} type="button" aria-pressed={!!h.completedToday} onClick={() => toggle(h)}>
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
                        <th scope="row">{h.name}</th>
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
      </main>

      {adding !== null && <HabitForm initialName={adding} onClose={() => setAdding(null)} />}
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

function HabitForm({ initialName, onClose }: { initialName: string; onClose: () => void }) {
  const [name, setName] = useState(initialName);
  const [busy, setBusy] = useState(false);
  const [checked, setChecked] = useState(false);
  const [failed, setFailed] = useState<string>();
  const error = !checked ? undefined : !name.trim() ? 'Nama kebiasaan wajib diisi.' : name.trim().length > 80 ? 'Maksimal 80 karakter.' : undefined;

  async function submit(e: FormEvent) {
    e.preventDefault();
    setChecked(true);
    if (busy || !name.trim() || name.trim().length > 80) return;
    setBusy(true);
    setFailed(undefined);
    const res = await attempt(addHabit(name.trim()));
    setBusy(false);
    if (!res.ok) return setFailed(res.error ?? 'Gagal menambah kebiasaan.');
    toast('Kebiasaan ditambahkan.');
    onClose();
  }

  return (
    <Dialog open onClose={onClose} title="Kebiasaan baru">
      <form className="form" onSubmit={submit} noValidate>
        <Field id="h-name" label="Nama kebiasaan" full error={error}>
          <input {...fieldProps('h-name', error)} value={name} onChange={(e) => setName(e.target.value)} placeholder="Contoh: Baca 20 menit" />
        </Field>
        {failed && <FormMessage className="penuh">{failed}</FormMessage>}
        <div className="acts">
          <button type="button" className="btn polos" onClick={onClose}>
            Batal
          </button>
          <SubmitButton busy={busy} busyLabel="Menyimpan">
            Tambah kebiasaan
          </SubmitButton>
        </div>
      </form>
    </Dialog>
  );
}
