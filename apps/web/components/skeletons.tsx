import type { CSSProperties, ReactNode } from 'react';

/**
 * Kerangka tiap halaman selama datanya diambil. Susunan dan warna bloknya sama dengan halaman jadinya,
 * jadi tidak ada lompatan saat isinya datang. Judul halamannya asli (PageHead di loading.tsx).
 */
const WIDTHS = [78, 52, 64, 70, 46, 58];
const width = (i: number) => WIDTHS[i % WIDTHS.length];
const times = (n: number, draw: (i: number) => ReactNode) => Array.from({ length: n }, (_, i) => draw(i));

function Bone({ w, h = 14, style, ...rest }: { w: string; h?: number; style?: CSSProperties }) {
  return <span className="tulang" style={{ '--w': w, height: h, ...style } as CSSProperties} {...rest} />;
}

function Frame({ label, children }: { label: string; children: ReactNode }) {
  return (
    <main className="wrap page">
      <div className="kerangka" role="status" aria-busy="true" aria-label={`Memuat ${label}`}>
        {children}
      </div>
    </main>
  );
}

const round: CSSProperties = { borderRadius: '50%' };

const Day = ({ rows, from = 0 }: { rows: number; from?: number }) => (
  <div className="day">
    <div className="date">
      <Bone w="34px" h={26} />
    </div>
    <ul className="rows">
      {times(rows, (i) => (
        <li key={i} className="row">
          <Bone w="20px" h={20} style={round} />
          <span className="tumpuk" style={{ gap: 7 }}>
            <Bone w={`${width(i + from)}%`} />
            <Bone w={`${width(i + from + 2) / 2}%`} h={10} />
          </span>
        </li>
      ))}
    </ul>
  </div>
);

const Block = ({ tone, head = '130px', children }: { tone: string; head?: string; children: ReactNode }) => (
  <section className={`blok ${tone}`}>
    <header className="kepala">
      <Bone w={head} h={18} />
    </header>
    {children}
  </section>
);

const Lines = ({ n, bars }: { n: number; bars?: boolean }) => (
  <ul className="lines">
    {times(n, (i) => (
      <li key={i} className={bars ? 'stack' : undefined}>
        <Bone w={`${width(i)}%`} />
        {bars && <Bone w="100%" h={6} style={{ marginTop: 10 }} />}
      </li>
    ))}
  </ul>
);

const Controls = ({ sizes }: { sizes: number[] }) => (
  <div className="kendali">
    {sizes.map((w) => (
      <Bone key={w} w={`${w}px`} h={40} style={{ borderRadius: 99, background: 'var(--paper)' }} />
    ))}
  </div>
);

/** Kotak "Tambah ..." */
const Add = ({ tone }: { tone?: string }) => (
  <div className="tempat-baru">
    <span className="tambah" style={tone ? { background: tone } : undefined}>
      <Bone w="28px" h={28} style={round} />
      <Bone w="110px" />
    </span>
  </div>
);

export const DashboardSkeleton = () => (
  <Frame label="dashboard">
    <div className="split">
      <div className="tumpuk">
        <div className="lembar">
          <Add tone="var(--paper-2)" />
          <Day rows={3} />
          <Day rows={2} from={2} />
          <Day rows={1} from={4} />
        </div>
        <Block tone="pucat">
          <Lines n={3} />
        </Block>
      </div>
      <div className="tumpuk">
        <Block tone="biru">
          <div className="fort">
            {times(14, (i) => (
              <span key={i} style={{ display: 'grid', placeItems: 'center', minHeight: 44 }}>
                <Bone w="22px" h={22} />
              </span>
            ))}
          </div>
        </Block>
        <Block tone="hijau">
          <Lines n={4} />
        </Block>
        <Block tone="ungu">
          <Lines n={4} bars />
        </Block>
        <Block tone="pucat">
          <Lines n={3} />
        </Block>
      </div>
    </div>
  </Frame>
);

export const TasksSkeleton = () => (
  <Frame label="tugas">
    <div className="split">
      <div>
        <Controls sizes={[210, 180, 150]} />
        <div className="tumpuk">
          <Add />
          <div className="lembar">
            <div className="kepala">
              <Bone w="150px" h={18} />
            </div>
            <Day rows={3} />
            <Day rows={2} from={3} />
            <Day rows={2} from={1} />
            <Day rows={1} from={5} />
          </div>
        </div>
      </div>
      <div className="tumpuk depan">
        <Block tone="ungu" head="70px">
          <Lines n={6} />
        </Block>
        <Block tone="pucat" head="80px">
          <Lines n={4} />
        </Block>
      </div>
    </div>
  </Frame>
);

export const ProjectsSkeleton = () => (
  <Frame label="proyek">
    <Controls sizes={[420, 200]} />
    <div className="tumpuk">
      <Add />
      <div className="papan-proyek">
        {times(6, (i) => (
          <div key={i} className="blok ungu proyek">
            <Bone w="56%" h={22} />
            <Bone w="82%" />
            <Bone w="110px" h={28} />
            <div className="maju">
              <div className="petak" style={{ '--r': 1 } as CSSProperties}>
                {times(10, (j) => (
                  <i key={j} />
                ))}
              </div>
              <Bone w="40%" h={12} />
            </div>
            <div className="rows" style={{ height: 116 }} />
            <div className="bawah" />
          </div>
        ))}
      </div>
    </div>
  </Frame>
);

export const ProjectSkeleton = () => (
  <Frame label="proyek">
    <section className="blok ungu ringkas">
      <div>
        <Bone w="210px" h={40} />
        <div className="petak" style={{ '--r': 1, marginTop: 14 } as CSSProperties}>
          {times(14, (i) => (
            <i key={i} />
          ))}
        </div>
      </div>
      <div>
        <Bone w="130px" h={30} />
        <Bone w="150px" style={{ marginTop: 10 }} />
      </div>
      <div>
        <Bone w="70px" />
        <Bone w="100px" style={{ marginTop: 10 }} />
      </div>
    </section>
    <div className="tumpuk">
      <Add />
      <div className="lembar">
        <div className="kepala">
          <Bone w="150px" h={18} />
        </div>
        <Day rows={2} />
        <Day rows={1} from={3} />
        <Day rows={2} from={1} />
      </div>
    </div>
  </Frame>
);

export const CalendarSkeleton = () => (
  <Frame label="kalender">
    <div className="split">
      <div className="lembar">
        <div className="cal-bar">
          <Bone w="190px" h={24} />
        </div>
        <div className="cal">
          {times(7, (i) => (
            <div key={i} className="wd">
              <Bone w="28px" h={12} />
            </div>
          ))}
          {times(35, (i) => (
            <div key={i} className="cell">
              <span className="d">
                <Bone w="16px" />
              </span>
              {(i % 4 === 1 || i % 7 === 2) && <Bone w="86%" h={18} />}
            </div>
          ))}
        </div>
      </div>
      <Block tone="biru" head="160px">
        <Lines n={3} />
      </Block>
    </div>
  </Frame>
);

export const NotesSkeleton = () => (
  <Frame label="catatan">
    <div className="buku">
      <div className="rak">
        <Controls sizes={[150]} />
        <Add />
        {times(5, (i) => (
          <div key={i} className="tulang-kartu">
            <Bone w={`${width(i)}%`} h={16} />
            <Bone w="92%" h={12} />
            <Bone w="44%" h={11} />
          </div>
        ))}
      </div>
      <div className="meja">
        <div className="lembar halaman">
          <div className="isi">
            <Bone w="62%" h={34} />
            <Bone w="38%" style={{ margin: '18px 0 30px' }} />
            {[96, 90, 94, 60, 92, 88, 42].map((w) => (
              <Bone key={w} w={`${w}%`} style={{ marginTop: 14 }} />
            ))}
          </div>
        </div>
      </div>
    </div>
  </Frame>
);

export const BookmarksSkeleton = () => (
  <Frame label="bookmark">
    <Controls sizes={[190, 200, 160]} />
    <div className="tumpuk">
      <Add />
      <div className="lemari" style={{ '--n': 3 } as CSSProperties}>
        {[3, 2, 3].map((n, k) => (
          <section key={k} className="blok pucat">
            <Bone w="110px" h={18} />
            <ul className="lines">
              {times(n, (i) => (
                <li key={i}>
                  <Bone w="40px" h={40} style={{ borderRadius: 12, flex: 'none' }} />
                  <Bone w={`${width(i)}%`} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  </Frame>
);

export const HabitsSkeleton = () => (
  <Frame label="kebiasaan">
    <div className="tumpuk">
      <Add />
      <div className="tombol-hari rapat">
        {times(6, (i) => (
          <div key={i} className="tombol-tulang">
            <Bone w={`${width(i)}%`} h={16} />
            <Bone w="52px" h={52} style={{ ...round, flex: 'none' }} />
          </div>
        ))}
      </div>
      <section className="lembar">
        <Bone w="90px" h={18} />
        {times(6, (i) => (
          <div key={i} className="baris-tulang">
            <Bone w={`${width(i) * 1.6}px`} />
            <Bone w="62%" h={22} />
          </div>
        ))}
      </section>
    </div>
  </Frame>
);

export const AnalyticsSkeleton = () => (
  <Frame label="analitik">
    <div className="bento">
      <section className="lembar b8">
        <Bone w="210px" h={18} />
        <div className="hantu">
          {[90, 150, 120, 190, 70, 140, 110].map((h) => (
            <Bone key={h} w="100%" h={h} style={{ borderRadius: '6px 6px 0 0' }} />
          ))}
        </div>
      </section>
      <div className="tumpuk b4 dua-baris">
        {['hijau', 'kuning'].map((tone) => (
          <section key={tone} className={`blok ${tone} fakta`}>
            <Bone w="110px" h={18} />
            <Bone w="90px" h={46} style={{ margin: '12px 0' }} />
            <Bone w="70%" />
          </section>
        ))}
      </div>
      <section className="lembar b12">
        <Bone w="280px" h={18} />
        <Bone w="100%" h={120} style={{ marginTop: 16 }} />
      </section>
    </div>
  </Frame>
);

export const SettingsSkeleton = () => (
  <Frame label="pengaturan">
    <div className="atur">
      {[5, 3].map((n) => (
        <section key={n} className="lembar">
          <Bone w="120px" h={18} />
          {times(n, (i) => (
            <Bone key={i} w="100%" h={40} style={{ marginTop: 18, borderRadius: 10 }} />
          ))}
        </section>
      ))}
    </div>
  </Frame>
);
