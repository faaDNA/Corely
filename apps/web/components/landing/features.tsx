/** Dua belas petak fitur. `data-ikon` memilih gerak ikonnya di scenes.ts. */
export function Features() {
  return (
    <section className="fitur kertas" id="fitur">
      <header><h2>Dua belas fitur, tanpa pindah aplikasi</h2><p>Semuanya membaca data yang sama.</p></header>
      <ul>
        <li className="ink" data-ikon="blok">
          <h3>Dashboard</h3>
          <p>Hari ini dalam sekali lihat.</p>
          <svg viewBox="0 0 100 60" aria-hidden><path d="M0 0h44v60H0z" /><path d="M54 0h46v22H54z" /><path d="M54 32h46v28H54z" /></svg>
        </li>
        <li className="due" data-ikon="baris">
          <h3>Tugas</h3>
          <p>Prioritas, tag, tenggat, atau jadwal.</p>
          <svg viewBox="0 0 100 60" aria-hidden>
            <path d="M0 0h20v14H0z" />
            <path d="M0 23h20v14H0z" />
            <path d="M0 46h20v14H0z" />
            <path className="g" d="M30 0h70v14H30z" />
            <path className="g" d="M30 23h48v14H30z" />
            <path className="g" d="M30 46h60v14H30z" />
          </svg>
        </li>
        <li className="project" data-ikon="map">
          <h3>Proyek</h3>
          <p>Status dan progres dihitung.</p>
          <svg viewBox="0 0 100 60" aria-hidden>
            <path d="M0 8a8 8 0 0 1 8-8h26l10 10h48a8 8 0 0 1 8 8v36H0z" />
            <path className="g" d="M0 22h100v30a8 8 0 0 1-8 8H8a8 8 0 0 1-8-8z" />
          </svg>
        </li>
        <li className="schedule" data-ikon="kisi">
          <h3>Kalender</h3>
          <p>Terisi dari tugas dan proyek.</p>
          <svg viewBox="0 0 100 60" aria-hidden>
            <path d="M0 0h22v17H0z" />
            <path d="M26 0h22v17H26z" />
            <path d="M52 0h22v17H52z" />
            <path d="M78 0h22v17H78z" />
            <path d="M0 21h22v17H0z" />
            <path d="M52 21h22v17H52z" />
            <path d="M78 21h22v17H78z" />
            <path d="M0 42h22v18H0z" />
            <path d="M26 42h22v18H26z" />
            <path d="M52 42h22v18H52z" />
          </svg>
        </li>
        <li className="project" data-ikon="tulis">
          <h3>Catatan</h3>
          <p>Kategori, tag, sematan, arsip.</p>
          <svg viewBox="0 0 100 60" aria-hidden>
            <path className="g" d="M0 0h100v12H0z" />
            <path className="g" d="M0 24h100v12H0z" />
            <path className="g" d="M0 48h56v12H0z" />
          </svg>
        </li>
        <li className="done" data-ikon="pantul">
          <h3>Kebiasaan</h3>
          <p>Penandaan harian dan rekor.</p>
          <svg viewBox="0 0 100 60" aria-hidden>
            <circle cx={14} cy={46} r={14} />
            <circle cx={50} cy={46} r={14} />
            <circle cx={86} cy={46} r={14} />
          </svg>
        </li>
        <li className="pale" data-ikon="pita">
          <h3>Bookmark</h3>
          <p>Tautan penting per kategori.</p>
          <svg viewBox="0 0 100 60" aria-hidden><path d="M0 0h42v60L21 42 0 60z" /><path d="M54 0h42v60L75 42 54 60z" /></svg>
        </li>
        <li className="blue" data-ikon="lensa">
          <h3>Pencarian</h3>
          <p>Satu kolom untuk semuanya.</p>
          <svg viewBox="0 0 100 60" aria-hidden>
            <path fillRule="evenodd" d="M26 0a26 26 0 1 0 15 47l12 13h18L51 36A26 26 0 0 0 26 0zm0 13a13 13 0 1 1 0 26 13 13 0 0 1 0-26z" />
          </svg>
        </li>
        <li className="done" data-ikon="batang">
          <h3>Analitik</h3>
          <p>Peta tugas selesai setahun.</p>
          <svg viewBox="0 0 100 60" aria-hidden>
            <path d="M0 38h20v22H0z" />
            <path d="M27 24h20v36H27z" />
            <path d="M54 32h20v28H54z" />
            <path d="M81 0h19v60H81z" />
          </svg>
        </li>
        <li className="due" data-ikon="lonceng">
          <h3>Notifikasi</h3>
          <p>H-1 dan satu jam sebelumnya.</p>
          <svg viewBox="0 0 100 60" aria-hidden>
            <path d="M10 46V28a24 24 0 0 1 48 0v18h8v10H2V46z" />
            <path className="g" d="M80 4h12v34H80zM80 44h12v12H80z" />
          </svg>
        </li>
        <li className="pale" data-ikon="geser">
          <h3>Pengaturan</h3>
          <p>Profil dan tema.</p>
          <svg viewBox="0 0 100 60" aria-hidden>
            <path d="M0 8h100v8H0zM0 44h100v8H0z" />
            <circle className="g" cx={68} cy={12} r={12} />
            <circle className="g" cx={30} cy={48} r={12} />
          </svg>
        </li>
        <li className="ink" data-ikon="orang">
          <h3>Akun</h3>
          <p>Hanya kamu yang melihat datamu.</p>
          <svg viewBox="0 0 100 60" aria-hidden><path d="M0 60a30 24 0 0 1 60 0z" /><circle className="g" cx={30} cy={16} r={16} /></svg>
        </li>
      </ul>
    </section>
  );
}
