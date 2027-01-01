import { lookup } from 'node:dns';
import http from 'node:http';
import https from 'node:https';
import { BlockList, isIP, type LookupFunction } from 'node:net';

/**
 * Judul halaman dari sebuah tautan, dibaca server. Alamatnya dari user, jadi server tidak boleh bisa disuruh membuka
 * jaringan dalam (SSRF): tiap sambungan dicek alamat IP-nya, termasuk setelah dialihkan.
 */
const inner = new BlockList();
for (const [net, bits] of [
  ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12],
  ['192.0.0.0', 24], ['192.0.2.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['198.51.100.0', 24], ['203.0.113.0', 24], ['224.0.0.0', 3],
] as const) inner.addSubnet(net, bits, 'ipv4');

/** IPv6 hanya yang umum (2000::/3), di luar rentang yang membungkus IPv4 atau khusus dokumentasi. */
const global6 = new BlockList();
global6.addSubnet('2000::', 3, 'ipv6');
const wrapped6 = new BlockList();
for (const [net, bits] of [['2001::', 23], ['2001:db8::', 32], ['2002::', 16]] as const) wrapped6.addSubnet(net, bits, 'ipv6');

export function isPublicAddress(ip: string): boolean {
  const v = isIP(ip);
  if (v === 4) return !inner.check(ip, 'ipv4');
  return v === 6 && global6.check(ip, 'ipv6') && !wrapped6.check(ip, 'ipv6');
}

/** Dipakai soket saat menyambung, jadi yang dicek memang alamat yang dituju (bukan hasil tanya DNS yang lain). */
const publicLookup: LookupFunction = (host, options, done) =>
  lookup(host, { ...options, all: true }, (err, found) => {
    if (err) return done(err, '', 4);
    if (!found.length || !found.every((a) => isPublicAddress(a.address))) return done(new Error('alamat dalam'), '', 4);
    if (options.all) done(null, found);
    else done(null, found[0].address, found[0].family);
  });

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '-', mdash: '-', middot: '-', bull: '-', hellip: '...', laquo: '"', raquo: '"' };

const decode = (s: string) =>
  s.replace(/&(#x[0-9a-f]{1,6}|#\d{1,7}|[a-z]+);/gi, (whole, name: string) => {
    if (name[0] !== '#') return ENTITIES[name.toLowerCase()] ?? whole;
    const code = /^#x/i.test(name) ? parseInt(name.slice(2), 16) : Number(name.slice(1));
    return code > 31 && code <= 0x10ffff && !(code >= 0xd800 && code <= 0xdfff) ? String.fromCodePoint(code) : ' ';
  });

/** Isi <title>, dirapikan dan paling panjang 120 huruf. */
export function titleFromHtml(html: string): string | null {
  const found = /<title(?:\s[^>]*)?>([\s\S]*?)<\/title>/i.exec(html)?.[1];
  const title = found && decode(found).replace(/\s+/g, ' ').trim();
  return title ? [...title].slice(0, 120).join('').trim() : null;
}

const MAX_BYTES = 300_000;

function read(url: URL, signal: AbortSignal): Promise<{ next?: string; html?: string }> {
  return new Promise((resolve, reject) => {
    const web = url.protocol === 'https:' ? https : url.protocol === 'http:' ? http : null;
    const host = url.hostname.replace(/^\[|\]$/g, '');
    // Alamat berupa angka tidak lewat lookup, jadi dicek di sini. Hanya port biasa.
    if (!web || url.port || url.username || url.password || (isIP(host) && !isPublicAddress(host))) return reject(new Error('alamat ditolak'));
    const req = web.get(
      url,
      { lookup: publicLookup, signal, headers: { accept: 'text/html', 'accept-language': 'id,en;q=0.8', 'accept-encoding': 'identity', 'user-agent': 'Mozilla/5.0 (compatible; LinkTitle/1.0)' } },
      (res) => {
        const status = res.statusCode ?? 0;
        if (status >= 300 && status < 400 && res.headers.location) {
          res.destroy();
          return resolve({ next: res.headers.location });
        }
        if (status !== 200 || !/html/i.test(res.headers['content-type'] ?? '')) {
          res.destroy();
          return resolve({});
        }
        const chunks: Buffer[] = [];
        let size = 0;
        const finish = () => resolve({ html: Buffer.concat(chunks).toString('utf8') });
        res.on('data', (chunk: Buffer) => {
          chunks.push(chunk);
          size += chunk.length;
          // Judulnya ada di awal: cukup sampai </title>, sisanya tidak diambil.
          if (size > MAX_BYTES || chunk.includes('</title>') || chunk.includes('</TITLE>')) {
            finish();
            res.destroy();
          }
        });
        res.on('end', finish);
        res.on('error', reject);
      },
    );
    req.on('error', reject);
  });
}

/** null = tidak terbaca (situs menolak, terlalu lama, atau bukan halaman). Pemanggil memakai nama situsnya. */
export async function fetchPageTitle(link: string): Promise<string | null> {
  const signal = AbortSignal.timeout(5000);
  try {
    let url = new URL(link);
    for (let hop = 0; hop < 4; hop++) {
      const res = await read(url, signal);
      if (!res.next) return res.html ? titleFromHtml(res.html) : null;
      url = new URL(res.next, url);
    }
  } catch {
    // Tidak tersambung atau ditolak: sama saja dengan tidak ada judul.
  }
  return null;
}
