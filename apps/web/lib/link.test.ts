// Jalankan: node --test lib/link.test.ts
import assert from 'node:assert/strict';
import { siteTitle, toLink } from './link.ts';

assert.equal(toLink(' github.com/a '), 'https://github.com/a');
assert.equal(toLink('http://contoh.co.id'), 'http://contoh.co.id/');
for (const bad of ['', 'beli susu', 'halo', 'javascript:alert(1)', 'localhost:3000', 'https://']) assert.equal(toLink(bad), null, bad);
assert.equal(siteTitle('https://www.gsap.com/docs'), 'Gsap');
assert.equal(siteTitle('https://docs.google.com/x'), 'docs.google.com');
