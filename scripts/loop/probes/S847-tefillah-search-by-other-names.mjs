#!/usr/bin/env node
// S847 — the Tefillah Trainer's search finds a prayer by its other common names ("shma", "bentching", "psalm 145",
// "shmoneh esrei", "שמונה עשרה"), with or without an apostrophe, and still finds nothing for nonsense.
//   node scripts/loop/probes/S847-tefillah-search-by-other-names.mjs    (ROOT=<another tree>: the control)
import pkg from '/opt/node22/lib/node_modules/playwright/index.js';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const ROOT = process.env.ROOT || path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..', '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ttf': 'font/ttf', '.woff2': 'font/woff2' };
const server = http.createServer((q, r) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}`;
const browser = await pkg.chromium.launch(); let pass = 0, fail = 0;
const ok = (c, what) => { if (c) pass++; else { fail++; console.log('FAIL ' + what); } };
const open = async (file, lang, dark, width) => {
  const ctx = await browser.newContext({ viewport: { width, height: 900 }, serviceWorkers: 'block' });
  await ctx.addInitScript(([l, d]) => { localStorage.setItem('hebrewBlender_lang', l); localStorage.setItem('hebrewBlender_darkMode', d); }, [lang, dark]);
  const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.route('**/*', r => { const u = r.request().url(); return u.startsWith(BASE) || /^(data|blob):/.test(u) ? r.continue() : r.abort(); });
  await page.goto(`${BASE}/${file}`, { waitUntil: 'domcontentloaded' }); await page.evaluate(() => I18n.ready);
  return { ctx, page, errors };
};
const done = async () => { await browser.close(); server.close(); console.log(`${pass}/${pass + fail} checks pass`); process.exit(fail ? 1 : 0); };
const CELLS = [['en', '0', 1280], ['he', '1', 1280], ['en', '1', 800], ['he', '0', 800]];
const Q = { shma: 'shema', "sh'ma": 'shema', 'sh’ma': 'shema', ashray: 'ashrei', 'psalm 145': 'ashrei', 'תהילה לדוד': 'ashrei', 'grace after meals': 'birkat-hamazon', bentching: 'birkat-hamazon',
  'shmoneh esrei': 'amidah-full', 'שמונה עשרה': 'amidah-full', candles: 'candle-lighting', "l'cha dodi": 'lecha-dodi', modim: 'amidah-hodaah', 'sim shalom': 'amidah-shalom', "she'amar": 'baruch-sheamar', sheamar: 'baruch-sheamar',
  'ma-tovu': 'ma-tovu', 'mourner’s kaddish': 'mourners-kaddish', 'אֲשֶׁר': 'asher-yatzar', havdalah: 'havdalah' };
await Promise.all(CELLS.map(async ([lang, dark, width]) => {
  const at = `${lang} ${dark === '1' ? 'dark' : 'light'} ${width}: `;
  const { ctx, page, errors } = await open('tefillah_trainer.html', lang, dark, width);
  await page.waitForFunction(() => document.querySelectorAll('#prayerSelect option').length > 5, null, { timeout: 30000 });
  const all = await page.$$eval('#prayerSelect option', o => o.length);
  const type = async q => { await page.fill('#prayerSearch', ''); await page.click('#prayerSearch'); await page.keyboard.type(q); await page.waitForTimeout(60);
    return page.evaluate(() => ({ keys: catalog.prayers.filter(p => prayerMatchesSearch(p, document.getElementById('prayerSearch').value.trim())).map(p => p.key), listed: [...document.querySelectorAll('#prayerSelect option')].map(o => o.value) })); };
  for (const [q, key] of Object.entries(Q)) { const r = await type(q); ok(r.keys.includes(key) && r.listed.includes(key) && r.listed.length < all / 2, at + `"${q}" lists ${r.listed.length}: ${r.keys.slice(0, 6)}`); }
  for (const q of ['zzqq', 'psalm 999', 'bentching havdalah']) { const r = await type(q); ok(!r.keys.length, at + `"${q}" finds ${r.keys}`); }
  const r = await type('psalm 145'); ok(r.keys.length === 1, at + `psalm 145 finds ${r.keys}`);
  ok(await page.evaluate(() => !/bentching|shmoneh esrei/i.test(document.getElementById('prayerSelect').textContent)), at + 'an other name is shown');
  ok(!errors.length, at + 'page errors: ' + errors.join(' | '));
  await ctx.close();
}));
await done();
