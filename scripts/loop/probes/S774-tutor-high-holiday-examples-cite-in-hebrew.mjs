#!/usr/bin/env node
// S774 (the S719 P4, the tail of the S710 answer: the Hebrew interface names a reading in Hebrew) — the Trope Tutor's
// Phrases tab cites a Torah example in Hebrew (לֶךְ-לְךָ ט״ז:ג׳) but cited a High Holiday one with its chapter and
// verse in digits ("ראש השנה, יום א׳ · 21:1"); `exCv` now writes them in Hebrew letters there too (כ״א:א׳).
//   EN / HE × light / dark × 1280×900 / 800×700: the High Holiday melody by its select, the Phrases tab by its button;
//   in Hebrew every example citation on the tab (High Holiday, then the Torah melody's) has no ASCII digit and ends in
//   a Hebrew number; in English they keep their digits ("Rosh Hashanah, day 1 · 21:1"); 0 page errors.
//
//   node scripts/loop/probes/S774-tutor-high-holiday-examples-cite-in-hebrew.mjs     exit 1 on any failure
//   ROOT=<a git archive of another tree> runs that copy (the tree before S774 fails every Hebrew cell)
import pkg from '/opt/node22/lib/node_modules/playwright/index.js';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const { chromium } = pkg;
const ROOT = process.env.ROOT || path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..', '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.css': 'text/css', '.mp3': 'audio/mpeg' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch();
let fails = 0, cells = 0;
const report = (good, msg) => { cells++; if (!good) fails++; console.log(`${good ? 'PASS' : 'FAIL'} ${msg}`); };
const refs = page => page.evaluate(() => [...document.querySelectorAll('#phrasesView .tu-ex-ref')].map(e => e.textContent.trim()));
const HE_NUM = /[א-ת]+[׳״]?[א-ת]*$/;
for (const [w, h] of [[1280, 900], [800, 700]]) for (const lang of ['en', 'he']) for (const dark of [false, true]) {
  const tag = `${w}×${h} ${lang} ${dark ? 'dark' : 'light'}`;
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block' });
  await ctx.route('**/*', r => { const u = r.request().url(); return (u.startsWith(BASE) || /^(data|blob):/.test(u)) ? r.continue() : r.abort(); });
  await ctx.addInitScript(([l, d]) => { try { localStorage.setItem('hebrewBlender_lang', l); localStorage.setItem('hebrewBlender_darkMode', d ? '1' : '0'); localStorage.setItem('hebrewTropeTutor_tourSeen', '1'); } catch (e) {} }, [lang, dark]);
  const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(String(e.message || e)));
  await page.goto(`${BASE}/trope_tutor.html`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.I18n && document.getElementById('tuMelodySel') && document.getElementById('tabPhrases'), null, { timeout: 20000 });
  await page.evaluate(() => I18n.ready);
  await page.evaluate(() => document.querySelectorAll('.overlay.open').forEach(o => o.classList.remove('open')));
  await page.waitForTimeout(800);
  const out = {};
  for (const m of ['highholiday', 'torah']) {
    await page.selectOption('#tuMelodySel', m);
    await page.waitForTimeout(400);
    await page.click('#tabPhrases');
    // the examples arrive with the data and, in Hebrew, the parasha names (Torah) after a second fetch
    await page.waitForFunction(he => { const r = [...document.querySelectorAll('#phrasesView .tu-ex-ref')]; return r.length > 0 && (!he || r.every(e => !/[A-Za-z]/.test(e.textContent))); }, lang === 'he', { timeout: 15000 }).catch(() => {});
    out[m] = await refs(page);
  }
  const hh = out.highholiday, tr = out.torah;
  if (!hh.length || !tr.length) { report(false, `${tag}: no example citations (hh ${hh.length}, torah ${tr.length})`); await ctx.close(); continue; }
  if (lang === 'he') {
    const badHh = hh.filter(s => /[0-9]/.test(s) || !HE_NUM.test(s)), badTr = tr.filter(s => /[0-9A-Za-z]/.test(s) || !HE_NUM.test(s));
    report(!badHh.length && !badTr.length && !errs.length, `${tag}: High Holiday ${hh.length} (${hh[0]}), Torah ${tr.length} (${tr[0]})${badHh.length ? ' | digits: ' + badHh.slice(0, 2).join(' / ') : ''}${badTr.length ? ' | Torah: ' + badTr.slice(0, 2).join(' / ') : ''}${errs.length ? ' | errors ' + errs.join(' / ') : ''}`);
  } else {
    const ok = hh.every(s => /\d+:\d+$/.test(s)) && tr.every(s => /\d+:\d+$/.test(s));
    report(ok && !errs.length, `${tag}: High Holiday ${hh.length} (${hh[0]}), Torah ${tr.length} (${tr[0]})${errs.length ? ' | errors ' + errs.join(' / ') : ''}`);
  }
  await ctx.close();
}
await browser.close(); server.close();
console.log(`${cells - fails}/${cells} cells pass`);
process.exit(fails ? 1 : 0);
