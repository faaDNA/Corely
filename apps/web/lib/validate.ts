/**
 * Validasi sisi server untuk server action. Zod di form hanya menjaga UI; action bisa dipanggil
 * langsung, jadi batas dasar dicek ulang di sini. Mengembalikan pesan error pertama, atau null.
 * ponytail: cek manual sederhana; pindah ke skema Zod bersama bila aturan makin banyak.
 */
type Rule = string | null;

export function text(label: string, v: string | undefined, max: number, required = false): Rule {
  const s = (v ?? '').trim();
  if (required && !s) return `${label} wajib diisi.`;
  if ((v ?? '').length > max) return `${label} maksimal ${max} karakter.`;
  return null;
}

export function oneOf(label: string, v: string | undefined, allowed: readonly string[]): Rule {
  return v === undefined || allowed.includes(v) ? null : `${label} tidak valid.`;
}

export function isoDate(label: string, v: string | undefined): Rule {
  return !v || /^\d{4}-\d{2}-\d{2}$/.test(v) ? null : `${label} harus berformat YYYY-MM-DD.`;
}

export function clock(label: string, v: string | undefined): Rule {
  return !v || /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(v) ? null : `${label} harus berformat JJ:MM.`;
}

export function tagList(label: string, v: string[] | undefined): Rule {
  if (!v) return null;
  if (v.length > 20) return `${label} maksimal 20.`;
  return v.some((t) => t.length > 40) ? `${label} maksimal 40 karakter per item.` : null;
}

/** Pesan pertama yang gagal. */
export const firstError = (...rules: Rule[]): Rule => rules.find((r) => r !== null) ?? null;
