import { vars } from './vars';

/** Satu hari di Corely: bumi berputar, jam berjalan. Digerakkan oleh `hari()` di scenes.ts. */
export function Day() {
  return (
    <section className="hari" id="hari">
      <div className="lengket">
        <i className="ufuk pagi" aria-hidden />
        <i className="ufuk siang" aria-hidden />
        <i className="ufuk sore" aria-hidden />
        <div className="bintang" aria-hidden />
        <i className="surya" aria-hidden />
        <i className="bulan" aria-hidden />
        <div className="angin" aria-hidden>
          <svg className="awan" viewBox="0 0 26 9" style={vars({ '--w': 26 })} data-w="26" shapeRendering="crispEdges">
            <path d="M9 0h5v1h-5zM7 1h9v1h-9zM6 2h11v1h-11zM18 2h4v1h-4zM3 3h21v1h-21zM2 4h23v1h-23zM0 5h26v1h-26zM0 6h4v1h-4zM7 6h6v1h-6zM17 6h7v1h-7zM9 7h2v1h-2z" />
            <path d="M4 6h3v1h-3zM13 6h4v1h-4zM24 6h2v1h-2zM0 7h9v1h-9zM11 7h15v1h-15zM2 8h21v1h-21z" />
          </svg>
          <svg className="awan" viewBox="0 0 26 9" style={vars({ '--w': 26 })} data-w="26" shapeRendering="crispEdges">
            <path d="M14 0h4v1h-4zM5 1h4v1h-4zM12 1h8v1h-8zM3 2h7v1h-7zM11 2h11v1h-11zM2 3h22v1h-22zM1 4h24v1h-24zM0 5h26v1h-26zM2 6h4v1h-4zM10 6h7v1h-7zM20 6h4v1h-4z" />
            <path d="M0 6h2v1h-2zM6 6h4v1h-4zM17 6h3v1h-3zM24 6h2v1h-2zM1 7h24v1h-24zM4 8h16v1h-16z" />
          </svg>
          <svg className="awan" viewBox="0 0 15 6" style={vars({ '--w': 15 })} data-w="15" shapeRendering="crispEdges">
            <path d="M5 0h4v1h-4zM3 1h7v1h-7zM11 1h2v1h-2zM2 2h12v1h-12zM0 3h15v1h-15zM3 4h3v1h-3zM10 4h3v1h-3z" />
            <path d="M0 4h3v1h-3zM6 4h4v1h-4zM13 4h2v1h-2zM2 5h11v1h-11z" />
          </svg>
          <svg className="awan" viewBox="0 0 11 4" style={vars({ '--w': 11 })} data-w="11" shapeRendering="crispEdges">
            <path d="M3 0h3v1h-3zM1 1h7v1h-7zM0 2h11v1h-11z" />
            <path d="M1 3h9v1h-9z" />
          </svg>
        </div>
        <div className="burung" aria-hidden>
          <svg viewBox="0 0 54 26" shapeRendering="crispEdges">
            <path transform="translate(0 13)" d="M0 0h2v1h-2zM7 0h2v1h-2zM1 1h2v1h-2zM6 1h2v1h-2zM2 2h2v1h-2zM5 2h2v1h-2zM3 3h3v1h-3zM4 4h1v1h-1z" />
            <path transform="translate(17 6)" d="M4 1h1v1h-1zM1 2h7v1h-7zM0 3h2v1h-2zM7 3h2v1h-2zM0 4h1v1h-1zM8 4h1v1h-1z" />
            <path transform="translate(22 21)" d="M0 0h2v1h-2zM7 0h2v1h-2zM1 1h2v1h-2zM6 1h2v1h-2zM2 2h2v1h-2zM5 2h2v1h-2zM3 3h3v1h-3zM4 4h1v1h-1z" />
            <path transform="translate(37 0)" d="M4 1h1v1h-1zM1 2h7v1h-7zM0 3h2v1h-2zM7 3h2v1h-2zM0 4h1v1h-1zM8 4h1v1h-1z" />
            <path transform="translate(45 15)" d="M0 0h2v1h-2zM7 0h2v1h-2zM1 1h2v1h-2zM6 1h2v1h-2zM2 2h2v1h-2zM5 2h2v1h-2zM3 3h3v1h-3zM4 4h1v1h-1z" />
          </svg>
          <svg viewBox="0 0 54 26" shapeRendering="crispEdges">
            <path transform="translate(0 13)" d="M4 1h1v1h-1zM1 2h7v1h-7zM0 3h2v1h-2zM7 3h2v1h-2zM0 4h1v1h-1zM8 4h1v1h-1z" />
            <path transform="translate(17 6)" d="M0 0h2v1h-2zM7 0h2v1h-2zM1 1h2v1h-2zM6 1h2v1h-2zM2 2h2v1h-2zM5 2h2v1h-2zM3 3h3v1h-3zM4 4h1v1h-1z" />
            <path transform="translate(22 21)" d="M4 1h1v1h-1zM1 2h7v1h-7zM0 3h2v1h-2zM7 3h2v1h-2zM0 4h1v1h-1zM8 4h1v1h-1z" />
            <path transform="translate(37 0)" d="M0 0h2v1h-2zM7 0h2v1h-2zM1 1h2v1h-2zM6 1h2v1h-2zM2 2h2v1h-2zM5 2h2v1h-2zM3 3h3v1h-3zM4 4h1v1h-1z" />
            <path transform="translate(45 15)" d="M4 1h1v1h-1zM1 2h7v1h-7zM0 3h2v1h-2zM7 3h2v1h-2zM0 4h1v1h-1zM8 4h1v1h-1z" />
          </svg>
        </div>
        <h2>Satu hari di Corely</h2>
        <canvas className="bumi" aria-hidden />
        <p className="jam" aria-hidden>07.00</p>
        <ol className="waktu">
          <li className="saat" data-jam="7">
            <div className="isi">
              <h3>Pagi</h3>
              <p>Buka Corely, langsung tahu hari ini ngerjain apa.</p>
              <ul>
                <li data-jam="7.1"><i />Olahraga pagi<span>Kebiasaan</span></li>
                <li><i />Kirim revisi logo<span>Tenggat hari ini</span></li>
                <li><i />Bimbingan dengan dosen<span>Jam 13.30</span></li>
              </ul>
            </div>
          </li>
          <li className="pin" data-jam="9.75"><b>09.45</b>Revisi logo terkirim</li>
          <li className="saat" data-jam="12.5">
            <div className="isi">
              <h3>Siang</h3>
              <p>Kepikiran sesuatu? Tulis dulu, lanjut kerja.</p>
              <ul>
                <li className="sudah" data-jam="7.1"><i />Olahraga pagi<span>Kebiasaan</span></li>
                <li className="sudah" data-jam="9.75"><i />Kirim revisi logo<span>Tenggat hari ini</span></li>
                <li><i />Bimbingan dengan dosen<span>Jam 13.30</span></li>
                <li className="baru"><i /><em>Bayar tagihan internet</em><span>Tenggat hari ini</span></li>
              </ul>
            </div>
          </li>
          <li className="pin" data-jam="15.2"><b>15.10</b>Bimbingan selesai</li>
          <li className="pin" data-jam="17.75"><b>17.45</b>Internet dibayar</li>
          <li className="saat malam" data-jam="21">
            <div className="isi">
              <h3>Malam</h3>
              <p>Semua tercentang. Besok tinggal lanjut.</p>
              <ul>
                <li className="sudah" data-jam="7.1"><i />Olahraga pagi<span>Kebiasaan</span></li>
                <li className="sudah" data-jam="9.75"><i />Kirim revisi logo<span>Tenggat hari ini</span></li>
                <li className="sudah" data-jam="15.2"><i />Bimbingan dengan dosen<span>Jam 13.30</span></li>
                <li className="sudah" data-jam="17.75"><i />Bayar tagihan internet<span>Tenggat hari ini</span></li>
              </ul>
            </div>
          </li>
        </ol>
      </div>
    </section>
  );
}
