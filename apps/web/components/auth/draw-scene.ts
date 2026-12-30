/**
 * Latar halaman masuk, daftar, dan 404: kotak biru, ditemani kalender dan jam weker dari piksel.
 * Jamnya menunjukkan waktu sekarang. Kotak kalender menyala hijau untuk tiap kolom form yang sudah benar.
 * Asal rancangannya: references/landing-2026-12/app-b/pintu.js.
 */
type Cell = [color: string, half: number];
type Shape = (x: number, y: number) => Cell | null;
type Voxel = [x: number, y: number, z: number, color: number];
type Thing = { shape: Shape; col: number; row: number; phase: number; voxels: Voxel[] };

const LIGHT = { ground: '#2563eb', tileA: '#2d6bf0', tileB: '#1f5ae0', trail: '147,190,255', paper: '#fcfdfe', cell: '#a9c8ff', ink: '#0f172a', metal: '#0f172a' };
const DARK = { ground: '#0c1430', tileA: '#0f1a3e', tileB: '#0a1129', trail: '96,146,255', paper: '#d5def0', cell: '#93a9d3', ink: '#0c1430', metal: '#7f92ba' };
const PURPLE = '#c084fc';
const YELLOW = '#fbbf24';
const ORANGE = '#f59e0b';
const GREEN = '#10b981';

/** Sisi kanvas kecil (piksel) tempat satu benda digambar sebelum diperbesar. */
const N = 64;

const noise = (i: number, j: number) => {
  const n = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
  return n - Math.floor(n);
};
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

export function drawScene(
  canvas: HTMLCanvasElement,
  { dark, card, place, lit }: { dark: boolean; card: HTMLElement | null; place: HTMLElement | null; lit: () => number },
): () => void {
  const c = canvas.getContext('2d');
  const small = document.createElement('canvas');
  small.width = small.height = N;
  const sc = small.getContext('2d');
  const large = document.createElement('canvas');
  const lc = large.getContext('2d');
  const lines = document.createElement('canvas');
  if (!c || !sc || !lc) return () => {};

  const P = dark ? DARK : LIGHT;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const touch = matchMedia('(pointer: coarse)').matches;
  const ink = rgb(P.ink);
  const pack = (hex: string, shade: number) => {
    const [r, g, b] = rgb(hex).map((v, i) => Math.round(v + (ink[i] - v) * shade));
    return ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
  };

  // Gambar depan tiap benda: (x, y) menjadi [warna, setengah tebal], atau null kalau kosong. x dihitung dari tengah.
  const calendar: Shape = (x, y) => {
    if (y < 8 && Math.abs(Math.abs(x + 0.5) - 10) < 1.6) return [P.metal, 2];
    if (y < 4 || y > 43 || x < -20 || x > 19) return null;
    if (Math.min(x + 20, 19 - x) + Math.min(y - 4, 43 - y) < 3) return null;
    if (y < 14) return [PURPLE, 4];
    const i = Math.floor((x + 17) / 7);
    const j = Math.floor((y - 18) / 8);
    const u = x + 17 - i * 7;
    const v = y - 18 - j * 8;
    if (x < -17 || i > 4 || u > 5 || y < 18 || j > 2 || v > 5) return [P.paper, 4];
    if (j === 1 && i < lit()) return [[[0, 3], [1, 4], [2, 3], [3, 2], [4, 1]].some(([a, b]) => a === u && b === v) ? '#ffffff' : GREEN, 4];
    return [j === 0 && i === 3 ? YELLOW : j === 2 && i === 1 ? PURPLE : P.cell, 4];
  };
  const hand = (x: number, y: number, angle: number, length: number, width: number) => {
    const s = Math.sin(angle);
    const k = -Math.cos(angle);
    const along = x * s + y * k;
    return along > -2 && along < length && Math.abs(x * k - y * s) < width;
  };
  const clock: Shape = (x, y) => {
    const a = x + 0.5;
    const b = y - 25.5;
    const r = Math.hypot(a, b);
    const now = new Date();
    const minute = now.getMinutes() / 60;
    if (r < 18.6) {
      if (r > 14.6) return [YELLOW, 6];
      if (r > 11.6 && Math.min(Math.abs(a), Math.abs(b)) < 1.1) return [P.cell, 6];
      const onHand = hand(a, b, (((now.getHours() % 12) + minute) / 12) * 2 * Math.PI, 7.4, 1.5) || hand(a, b, minute * 2 * Math.PI, 11, 1);
      return [onHand ? P.ink : P.paper, 6];
    }
    const e = Math.abs(a);
    if (Math.hypot(e - 12, b + 17) < 6.6 && (e - 12) * 0.55 - (b + 17) * 0.83 > -1.4) return [ORANGE, 4];
    if ((e < 1.6 && b < -18 && b > -23) || (e < 4 && b <= -23 && b > -26)) return [P.metal, 2];
    if (Math.abs(e - 13 - (b - 17) * 0.55) < 2 && b > 12 && b < 22) return [P.metal, 3];
    return null;
  };
  // Angka 4 di halaman 404. Nolnya jam weker.
  const four: Shape = (x, y) =>
    (y > 3 && y < 46 && x > 4 && x < 14) || (y > 25 && y < 35 && x > -18 && x < 20) || (y > 3 && y < 35 && x > -18 && x < -8) ? [P.paper, 5] : null;

  // Hanya sisi depan dan tepi yang disimpan: bendanya cuma mengayun, sisi belakangnya tak pernah terlihat.
  const solid = (shape: Shape): Voxel[] => {
    const cells = new Map<string, [number, number, string, number]>();
    for (let y = 0; y < 50; y++)
      for (let x = -24; x < 24; x++) {
        const q = shape(x, y);
        if (q) cells.set(`${x},${y}`, [x, y, ...q]);
      }
    const voxels: Voxel[] = [];
    for (const [x, y, color, half] of cells.values()) {
      voxels.push([x + 0.5, y - 24, half, pack(color, 0)]);
      const lowest = Math.min(...[[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => cells.get(`${x + a},${y + b}`)?.[3] ?? -99));
      if (lowest < half) {
        const side = pack(color, 0.34);
        for (let z = half - 1; z >= Math.max(-half, lowest); z--) voxels.push([x + 0.5, y - 24, z, side]);
      }
    }
    return voxels;
  };

  const image = sc.createImageData(N, N);
  const pixels = new Uint32Array(image.data.buffer);
  const depth = new Float32Array(N * N);
  const random = Float32Array.from({ length: N * N }, (_, k) => noise((k % N) + 8, ((k / N) | 0) + 8));

  let width = 0;
  let height = 0;
  let px = 8;
  let tile = 24;
  let left = 0;
  let tiles: { x: number; y: number; glow: number }[] = [];
  let ground = document.createElement('canvas');
  let things: Thing[] = [];
  let mx = 0;
  let my = 0;
  let glowing = false;
  let started = 0;
  let last = 0;
  let stamp = '';
  let frame = 0;

  const measure = () => {
    const d = Math.min(devicePixelRatio || 1, 2);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = Math.round(width * d);
    canvas.height = Math.round(height * d);
    c.setTransform(d, 0, 0, d, 0, 0);
    const side = card ? (width - card.offsetWidth) / 2 : 0;
    const box = place?.getBoundingClientRect();
    px = box
      ? Math.max(2, Math.floor(Math.min(box.width / 134, box.height / 50) * d) / d)
      : Math.max(4, Math.min(9, Math.floor(Math.min((side * 0.8) / 48, (height * 0.62) / 50))));
    tile = Math.round(24 / px) * px;
    left = ((width / 2) % tile) - tile;

    ground = document.createElement('canvas');
    ground.width = canvas.width;
    ground.height = canvas.height;
    const g = ground.getContext('2d')!;
    g.setTransform(d, 0, 0, d, 0, 0);
    g.fillStyle = P.ground;
    g.fillRect(0, 0, width, height);
    tiles = [];
    for (let j = 0; j * tile < height; j++)
      for (let i = 0; left + i * tile < width; i++) {
        const x = left + i * tile;
        const y = j * tile;
        const n = noise(i, j);
        tiles.push({ x, y, glow: 0 });
        if (n > 0.82 || n < 0.1) {
          g.fillStyle = n > 0.82 ? P.tileB : P.tileA;
          g.fillRect(x, y, tile, tile);
        }
      }

    // Garis tipis antarpiksel digambar sekali, lalu ditempel hanya di atas bendanya.
    const n = Math.round(px * d);
    const thin = Math.round(d);
    large.width = large.height = lines.width = lines.height = N * n;
    const l = lines.getContext('2d')!;
    l.fillStyle = `rgba(15, 23, 42, ${px < 4 ? 0.08 : 0.17})`;
    for (let i = 0; i < N; i++) {
      l.fillRect(0, (i + 1) * n - thin, N * n, thin);
      l.fillRect((i + 1) * n - thin, 0, thin, N * n);
    }

    const at = (shape: Shape, x: number, y: number, phase: number): Thing => ({ shape, col: Math.round((x - left) / px), row: Math.round(y / px), phase, voxels: [] });
    if (box) {
      const y = box.top + scrollY + box.height / 2;
      things = [at(four, width / 2 - 44 * px, y, 0.5), at(clock, width / 2, y, 2.1), at(four, width / 2 + 46 * px, y, 3.6)];
    } else {
      // Sisi kiri kanan terlalu sempit (tablet, HP): cukup latarnya.
      things = side < 210 ? [] : [at(calendar, side / 2, height / 2, 0), at(clock, width - side / 2, height / 2, 2.1)];
    }
    stamp = '';
  };

  const paint = (t: number) => {
    c.drawImage(ground, 0, 0, width, height);
    glowing = false;
    for (const q of tiles) {
      if (q.glow > 0.02) {
        c.fillStyle = `rgba(${P.trail},${(q.glow * 0.42).toFixed(3)})`;
        c.fillRect(q.x + 1, q.y + 1, tile - 2, tile - 2);
        q.glow *= 0.92;
        glowing = true;
      } else q.glow = 0;
    }
    const now = `${lit()} ${new Date().getMinutes()}`;
    if (now !== stamp) {
      stamp = now;
      for (const b of things) b.voxels = solid(b.shape);
    }
    const appear = still ? 2 : (t - started) / 900;
    const M = large.width;
    for (const b of things) {
      const yaw = still ? (b.phase ? -0.42 : 0.42) : Math.sin(t / 1900 + b.phase) * 0.55 + mx * 0.3;
      const pitch = still ? 0.1 : 0.1 + my * 0.16;
      const [cy, sy, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)];
      pixels.fill(0);
      depth.fill(-1e3);
      for (const [x, y, z, color] of b.voxels) {
        const z1 = z * cy - x * sy;
        const k = (Math.round(y * cp + z1 * sp) + 32) * N + Math.round(x * cy + z * sy) + 32;
        const z2 = z1 * cp - y * sp;
        if (z2 > depth[k] && random[k] < appear) {
          depth[k] = z2;
          pixels[k] = color;
        }
      }
      sc.putImageData(image, 0, 0);
      lc.globalCompositeOperation = 'copy';
      lc.imageSmoothingEnabled = false;
      lc.drawImage(small, 0, 0, M, M);
      lc.globalCompositeOperation = 'source-atop';
      lc.drawImage(lines, 0, 0);
      c.drawImage(large, left + (b.col - 32) * px, (b.row - 32) * px, N * px, N * px);
    }
  };

  // 24 gambar per detik cukup untuk piksel sebesar ini.
  const loop = (t: number) => {
    frame = requestAnimationFrame(loop);
    started ||= t;
    if (t - last < 40 || (!things.length && !glowing && last)) return;
    last = t;
    paint(t);
  };
  const onResize = () => {
    measure();
    paint(performance.now());
  };
  const onMove = (e: PointerEvent) => {
    mx = (e.clientX / width) * 2 - 1;
    my = (e.clientY / height) * 2 - 1;
    const reach = tile * 2.6;
    for (const q of tiles) {
      const d = Math.hypot(q.x + tile / 2 - e.clientX, q.y + tile / 2 - e.clientY);
      if (d < reach) q.glow = Math.max(q.glow, 1 - d / reach);
    }
    glowing = true;
  };

  measure();
  place?.classList.add('digambar'); // angka teksnya baru disembunyikan setelah gambarnya ada
  addEventListener('resize', onResize);
  if (still) paint(0);
  else {
    frame = requestAnimationFrame(loop);
    if (!touch) addEventListener('pointermove', onMove, { passive: true });
  }
  return () => {
    cancelAnimationFrame(frame);
    removeEventListener('resize', onResize);
    removeEventListener('pointermove', onMove);
  };
}
