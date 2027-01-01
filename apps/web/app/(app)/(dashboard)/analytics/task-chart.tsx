import type { CSSProperties } from 'react';
import { dayMonth, monthYear, shortDate, weekday } from '@/lib/date-label';
import type { Period, SeriesPoint } from '@/lib/task-series';

/** Jarak garis bantu: paling banyak empat garis di atas nol. */
const step = (max: number) => [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500].find((s) => max / s <= 4) ?? Math.ceil(max / 4);

function labels(p: SeriesPoint, period: Period): { axis: [string, string]; full: string } {
  if (period === 'daily') return { axis: [weekday(p.from), String(Number(p.from.slice(8)))], full: shortDate(p.from) };
  if (period === 'weekly') return { axis: [dayMonth(p.from), `sampai ${dayMonth(p.to)}`], full: `${dayMonth(p.from)} sampai ${dayMonth(p.to)} ${p.to.slice(0, 4)}` };
  const [month, year] = monthYear(p.from).split(' ');
  return { axis: [month, year], full: `${month} ${year}` };
}

/** Batang berpasangan per hari, minggu, atau bulan. Digambar dengan CSS, tanpa pustaka grafik. */
export function TaskChart({ series, period }: { series: SeriesPoint[]; period: Period }) {
  const max = Math.max(1, ...series.flatMap((p) => [p.selesai, p.dibuat]));
  const gap = step(max);
  const top = Math.ceil(max / gap) * gap;
  const height = (n: number) => ({ '--h': `${(n / top) * 100}%` }) as CSSProperties;

  return (
    <div className="grafik">
      <div className="sumbu" aria-hidden>
        {Array.from({ length: top / gap + 1 }, (_, i) => (
          <span key={i} style={{ '--y': `calc(${(i * gap) / top} * 100%)` } as CSSProperties}>
            <b>{i * gap}</b>
          </span>
        ))}
      </div>
      <ol className="batang" aria-label="Tugas selesai dan dibuat">
        {series.map((p) => {
          const { axis, full } = labels(p, period);
          return (
            <li key={p.from} tabIndex={0} aria-label={`${full}: ${p.selesai} selesai, ${p.dibuat} dibuat`}>
              <div className="pasang">
                <i className="s" style={height(p.selesai)} />
                <i style={height(p.dibuat)} />
              </div>
              <span>
                {axis[0]}
                <br />
                {axis[1]}
              </span>
              <div className="tip">
                <b>{full}</b>
                <span>
                  <i className="sq selesai" />
                  {p.selesai} selesai
                </span>
                <span>
                  <i className="sq dibuat" />
                  {p.dibuat} dibuat
                </span>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
