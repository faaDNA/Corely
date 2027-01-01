---
name: Corely
description: Papan. Lembar putih dan blok warna di atas kertas kotak, setiap warna punya satu arti.
colors:
  accent: "#2563eb"
  accent-hover: "#1d4ed8"
  schedule-blue: "#2563eb"
  due-amber: "#f59e0b"
  project-purple: "#a855f7"
  done-green: "#10b981"
  late-red: "#b91c1c"
  ground: "#edf1f7"
  grid: "#d9e1ec"
  paper: "#fcfdfe"
  paper-2: "#f1f5fb"
  paper-3: "#e3eaf4"
  ink: "#0f172a"
  ink-2: "#334155"
  muted: "#5b6b82"
  rule: "#dfe5ed"
  tint-amber: "#ffe3ad"
  tint-blue: "#cfe0ff"
  tint-purple: "#e6d1fd"
  tint-green: "#b5ecd6"
  tint-red: "#ffdcd8"
  tint-pale: "#d3e2fb"
typography:
  display:
    fontFamily: "Onest, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(2.25rem, 5vw, 4.25rem)"
    fontWeight: 500
    lineHeight: 1.04
    letterSpacing: "-0.04em"
  headline:
    fontFamily: "Onest, ui-sans-serif, system-ui, sans-serif"
    fontSize: "2rem"
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: "-0.035em"
  title:
    fontFamily: "Onest, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "-0.015em"
  body:
    fontFamily: "Onest, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Onest, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 400
    lineHeight: 1.5
rounded:
  sheet: "20px"
  tile: "12px"
  mark: "3px"
  pill: "99px"
---

# Design System: Corely (Papan)

## Overview

Corely terlihat seperti papan kerja: kertas kotak sebagai dasar, lembar putih untuk isi, dan blok warna untuk hal yang punya jenis. Warna bukan hiasan. Orang yang sudah memakai Corely sehari harus bisa menebak isi sebuah blok dari warnanya.

Ada dua permukaan yang sengaja dipisah:

| Permukaan | Berkas gaya | Tema | Gerak |
|---|---|---|---|
| Aplikasi, masuk/daftar, 404, privasi/syarat | `apps/web/app/(app)/papan.css` | terang dan gelap | hampir tidak ada |
| Halaman depan | `apps/web/app/(landing)/landing.css` | terang saja | adegan scroll |

Keduanya punya root layout sendiri. Pindah di antaranya memuat ulang halaman, jadi gaya dan mesin scroll tidak pernah bercampur.

## Colors

Semua warna lewat variabel di `:root` dan `.dark` di awal `papan.css`. Tema gelap punya nilai sendiri, bukan hasil dibalik.

### Arti warna

| Warna | Arti | Titik | Blok |
|---|---|---|---|
| Amber | Tenggat | `--due` | `.kuning` |
| Biru | Jadwal, dan semua aksi utama | `--schedule`, `--accent` | `.biru` |
| Ungu | Proyek dan batas proyek | `--project` | `.ungu` |
| Hijau | Selesai, kebiasaan yang sudah ditandai | `--done` | `.hijau` |
| Merah | Terlambat, gagal, hapus | `--late-text` | `.merah` |
| Biru pucat | Catatan, bookmark, netral | | `.pucat` |

### Aturan

- Satu warna satu arti. Jangan pakai ungu untuk sesuatu yang bukan proyek hanya karena bagus.
- Warna selalu ditemani kata. "Terlambat 2 hari", bukan angka merah saja.
- Teks di atas blok memakai `--on-tint`, bukan abu-abu biasa, supaya tetap terbaca.
- Tanpa gradien ungu di mana pun.

## Typography

Satu keluarga huruf, Onest, dimuat dari `apps/web/app/fonts`. Judul halaman 2rem tebal 500, judul lembar 1.0625rem tebal 600, isi 0.9375rem, keterangan 0.8125rem.

- Hierarki dari ukuran dan tebal, bukan huruf besar semua.
- Label ditulis seperti kalimat biasa. Tidak ada tulisan kecil berhuruf besar renggang di atas judul.
- Angka penting boleh besar: "4 dari 7 selesai", "9 hari lagi".

## Layout

- Menu samping 232px, isi maksimal 1200px, tepi 40px.
- Halaman dengan panel samping memakai `.split`: isi lentur dan panel 304px.
- Di bawah 64rem menu samping menjadi bilah atas, panel turun ke bawah isi.
- Daftar harus tetap enak dengan puluhan isi: kebiasaan lebih dari 4 memakai susunan rapat, dan kartu proyek semuanya sama besar.
- Bookmark: satu kategori satu kolom, dibagi supaya kolomnya sama tinggi. Yang isinya paling banyak boleh melebar. Saat disaring satu kategori, raknya memakai lebar penuh (`lib/shelves.ts`).
- Ponsel: saringan ada di baris atas sebagai dropdown, bukan blok panjang yang harus digulir.
- Tidak ada geser ke samping di 390px.

## Elevation & Depth

Datar. Kedalaman datang dari lembar putih di atas kertas kotak. Bayangan hanya untuk yang benar-benar mengambang: dialog, menu, dan pesan.

## Shapes

Lembar dan blok 20px, isian dan kotak dalam blok 12px, tombol dan pilihan bulat penuh, penanda jenis 3px. Sudut mengecil makin ke dalam.

## Components

- **Kotak tambah** (`components/quick-add.tsx`): selebar tempatnya, berubah jadi isian saat diklik. Tugas, proyek, bookmark, dan kebiasaan hanya butuh satu isian. Sisanya diatur belakangan. Tidak ada formulir di jendela.
- **Rincian** (`components/detail-panel.tsx`): panel di kanan, di ponsel lembar dari bawah. Tersimpan sendiri setengah detik setelah berhenti mengetik. Hanya satu yang terbuka.
- **Jendela kecil** (`components/popover.tsx`): pilihan, kategori, dan tanggal. Menempel ke tombolnya, di ponsel naik dari bawah. Menutup saat klik di luar.
- **Pemilih tanggal** (`components/date-picker.tsx`): tenggat atau jadwal, jam, pilihan cepat, dan kalender. Tetap terbuka selama memilih, baru tersimpan saat ditutup.
- **Tag** (`components/tag-field.tsx`): kepingan dengan tombol hapus. Sarannya dari tag yang pernah dipakai akun itu sendiri.
- **Tombol** (`.btn`): satu tombol biru per halaman, sisanya bergaris. Tinggi 36px di desktop, minimal 40px di layar sentuh.
- **Pilihan** (`.pilih`): untuk 2 sampai 5 pilihan yang saling menggantikan. Yang aktif hitam di tema terang, putih di tema gelap.
- **Dropdown** (`components/select.tsx`): menu sendiri dengan penanda warna dan jumlah isinya, bukan `<select>` bawaan.
- **Dialog** (`components/dialog.tsx`): hanya untuk keputusan, seperti hapus yang tidak bisa dibatalkan atau tulisan yang belum disimpan.
- **Pesan** (`components/toast.tsx`): kanan bawah. Hapus selalu menawarkan "Urungkan" bila bisa dikembalikan. Gagal menawarkan "Coba lagi".
- **Baris tugas** (`components/tasks/task-line.tsx`): tanggal di kiri, judul, keterangan, lalu prioritas dan waktu di kanan. Keduanya tombol bertulisan yang selalu tampak dan diganti di tempat. Judulnya membuka rincian.
- **Prioritas**: satu, dua, atau tiga garis dengan warna dan tebal yang sama. Jangan dibedakan dengan transparansi.
- **Tugas baru** selalu mulai dari prioritas sedang dan "Tanpa tanggal". Di proyek yang punya tenggat, tanggalnya ikut tenggat proyek. Dari kalender, terjadwal di tanggal yang dibuka.
- **Catatan** ditulis langsung di lembarnya: judul, tag, lalu isi, disimpan sekali. Kategori tidak ada, cukup tag.
- **Kosong**: jelaskan gunanya dalam satu kalimat. Kotak tambahnya sudah ada di atasnya, jadi tidak perlu tombol kedua.
- **Memuat**: kerangka yang bentuknya sama dengan halaman (`components/skeletons.tsx`), bukan lingkaran berputar.
- **Logo** (`components/logo.tsx`): SVG yang warnanya mengikuti tema. Tinggi 24px di menu.

## Motion

- Aplikasi: perubahan warna 120ms, pesan yang naik 220ms, rincian yang masuk 200ms, dan kilatan sekali pada baris yang baru. Tugas yang dicentang diam 1,6 detik sebelum pindah. Tidak ada animasi masuk halaman.
- Halaman depan: GSAP dan Lenis. Bobot scroll 1.2 di desktop, scroll asli di ponsel. Layar pembuka sekali per tab, sekitar 1,5 detik, sekaligus menutupi waktu muat. Digambar di Web Worker (`components/landing/pembuka.ts`) supaya tetap mulus saat halamannya berat. Muat ulang selalu mulai dari atas dan isinya muncul pelan.
- Masuk, daftar, dan 404: gambar piksel di kanvas yang bergerak pelan.
- Semua berhenti bila perangkat meminta gerak dikurangi, dan isi tetap terbaca tanpa JavaScript.

## Do's and Don'ts

### Do

- Tulis "kamu", kalimat pendek, kata sehari-hari.
- Cek setiap layar di 1440px dan 390px, terang dan gelap, akun kosong dan akun penuh.
- Jaga kontras WCAG AA dan fokus keyboard yang terlihat.

### Don't

- Kartu di dalam kartu di dalam kartu. Paling dalam: satu lembar di dalam blok.
- Tanda pisah panjang, titik tengah sebagai pemisah, atau emoji sebagai ikon.
- Angka, testimoni, atau klaim yang tidak nyata di halaman depan.
- Tombol "Masuk" di halaman depan. Cukup satu "Mulai".
