// @ts-nocheck
// Layar pembuka landing. Digambar di Web Worker, jadi tetap mulus walau halaman di belakangnya sedang berat dimuat.
// layout.tsx menuliskan ketiga fungsi ini ke <head> lewat toString(), supaya jalan sebelum skrip lain diunduh.
// Karena itu tiap fungsi HARUS berdiri sendiri: jangan memakai impor atau variabel di luar tubuhnya.

/** Bidang kotak: latar biru kotak-kotak dan logo putih dari kotak kecil. Dipakai pembuka dan bagian penutup. */
export function bidang(cv, ukuran, pusat) {
  const jepit = (v) => Math.min(1, Math.max(0, v)), derau = (i, j) => { const v = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453; return v - Math.floor(v); };
  // Logo versi putih (C tiga lembar + centang) sebagai kotak: mengembalikan urutan goresan 0..1 untuk sebuah titik, atau -1 kalau di luar logo.
  // Satuannya sama dengan MARK di components/logo.tsx dengan titik nol di pusat huruf C. k = lebar satu kotak, supaya celah logo tidak hilang di kotak besar.
  const goresan = (x, y, k) => {
    const T = 14.5, miring = (x + y - 16) * Math.SQRT1_2, turun = (x - y) * Math.SQRT1_2; // jarak ke garis panjang centang, dan posisi di sepanjang garis itu
    if (Math.abs(miring) < T && turun > -15.6 - T && turun < 108.9) return 0.73 + 0.27 * jepit((turun + 15.6) / 124.5);
    if (Math.abs(turun + 15.6) < T && miring > -42.4 && miring < T) return 0.62 + 0.11 * jepit((miring + 42.4) / 42.4);
    const a = (Math.atan2(y, x) * 180 / Math.PI + 360) % 360, celah = Math.min(Math.abs(x - y), Math.abs(x + y)) * Math.SQRT1_2;
    if (Math.abs(Math.hypot(x, y) - 64) > T || a < 45 || a > 335 || (a > 225 && miring > -T - Math.max(10, k * 0.9)) || (x < 0 && celah < Math.max(3.5, k * 0.36))) return -1;
    return (a - 45) / 277 * 0.62;
  };
  const c = cv.getContext('2d'), b = { W: 0, H: 0, s: 0, sel: [], logo: [], c }; let salin = null;
  b.ukur = (W = cv.clientWidth, H = cv.clientHeight, d = Math.min(devicePixelRatio || 1, 2)) => {
    b.W = W; b.H = H; cv.width = Math.round(W * d); cv.height = Math.round(H * d); c.setTransform(d, 0, 0, d, 0, 0);
    const s = b.s = ukuran(W), [px, py, r] = pusat(W, H), v = r / 85, x0 = (W / 2) % s - s, ox = x0 + Math.round((px - 6 * v - x0) / s) * s, oy = Math.round(py / s) * s; salin = null; b.sel = []; b.logo = []; b.ox = ox; b.oy = oy;
    for (let j = 0; j * s < H; j++) for (let i = 0; x0 + i * s < W; i++) { const x = x0 + i * s + s / 2, y = j * s + s / 2; b.sel.push({ x, y, n: derau(i, j), e: 0, d: Math.hypot(x - W / 2, y - H / 2) / Math.hypot(W / 2, H / 2) }); }
    // kotak logo setengah ukuran kotak latar, supaya celah antarlembarnya terbaca
    const k = b.k = s / 2, m = Math.ceil(104 * v / k);
    for (let j = -m; j < m; j++) for (let i = -m; i < m; i++) { const x = (i + 0.5) * k, y = (j + 0.5) * k, u = goresan(x / v, y / v, k / v); if (u >= 0) b.logo.push({ x: ox + x, y: oy + y, u, n: derau(i + 99, j + 99) }); }
  };
  const warnai = (c, isi) => { for (const q of b.sel) { const f = isi(q); if (f <= 0) continue; const z = b.s * f + (f > 0.97 ? 0.7 : 0); c.fillStyle = q.n > 0.82 ? '#1f5ae0' : q.n < 0.1 ? '#2d6bf0' : '#2563eb'; c.fillRect(q.x - z / 2, q.y - z / 2, z, z); } };
  // latar yang sudah penuh digambar sekali ke kanvas cadangan, lalu disalin tiap bingkai: jauh lebih ringan daripada ribuan kotak
  b.penuh = () => { if (!salin) { salin = typeof document === 'undefined' ? new OffscreenCanvas(cv.width, cv.height) : Object.assign(document.createElement('canvas'), { width: cv.width, height: cv.height }); const a = salin.getContext('2d'); a.setTransform(c.getTransform()); warnai(a, () => 1); } c.drawImage(salin, 0, 0, b.W, b.H); };
  b.biru = (isi) => warnai(c, isi);
  b.putih = (letak) => { c.fillStyle = '#ffffff'; for (const q of b.logo) { const [z, dx, dy] = letak(q); if (z <= 0.01) continue; const k = (b.k - 2) * z; c.fillRect(q.x + dx - k / 2, q.y + dy - k / 2, k, k); } };
  return b;
}

/** Animasinya: kotak menyusun logo, logo berkilau selama halaman belum siap, lalu birunya pecah menjadi kertas. Berjalan di worker, atau di halaman kalau browsernya tidak mendukung. */
export function gambarPembuka(bidang, cv, W, H, d, kirim) {
  const SUSUN = 0.85, PECAH = 0.75; // detik
  const jepit = (v) => Math.min(1, Math.max(0, v)), halus = (t) => t * t * (3 - 2 * t), lepas = (t) => 1 - (1 - t) ** 3;
  const nanti = typeof requestAnimationFrame === 'function' ? (f) => requestAnimationFrame(f) : (f) => setTimeout(() => f(performance.now()), 16);
  const b = bidang(cv, (w) => (w < 900 ? 16 : 24), (w, h) => [w / 2, h / 2, Math.min(w * 0.33, h * 0.27)]); b.ukur(W, H, d); b.penuh(); b.c.fillStyle = '#2563eb'; b.c.fillRect(0, 0, W, H); // kanvas cadangan disiapkan di awal, bukan di tengah animasi
  let lalu = 0, t = 0, r = -1, laju = 1, siap = false, tampil = false;
  const lukis = () => {
    const c = b.c; c.clearRect(0, 0, W, H);
    if (r < 0) { c.fillStyle = '#2563eb'; c.fillRect(0, 0, W, H); c.globalAlpha = jepit(t / 0.4); b.penuh(); c.globalAlpha = 1; } // kotak-kotaknya timbul dari biru polos
    else { const p = (r + halus(r)) / 2; b.biru((q) => 1 - halus(jepit((p * 1.7 - q.d - q.n * 0.26) / 0.44))); }
    const a = jepit(t / SUSUN), k = Math.max(0, r) ** 1.8, kilau = ((t - SUSUN) * 0.8) % 1.7 - 0.2;
    b.putih((q) => {
      const m = lepas(jepit((a * 1.6 - q.u) / 0.6)), s = q.n * 44, g = r < 0 && t > SUSUN ? Math.max(0, 1 - Math.abs(kilau - q.u) * 8) * 0.3 : 0;
      return [m * (1 - g) * (1 - halus(jepit(r * 1.5 - q.n * 0.4))), (1 - m) * Math.cos(s) * 260 + (q.x - b.ox) * k * 2.2, (1 - m) * Math.sin(s) * 260 + (q.y - b.oy) * k * 2.2];
    });
  };
  const bingkai = (kini) => {
    const dt = Math.min(kini - lalu, 34) / 1000 * laju; lalu = kini; t += dt; // bingkai yang telat tidak membuat gerakannya melompat
    if (r >= 0) r = Math.min(1, r + dt / PECAH); else if (siap && t >= SUSUN + 0.1) { r = 0; kirim('pecah'); }
    if (!tampil && t > 0.1) { tampil = true; kirim('tampil'); } // kanvasnya sudah terisi, latar biru dari CSS boleh dilepas
    lukis(); if (r < 1) nanti(bingkai); else kirim('selesai');
  };
  return (pesan) => { if (pesan === 'mulai') nanti((kini) => { lalu = kini; bingkai(kini); }); else if (pesan === 'buka') siap = true; else if (pesan === 'cepat') laju = 2.5; };
}

/** Dipanggil di <head> sebelum halaman tergambar. scenes.ts memberi tahu kapan halamannya siap lewat window.__pembuka. */
export function pasangPembuka(bidang, gambarPembuka) {
  const akar = document.documentElement, cv = document.createElement('canvas'), W = innerWidth, H = innerHeight, d = Math.min(devicePixelRatio || 1, 2);
  let kerja = null, kirim = null, saatPecah = () => {};
  const buka = () => { akar.classList.add('mulai'); saatPecah(); saatPecah = () => {}; };
  const beres = (langsung) => { if (p.usai) return; p.usai = true; kerja?.terminate(); cv.remove(); if (langsung === true) akar.classList.remove('buka'); else setTimeout(() => akar.classList.remove('buka'), 900); buka(); }; // 900 ms: judul selesai naik
  const terima = (pesan) => { if (pesan === 'tampil') cv.style.background = 'none'; else if (pesan === 'pecah') buka(); else beres(); };
  const p = window.__pembuka = { cv, usai: false, beres, buka: (f) => { if (p.usai) return f(); saatPecah = f; kirim('buka'); } };
  cv.className = 'pembuka'; cv.setAttribute('aria-hidden', 'true'); akar.append(cv);
  try {
    const url = URL.createObjectURL(new Blob([`let k; const bidang = ${bidang}; const gambar = ${gambarPembuka}; onmessage = ({ data }) => { if (data.cv) k = gambar(bidang, data.cv, data.W, data.H, data.d, (m) => postMessage(m)); else k(data); };`], { type: 'text/javascript' }));
    kerja = new Worker(url); kerja.onmessage = (e) => terima(e.data); kerja.onerror = beres;
    const luar = cv.transferControlToOffscreen(); kerja.postMessage({ cv: luar, W, H, d }, [luar]); kirim = (m) => kerja.postMessage(m);
  } catch { kerja?.terminate(); kerja = null; kirim = gambarPembuka(bidang, cv, W, H, d, terima); }
  requestAnimationFrame(() => kirim('mulai')); // tepat saat halaman pertama kali tergambar
  for (const e of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(e, () => p.usai || kirim('cepat'), { once: true, passive: true });
}
