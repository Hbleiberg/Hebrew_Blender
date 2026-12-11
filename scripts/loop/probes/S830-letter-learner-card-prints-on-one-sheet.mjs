#!/usr/bin/env node
// S830 — every Letter Learner card prints on one sheet of Letter paper. With a card open, paper gets that card; the
// longest one (a cursive final letter: its rule, its print-and-cursive line, a look-alike and four words) stood 990px,
// 11px more than a Letter sheet holds at 0.4in margins, so Final Mem and Final Nun in Cursive printed their last two
// words alone on a second sheet. The print block now keeps less air between a card's blocks.
//
//   node scripts/loop/probes/S830-letter-learner-card-prints-on-one-sheet.mjs     exit 1 when a check fails
//   ROOT=<a git archive of the tree> runs it on another copy (the control: the tree before S830 fails Final Mem and Final Nun in Cursive, in both cells).
//
// No network (every other origin is aborted, the worker is blocked). Block, Cursive and Vowels × EN light / HE dark:
// each card opened on its first tab and printed to a PDF on Letter at half-inch margins (the widest a browser uses by
// default; A4 is taller): one page each, the mode's card count as expected, no page error.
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
const CELLS = [{ id: 'en-light', lang: 'en', dark: false }, { id: 'he-dark', lang: 'he', dark: true }];
const MODES = [['letters', 31], ['cursive', 31], ['vowels', 13]];
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; if (!c) console.log('  FAIL ' + m); };
const pdfPages = buf => (buf.toString('latin1').match(/\/Type\s*\/Page\b(?!s)/g) || []).length;
const browser = await chromium.launch();
for (const cell of CELLS) for (const [mode, count] of MODES) {
  const c = await browser.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' });
  await c.route('**/*', r => { const u = r.request().url(); return (u.startsWith(BASE) || u.startsWith('data:') || u.startsWith('blob:')) ? r.continue() : r.abort(); });
  await c.addInitScript(seed => { try { if (!sessionStorage.getItem('s830')) { sessionStorage.setItem('s830', '1'); for (const k in seed) localStorage.setItem(k, seed[k]); } } catch (e) {} }, { hebrewBlender_lang: cell.lang, hebrewBlender_darkMode: cell.dark ? '1' : '0', hebrewLetterLearner_tourSeen: '1' });
  const page = await c.newPage(); page.setDefaultTimeout(8000); const errs = []; page.on('pageerror', e => errs.push(String(e).split('\n')[0]));
  const tag = cell.id + ' ' + mode;
  await page.goto(BASE + '/letter_learner.html' + (mode === 'letters' ? '' : '?mode=' + mode), { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => window.I18n && window.I18n.ready); await page.waitForTimeout(500);
  const cards = await page.locator('#llGrid .ll-card').count();
  ok(cards === count, tag + `: ${cards} cards on the grid, want ${count}`);
  const two = [];
  for (let i = 0; i < cards; i++) {
    await page.locator('#llGrid .ll-card').nth(i).click();
    try { await page.waitForFunction(() => document.body.classList.contains('ll-dlg-open'), null, { timeout: 4000 }); } catch (e) { ok(false, tag + ': card ' + i + ' did not open'); continue; }
    await page.evaluate(() => document.fonts.ready);
    const name = await page.evaluate(() => (document.getElementById('llDlgName') || {}).textContent || '');
    const n = pdfPages(await page.pdf({ width: '8.5in', height: '11in', margin: { top: '0.5in', bottom: '0.5in', left: '0.5in', right: '0.5in' } }));
    if (n !== 1) two.push(name + ' (' + n + ')');
    await page.keyboard.press('Escape'); await page.waitForFunction(() => !document.body.classList.contains('ll-dlg-open'), null, { timeout: 4000 }).catch(() => {});
  }
  ok(two.length === 0, tag + ': cards that do not print on one Letter sheet: ' + two.join(', '));
  ok(errs.length === 0, tag + ': page errors ' + errs.join(' | '));
  await c.close();
}
await browser.close(); server.close();
console.log(`S830 every card on one sheet: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
