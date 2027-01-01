import type { Metadata } from 'next';
import Link from 'next/link';
import { ChevronDown } from 'lucide-react';
import { Day } from '@/components/landing/day';
import { Features } from '@/components/landing/features';
import { LogoutButton } from '@/components/landing/logout-button';
import { Scenes } from '@/components/landing/scenes-loader';
import { vars } from '@/components/landing/vars';
import { Logo } from '@/components/logo';
import { getProfile } from '@/lib/profile';

export const metadata: Metadata = {
  title: 'Corely, semua rapi, tinggal dikerjakan',
  description: 'Satu aplikasi untuk tugas, proyek, jadwal, kebiasaan, dan catatan kamu.',
};

/**
 * Potongan gambar dashboard (img/papan.webp, 1440 x 840, dan papan-hp.webp, 390 x 866): x, y, lebar, tinggi, untuk ponsel.
 * Kalau gambarnya diganti, ukur ulang letak kartunya di sini.
 */
const PIECES: [number, number, number, number, boolean?][] = [
  [12, 12, 220, 816],
  [276, 114, 800, 683],
  [1092, 114, 304, 220.6],
  [1092, 350.5, 304, 199],
  [1092, 565.6, 304, 209.6],
  [16, 140.3, 358, 302, true],
  [16, 458.3, 358, 220.6, true],
  [16, 694.9, 358, 155.1, true],
];

/** Jenis (warna; `tugas` = punya lingkaran centang), pertanyaan, jawaban, keterangan, id untuk scenes.ts. */
const QUESTIONS: [string, string, string, string, string?][] = [
  ['due tugas', 'Tenggatnya kapan, ya?', 'Kirim revisi logo', 'Besok'],
  ['schedule tugas', 'Rapatnya jam berapa?', 'Rapat tim kasir', 'Kamis 09.00'],
  ['project', 'Proyek ini tinggal apa lagi?', 'Website Kopi Senja', 'Sisa 3 tugas', 'sisa'],
  ['done tugas sudah', 'Sudah olahraga belum hari ini?', 'Olahraga pagi', 'Sudah'],
  ['note', 'Catatan bimbingan ada di mana?', 'Hasil bimbingan ketiga', 'Catatan'],
  ['schedule tugas', 'Kok bentrok sama yang lain?', 'Bimbingan dengan dosen', 'Selasa 13.30'],
  ['note', 'Kemarin nyimpen link di mana?', 'Contoh menu kafe', 'Bookmark'],
  ['done', 'Minggu ini selesai berapa?', 'Selesai minggu ini', '9 tugas', 'selesai'],
];

const FAQ = [
  ['Apakah kalender harus diisi manual?', 'Tidak. Isinya selalu berasal dari tenggat, jadwal, dan batas proyek.'],
  ['Bagaimana progres proyek dihitung?', 'Dari jumlah tugas selesai dibagi semua tugas di proyek itu.'],
  ['Kalau tugas selesai saya hapus, statistiknya hilang?', 'Belum. Tugas selesai yang dihapus tetap dihitung sampai dibersihkan setelah lima bulan.'],
  ['Siapa yang bisa melihat data saya?', 'Hanya akunmu. Data tiap akun terpisah.'],
  ['Bisa dipakai di ponsel?', 'Bisa, lewat browser, dengan tema terang atau gelap.'],
];

/** Susunannya mengikuti nama kelas di landing.css, dan geraknya dipasang components/landing/scenes.ts lewat nama yang sama. */
export default async function LandingPage() {
  const profile = await getProfile();
  const name = profile?.nickname || profile?.name || profile?.email;
  const start = (className: string) => (
    <Link className={className} href={profile ? '/dashboard' : '/register'}>
      {profile ? 'Buka dashboard' : 'Mulai sekarang'}
    </Link>
  );

  return (
    <>
      <a className="lewati" href="#isi">
        Langsung ke isi
      </a>
      <header className="nav">
        <a className="brand" href="#isi">
          <Logo />
        </a>
        <nav aria-label="Menu utama">
          <a href="#kenapa">Kenapa Corely</a>
          <a href="#cara">Cara kerja</a>
          <a href="#hari">Satu hari</a>
          <a href="#fitur">Fitur</a>
        </nav>
        {profile ? (
          <button type="button" className="akun" popoverTarget="menu-akun">
            <span className="huruf" aria-hidden>
              {name?.charAt(0).toUpperCase()}
            </span>
            <span className="nama">{name}</span>
            <ChevronDown size={16} strokeWidth={2.2} aria-hidden />
          </button>
        ) : (
          <Link className="btn" href="/register">
            Mulai
          </Link>
        )}
      </header>
      {profile && (
        <div id="menu-akun" popover="auto">
          <p>
            <b>{profile.name || name}</b>
            {profile.email}
          </p>
          <Link href="/dashboard">Buka dashboard</Link>
          <Link href="/settings">Pengaturan</Link>
          <LogoutButton />
        </div>
      )}

      <main id="isi">
        <section className="hero">
          <h1>
            <span className="baris"><span>Satu aplikasi untuk</span></span>{' '}
            <span className="baris">
              <span><span className="ganti" aria-hidden><b className="due">tugas</b><b className="project">proyek</b><b className="schedule">jadwal</b><b className="done">kebiasaan</b><b className="note">catatan</b></span><span className="sr">tugas, proyek, jadwal, kebiasaan, dan catatan</span> kamu</span>
            </span>
          </h1>
          <p>Semua rapi, tinggal dikerjakan.</p>
          {start('btn')}
        </section>
        <section className="papan">
          <div className="lengket">
            <div className="goyang">
              <div className="bidang" role="img" aria-label="Contoh dashboard: tugas per tanggal, kalender dua minggu, kebiasaan, dan proyek">
                <i className="lembar schedule"><b>Jadwal</b></i>
                <i className="lembar due"><b>Tenggat</b></i>
                <i className="lembar done"><b>Selesai</b></i>
                <i className="lembar project"><b>Proyek</b></i>
                <span className="alas" />
                {PIECES.map(([x, y, w, h, phone]) => (
                  <span key={`${x} ${y}`} className={phone ? 'ptg hp' : 'ptg'} style={vars({ '--x': x, '--y': y, '--w': w, '--h': h })} />
                ))}
              </div>
            </div>
          </div>
        </section>
        <section className="beban" id="kenapa">
          <div className="lengket">
            <div className="panggung">
              <h2 className="berat"><span>Terlalu banyak</span> <span>yang harus</span> <span>diingat</span></h2>
              <ul className="daftar">
                {QUESTIONS.map(([kind, question, answer, detail, id]) => (
                  <li key={answer} className={kind}>
                    <i className="c" />
                    <i className="m" />
                    <span className="q">{question}</span>
                    <span className="a">{answer}</span>
                    <b className="t" id={id}>
                      {detail}
                    </b>
                  </li>
                ))}
              </ul>
              <h2 className="ringan">Simpan di sini, lalu kerjakan</h2>
            </div>
          </div>
        </section>
        <section className="tumpuk kertas" id="cara">
          <h2>Yang bikin harimu lebih gampang diatur</h2>
          <div className="slot">
            <article className="kartu schedule">
              <div className="kata">
                <h3>Kalender terisi sendiri</h3>
                <p>Tanggal di tugas langsung muncul di kalender. Tidak ada acara yang perlu dibuat dua kali.</p>
                <ul><li>Tenggat tugas</li><li>Jadwal berjam</li><li>Batas proyek</li></ul>
              </div>
              <div className="peraga">
                <div className="pekan">
                  <span>Sen<b>28</b><i className="due">Rancang tabel</i></span>
                  <span>Sel<b>29</b><i className="due">Kirim revisi</i><i className="schedule">Bimbingan 13.30</i></span>
                  <span>Rab<b>30</b><i className="schedule">Rapat 09.00</i></span>
                  <span>Kam<b>31</b><i className="project">Batas Kopi Senja</i><i className="due">Bayar internet</i></span>
                  <span>Jum<b>1</b><i className="schedule">Futsal 19.00</i></span>
                </div>
              </div>
            </article>
          </div>
          <div className="slot">
            <article className="kartu project">
              <div className="kata">
                <h3>Progres proyek naik sendiri</h3>
                <p>Centang satu tugas dan proyeknya ikut maju. Statusnya juga dihitung, bukan dipilih.</p>
                <ul><li>Progres dari tugas selesai</li><li>Sisa hari menuju batas</li><li>Jeda dan arsip</li></ul>
              </div>
              <div className="peraga">
                <button type="button" className="centang" aria-pressed={false}><i />Uji form pemesanan</button>
                <div className="maju">
                  <p>Website Kopi Senja <b id="maju-n">4 dari 7</b></p>
                  <div className="petak7" aria-hidden>
                    {Array.from({ length: 7 }, (_, i) => (
                      <i key={i} className={i < 4 ? 'isi' : undefined} />
                    ))}
                  </div>
                </div>
                <p className="coba">Coba centang tugasnya.</p>
              </div>
            </article>
          </div>
          <div className="slot">
            <article className="kartu due">
              <div className="kata">
                <h3>Diingatkan sebelum terlambat</h3>
                <p>Notifikasi datang ke perangkatmu, mengikuti waktu Indonesia Barat.</p>
                <ul><li>Sehari sebelum tenggat</li><li>Satu jam sebelumnya</li><li>Terlambat selalu paling atas</li></ul>
              </div>
              <div className="peraga">
                {[
                  ['Besok: Kirim revisi logo', 'Tenggat Sel, 29 Des 2026'],
                  ['1 jam lagi: Rapat tim kasir', 'Jadwal Rab, 30 Des 2026, 09.00'],
                ].map(([title, detail]) => (
                  <div key={title} className="kabar">
                    {/* eslint-disable-next-line @next/next/no-img-element -- SVG kecil, tidak perlu dioptimalkan */}
                    <img src="/icon.svg" width={44} height={44} alt="" />
                    <p>
                      <b>{title}</b>
                      {detail}
                    </p>
                  </div>
                ))}
              </div>
            </article>
          </div>
          <div className="slot">
            <article className="kartu done">
              <div className="kata">
                <h3>Kebiasaan yang kelihatan jejaknya</h3>
                <p>Tandai sekali sehari. Hari beruntun dan rekornya dihitung dari riwayat.</p>
                <ul><li>Hari beruntun</li><li>Rekor terpanjang</li><li>Riwayat dua minggu</li></ul>
              </div>
              <div className="peraga">
                <div className="rantai" aria-hidden>
                  {Array.from({ length: 14 }, (_, i) => (
                    <i key={i} className={i === 4 ? undefined : 'y'} />
                  ))}
                </div>
                <p className="runtun"><b><span id="runtun-n">9</span> hari</b> beruntun membaca</p>
              </div>
            </article>
          </div>
        </section>
        <Day />
        <Features />
        <section className="faq kertas">
          <h2>Pertanyaan yang wajar</h2>
          <div>
            {FAQ.map(([question, answer], i) => (
              <details key={question} name="tanya" open={i === 0}>
                <summary>{question}</summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </section>
        <section className="tutup">
          <div className="lengket kertas">
            <canvas aria-hidden />
            <div className="ajak">
              <h2>
                <span className="baris"><span>Hari ini</span></span>{' '}
                <span className="baris"><span>ngerjain apa?</span></span>{' '}
                <span className="baris"><span>Cek Corely.</span></span>
              </h2>
              <p>Mulai dari satu tugas dulu.</p>
              {start('btn terang')}
            </div>
            <footer>
              <span>© 2026 Corely</span>
              <a href="#cara">Cara kerja</a>
              <a href="#fitur">Fitur</a>
              <Link href="/privacy">Privasi</Link>
              <Link href="/terms">Syarat Layanan</Link>
            </footer>
          </div>
        </section>
      </main>
      <Scenes />
    </>
  );
}
