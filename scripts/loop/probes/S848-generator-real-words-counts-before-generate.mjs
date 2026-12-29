#!/usr/bin/env node
// S848 — the Worksheet Generator's Real Words button counted "0 matching words" until Generate was pressed: only the
// Word Source buttons fetched the list, so every filter a teacher tried read zero. The button now asks for the list
// (and so does the way back from Number Practice), and a list that cannot load says so there, with its Try again.
//   Per cell EN light 1280 / HE dark 800: a click on Real Words shows a count above 0 with no Generate; the page asked
//   for the list once and not before the click; from Number Practice back to Reading it is still counted; blocked, the
//   caption names the failure and offers Try again. Exit 1 on any failure. ROOT=<another tree> runs that copy.
import pkg from '/opt/node22/lib/node_modules/playwright/index.js';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const ROOT = process.env.ROOT || path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..', '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.css': 'text/css' };
const server = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}`;
const browser = await pkg.chromium.launch();
let fail = 0, n = 0;
const check = (name, ok, detail) => { n++; if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}: ${JSON.stringify(detail)}`); };
const CELLS = [['en', false, 1280], ['he', true, 800]];
async function open(file, [lang, dark, w], allow, block) {
  const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: w, height: 900 }, colorScheme: dark ? 'dark' : 'light' });
  await ctx.addInitScript(([l, d]) => { localStorage.setItem('hebrewBlender_lang', l); if (d) localStorage.setItem('hebrewBlender_darkMode', '1'); }, [lang, dark]);
  await ctx.route('**/*', (r) => { const u = r.request().url(); return (u.startsWith(BASE) || /^(data|blob):/.test(u) || (allow && allow.test(u))) && !(block && block.test(u)) ? r.continue() : r.abort(); });
  const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(BASE + file, { waitUntil: 'load' });
  if (dark !== await page.evaluate(() => /dark/.test(document.body.className + document.documentElement.className + (document.documentElement.dataset.theme || '')))) check(`${file} ${lang}: the theme asked for`, false, dark);
  return { ctx, page, errs };
}
const end = async () => { await browser.close(); server.close(); console.log(`${n - fail}/${n} ${fail ? 'FAIL' : 'PASS'}`); process.exit(fail ? 1 : 0); };
const cap = (p) => p.evaluate(() => document.getElementById('rwPoolInfo').textContent.trim());
await Promise.all(CELLS.map(async (cell) => {
  const tag = `${cell[0]} ${cell[2]}`;
  const { ctx, page, errs } = await open('/hebrew_blend_generator.html', cell);
  const asked = []; page.on('request', (r) => { if (/hebrew_words\.json/.test(r.url())) asked.push(1); });
  await page.waitForTimeout(1200); check(`${tag}: nothing fetched before the click`, asked.length === 0, asked.length);
  await page.click('.blend-type-btn[data-type="realwords"]'); await page.waitForTimeout(3000);
  const t = await cap(page); check(`${tag}: the words are counted without Generate`, +(t.replace(/,/g, '').match(/\d+/) || [0])[0] > 1000, t);
  await page.click('.rw-drill-btn[data-drill="numpractice"]'); await page.waitForTimeout(400);
  await page.click('.rw-drill-btn[data-drill="reading"]'); await page.waitForTimeout(400);
  const t2 = await cap(page); check(`${tag}: still counted after Number Practice`, t2 === t, t2);
  check(`${tag}: one fetch`, asked.length === 1, asked.length); check(`${tag}: no page errors`, !errs.length, errs); await ctx.close();
  const b = await open('/hebrew_blend_generator.html', cell, null, /hebrew_words\.json/);
  await b.page.waitForTimeout(900); await b.page.click('.blend-type-btn[data-type="realwords"]'); await b.page.waitForTimeout(1200);
  const f = await cap(b.page), want = await b.page.evaluate(() => I18n.t('worksheet.realwords.pool_load_failed'));
  const again = await b.page.evaluate((l) => [...document.querySelectorAll('button')].some((x) => x.getClientRects().length && x.textContent.includes(l)), cell[0] === 'he' ? 'נסו שוב' : 'Try again');
  check(`${tag}: a blocked list is named, with Try again`, f === want && again && !b.errs.length, [f, again, b.errs]); await b.ctx.close();
}));
await end();
