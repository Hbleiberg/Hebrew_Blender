#!/usr/bin/env node
// S809 — the plain transliteration styles (Modern Israeli, Ashkenazi, Simple stressed) sound a vocal shva as "e" and
// never double a letter for a dagesh chazak (the maintainer's answer to gate 2, S808). Each page built them with
// VOCAL_SHEVA '' and the library's default DAGESH_CHAZAQ, so Lekha Dodi printed "lkha dodi … pne shabbat nkabbla",
// the Shema "shma yisrael" and Kiddush "mkaddesh hashshabbat".
//
//   node scripts/loop/probes/S809-translit-plain-styles-voice-shva-no-doubles.mjs     exit 1 when a page fails
//   ROOT=<a git archive of the tree> runs it on another copy (the control: the tree before S809 fails).
//
// Needs the network: the library (hebrew-transliteration from esm.sh, as the pages load it) is fetched through curl;
// when it cannot be fetched the probe SKIPS LOUDLY (exit 0, "SKIP"). Every other origin is aborted. On the five pages
// that build the styles: the page's own HebrewTransliterator.ensureLoaded(), then a test text in each of the three
// styles. Asserted: every expected word is printed (shva words carry their "e"), and no word holds a doubled consonant.
import pkg from '/opt/node22/lib/node_modules/playwright/index.js';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
const { chromium } = pkg;
const ROOT = process.env.ROOT || path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..', '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.css': 'text/css' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}`;
const cache = new Map();
const viaCurl = url => {
  if (!cache.has(url)) {
    try { cache.set(url, execFileSync('curl', ['-sfL', '--max-time', '30', '-A', 'Mozilla/5.0 Chrome/140', url])); } catch (e) { cache.set(url, null); }
  }
  return cache.get(url);
};
const PAGES = ['tefillah_trainer.html', 'torah_trainer.html', 'hebrew_dictionary.html', 'flash_cards.html', 'hebrew_blend_generator.html'];
const TEXT = 'לְכָה דוֹדִי פְּנֵי שַׁבָּת נְקַבְּלָה שְׁמַע יִשְׂרָאֵל מְקַדֵּשׁ הַשַּׁבָּת';
// Words every style must print (Simple stressed with its hyphens removed).
const EXPECT = { modernIsraeli: ['lekha', 'shema', 'mekadesh', 'hashabat', 'nekabela', 'pene'], ashkenazi: ['lecho', 'shema', 'mekadeysh', 'hashabos', 'nekabelo'], simpleStressed: ['lekha', 'shema', 'mekadesh', 'hashabat'] };
const browser = await chromium.launch(); let failed = 0, skipped = 0;
for (const file of PAGES) {
  const notes = [];
  const ctx = await browser.newContext({ serviceWorkers: 'block' });
  await ctx.addInitScript(() => { try { localStorage.setItem('hebrewBlender_lang', 'en'); } catch (e) {} });
  const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.route('**/*', r => {
    const u = r.request().url();
    if (u.startsWith(BASE) || u.startsWith('data:') || u.startsWith('blob:')) return r.continue();
    if (/^https:\/\/esm\.sh\//.test(u)) { const b = viaCurl(u); return b ? r.fulfill({ status: 200, contentType: 'text/javascript', body: b, headers: { 'access-control-allow-origin': '*' } }) : r.abort(); }
    return r.abort();
  });
  try {
    await page.goto(`${BASE}/${file}`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.HebrewTransliterator && typeof window.HebrewTransliterator.ensureLoaded === 'function', null, { timeout: 20000 });
    const r = await page.evaluate(async text => {
      const H = window.HebrewTransliterator; const ok = await H.ensureLoaded();
      if (!ok || !H.lib) return { skip: true };
      const out = {};
      for (const st of ['modernIsraeli', 'ashkenazi', 'simpleStressed']) out[st] = H.schemas[st] ? H.lib.transliterate(text, H.schemas[st]) : null;
      return { out };
    }, TEXT);
    if (r.skip) { skipped++; console.log(`SKIP ${file}: the library could not be fetched`); await ctx.close(); continue; }
    for (const [st, t] of Object.entries(r.out)) {
      if (t == null) { notes.push(`${st}: not built`); continue; }
      const words = t.split(/\s+/).map(w => w.replace(/-/g, ''));
      const missing = EXPECT[st].filter(w => !words.includes(w));
      if (missing.length) notes.push(`${st}: missing ${missing.join(' ')} — printed "${t}"`);
      const dbl = words.filter(w => /([bcdfgjklmnpqrstvz])\1/.test(w));
      if (dbl.length) notes.push(`${st}: doubled letters in ${dbl.join(' ')}`);
    }
  } catch (e) { notes.push('threw: ' + e.message.split('\n')[0]); }
  if (errors.length) notes.push(`page errors: ${errors.join(' | ')}`);
  console.log(`${notes.length ? 'FAIL' : 'ok  '} ${file}${notes.length ? '\n  - ' + notes.join('\n  - ') : ''}`);
  if (notes.length) failed++;
  await ctx.close();
}
await browser.close(); server.close();
if (skipped === PAGES.length) { console.log('SKIP: no page could load the library (offline?) — this run proves nothing'); process.exit(0); }
console.log(failed ? `${failed} / ${PAGES.length} pages failed` : `all ${PAGES.length - skipped} pages pass${skipped ? ` (${skipped} skipped)` : ''}`);
process.exit(failed ? 1 : 0);
