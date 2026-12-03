#!/usr/bin/env node
// S808 — the Tefillah Trainer's search counts the prayer on screen when it matches. The list keeps the prayer on
// screen whatever the search says (so the box never names another), and the count under the search skipped it every
// time — so a teacher who typed "modeh", "modeh ani" or "מודה" with Modeh Ani open read "No prayer matches. Clear the
// search or filter." Now the count is of the prayers that match, the one on screen among them when it does.
//
//   node scripts/loop/probes/S808-tefillah-search-counts-the-prayer-on-screen.mjs     exit 1 when a cell fails
//   ROOT=<a git archive of the tree> runs it on another copy (the control: the tree before S808 fails).
//
// Offline by design (the catalog is the repo's; every other origin is aborted — the count needs no reading).
// EN / HE × 1280 / 800, Modeh Ani on screen (the first prayer), each query typed by the keyboard into a cleared box:
// "modeh" / "מודה" (the prayer on screen alone matches → one), "havdalah" (another prayer alone → one), "zzqq"
// (nothing → none: the control that the count can still say no), "shema" (three); then the Service filter set to
// Shabbat by the real list (its count is the catalog's Shabbat prayers, Modeh Ani not among them) and "modeh" under it
// (listed, but filtered out → none). Each note is compared with I18n.t of the expected key and count.
import pkg from '/opt/node22/lib/node_modules/playwright/index.js';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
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
const CELLS = [['en', 1280], ['en', 800], ['he', 1280], ['he', 800]];
const expectNote = (page, n) => page.evaluate(n => {
  const key = n === 0 ? 'tefillah.picker.none_match' : n === 1 ? 'tefillah.picker.match.one' : 'tefillah.picker.match.other';
  return { want: I18n.t(key, { count: n }), got: document.getElementById('prayerFilterNote').textContent.trim() };
}, n);
const browser = await chromium.launch(); let failed = 0;
for (const [lang, vw] of CELLS) {
  const notes = []; const need = (ok, what) => { if (!ok) notes.push(what); };
  const ctx = await browser.newContext({ viewport: { width: vw, height: 900 }, serviceWorkers: 'block' });
  await ctx.addInitScript(l => { try { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); localStorage.setItem('hebrewBlender_lang', l); localStorage.setItem('hebrewTefillahTrainer_tourSeen', '1'); } catch (e) {} }, lang);
  const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.route('**/*', r => { const u = r.request().url(); return (u.startsWith(BASE) || u.startsWith('data:') || u.startsWith('blob:')) ? r.continue() : r.abort(); });
  try {
    await page.goto(`${BASE}/tefillah_trainer.html`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => document.querySelectorAll('#prayerSelect option').length > 5 && window.I18n && document.documentElement.lang, null, { timeout: 30000 });
    await page.evaluate(() => I18n.ready);
    need(await page.$eval('#prayerSelect', s => s.value) === 'modeh-ani', 'Modeh Ani is not the prayer on screen');
    if (vw <= 720 && await page.locator('#prayerFindBtn').isVisible()) await page.click('#prayerFindBtn');
    const query = async (q, n) => {
      await page.fill('#prayerSearch', ''); await page.click('#prayerSearch'); await page.keyboard.type(q); await page.waitForTimeout(80);
      const { want, got } = await expectNote(page, n);
      need(got === want, `"${q}": the note reads "${got}", wanted "${want}"`);
    };
    await query('modeh', 1); await query('מודה', 1); await query('havdalah', 1); await query('zzqq', 0); await query('shema', 3);
    await page.fill('#prayerSearch', ''); await page.click('#prayerSearch'); await page.keyboard.press('End'); await page.keyboard.type(' '); await page.keyboard.press('Backspace');
    need(await page.$eval('#prayerFilterNote', n => n.textContent.trim()) === '', 'the note is not empty with nothing narrowing the list');
    await page.selectOption('#filterService', 'shabbat'); await page.waitForTimeout(80);
    const shabbat = await page.evaluate(() => catalog.prayers.filter(p => prayerSources(p).length && p.service.includes('shabbat')).length);
    need(shabbat > 3, `the catalog lists ${shabbat} Shabbat prayers`);
    const { want, got } = await expectNote(page, shabbat); need(got === want, `Shabbat: the note reads "${got}", wanted "${want}"`);
    await query('modeh', 0);
    need(await page.$$eval('#prayerSelect option', o => o.some(x => x.value === 'modeh-ani')), 'the prayer on screen left the list');
  } catch (e) { notes.push('threw: ' + e.message.split('\n')[0]); }
  need(!errors.length, `page errors: ${errors.join(' | ')}`);
  console.log(`${notes.length ? 'FAIL' : 'ok  '} ${lang} ${vw}${notes.length ? '\n  - ' + notes.join('\n  - ') : ''}`);
  if (notes.length) failed++;
  await ctx.close();
}
await browser.close(); server.close();
console.log(failed ? `${failed} / ${CELLS.length} cells failed` : `all ${CELLS.length} cells pass`);
process.exit(failed ? 1 : 0);
