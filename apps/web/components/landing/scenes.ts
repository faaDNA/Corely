// @ts-nocheck
// ponytail: dipindah utuh dari rancangannya (references/landing-2026-12/b2.js) tanpa tipe, karena isinya hitungan gerak
// terhadap DOM. Beri tipe per adegan kalau adegannya mulai sering diubah.
//
// Satu fungsi per adegan, urut dari atas halaman ke bawah. Scroll memakai Lenis, gerak memakai GSAP ScrollTrigger.
// Semua pin memakai position: sticky, bukan pin buatan skrip. GSAP: https://gsap.com/standard-license, Lenis: MIT.
export async function start() {
const BOBOT = 1.2; // detik sisa dorongan sesudah roda berhenti. Loopsii 1.4, bawaan browser sekitar 0.15.
const akar = document.documentElement, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const jepit = (v) => Math.min(1, Math.max(0, v)), campur = (a, b, t) => a + (b - a) * t, halus = (t) => t * t * (3 - 2 * t), lepas = (t) => (t >= 1 ? 1 : 1 - 2 ** (-10 * t));
// Kelasnya dipasang ulang di sini: kalau ekstensi, terjemahan, atau toolbar mengubah halaman sebelum React siap,
// React menggambar ulang <html> dan kelas `gerak` dari layout.tsx hilang bersama seluruh animasinya.
const gerak = !matchMedia('(prefers-reduced-motion: reduce)').matches; akar.classList.toggle('gerak', gerak);
// Pustaka gerak hanya diunduh kalau dipakai.
const [{ gsap }, { ScrollTrigger }, { SplitText }, { PIL }] = gerak
  ? await Promise.all([import('./vendor/gsap.min.js'), import('./vendor/ScrollTrigger.min.js'), import('./vendor/SplitText.min.js'), import('./pills'), import('./vendor/lenis.min.js')])
  : [{}, {}, {}, {}];
const { Lenis } = globalThis; // berkasnya menaruh diri di globalThis, tidak mengekspor apa pun
const lebar = matchMedia('(min-width: 56.01rem)').matches, sentuh = matchMedia('(hover: none) and (pointer: coarse)').matches;

/* ---------- Berlaku juga tanpa gerak ---------- */

const petak = $$('.petak7 i'), isiPetak = (n) => { petak.forEach((e, i) => e.classList.toggle('isi', i < n)); $('#maju-n').textContent = `${n} dari 7`; };
let dicentang = false, maju4 = 4; isiPetak(4);
$('.centang').addEventListener('click', (e) => { dicentang = !dicentang; e.currentTarget.setAttribute('aria-pressed', dicentang); isiPetak(maju4 + (dicentang ? 1 : 0)); });

// Logo versi putih (C tiga lembar + centang) sebagai kotak: mengembalikan urutan goresan 0..1 untuk sebuah titik, atau -1 kalau di luar logo.
// Satuannya sama dengan MARK di components/logo.tsx dengan titik nol di pusat huruf C. k = lebar satu kotak, supaya celah logo tidak hilang di kotak besar.
const goresan = (x, y, k) => {
  const T = 14.5, miring = (x + y - 16) * Math.SQRT1_2, turun = (x - y) * Math.SQRT1_2; // jarak ke garis panjang centang, dan posisi di sepanjang garis itu
  if (Math.abs(miring) < T && turun > -15.6 - T && turun < 108.9) return campur(0.73, 1, jepit((turun + 15.6) / 124.5));
  if (Math.abs(turun + 15.6) < T && miring > -42.4 && miring < T) return campur(0.62, 0.73, jepit((miring + 42.4) / 42.4));
  const a = (Math.atan2(y, x) * 180 / Math.PI + 360) % 360, celah = Math.min(Math.abs(x - y), Math.abs(x + y)) * Math.SQRT1_2;
  if (Math.abs(Math.hypot(x, y) - 64) > T || a < 45 || a > 335 || (a > 225 && miring > -T - Math.max(10, k * 0.9)) || (x < 0 && celah < Math.max(3.5, k * 0.36))) return -1;
  return (a - 45) / 277 * 0.62;
};
const derau = (i, j) => { const v = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453; return v - Math.floor(v); };

// Bidang kotak. Dipakai dua kali: pembuka (biru pecah menjadi kertas) dan penutup (kertas terisi biru).
function bidang(cv, ukuran, pusat) {
  const c = cv.getContext('2d'), b = { W: 0, H: 0, s: 0, sel: [], logo: [], c }; let salin = null;
  b.ukur = () => {
    const d = Math.min(devicePixelRatio || 1, 2); b.W = cv.clientWidth; b.H = cv.clientHeight; cv.width = Math.round(b.W * d); cv.height = Math.round(b.H * d); c.setTransform(d, 0, 0, d, 0, 0);
    const s = b.s = ukuran(b.W), [px, py, r] = pusat(b.W, b.H), v = r / 85, x0 = (b.W / 2) % s - s, ox = x0 + Math.round((px - 6 * v - x0) / s) * s, oy = Math.round(py / s) * s; salin = null; b.sel = []; b.logo = []; b.ox = ox; b.oy = oy;
    for (let j = 0; j * s < b.H; j++) for (let i = 0; x0 + i * s < b.W; i++) {
      const x = x0 + i * s + s / 2, y = j * s + s / 2, q = { x, y, n: derau(i, j), e: 0, d: Math.hypot(x - b.W / 2, y - b.H / 2) / Math.hypot(b.W / 2, b.H / 2) };
      b.sel.push(q);
    }
    // kotak logo setengah ukuran kotak latar, supaya celah antarlembarnya terbaca
    const k = b.k = s / 2, m = Math.ceil(104 * v / k);
    for (let j = -m; j < m; j++) for (let i = -m; i < m; i++) { const x = (i + 0.5) * k, y = (j + 0.5) * k, u = goresan(x / v, y / v, k / v); if (u >= 0) b.logo.push({ x: ox + x, y: oy + y, u, n: derau(i + 99, j + 99) }); }
  };
  // latar yang sudah penuh digambar sekali ke kanvas cadangan, lalu disalin tiap bingkai: jauh lebih ringan daripada ribuan kotak
  b.penuh = () => { if (!salin) { salin = document.createElement('canvas'); salin.width = cv.width; salin.height = cv.height; const a = salin.getContext('2d'); a.setTransform(c.getTransform()); warnai(a, () => 1); } c.drawImage(salin, 0, 0, b.W, b.H); };
  b.biru = (isi) => warnai(c, isi);
  const warnai = (c, isi) => { for (const q of b.sel) { const f = isi(q); if (f <= 0) continue; const z = b.s * f + (f > 0.97 ? 0.7 : 0); c.fillStyle = q.n > 0.82 ? '#1f5ae0' : q.n < 0.1 ? '#2d6bf0' : '#2563eb'; c.fillRect(q.x - z / 2, q.y - z / 2, z, z); } };
  b.putih = (letak) => { c.fillStyle = '#ffffff'; for (const q of b.logo) { const [z, dx, dy] = letak(q); if (z <= 0.01) continue; const k = (b.k - 2) * z; c.fillRect(q.x + dx - k / 2, q.y + dy - k / 2, k, k); } };
  return b;
}
// Di ponsel logonya mengisi ruang antara menu dan judul (48px = cadangan --penuh). Tanpa ruang yang cukup, logonya tidak digambar.
const bidangTutup = () => bidang($('.tutup canvas'), (w) => (w < 900 ? 15 : 24), (w, h) => {
  if (w >= 900) return [w * 0.255, h * 0.47, Math.min(w * 0.19, h * 0.34)];
  const atas = sentuh ? 130 : 82, bawah = $('.ajak').offsetTop - 22, r = Math.min(w * 0.34, (bawah - atas) / 2); return [w * 0.5, (atas + bawah) / 2, r < 48 ? 0 : r];
});

if (!gerak) { const b = bidangTutup(), lukis = () => { b.ukur(); b.biru(() => 1); b.putih(() => [1, 0, 0]); }; lukis(); addEventListener('resize', lukis); return; }

/* ---------- Mesin scroll ---------- */

gsap.registerPlugin(ScrollTrigger, SplitText); ScrollTrigger.config({ ignoreMobileResize: true }); gsap.ticker.lagSmoothing(0);
const lenis = sentuh ? null : new Lenis({ duration: BOBOT, easing: lepas, wheelMultiplier: 1.3, anchors: { duration: 1.8 } });
if (lenis) { lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add((t) => lenis.raf(t * 1000)); }
// Ponsel memakai scroll bawaan; adegannya dihaluskan sedikit supaya tidak tersendat.
const GOSOK = sentuh ? 0.5 : true;
const adegan = (trigger, start, end, fn) => { const o = { p: 0 }; gsap.to(o, { p: 1, ease: 'none', onUpdate: () => fn(o.p), scrollTrigger: { trigger, start, end, scrub: GOSOK, onRefresh: () => fn(o.p) } }); fn(0); };
// ponytail: melewati batas tata letak ponsel/desktop memuat ulang halaman. Ganti ke gsap.matchMedia kalau ini terasa mengganggu.
matchMedia('(min-width: 56.01rem)').addEventListener('change', () => location.reload());
// Bagian lama mundur selagi bagian baru naik menutupinya. Tanpa filter blur: isinya digambar ulang tiap bingkai dan macet di laptop biasa.
const tertutup = (lama, baru) => { const e = $(`${lama} .lengket`); adegan(baru, 'top bottom', 'top top', (p) => { e.style.transform = p > 0 ? `translateY(${-4 * p}%) scale(${1 - 0.08 * p})` : ''; }); };
const judulNaik = (s) => SplitText.create(s, { type: 'lines', mask: 'lines', linesClass: 'brs', autoSplit: true, onSplit: (d) => gsap.from(d.lines, { yPercent: 112, stagger: 0.12, ease: 'power3.out', scrollTrigger: { trigger: s, start: 'top 92%', end: 'top 46%', scrub: GOSOK } }) });

/* ---------- 1. Judul dan papan ---------- */

function kataBerganti() {
  const g = $('.ganti'), b = $$('b', g), warna = b.map((e) => getComputedStyle(e).getPropertyValue('--c').trim()); let i = 0, tampak = true;
  gsap.set(b, { visibility: 'visible' }); gsap.set(b.slice(1), { yPercent: 110 }); gsap.set(g, { width: b[0].offsetWidth });
  addEventListener('resize', () => gsap.set(g, { width: b[i].offsetWidth })); new IntersectionObserver(([e]) => { tampak = e.isIntersecting; }).observe(g);
  const ganti = () => {
    gsap.delayedCall(2.4, ganti); if (!tampak) return;
    const lama = b[i]; i = (i + 1) % b.length;
    gsap.timeline({ defaults: { duration: 0.7, ease: 'power4.inOut' } }).to(g, { width: b[i].offsetWidth, backgroundColor: warna[i] }, 0)
      .fromTo(lama, { yPercent: 0, rotation: 0 }, { yPercent: -115, rotation: -5 }, 0).fromTo(b[i], { yPercent: 115, rotation: 5 }, { yPercent: 0, rotation: 0 }, 0.03);
  };
  gsap.delayedCall(akar.classList.contains('buka') ? 3.4 : 2.4, ganti);
}

function papan() {
  const bid = $('.bidang'), alas = $('.alas'), ptg = $$(lebar ? '.ptg:not(.hp)' : '.ptg.hp'), lembar = $$('.lembar'), g = $('.goyang'), sec = $('.papan');
  const bay = ptg.map((e) => { const s = document.createElement('span'); s.className = 'bay'; s.style.cssText = e.style.cssText; ptg[0].before(s); return s; });
  // keadaan awal berantakan: tinggi tiap kartu, geserannya (persen lebar papan) dan putarannya; lalu kertas warna di bawahnya
  const TINGGI = lebar ? [84, 38, 128, 190, 250] : [34, 92, 150], KACAU = lebar ? [[-2.6, 2.2, 6], [0.4, 1.6, -3], [1.6, -1.8, 10], [4.2, 1.2, -8], [1.4, 4.6, 13]] : [[-3, -2, 5], [9, 4, -7], [-6, 10, 10]], SEBAR = [[-52, 34, -9], [44, -30, 8], [-30, 46, 7], [58, 30, -9]];
  let p = 0, tampak = true; const datang = { v: 0 };
  const lukis = (t) => {
    const k = 1 - halus(jepit(p / 0.86)), H = innerHeight, W = bid.offsetWidth / 100;
    // rebah di atas kertas, lalu berdiri menghadap pembaca
    bid.style.transform = `translate3d(0, ${-k * H * (lebar ? 0.235 : 0.2)}px, 0) rotateX(${k * (lebar ? 52 : 48)}deg) rotateZ(${k * -17}deg) scale(${1 - k * (lebar ? 0.14 : 0.04)})`;
    ptg.forEach((e, i) => {
      // tiap kartu melayang pada tingginya sendiri, lalu mengunci satu per satu
      const l = halus(jepit((p - 0.3 - i * 0.075) / 0.3)), z = (TINGGI[i] + Math.sin(t * 0.9 + i * 1.7) * 6) * (1 - l) * (1 + datang.v * 2.2);
      const n = 1 - l, [kx, ky, kr] = KACAU[i], x = kx * n * W, y = ky * n * W, r = (kr * n).toFixed(2);
      e.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, ${z.toFixed(2)}px) rotate(${r}deg)`; bay[i].style.transform = `translate3d(${(x + z * 0.06).toFixed(1)}px, ${(y + z * 0.24).toFixed(1)}px, 1px) rotate(${r}deg) scale(.95)`; bay[i].style.opacity = (Math.min(1, z / 60) * (1 - datang.v * 0.7)).toFixed(3);
    });
    lembar.forEach((e, i) => { const l = lepas(jepit((p - 0.56 - i * 0.05) / 0.34)), [x, y, r] = SEBAR[i].map((v, n) => (lebar || n > 1 ? v : v * 0.5)); e.style.transform = `translate3d(${x * (1 - l)}px, ${y * (1 - l)}px, ${-1 - 3 * (i + 1) * (1 - l)}px) rotate(${r * (1 - l)}deg)`; });
  };
  adegan(sec, 0, () => sec.offsetTop + innerHeight * 0.42, (v) => { p = v; });
  new IntersectionObserver(([e]) => { tampak = e.isIntersecting; }).observe(sec); gsap.ticker.add((t) => { if (tampak) lukis(t); });
  if (lebar && !sentuh) { // papan condong pelan ke arah kursor
    const o = { duration: 1.4, ease: 'power3' }, rx = gsap.quickTo(g, 'rotationX', o), ry = gsap.quickTo(g, 'rotationY', o);
    addEventListener('pointermove', (e) => { if (!tampak) return; const m = 1 - p * 0.65; rx((0.5 - e.clientY / innerHeight) * 7 * m); ry((e.clientX / innerWidth - 0.5) * 9 * m); }, { passive: true });
  }
  gsap.to('.hero > *', { y: (i) => 110 - i * 22, opacity: 0, ease: 'power1.in', scrollTrigger: { trigger: '.hero', start: 0, end: 'bottom 12%', scrub: GOSOK } });
  return datang;
}

/* ---------- 2. Pil jatuh, menumpuk di atas judul, lalu menemukan barisnya ---------- */

function beban() {
  const d = PIL[lebar ? 'lebar' : 'sempit'], sec = $('.beban'), L = $('.lengket', sec), pg = $('.panggung'), berat = $('.berat'), daftar = $('.daftar'), jawab = $$('.a', daftar), bulat = $$('.c', daftar), el = $$('li', daftar).flatMap((l) => [$('.q', l), $('.t', l), $('.m', l)]);
  // sesudah tersimpan, tiga tugas dikerjakan; sisa tugas proyek dan jumlah selesai ikut berubah
  const kerja = [0, 1, 5].map((i) => $$('li', daftar)[i]), sisa = $('#sisa'), selesai = $('#selesai'); let beres = -1;
  const baca = (r, f) => { const n = (r.length - 1) / 3 - 1, k = Math.min(n, Math.max(0, f - r[0])), i = Math.min(n - 1, Math.floor(k)), t = k - i, o = 1 + i * 3; return [campur(r[o], r[o + 3], t), campur(r[o + 1], r[o + 4], t), campur(r[o + 2], r[o + 5], t) / 100]; };
  const akhir = d.pil.map((r) => baca(r, d.n)), urut = akhir.map((_, i) => i).sort((a, b) => akhir[a][1] + akhir[a][0] * 0.55 - akhir[b][1] - akhir[b][0] * 0.55), giliran = []; urut.forEach((id, n) => { giliran[id] = n / (urut.length - 1); });
  let letak = [];
  const ukur = () => { pg.style.setProperty('--skala', Math.min(innerWidth / pg.offsetWidth, innerHeight / pg.offsetHeight).toFixed(4)); letak = el.map((e) => { let x = e.offsetWidth / 2, y = e.offsetHeight / 2, o = e; while (o && o !== pg) { x += o.offsetLeft; y += o.offsetTop; o = o.offsetParent; } return [x, y]; }); };
  ukur(); ScrollTrigger.addEventListener('refreshInit', ukur);
  const ringan = gsap.from(SplitText.create('.ringan', { type: 'words', mask: 'words', wordsClass: 'brs' }).words, { yPercent: 115, duration: 1, stagger: 0.14, ease: 'power3.out', paused: true });
  adegan(sec, 'top 50%', () => `+=${innerHeight * 3.15}`, (p) => {
    const y = p * 3.15 - 0.5, f = jepit((y + 0.12) / 1.1) * (d.n - 1), s = jepit((y - 1.02) / 1.0), turun = campur(d.turun[Math.floor(f)], d.turun[Math.min(d.n - 1, Math.ceil(f))], f % 1), pergi = halus(jepit(s / 0.26));
    L.style.setProperty('--sudut', `${44 * jepit(-y / 0.22)}px`);
    berat.style.transform = `translateY(${turun + pergi * 260}px)`; berat.style.opacity = 1 - pergi; const muka = lepas(jepit(s / 0.34)), geser = lebar ? -200 * muka : 0; daftar.style.setProperty('--muka', muka.toFixed(4));
    el.forEach((e, i) => {
      const [xp, yp, a] = baca(d.pil[i], f), x0 = xp + geser, y0 = yp - 90 * jepit(1 - (f - d.pil[i][0]) / 4), [x1, y1] = letak[i], jenis = i % 3, q = jenis === 0, k = jepit((s - 0.1 - giliran[i] * 0.58) / 0.3), m = k * k * (3 - 2 * k), n = 1 - m;
      // lengkung ke atas dulu, lalu tersedot turun ke barisnya
      const cx = (x0 + x1) / 2, cy = Math.min(y0, y1) - (lebar ? 150 : 80), x = n * n * x0 + 2 * n * m * cx + m * m * x1, yy = n * n * (y0 + turun) + 2 * n * m * cy + m * m * y1;
      e.style.transform = `translate(${(x - x1).toFixed(1)}px, ${(yy - y1).toFixed(1)}px) rotate(${(a * n).toFixed(3)}rad) scale(${q ? campur(1, 0.84, m) : jenis === 1 ? 1 + Math.sin(k * Math.PI) * 0.12 : campur(1, 0.42, m)})`;
      if (jenis !== 1) { const g = jepit((k - 0.74) / 0.26); e.style.opacity = 1 - g; (q ? jawab : bulat)[(i - jenis) / 3].style.opacity = g; }
    });
    ringan.progress(jepit((s - 0.5) / 0.4));
    const b = Math.floor(jepit((y - 2.06) / 0.42) * 3.01); if (b !== beres) { beres = b; kerja.forEach((l, i) => l.classList.toggle('sudah', i < b)); sisa.textContent = `Sisa ${b ? 2 : 3} tugas`; selesai.textContent = `${9 + b} tugas`; }
  });
}

/* ---------- 3. Kartu bertumpuk ---------- */

function tumpuk() {
  const slot = $$('.slot'), kartu = $$('.kartu'), naik = slot.map(() => 0);
  judulNaik('.tumpuk > h2');
  const lukis = () => kartu.forEach((k, i) => { let d = 0; for (let j = i + 1; j < slot.length; j++) d += naik[j]; k.style.transform = d ? `rotateX(${-Math.min(1, d) * 4}deg) scale(${1 - d * 0.052})` : ''; k.style.setProperty('--redup', Math.min(0.66, d * 0.4).toFixed(3)); });
  // layar terlalu pendek untuk kartunya: tumpukan diurai supaya semua isinya tetap terbaca
  const urai = slot.some((s, i) => innerHeight - parseFloat(getComputedStyle(s).top) - kartu[i].offsetHeight < -24); $('.tumpuk').classList.toggle('urai', urai);
  slot.forEach((s, i) => { if (i && !urai) adegan(s, 'top bottom', () => `top ${94 + i * 16}px`, (p) => { naik[i] = halus(p); lukis(); }); });
  gsap.fromTo('.pekan i', { y: (i) => -240 - (i % 3) * 50, rotation: (i) => [-13, 9, -7, 11][i % 4], opacity: 0 }, { y: 0, rotation: 0, opacity: 1, stagger: { each: 0.16, from: 'random' }, ease: 'bounce.out', duration: 1, scrollTrigger: { trigger: slot[0], start: 'top 62%', end: 'top 2%', scrub: GOSOK } });
  adegan(slot[1], 'top 66%', 'top 18%', (p) => { const n = Math.round(p * 4); if (n !== maju4) { maju4 = n; isiPetak(n + (dicentang ? 1 : 0)); } });
  gsap.from('.kabar', { x: lebar ? 190 : 60, rotation: 5, opacity: 0, duration: 0.85, stagger: 0.32, ease: 'back.out(1.5)', scrollTrigger: { trigger: slot[2], start: 'top 52%', toggleActions: 'play none none reverse' } });
  const r = $$('.rantai i'), n9 = $('#runtun-n');
  adegan(slot[3], 'top 70%', 'top 14%', (p) => { r.forEach((e, i) => { if (e.className) e.style.setProperty('--s', lepas(jepit((p * 1.25 - i * 0.075) / 0.25)).toFixed(3)); }); n9.textContent = Math.round(jepit((p * 1.25 - 0.4) / 0.8) * 9); });
}

/* ---------- 4. Satu hari: bumi berputar, jam berjalan ---------- */

function hari() {
  const HURUF = getComputedStyle(document.body).fontFamily;
  const sec = $('.hari'), L = $('.lengket', sec), cv = $('.bumi'), c = cv.getContext('2d'), jam = $('.jam'), judul = $('h2', sec), surya = $('.surya'), bulan = $('.bulan'), bintang = $('.bintang'), baru = $('.baru'), ketik = $('em', baru);
  const benda = $$('.saat, .pin', sec).map((e) => ({ e, jam: +e.dataset.jam, isi: $('.isi', e) })), tanda = $$('.saat ul li[data-jam]').map((e) => [e, +e.dataset.jam]), DERAJAT = lebar ? 7 : 9.5;
  // posisi scroll ke jam: lambat di depan kartu, cepat di antaranya
  const LAGU = [[0, 6.1], [0.12, 7.02], [0.24, 7.4], [0.46, 12.46], [0.62, 13], [0.87, 20.95], [1, 21.5]];
  const jamDi = (p) => { let i = 0; while (i < LAGU.length - 2 && p > LAGU[i + 1][0]) i++; const [a, x] = LAGU[i], [b, y] = LAGU[i + 1], t = jepit((p - a) / (b - a)); return campur(x, y, y - x > 1 ? halus(t) : t); };
  const rona = (daftar) => { const f = daftar.slice(1).map(([, w], i) => gsap.utils.interpolate(daftar[i][1], w)); return (t) => { let i = 0; while (i < f.length - 1 && t > daftar[i + 1][0]) i++; return f[i](jepit((t - daftar[i][0]) / (daftar[i + 1][0] - daftar[i][0]))); }; };
  const langit = rona([[6, '#a9c6fb'], [7.4, '#b4d0ff'], [12.5, '#93bbff'], [16.5, '#86aef6'], [18.6, '#3f63b4'], [20.2, '#13203c'], [21, '#0d1526']]), tanah = rona([[6, '#ffffff'], [17, '#ffffff'], [18.8, '#b9cdf3'], [20.4, '#1b2945'], [21, '#1b2945']]), tinta = rona([[6, '#0b1220'], [19.3, '#0b1220'], [19.4, '#f3f6fb'], [21, '#f3f6fb']]), huruf = rona([[6, '#0b1220'], [17.8, '#0b1220'], [17.9, '#f3f6fb'], [21, '#f3f6fb']]);
  // cahaya di ufuk: tiga lapisan tetap, yang berubah hanya pudarnya. Warna matahari dan awan ditulis hanya kalau berubah.
  const cahaya = $$('.ufuk', sec).map((e, i) => [e, rona([[[6, 1], [7.4, 1], [10, 0]], [[7.4, 0], [10, 1], [14.5, 1], [16.5, 0]], [[14.5, 0], [17, 0.9], [18, 1], [19.6, 0]]][i])]), lama = new Map(), warna = (e, sifat, nilai) => { const k = lama.get(e) ?? {}; if (k[sifat] === nilai) return; k[sifat] = e.style[sifat] = nilai; lama.set(e, k); };
  const sinar = rona([[6, '#ff9f45'], [7.4, '#ffc23d'], [13, '#ffd34f'], [16.5, '#ffc04a'], [18.4, '#ff7a45']]), awanAtas = rona([[6, '#fff1e0'], [7.4, '#ffffff'], [16, '#ffffff'], [18, '#ffd9c2'], [19.4, '#4a68aa']]), awanBawah = rona([[6, '#ffbf94'], [7.4, '#ffdcb4'], [10, '#d5e4ff'], [15.5, '#d5e4ff'], [18, '#f29a78'], [19.4, '#35518f']]);
  // jalur matahari: di samping kartu, tidak lewat di belakang judul. [jam, [x, y]] dalam bagian layar.
  const matahari = rona(lebar ? [[6, [-0.02, 0.86]], [7, [0.15, 0.5]], [7.4, [0.17, 0.47]], [9.8, [0.5, 0.39]], [12.4, [0.83, 0.24]], [13.1, [0.845, 0.245]], [16.5, [0.87, 0.4]], [17.8, [0.87, 0.72]], [18.6, [0.87, 1.25]]] : [[6, [-0.2, 0.42]], [7, [0.2, 0.285]], [7.4, [0.23, 0.28]], [12.4, [0.77, 0.27]], [13.1, [0.79, 0.27]], [16.5, [0.82, 0.38]], [17.8, [0.82, 0.66]], [18.6, [0.82, 1]]]);
  // di ponsel kartunya selebar layar, jadi bulan naik ke celah antara judul dan kartu, bukan di belakang kartu
  let yBulan = 0; const rembulan = (t) => { const k = halus(jepit((t - 18.8) / 1.6)); return [campur(-0.25, 0.23, k) * W, campur(H * 0.46, yBulan, k)]; };
  // awan: [x saat jam 7, y, kecepatan per jam], semuanya hanyut ke kiri dan muncul lagi dari kanan
  const awan = $$('.awan', sec).map((e, i) => ({ e, a: (lebar ? [[0.03, 0.535, 0.1], [0.79, 0.245, 0.127], [0.13, 0.27, 0.09], [0.88, 0.47, 0.09]] : [[0.02, 0.315, 0.24], [0.68, 0.3, 0.21], [1.1, 0.31, 0.0765]])[i] })), burung = $('.burung', sec), putar = (v, n) => ((v % n) + n) % n;
  let W, H, R, T, B, pas = 1, t = 6.1, jamWarna, atas, bawah; // warna awan dan matahari diganti tiap 5 menit jam di layar
  const ukur = () => {
    const sisa = parseFloat(getComputedStyle(L).paddingBottom); W = L.clientWidth; H = L.clientHeight - sisa; R = lebar ? Math.max(1120, W * 0.76) : 660; T = Math.round(H * (lebar ? 0.71 : 0.74)); B = lebar ? 190 : 104;
    for (const [k, v] of Object.entries({ '--jari': R, '--tanah': T, '--bola': B, '--petak': lebar ? 10 : 6, '--lebar': lebar ? Math.min(520, W * 0.4) : Math.min(330, W - 48) })) L.style.setProperty(k, `${v}px`);
    // layar pendek: kartu dikecilkan supaya tidak menabrak judul
    const bawahJudul = judul.offsetTop + judul.offsetHeight, kartu = Math.max(...benda.map((b) => (b.isi ? b.isi.offsetHeight : 0))); pas = Math.min(1, (T - (lebar ? 30 : 58) - bawahJudul) / kartu);
    if (!lebar) { const besar = Math.max(56, Math.min(B, (T - 14 - kartu * pas - bawahJudul) * 1.45)); bulan.style.setProperty('--bola', `${besar}px`); yBulan = bawahJudul + 4 + besar / 2; }
    const d = Math.min(devicePixelRatio || 1, 2); cv.width = Math.round(W * d); cv.height = Math.round((H + sisa - T + 4) * d); c.setTransform(d, 0, 0, d, 0, 0);
    bintang.style.setProperty('--titik', Array.from({ length: 46 }, (_, i) => `${Math.round(derau(i, 3) * W)}px ${Math.round(derau(i, 7) * T * 0.92)}px 0 ${derau(i, 11) > 0.75 ? 1 : 0}px rgb(219 230 253 / ${(0.35 + derau(i, 5) * 0.6).toFixed(2)})`).join(','));
  };
  const lukis = () => {
    const y0 = R + 4, warnaTinta = tinta(t), luas = Math.asin(Math.min(1, (W / 2 + 30) / R)) * 180 / Math.PI / DERAJAT;
    c.clearRect(0, 0, W, H); c.fillStyle = tanah(t); c.beginPath(); c.arc(W / 2, y0, R, 0, 7); c.fill(); c.strokeStyle = c.fillStyle = warnaTinta; c.textAlign = 'center'; c.font = `500 ${lebar ? 15 : 12}px ${HURUF}`; c.lineWidth = 1.5;
    for (let q = Math.ceil((t - luas) * 4); q <= (t + luas) * 4; q++) { // garis tiap 15 menit, angka tiap jam
      const a = (q / 4 - t) * DERAJAT * Math.PI / 180, s = Math.sin(a), k = Math.cos(a), r1 = R - 12, r2 = R - (q % 4 ? 22 : 34); c.globalAlpha = q % 4 ? 0.35 : 0.85; c.beginPath(); c.moveTo(W / 2 + s * r1, y0 - k * r1); c.lineTo(W / 2 + s * r2, y0 - k * r2); c.stroke();
      if (q % 4 === 0) { c.save(); c.translate(W / 2 + s * (R - 56), y0 - k * (R - 56)); c.rotate(a); c.fillText(String((q / 4 + 24) % 24).padStart(2, '0'), 0, 0); c.restore(); }
    }
    c.globalAlpha = 1; c.fillStyle = '#2563eb'; c.fillRect(W / 2 - 2, 4, 4, 38);
    L.style.backgroundColor = langit(t); judul.style.color = huruf(t); jam.style.color = warnaTinta; const m = Math.floor(t * 60 + 0.01); jam.textContent = `${String(Math.floor(m / 60)).padStart(2, '0')}.${String(m % 60).padStart(2, '0')}`;
    const dasar = T + B * 0.55, orbit = (e, s) => { e.style.transform = `translate(${campur(-0.03, 1, s) * W}px, ${dasar - Math.sin(Math.PI * jepit(s)) * (dasar - H * 0.17)}px)`; }; if (lebar) orbit(bulan, (t - 18.3) / 15); else bulan.style.transform = `translate(${rembulan(t).join('px, ')}px)`; bintang.style.opacity = jepit((t - 18.8) / 1.6);
    const [mx, my] = matahari(t); surya.style.transform = `translate(${mx * W}px, ${my * H}px)`; surya.style.visibility = t < 18.6 ? '' : 'hidden';
    const k5 = Math.round(t * 12) / 12; if (k5 !== jamWarna) { jamWarna = k5; atas = awanAtas(k5); bawah = awanBawah(k5); warna(surya, 'backgroundColor', sinar(k5)); } for (const [e, f] of cahaya) { const v = f(t).toFixed(3); warna(e, 'opacity', v); warna(e, 'visibility', v > 0 ? '' : 'hidden'); }
    const redup = jepit((20 - t) / 1.2); // awan hilang sebelum bintang penuh
    for (const { e, a } of awan) { warna(e, 'visibility', a && redup ? '' : 'hidden'); if (!a || !redup) continue; const l = e.dataset.w * (lebar ? 10 : 6) + 60; warna(e, 'fill', atas); warna(e, 'color', bawah); warna(e, 'opacity', redup.toFixed(3)); e.style.transform = `translate(${putar((a[0] - a[2] * (t - 7)) * W + l, W + l) - l}px, ${a[1] * H}px)`; }
    burung.style.transform = `translate(${campur(lebar ? 0.63 : 0.42, 1.15, (t - 6.4) / 3) * W}px, ${campur(lebar ? 0.43 : 0.26, 0.12, (t - 6.4) / 3) * H}px)`; warna(burung, 'display', t < 9.6 ? '' : 'none');
    for (const b of benda) { const a = (b.jam - t) * DERAJAT, jauh = Math.abs(a); b.e.style.visibility = jauh > 62 ? 'hidden' : ''; b.e.style.transform = `translateX(-50%) rotate(${a.toFixed(3)}deg)`; if (b.isi) b.isi.style.transform = `scale(${(pas * (1 - Math.min(0.16, jauh / 170))).toFixed(4)})`; }
    for (const [e, j] of tanda) e.classList.toggle('sudah', t >= j);
    const n = ketik.textContent.length, k = Math.round(jepit((t - 12.5) / 0.3) * n) / n; ketik.style.clipPath = `inset(-4px ${(1 - k) * 100}% -4px 0)`; baru.style.opacity = jepit((t - 12.46) / 0.04); baru.style.setProperty('--kursor', `${k * 100}%`); baru.classList.toggle('sedang', k > 0 && k < 1);
  };
  ukur(); ScrollTrigger.addEventListener('refreshInit', ukur);
  adegan(sec, 'top 35%', () => `+=${innerHeight * 3.55}`, (p) => { t = jamDi(p); lukis(); });
}

/* ---------- 5. Dua belas petak direbahkan, ikonnya bergerak sendiri ---------- */

const IKON = {
  blok: (t, a) => t.from(a, { scale: 0, transformOrigin: (i) => ['0% 100%', '100% 0%', '100% 100%'][i], duration: 0.8, stagger: 0.1, ease: 'expo.out' }),
  baris: (t, a, g) => t.from(g, { scaleX: 0, transformOrigin: '0% 50%', duration: 0.7, stagger: 0.12, ease: 'expo.out' }).from(a.slice(0, 3), { scale: 0, transformOrigin: '50% 50%', duration: 0.45, stagger: 0.12, ease: 'back.out(2.4)' }, 0.15),
  map: (t, a, g) => t.from(g, { scaleY: 0.35, skewX: -16, transformOrigin: '50% 100%', duration: 1.1, ease: 'elastic.out(1, 0.55)' }),
  kisi: (t, a) => t.from(a, { scale: 0, transformOrigin: '50% 50%', duration: 0.5, stagger: { each: 0.05, from: 'random' }, ease: 'back.out(2)' }),
  tulis: (t, a, g) => t.from(g, { scaleX: 0, transformOrigin: '0% 50%', duration: 0.6, stagger: 0.28, ease: 'power3.inOut' }),
  pantul: (t, a) => t.from(a, { y: -46, duration: 0.95, stagger: 0.14, ease: 'bounce.out' }),
  pita: (t, a) => t.from(a, { y: -34, scaleY: 0.2, transformOrigin: '50% 0%', duration: 0.9, stagger: 0.14, ease: 'elastic.out(1, 0.6)' }),
  lensa: (t, a) => t.from(a, { x: 58, y: 6, rotation: 40, transformOrigin: '26% 26%', duration: 1.2, ease: 'power3.inOut' }),
  batang: (t, a) => t.from(a, { scaleY: 0, transformOrigin: '50% 100%', duration: 0.8, stagger: 0.1, ease: 'expo.out' }),
  lonceng: (t, a, g) => t.fromTo(a[0], { rotation: 26 }, { rotation: 0, transformOrigin: '50% 0%', duration: 1.7, ease: 'elastic.out(1.2, 0.22)' }).from(g, { scale: 0, transformOrigin: '50% 100%', duration: 0.5, ease: 'back.out(2.6)' }, 0.15),
  geser: (t, a, g) => t.from(g, { x: (i) => [-52, 52][i], duration: 1.1, stagger: 0.12, ease: 'power3.inOut' }),
  orang: (t, a, g) => t.from(a[0], { scaleY: 0, transformOrigin: '50% 100%', duration: 0.7, ease: 'expo.out' }).from(g, { y: -30, duration: 0.8, ease: 'bounce.out' }, 0.1),
};
function fitur() {
  judulNaik('.fitur h2'); const ul = $('.fitur > ul'), li = $$('li', ul), kol = lebar ? 4 : 2, atas = li.map((e) => e.offsetTop - li[0].offsetTop);
  li.forEach((e, i) => {
    const k = i % kol - (kol - 1) / 2, ikon = IKON[e.dataset.ikon](gsap.timeline({ paused: true }), $$('svg > *', e), $$('.g', e)); ikon.progress(1).progress(0); let sudah = false;
    gsap.fromTo(e, { rotationX: -64, rotationZ: k * 5.5, x: k * -34, y: 190, scale: 0.7, opacity: 0 }, { rotationX: 0, rotationZ: 0, x: 0, y: 0, scale: 1, opacity: 1, ease: 'power2.out',
      scrollTrigger: { trigger: ul, start: () => `top+=${atas[i] + (i % kol) * 46} 100%`, end: () => `top+=${atas[i] + (i % kol) * 46} 52%`, scrub: GOSOK, onUpdate: (s) => { if (s.progress > 0.72 && !sudah) { sudah = true; ikon.timeScale(1).play(); } else if (s.progress < 0.3 && sudah) { sudah = false; ikon.pause(0); } } } });
    e.addEventListener('pointerenter', (v) => { if (v.pointerType === 'mouse' && sudah && !ikon.isActive()) ikon.restart(); });
  });
}

/* ---------- 6. Penutup: kertas terisi kotak biru sampai menjadi logo ---------- */

function tutup() {
  const sec = $('.tutup'), b = bidangTutup(), baris = $$('.ajak .baris > span'), lain = [$('.ajak p'), $('.ajak .btn'), $('footer', sec)]; let y = -1, tampak = false, jejak = false, kilau = 0;
  b.ukur(); ScrollTrigger.addEventListener('refreshInit', b.ukur);
  const teks = gsap.timeline({ paused: true }).from(baris, { yPercent: 118, duration: 1, stagger: 0.16, ease: 'power3.out' }).from(lain, { opacity: 0, y: 26, duration: 0.7, stagger: 0.12, ease: 'power2.out' }, 0.6);
  const lukis = () => {
    const F = y < 0 ? campur(0.42, 0.98, y + 1) : campur(0.98, 1.6, jepit(y / 0.42)), l = jepit((y - 0.22) / 0.6);
    b.c.clearRect(0, 0, b.W, b.H); if (F >= 1.49) b.penuh(); else b.biru((q) => halus(jepit((F - (1 - q.y / b.H) * 0.95 - q.n * 0.34) / 0.2)));
    if (jejak) { jejak = false; for (const q of b.sel) if (q.e > 0.02) { b.c.fillStyle = `rgba(147,190,255,${(q.e * 0.42).toFixed(3)})`; b.c.fillRect(q.x - b.s / 2 + 1, q.y - b.s / 2 + 1, b.s - 2, b.s - 2); q.e *= 0.945; jejak = true; } else q.e = 0; }
    if (l > 0) b.putih((q) => { const m = lepas(jepit((l * 1.4 - q.u) / 0.4)), g = Math.max(0, 1 - Math.abs(kilau - q.u) * 9); return [m * (1 - g * 0.34), (1 - m) * (q.n - 0.5) * 520, (1 - m) * (240 + q.n * 260)]; });
  };
  adegan(sec, 'top bottom', 'bottom bottom', (p) => { y = p * 2.7 - 1; teks.progress(jepit((y - 0.62) / 0.6)); lukis(); });
  new IntersectionObserver(([e]) => { tampak = e.isIntersecting; }).observe(sec);
  // sesudah logo jadi: kilau berjalan di sepanjang goresan, dan kursor meninggalkan jejak kotak
  gsap.ticker.add((t) => { if (!tampak || y < 0.8) return; kilau = (t * 0.42) % 2.2 - 0.2; if (jejak || kilau < 1.15) lukis(); });
  if (!sentuh) sec.addEventListener('pointermove', (e) => { if (y < 0.4) return; const k = b.c.canvas.getBoundingClientRect(), mx = e.clientX - k.left, my = e.clientY - k.top, r = b.s * 3.1; for (const q of b.sel) { const d = Math.hypot(q.x - mx, q.y - my); if (d < r) q.e = Math.max(q.e, 1 - d / r); } jejak = true; }, { passive: true });
}

/* ---------- 0. Pembuka: kotak menyusun logo, lalu biru pecah menjadi kertas. 1,5 detik. ---------- */

function pembuka(datang) {
  const cv = document.createElement('canvas'); cv.className = 'pembuka'; cv.setAttribute('aria-hidden', 'true'); document.body.append(cv);
  const b = bidang(cv, (w) => (w < 900 ? 16 : 24), (w, h) => [w / 2, h / 2, Math.min(w * 0.33, h * 0.27)]), s = { a: 0, r: 0 }; b.ukur();
  const lukis = () => {
    b.c.clearRect(0, 0, b.W, b.H); if (s.r === 0) b.penuh(); else b.biru((q) => 1 - halus(jepit((s.r * 1.62 - q.d * 1.0 - q.n * 0.3) / 0.32)));
    b.putih((q) => { const m = lepas(jepit((s.a * 1.5 - q.u) / 0.5)), k = s.r ** 1.6, a = q.n * 44; return [m * (1 - jepit(s.r * 1.5 - q.n * 0.5)), (1 - m) * Math.cos(a) * 420 + (q.x - b.ox) * k * 2.6, (1 - m) * Math.sin(a) * 420 + (q.y - b.oy) * k * 2.6]; });
  };
  akar.classList.remove('mulai'); s.a = s.r = 0.5; lukis(); datang.v = 1;
  const tl = gsap.timeline({ paused: true, onUpdate: lukis, onComplete: () => { cv.remove(); gsap.ticker.lagSmoothing(0); } });
  tl.to(s, { a: 1, duration: 0.66, ease: 'none' }).to(s, { r: 1, duration: 0.54, ease: 'none' }, 0.72).from('.hero .baris > span', { yPercent: 115, duration: 0.48, stagger: 0.07, ease: 'expo.out', clearProps: 'transform' }, 0.74).from('.hero > p, .hero > .btn', { opacity: 0, duration: 0.34, stagger: 0.06 }, 0.88).to(datang, { v: 0, duration: 0.54, ease: 'expo.out' }, 0.74).call(() => akar.classList.remove('buka'), null, 1.28);
  // Satu bingkai tengah jalan digambar di balik tirai supaya kartu grafis siap; animasi mulai sesudah 3 bingkai tenang, paling lama 0,6 detik.
  const awal = performance.now(); let lalu = awal, tenang = 0; gsap.ticker.lagSmoothing(100, 17); tl.timeScale(1.2); // persiapan + animasi sekitar 1,5 detik
  requestAnimationFrame(function tunggu(t) { tenang = t - lalu < 34 ? tenang + 1 : 0; lalu = t; if (tenang < 3 && t - awal < 600) return requestAnimationFrame(tunggu); s.a = s.r = 0; lukis(); akar.classList.add('mulai'); tl.play();
    try { sessionStorage.setItem('corely-pembuka', '1'); } catch { console.info('Penyimpanan diblokir: pembuka akan tampil lagi.'); }
  });
  for (const e of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(e, () => tl.timeScale(3.5), { once: true, passive: true });
}

/* ---------- Jalankan ---------- */

// Pembuka sekaligus menutupi waktu muat: gambar ditunggu juga, paling lama 1,5 detik.
const buka = akar.classList.contains('buka'), termuat = new Promise((r) => { if (!buka || document.readyState === 'complete') r(); else addEventListener('load', r, { once: true }); });
return Promise.race([Promise.all([document.fonts.ready, termuat]), new Promise((r) => setTimeout(r, buka ? 1500 : 900))]).then(() => {
  kataBerganti(); const datang = papan(); tertutup('.papan', '.beban'); beban(); tertutup('.beban', '.tumpuk'); tumpuk(); hari(); tertutup('.hari', '.fitur'); fitur(); tutup();
  // jaringan sangat lambat: tirainya sudah hilang sendiri dan halamannya sudah dibaca, jadi jangan ditutup lagi
  const telat = !document.hidden && getComputedStyle(document.body, '::before').visibility === 'hidden';
  ScrollTrigger.refresh(); akar.classList.add('siap');
  if (buka && !telat) { if (document.hidden) document.addEventListener('visibilitychange', () => pembuka(datang), { once: true }); else pembuka(datang); }
  else { akar.classList.remove('buka'); gsap.from('.papan .lengket', { opacity: 0, duration: 0.6, ease: 'power1.out', clearProps: 'opacity', lazy: false }); gsap.fromTo(datang, { v: 1 }, { v: 0, duration: 1, ease: 'expo.out' }); }
  // tinggi jawaban berubah saat dibuka, jadi posisi adegan penutup dihitung ulang
  for (const d of $$('details')) d.addEventListener('toggle', () => gsap.delayedCall(0.5, () => ScrollTrigger.refresh()));
});
}
