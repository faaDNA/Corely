// Logo Corely: huruf C dari tiga lembar, ditutup centang. Bentuknya padat (tanpa font, tanpa garis).
// Warna ikut variabel --logo-* di app/papan.css, jadi otomatis menyesuaikan tema.
// Berkas gambarnya (public/icon.svg, PNG, favicon) memakai bentuk yang sama: ubah semuanya bersamaan.

const MARK = {
  kuning: 'M23.07 -131.17A76.5 76.5 0 0 1 121.41 -135.81L103.49 -117.9A51.5 51.5 0 0 0 40.77 -113.48Z',
  biru: 'M18.83 -23.07A76.5 76.5 0 0 1 18.83 -126.93L36.52 -109.23A51.5 51.5 0 0 0 36.52 -40.77Z',
  ungu: 'M129.09 -20.91A76.5 76.5 0 0 1 23.07 -18.83L40.77 -36.52A51.5 51.5 0 0 0 111.42 -38.58Z',
  hijau: 'M50.84 -94.84L72 -73.68L151.16 -152.84L168.84 -135.16L72 -38.32L33.16 -77.16Z',
};

const WORDMARK = {
  kuning: 'M23.76 -129.77A75 75 0 0 1 121.53 -133.82L105.83 -118.11A53 53 0 0 0 39.33 -114.2Z',
  biru: 'M20.23 -23.76A75 75 0 0 1 20.23 -126.24L35.8 -110.67A53 53 0 0 0 35.8 -39.33Z',
  ungu: 'M128.03 -21.97A75 75 0 0 1 23.76 -20.23L39.33 -35.8A53 53 0 0 0 112.48 -37.52Z',
  hijau: 'M49.78 -93.78L72 -71.56L152.22 -151.78L167.78 -136.22L72 -40.44L34.22 -78.22Z',
  huruf: 'M146 -51A51 51 0 1 1 248 -51A51 51 0 1 1 146 -51ZM168 -51A29 29 0 1 0 226 -51A29 29 0 1 0 168 -51ZM256 0V-42C256 -46.68 256.23 -51.04 256.68 -55.08C257.15 -59.32 257.86 -63.22 258.8 -66.79C259.8 -70.61 261.06 -74.07 262.57 -77.21C264.18 -80.56 266.07 -83.54 268.21 -86.19C270.45 -88.94 272.97 -91.33 275.77 -93.36C278.53 -95.37 281.56 -97.03 284.87 -98.35C288 -99.59 291.39 -100.53 295.04 -101.14C298.45 -101.71 302.1 -102 306 -102H328L306 -80C303.4 -80 300.96 -79.82 298.68 -79.44C296.64 -79.1 294.75 -78.6 293 -77.9C291.44 -77.28 290 -76.51 288.7 -75.56C287.44 -74.64 286.3 -73.56 285.29 -72.31C284.18 -70.96 283.23 -69.41 282.4 -67.69C281.47 -65.74 280.7 -63.58 280.08 -61.21C279.39 -58.6 278.89 -55.75 278.54 -52.65C278.18 -49.37 278 -45.82 278 -42V0ZM420 -40V-51A51 51 0 1 0 405.06 -14.94L389.51 -30.49A29 29 0 0 1 342.17 -40ZM342.17 -62A29 29 0 0 1 395.83 -62ZM432 0V-128L454 -150V0ZM462 -102H487L513 -39L539 -102H564L507 36H482L500 -8Z',
};

const paths = (shape: Record<string, string>, mono?: boolean) =>
  Object.entries(shape).map(([name, d]) => <path key={name} d={d} fill={mono ? 'currentColor' : `var(--logo-${name})`} />);

/** Tanda + tulisan "Corely". `mono` = satu warna mengikuti warna teks. */
export function Logo({ mono, className }: { mono?: boolean; className?: string }) {
  return (
    <svg viewBox="0 -152 564 188" role="img" aria-label="Corely" className={className}>
      {paths(WORDMARK, mono)}
    </svg>
  );
}

/** Tandanya saja, untuk kartu masuk dan layar pembuka. */
export function LogoMark({ className = 'tanda' }: { className?: string }) {
  return (
    <svg viewBox="-2.4 -161.7 172 172" role="img" aria-label="Corely" className={className}>
      {paths(MARK)}
    </svg>
  );
}
