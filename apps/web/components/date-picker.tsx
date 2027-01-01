'use client';

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { addDays, dayMonth, longDate, mondayOf, monthYear, quickDates, shortDate, weekday } from '@/lib/date-label';
import { KIND_LABELS } from './tasks/kinds';
import { canPick, noDate, sameDate, type DateValue } from './tasks/task-date';
import { PopButton, Popover, type PopoverProps } from './popover';

type PickerProps = {
  today: string;
  /** Yang tanggalnya diatur, untuk pembaca layar. */
  name: string;
  /** Tenggat sebuah proyek: tanpa jenis dan jam. */
  forProject?: boolean;
  /** Proyek dari tugasnya. Tenggatnya jadi batas paling akhir. */
  project?: { name: string; deadline?: string };
};

/**
 * Tombol tanggal. Jenis, tanggal, dan jam boleh diganti berkali-kali: pilihannya langsung terlihat di tombolnya, tapi
 * baru disimpan saat jendelanya ditutup, supaya barisnya tidak pindah di tengah memilih.
 */
export function DateButton({
  value,
  onSave,
  className,
  label,
  children,
  ...picker
}: PickerProps & {
  value: DateValue;
  onSave: (value: DateValue) => void;
  className: (shown: DateValue, editing: boolean) => string;
  label: (shown: DateValue) => string;
  children: (shown: DateValue, editing: boolean) => ReactNode;
}) {
  const [draft, setDraft] = useState<DateValue | null>(null);
  const shown = draft ?? value;
  return (
    <PopButton
      popup="dialog"
      className={className(shown, !!draft)}
      aria-label={`${label(shown)}: ${picker.name}`}
      title={label(shown)}
      onClosed={() => {
        setDraft(null);
        if (draft && !sameDate(draft, value)) onSave(draft);
      }}
      content={(p) => <DatePicker {...p} {...picker} value={shown} onChange={setDraft} />}
    >
      {children(shown, !!draft)}
    </PopButton>
  );
}

const WEEK = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

function DatePicker({ value, onChange, today, name, forProject, project, ...popover }: PopoverProps & PickerProps & { value: DateValue; onChange: (v: DateValue) => void }) {
  const max = project?.deadline;
  const [month, setMonth] = useState(() => (value.dueDate && value.dueDate > today ? value.dueDate : today).slice(0, 7));
  /** Tanggal yang dituju tombol panah. */
  const [cursor, setCursor] = useState<string>();
  const body = useRef<HTMLDivElement>(null);
  const start = useRef<HTMLButtonElement>(null);
  const moved = useRef(false);
  const mode = value.dateMode ?? 'deadline';
  const allowed = (iso: string) => canPick(iso, today, max);

  useEffect(() => start.current?.focus({ preventScroll: true }), []);
  useEffect(() => {
    if (moved.current) body.current?.querySelector<HTMLElement>(`.kisi [data-iso="${cursor}"]`)?.focus({ preventScroll: true });
    moved.current = false;
  }, [cursor, month]);

  const first = mondayOf(`${month}-01`);
  const cells = Array.from({ length: 42 }, (_, i) => addDays(first, i));
  const stop = cursor ?? (value.dueDate?.startsWith(month) ? value.dueDate : today.startsWith(month) ? today : `${month}-01`);

  function pick(iso: string) {
    onChange({ ...value, dueDate: iso, dueInherited: undefined });
    setCursor(iso);
    if (iso.slice(0, 7) < month || !cells.includes(iso)) setMonth(iso.slice(0, 7));
  }
  function arrows(e: KeyboardEvent) {
    const from = (e.target as HTMLElement).dataset.iso;
    const by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    if (!from || !by) return;
    e.preventDefault();
    const to = addDays(from, by);
    if (!allowed(to)) return;
    moved.current = true;
    setCursor(to);
    setMonth(to.slice(0, 7));
  }
  const turn = (to: string) => {
    setCursor(undefined);
    setMonth(to.slice(0, 7));
  };

  return (
    <Popover {...popover} label={`Atur tanggal: ${name}`} className="pilih-tgl" alignEnd>
      <header>
        {forProject ? (
          <b>Tenggat proyek</b>
        ) : (
          <>
            <div className="pilih" role="group" aria-label="Jenis tanggal">
              {(['deadline', 'schedule'] as const).map((m) => (
                <button key={m} ref={m === mode ? start : undefined} type="button" aria-pressed={m === mode} onClick={() => onChange({ ...value, dateMode: m, ...(m === 'schedule' && { dueInherited: undefined }) })}>
                  <i className={`sq ${m}`} />
                  {KIND_LABELS[m]}
                </button>
              ))}
            </div>
            <label className="jamnya">
              <span>Jam</span>
              <input
                className="isian"
                type="time"
                value={value.dueTime ?? ''}
                aria-label="Jam, boleh kosong"
                onChange={(e) => {
                  const dueTime = e.target.value || undefined;
                  // Jam diisi sebelum tanggal: dianggap hari ini.
                  const dueDate = value.dueDate ?? (dueTime && allowed(today) ? today : undefined);
                  onChange({ ...value, dueTime, dueDate, dueInherited: dueTime ? undefined : value.dueInherited });
                }}
              />
            </label>
          </>
        )}
      </header>
      <p className="small muted arti">
        {forProject ? 'Tugas di dalamnya paling lambat tanggal ini.' : mode === 'deadline' ? 'Harus selesai paling lambat tanggal ini.' : 'Dikerjakan pada tanggal ini.'}
      </p>
      <div className="badan" ref={body}>
        <ul className="kilatan">
          {quickDates(today, forProject).map(([label, iso], i) => (
            <li key={label}>
              <button type="button" ref={forProject && !i ? start : undefined} aria-pressed={iso === value.dueDate} disabled={!allowed(iso)} onClick={() => pick(iso)}>
                {label}
                <span className="muted">{iso <= addDays(today, 1) ? weekday(iso) : `${weekday(iso)}, ${dayMonth(iso)}`}</span>
              </button>
            </li>
          ))}
          {value.dueDate && !value.dueInherited && (
            <li className="lepaskan">
              <button
                type="button"
                onClick={() => {
                  onChange(forProject ? {} : noDate(max));
                  setCursor(undefined);
                }}
              >
                {max ? 'Ikut tenggat proyek' : forProject ? 'Hapus tenggat' : 'Hapus tanggal'}
              </button>
            </li>
          )}
        </ul>
        <div className="kalkecil">
          <div className="kal-atas">
            <b aria-live="polite">{monthYear(`${month}-01`)}</b>
            <button type="button" className="icon-btn" aria-label="Bulan sebelumnya" disabled={month <= today.slice(0, 7)} onClick={() => turn(addDays(`${month}-01`, -1))}>
              <ChevronLeft className="ic" aria-hidden />
            </button>
            <button type="button" className="icon-btn" aria-label="Bulan berikutnya" disabled={!!max && month >= max.slice(0, 7)} onClick={() => turn(addDays(`${month}-01`, 32))}>
              <ChevronRight className="ic" aria-hidden />
            </button>
          </div>
          <div className="kisi" onKeyDown={arrows}>
            {WEEK.map((d) => (
              <span key={d}>{d}</span>
            ))}
            {cells.map((iso) =>
              iso.slice(0, 7) < month ? (
                <i key={iso} />
              ) : (
                <button
                  key={iso}
                  type="button"
                  data-iso={iso}
                  className={iso.slice(0, 7) > month ? 'lain' : undefined}
                  tabIndex={iso === stop ? 0 : -1}
                  aria-label={longDate(iso)}
                  aria-pressed={iso === value.dueDate}
                  aria-current={iso === today ? 'date' : undefined}
                  disabled={!allowed(iso)}
                  onClick={() => pick(iso)}
                >
                  {Number(iso.slice(8))}
                </button>
              ),
            )}
          </div>
        </div>
      </div>
      {max && (
        <p className="small muted kaki">
          Paling lambat {shortDate(max)}, tenggat {project!.name}.
        </p>
      )}
    </Popover>
  );
}
