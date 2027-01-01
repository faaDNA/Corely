// Jalankan: node --test lib/page-title.test.ts
import assert from 'node:assert/strict';
import { fetchPageTitle, isPublicAddress, titleFromHtml } from './page-title.ts';

assert.equal(titleFromHtml('<head><TITLE data-x="1">\n GSAP &amp; kawan&#39;nya &#x2013; docs\n</TITLE>'), "GSAP & kawan'nya – docs");
assert.equal(titleFromHtml('<title> </title>'), null);
assert.equal(titleFromHtml('<p>tanpa judul</p>'), null);
assert.equal(titleFromHtml(`<title>${'a'.repeat(200)}</title>`)?.length, 120);

// Jaringan dalam tidak boleh terbuka dari server
for (const ip of ['127.0.0.1', '10.1.2.3', '172.20.0.1', '192.168.1.1', '169.254.169.254', '100.64.0.1', '0.0.0.0', '224.0.0.1', '::1', '::', 'fc00::1', 'fe80::1', '::ffff:127.0.0.1', '::ffff:7f00:1', '2002:7f00:1::', '64:ff9b::7f00:1', 'bukan-ip'])
  assert.equal(isPublicAddress(ip), false, ip);
for (const ip of ['8.8.8.8', '172.32.0.1', '2606:4700:4700::1111']) assert.equal(isPublicAddress(ip), true, ip);

for (const url of ['http://127.0.0.1/', 'http://localhost/', 'http://2130706433/', 'http://[::1]/', 'http://[::ffff:127.0.0.1]/', 'https://contoh.com:8443/', 'https://a:b@contoh.com/', 'file:///etc/passwd'])
  assert.equal(await fetchPageTitle(url), null, url);
