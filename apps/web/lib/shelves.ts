/** Rak bookmark: satu kategori satu rak, dibagi ke kolom supaya tinggi kolomnya serata mungkin. */
type Card = { description?: string; tags?: string[] };
export type Shelf<T> = { key: string; items: T[] };
type Sized<T> = Shelf<T> & { order: number; height: number };

/** Perkiraan tinggi dalam px. Cukup mirip aslinya untuk menimbang kolom, tidak perlu tepat. */
const HEIGHT = { plain: 72, noted: 83, head: 76 };

function shelfHeight(items: Card[], across: number): number {
  let h = HEIGHT.head;
  for (let i = 0; i < items.length; i += across) {
    h += items.slice(i, i + across).some((c) => c.description || c.tags?.length) ? HEIGHT.noted : HEIGHT.plain;
  }
  return h;
}

/**
 * Bagi rak ke kolom: kolom tertinggi serendah mungkin, lalu serata mungkin. `filled` = tinggi yang sudah terpakai.
 * ponytail: mencoba semua kemungkinan dan berhenti di 4000 langkah. Di atas sekitar 12 kategori hasilnya "cukup rata",
 * bukan pasti yang terbaik.
 */
function spread<T>(shelves: Sized<T>[], filled: number[]): { tallest: number; columns: Sized<T>[][] } {
  const heights = [...filled];
  const columns: Sized<T>[][] = filled.map(() => []);
  const big = [...shelves].sort((a, b) => b.height - a.height);
  let tallest = Infinity;
  let uneven = Infinity;
  let best: Sized<T>[][] | undefined;
  let steps = 0;

  (function place(i: number) {
    const max = Math.max(...heights);
    if (max > tallest || (best && ++steps > 4000)) return;
    if (i === big.length) {
      const score = heights.reduce((sum, h) => sum + h * h, 0);
      if (max < tallest || score < uneven) {
        tallest = max;
        uneven = score;
        best = columns.map((c) => [...c]);
      }
      return;
    }
    const byHeight = heights.map((_, c) => c).sort((a, b) => heights[a] - heights[b]);
    byHeight.forEach((c, n) => {
      if (n && heights[c] === heights[byHeight[n - 1]]) return; // kolom setinggi yang sebelumnya: hasilnya sama
      heights[c] += big[i].height;
      columns[c].push(big[i]);
      place(i + 1);
      columns[c].pop();
      heights[c] -= big[i].height;
    });
  })(0);

  return { tallest, columns: best ?? columns };
}

/** `wide` = rak yang dilebarkan ke `across` kolom, `under` = rak di bawahnya, `side` = kolom di sampingnya. */
export type ShelfLayout<T> = { wide?: Shelf<T>; across: number; under: Shelf<T>[][]; side: Shelf<T>[][] };

/**
 * Biasanya satu kategori satu kolom. Kategori terbesar baru dilebarkan kalau halamannya jadi jelas lebih pendek
 * (minimal seperlima), atau kalau ada kolom yang kosong. Hanya satu kategori = selebar halaman.
 */
export function arrangeShelves<T extends Card>(shelves: Shelf<T>[], columns: number): ShelfLayout<T> {
  const sized = shelves.map((s, order) => ({ ...s, order, height: shelfHeight(s.items, 1) }));
  if (sized.length <= 1) return { wide: sized[0], across: columns, under: [], side: [] };

  const plain = spread(sized, Array(columns).fill(0));
  const biggest = sized.reduce((a, b) => (b.height > a.height ? b : a));
  let pick = { across: 1, wide: undefined as Sized<T> | undefined, columns: plain.columns };
  let limit = plain.tallest * (plain.columns.some((c) => !c.length) ? 1 : 0.8);
  for (let across = 2; across <= Math.min(columns, biggest.items.length); across++) {
    const h = shelfHeight(biggest.items, across);
    const tried = spread(sized.filter((s) => s !== biggest), Array.from({ length: columns }, (_, c) => (c < across ? h : 0)));
    if (tried.tallest <= limit) {
      pick = { across, wide: biggest, columns: tried.columns };
      limit = tried.tallest * 0.8;
    }
  }

  // Urutannya tetap enak dibaca: dalam kolom dari atas ke bawah, antar kolom dari kiri ke kanan.
  const tidy = (cols: Sized<T>[][]) =>
    cols.map((c) => c.sort((a, b) => a.order - b.order)).sort((a, b) => (a[0]?.order ?? 99) - (b[0]?.order ?? 99));
  const split = pick.wide ? pick.across : 0;
  return { wide: pick.wide, across: pick.across, under: tidy(pick.columns.slice(0, split)), side: tidy(pick.columns.slice(split)).filter((c) => c.length) };
}
