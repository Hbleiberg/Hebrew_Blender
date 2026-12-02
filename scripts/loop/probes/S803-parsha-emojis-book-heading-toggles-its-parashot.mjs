#!/usr/bin/env node
// S803 (micro-feature, gate 3 answered "build it") — in Parsha Emojis' Print coloring sheets popup each of the five
// book headings is a checkbox over its parashot: a press ticks them all, a second clears them, and while only some
// are ticked the box shows partly ticked (indeterminate, read as "mixed") and a press ticks the rest. Select all and
// Clear leave every box in step, a language switch keeps the state, and the preview follows (one page per parasha).
//   Per cell EN light 1280×900 / HE dark 800×900 / EN light 390×844, by real clicks and keys:
//   (1) a fresh profile opens with the view's parshiyot ticked and every book box in step with its chips;
//   (2) Clear → five boxes, each named by its book, clear; (3) a click on the heading's text ticks its 12 (Genesis);
//   (4) unticking one chip → Genesis mixed, 11 pages; (5) Space on the focused box → all 12 again;
//   (6) a click clears the book → 0 pages; (7) one Exodus chip → Exodus mixed, the rest clear;
//   (8) a language switch keeps Exodus mixed; (9) Select all → every box ticked, none mixed; Clear → every box clear;
//   (10) the heading is 24px+ tall, its box visible; 0 page errors.
//
//   node scripts/loop/probes/S803-parsha-emojis-book-heading-toggles-its-parashot.mjs     exit 1 on any failure
//   ROOT=<a git archive of another tree> runs that copy (the tree before S803 fails: a heading is plain text)
import pkg from '/opt/node22/lib/node_modules/playwright/index.js';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const { chromium } = pkg;
const ROOT = process.env.ROOT || path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..', '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.css': 'text/css' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(p).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}`;
let fails = 0, cells = 0;
const report = (good, msg) => { cells++; if (!good) fails++; console.log(`${good ? 'PASS' : 'FAIL'} ${msg}`); };
const browser = await chromium.launch();
for (const [name, w, h, lang, dark, fresh] of [['EN light 1280 (fresh profile)', 1280, 900, 'en', false, true], ['HE dark 800', 800, 900, 'he', true, false], ['EN light 390', 390, 844, 'en', false, false]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block', colorScheme: dark ? 'dark' : 'light' });
  if (!fresh) await ctx.addInitScript(([lang, dark]) => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('hebrewBlender_lang', lang); localStorage.setItem('hebrewBlender_darkMode', dark ? '1' : '0'); } }, [lang, dark]);
  const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(String(e.message || e)));
  await page.route('**/*', r => { const u = r.request().url(); return (u.startsWith(BASE) || /^(data|blob):/.test(u)) ? r.continue() : r.abort(); });
  await page.clock.setFixedTime(new Date('2026-11-05T12:00:00'));
  await page.goto(`${BASE}/parsha_emojis.html`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.I18n && document.querySelector('#etCards .et-card') && !document.getElementById('etCsOpen').disabled, null, { timeout: 20000 });
  await page.evaluate(() => window.I18n.ready); await page.waitForTimeout(300);
  await page.evaluate(() => document.querySelectorAll('.overlay.open, .modal.open').forEach(o => o.classList.remove('open')));
  await page.click('#etCsOpen'); await page.waitForTimeout(500);
  // the state: each book's box (checked / mixed / its accessible name), its chips, the preview's pages
  const st = () => page.evaluate(() => {
    const books = [...document.querySelectorAll('#etCsChips .et-cs-book')].map(hd => {
      const box = hd.querySelector('input[type="checkbox"]'), grid = hd.nextElementSibling;
      const chips = grid ? [...grid.querySelectorAll('.et-cs-chip input')] : [];
      const r = hd.getBoundingClientRect(), b = box ? box.getBoundingClientRect() : null;
      return { text: hd.textContent.trim(), box: !!box, name: box && box.labels && box.labels[0] ? box.labels[0].textContent.trim() : '',
        checked: !!box && box.checked, mixed: !!box && box.indeterminate, on: chips.filter(c => c.checked).length, n: chips.length,
        h: Math.round(r.height), bw: b ? Math.round(b.width) : 0, bvis: !!box && getComputedStyle(box).visibility === 'visible' };
    });
    return { books, pages: document.querySelectorAll('#etCsPages li').length, chosen: typeof etCsChosenList === 'function' ? etCsChosenList().length : -1, lang: document.documentElement.lang };
  });
  const inStep = r => r.books.length === 5 && r.books.every(b => b.box && b.checked === (b.on === b.n) && b.mixed === (b.on > 0 && b.on < b.n));
  const settle = async () => page.waitForTimeout(450);
  const tag = s => `${name} ${s}`;
  let r = await st();
  report(inStep(r) && r.chosen > 0, tag(`(1) opens on the view's ${r.chosen} parshiyot, every book box in step: ${JSON.stringify(r.books.map(b => [b.on, b.n, b.checked ? 'on' : b.mixed ? 'mixed' : 'off']))}`));
  await page.click('#etCsNone'); await settle(); r = await st();
  report(inStep(r) && r.books.every(b => !b.checked && !b.mixed && b.name && b.name === b.text) && r.pages === 0, tag(`(2) Clear → five boxes clear, named ${r.books.map(b => b.name).join(' / ')}, ${r.pages} pages`));
  if (r.books.length < 5 || !r.books[0].box) { report(false, tag('the book headings are not checkboxes — the rest cannot run')); await ctx.close(); continue; }
  const head = i => page.locator('#etCsChips .et-cs-book').nth(i);
  const chip = (i, j) => head(i).locator('xpath=following-sibling::div[1]').locator('.et-cs-chip').nth(j);
  await head(0).getByText(r.books[0].text).click(); await settle(); r = await st();
  report(r.books[0].checked && r.books[0].on === 12 && r.books.slice(1).every(b => b.on === 0) && r.pages === 12, tag(`(3) a click on "${r.books[0].text}" ticks its ${r.books[0].on} of ${r.books[0].n} (others ${r.books.slice(1).map(b => b.on).join(',')}), ${r.pages} pages`));
  await chip(0, 3).click(); await settle(); r = await st();
  report(r.books[0].mixed && !r.books[0].checked && r.books[0].on === 11 && r.pages === 11 && inStep(r), tag(`(4) unticking a chip → Genesis ${r.books[0].mixed ? 'mixed' : 'NOT mixed'}, ${r.books[0].on}/12, ${r.pages} pages`));
  await head(0).locator('input').focus(); await page.keyboard.press('Space'); await settle(); r = await st();
  report(r.books[0].checked && !r.books[0].mixed && r.books[0].on === 12 && r.pages === 12, tag(`(5) Space on the mixed box ticks the rest: ${r.books[0].on}/12, ${r.pages} pages`));
  await head(0).locator('input').click(); await settle(); r = await st();
  report(!r.books[0].checked && !r.books[0].mixed && r.books[0].on === 0 && r.pages === 0, tag(`(6) a second press clears the book: ${r.books[0].on}/12, ${r.pages} pages`));
  await chip(1, 2).click(); await settle(); r = await st();
  report(r.books[1].mixed && r.books[1].on === 1 && inStep(r) && r.books.filter(b => b.mixed || b.checked).length === 1 && r.pages === 1, tag(`(7) one Exodus chip → Exodus ${r.books[1].mixed ? 'mixed' : 'NOT mixed'}, others clear, ${r.pages} page`));
  const other = lang === 'he' ? 'en' : 'he';
  await page.evaluate(l => I18n.setLang(l), other); await page.waitForFunction(l => document.documentElement.lang === l, other); await settle(); r = await st();
  report(r.lang === other && r.books[1].mixed && r.books[1].on === 1 && inStep(r) && r.pages === 1, tag(`(8) a switch to ${other} keeps Exodus mixed (${r.books.map(b => b.text).join(' / ')})`));
  await page.evaluate(l => I18n.setLang(l), lang); await page.waitForFunction(l => document.documentElement.lang === l, lang); await settle();
  await page.click('#etCsAll'); await settle(); r = await st();
  const allOn = r.books.every(b => b.checked && !b.mixed && b.on === b.n) && r.pages === 54;
  await page.click('#etCsNone'); await settle(); const r2 = await st();
  report(allOn && r2.books.every(b => !b.checked && !b.mixed && b.on === 0) && r2.pages === 0, tag(`(9) Select all → ${r.books.filter(b => b.checked).length} ticked, ${r.books.filter(b => b.mixed).length} mixed, ${r.pages} pages; Clear → ${r2.books.filter(b => b.checked || b.mixed).length} not clear`));
  report(r2.books.every(b => b.h >= 24 && b.bw >= 14 && b.bvis), tag(`(10) headings ${Math.min(...r2.books.map(b => b.h))}px+ tall, box ${r2.books[0].bw}px, visible`));
  report(!errors.length, tag(`page errors: ${errors[0] || 0}`));
  await ctx.close();
}
await browser.close(); server.close();
console.log(`${cells - fails}/${cells} passed`); process.exit(fails ? 1 : 0);
