#!/usr/bin/env node
// S824 — Brill Academic writes one macron on one letter. The library's brillAcademic scheme already writes a hiriq as ī
// and a qubuts as ū; the library then adds its accent macron (the SBL class's default rule) to a stressed one: a
// precomposed ī followed by a combining macron, two bars over one letter (mayī̄m, ʾī̄m; 139 of the dictionary's 13,081
// words). The six pages that offer the style pass the library's output through their own
// HebrewTransliterator.apply(), which now drops a combining macron that follows a precomposed macron vowel.
//
//   node scripts/loop/probes/S824-translit-brill-one-macron-a-letter.mjs     exit 1 when a page fails
//   ROOT=<a git archive of the tree> runs it on another copy (the control: the tree before S824 fails on all six).
//
// Needs the network: the library (hebrew-transliteration from esm.sh, as the pages load it) is fetched through curl;
// when it cannot be fetched the probe SKIPS LOUDLY (exit 0, "SKIP"). Every other origin is aborted. On each page: its
// own HebrewTransliterator.ensureLoaded(), then apply() over words that carry the case. Asserted per page: Brill was
// built, no word carries the same combining mark twice in a row after NFD, the stressed hiriq keeps the scheme's one
// macron ("mayīm", "ʾīm"), and SBL's output for the same words is what the library returns (apply() changes
// Brill alone).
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
const PAGES = ['tefillah_trainer.html', 'torah_trainer.html', 'hebrew_dictionary.html', 'flash_cards.html', 'hebrew_blend_generator.html', 'name_tags.html'];
const WORDS = ['מַיִם', 'דָּוִיד', 'מִי', 'אִם', 'עִם', 'אַיִל', 'שָׁמַיִם', 'שָׁלוֹם', 'סוּס', 'אֶרֶץ'];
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
    const r = await page.evaluate(async words => {
      const H = window.HebrewTransliterator; const ok = await H.ensureLoaded();
      if (!ok || !H.lib) return { skip: true };
      if (!H.schemas.brill || !H.schemas.sbl) return { missing: true };
      return { brill: words.map(w => H.apply(w, '', 'brill')), sbl: words.map(w => H.apply(w, '', 'sbl')), sblRaw: words.map(w => H.lib.transliterate(w, H.schemas.sbl)) };
    }, WORDS);
    if (r.skip) { skipped++; console.log(`SKIP ${file}: the library could not be fetched`); await ctx.close(); continue; }
    if (r.missing) notes.push('Brill or SBL was not built');
    else {
      const twice = r.brill.filter(w => /([\u0300-\u036f])\1/.test(w.normalize('NFD')));
      if (twice.length) notes.push(`${twice.length} words carry a mark twice — ${twice.slice(0, 6).join(' ')}`);
      if (r.brill[0] !== 'may\u012bm' || r.brill[3] !== '\u02be\u012bm') notes.push(`the stressed hiriq is not the scheme's one ī — ${r.brill[0]} ${r.brill[3]}`);
      if (r.brill.some(w => !w)) notes.push('a word came back empty');
      if (r.sbl.join(' ') !== r.sblRaw.join(' ')) notes.push('apply() changed SBL');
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
