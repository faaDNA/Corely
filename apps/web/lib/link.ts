/** "github.com" atau "https://github.com/x" jadi alamat lengkap. Selain tautan: null. */
export function toLink(typed: string): string | null {
  const s = typed.trim();
  if (!s || /\s/.test(s)) return null;
  try {
    const url = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
    return /\.[a-z]{2,}$/i.test(url.hostname) ? url.href : null;
  } catch {
    return null;
  }
}

/** "https://www.contoh.com/a" → "contoh.com". Alamat lama yang rusak tampil apa adanya. */
export function siteHost(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

/** Judul sementara dari nama situsnya: gsap.com jadi Gsap, docs.google.com tetap utuh. */
export function siteTitle(url: string): string {
  const host = siteHost(url);
  const parts = host.split('.');
  return parts.length === 2 ? parts[0].charAt(0).toUpperCase() + parts[0].slice(1) : host;
}
