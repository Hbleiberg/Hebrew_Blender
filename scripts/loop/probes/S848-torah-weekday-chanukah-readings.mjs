#!/usr/bin/env node
// S848 (gate 1, the maintainer's pick; the S691 seed) — the Torah Trainer offered only Chanukah's first weekday reading.
// Days 2–8 are in the holiday list now, day 6 and day 7 on Rosh Chodesh as two parts (Numbers 28, then Numbers 7). The
// refs are proved against @hebcal/leyning by scripts/build-leyning-data.mjs; this proves the page opens them.
//   Per cell EN light 1280 / HE dark 800, Sefaria live: each entry chosen in the parsha menu shows its first and last
//   verse and exactly the right number of verses, its header names it in the page's language, the practice link reopens
//   it; the Calendar list has a button for each; 0 page errors. Exit 1 on any failure. ROOT=<another tree> runs that copy.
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
const WANT = [['chanukah-2', '7:18', '7:29', 12], ['chanukah-3', '7:24', '7:35', 12], ['chanukah-4', '7:30', '7:41', 12], ['chanukah-5', '7:36', '7:47', 12], ['chanukah-6', '28:1', '7:47', 21], ['chanukah-7', '7:48', '7:59', 12], ['chanukah-7-rosh-chodesh', '28:1', '7:53', 21], ['chanukah-8', '7:54', '8:4', 40]];
const SEF = /^https:\/\/www\.sefaria\.org\//;
const read = (p) => p.evaluate(() => { const v = currentVerses || []; const at = (x) => x && `${x.chapter}:${x.verse}`; return { first: at(v[0]), last: at(v[v.length - 1]), n: v.length, drawn: document.querySelectorAll('#ttReading [data-vk]').length, hdr: (document.querySelector('.tt-ref-hdr') || {}).textContent || '', status: document.getElementById('ttStatus').textContent, over: document.documentElement.scrollWidth - innerWidth }; });
const landed = (p, key, last) => p.waitForFunction(([k, l]) => { const v = currentVerses || []; const e = v[v.length - 1]; return settings.holidayKey === k && e && `${e.chapter}:${e.verse}` === l && document.querySelector('#ttReading [data-vk]'); }, [key, last], { timeout: 15000 }).catch(() => {});
await Promise.all(CELLS.map(async (cell) => {
  const tag = `${cell[0]} ${cell[2]}`;
  const { ctx, page, errs } = await open('/torah_trainer.html', cell, SEF);
  await page.waitForFunction(() => document.querySelector('#ttReading [data-vk]'), null, { timeout: 30000 }).catch(() => {});
  for (const [key, first, last, count] of WANT) {
    const has = await page.evaluate((k) => !!document.querySelector(`#parshaSelect option[value="holiday:${k}"]`), key);
    if (!has) { check(`${tag} ${key}`, false, 'not in the menu'); continue; }
    await page.selectOption('#parshaSelect', 'holiday:' + key); await landed(page, key, last); await page.waitForTimeout(300);
    const r = await read(page), name = await page.evaluate((k) => holidayName(holidayByKey(k)), key);
    check(`${tag} ${key}`, r.first === first && r.last === last && r.n === count && r.drawn >= count && r.hdr.includes(name) && (cell[0] === 'he') === /[א-ת]/.test(name) && !r.status && r.over <= 0, { ...r, hdr: r.hdr.trim().slice(0, 90) });
  }
  const url = await page.evaluate(() => { try { settings.holidayKey = 'chanukah-6'; applyHolidayReading(holidayByKey('chanukah-6')); return practiceLinkURL(); } catch (e) { return String(e); } });
  check(`${tag}: the practice link names day 6`, /[?&]holiday=chanukah-6(&|$)/.test(url), url.replace(BASE, ''));
  const o = await open(url.replace(BASE, '').startsWith('/') ? url.replace(BASE, '') : '/torah_trainer.html', cell, SEF); await landed(o.page, 'chanukah-6', '7:47');
  const r = await read(o.page); check(`${tag}: the link opens it`, r.first === '28:1' && r.last === '7:47' && !o.errs.length, r); await o.ctx.close();
  const btns = await page.evaluate(() => { buildHolidayPicker(true); return document.querySelectorAll('#ttHolidayPicker [data-holiday-key^="chanukah-"]').length; }); check(`${tag}: nine Chanukah buttons in the Calendar list`, btns === 9, btns);
  if (process.env.SHOT) { await page.selectOption('#parshaSelect', 'holiday:chanukah-6'); await landed(page, 'chanukah-6', '7:47'); await page.waitForTimeout(800); await page.screenshot({ path: `${process.env.SHOT}/chan6-${cell[0]}.png` }); }
  check(`${tag}: no page errors`, !errs.length, errs); await ctx.close();
}));
await end();
