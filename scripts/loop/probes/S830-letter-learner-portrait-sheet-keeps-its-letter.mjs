#!/usr/bin/env node
// S830 — a portrait coloring sheet keeps its letter whatever the size sliders say. Portrait stacks the vocabulary
// words above and below the middle, and the middle row was "what the words leave": with the five sliders at 150% the
// letter (or its hint picture) got 0–1% of the page and the sheet printed without it; with only the text or only the
// vocabulary pictures at 150% it fell to under half its size. The letter now keeps 20cqmin and the vocabulary pictures
// give way, as they do on a landscape page.
//
//   node scripts/loop/probes/S830-letter-learner-portrait-sheet-keeps-its-letter.mjs     exit 1 when a check fails
//   ROOT=<a git archive of the tree> runs it on another copy (the control: the tree before S830 fails).
//
// No network (every other origin is aborted, the worker is blocked). Block × EN light and Cursive × HE dark, three
// letters each: the Coloring sheet tab opened from the address, Portrait picked by a real click, every slider pushed to
// its end with the keyboard; the preview's middle stands at least 19cqmin, every vocabulary picture at least 8, nothing
// passes the sheet's edge; Print pressed once, and the copy that prints measures the same under print media; then the
// sliders back at 100% give the middle more than 28cqmin (the default look is not the floor); no page error.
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
const CELLS = [{ id: 'block en-light', lang: 'en', dark: false, mode: '' }, { id: 'cursive he-dark', lang: 'he', dark: true, mode: 'mode=cursive&' }];
const LETTERS = ['alef', 'lamed', 'tzadi_sofit'];
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; if (!c) console.log('  FAIL ' + m); };
// The sheet in `sel`, in cqmin of that sheet: the middle's smaller side, the smallest vocabulary picture, and how far anything passes the edge.
const measure = (page, sel) => page.evaluate(sel => {
  const s = document.querySelector(sel); if (!s) return null;
  const S = s.getBoundingClientRect(), cq = Math.min(S.width, S.height) / 100, art = s.querySelector('.ll-cs-art'); if (!cq || !art) return null;
  const a = art.getBoundingClientRect(), pics = [...s.querySelectorAll('.ll-cs-pic')].map(p => p.getBoundingClientRect());
  const boxes = [a, ...pics, ...[...s.querySelectorAll('.ll-cs-he, .ll-cs-tr, .ll-cs-en, figcaption, .ll-cs-credit')].map(n => n.getBoundingClientRect())];
  return { art: Math.min(a.width, a.height) / cq, drawn: !!art.querySelector('svg'), pic: Math.min(...pics.map(p => Math.min(p.width, p.height))) / cq, pics: pics.length,
    past: Math.max(...boxes.map(r => Math.max(S.left - r.left, r.right - S.right, S.top - r.top, r.bottom - S.bottom))) / cq };
}, sel);
const browser = await chromium.launch();
for (const cell of CELLS) {
  const c = await browser.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' });
  await c.route('**/*', r => { const u = r.request().url(); return (u.startsWith(BASE) || u.startsWith('data:') || u.startsWith('blob:')) ? r.continue() : r.abort(); });
  await c.addInitScript(seed => { try { if (!sessionStorage.getItem('s830')) { sessionStorage.setItem('s830', '1'); for (const k in seed) localStorage.setItem(k, seed[k]); } } catch (e) {} window.__prints = 0; window.print = () => { window.__prints++; }; }, { hebrewBlender_lang: cell.lang, hebrewBlender_darkMode: cell.dark ? '1' : '0', hebrewLetterLearner_tourSeen: '1' });
  const page = await c.newPage(); page.setDefaultTimeout(8000); const errs = []; page.on('pageerror', e => errs.push(String(e).split('\n')[0]));
  for (const id of LETTERS) {
    const tag = cell.id + ' ' + id;
    await page.goto(BASE + '/letter_learner.html?' + cell.mode + 'letter=' + id + '&tab=coloring', { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => window.I18n && window.I18n.ready); await page.waitForTimeout(500);
    try { await page.waitForSelector('#llCsPreview .ll-cs-sheet', { timeout: 5000 }); } catch (e) { ok(false, tag + ': the Coloring sheet tab did not open'); continue; }
    await page.check('input[name="llCsOrient"][value="portrait"]'); await page.check('input[name="llCsPer"][value="1"]');
    const sliders = await page.locator('.ll-cs-size input[type="range"]').count();
    ok(sliders === 5, tag + ': five size sliders (' + sliders + ')');
    for (let i = 0; i < sliders; i++) { const r = page.locator('.ll-cs-size input[type="range"]').nth(i); await r.focus(); await page.keyboard.press('End'); }
    await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(250);
    const vals = await page.evaluate(() => [...document.querySelectorAll('.ll-cs-size input[type="range"]')].map(r => r.value).join(','));
    ok(vals === '150,150,150,150,150', tag + ': the sliders took the keyboard (' + vals + ')');
    const m = await measure(page, '#llCsPreview .ll-cs-sheet[data-orient="portrait"]');
    ok(!!m && m.drawn && m.pics === 4, tag + ': a portrait sheet with its middle and four pictures');
    if (!m) continue;
    ok(m.art >= 19, tag + `: at 150% the middle stands ${m.art.toFixed(1)}cqmin, want at least 19`);
    ok(m.pic >= 8, tag + `: the smallest vocabulary picture stands ${m.pic.toFixed(1)}cqmin, want at least 8`);
    ok(m.past <= 0.3, tag + `: nothing passes the sheet's edge (${m.past.toFixed(2)}cqmin)`);
    const before = await page.evaluate(() => window.__prints);
    await page.click('#llCsPrint'); await page.waitForFunction(n => window.__prints > n, before, { timeout: 8000 }).catch(() => {});
    ok(await page.evaluate(() => window.__prints) - before === 1, tag + ': Print fired once');
    await page.emulateMedia({ media: 'print' });
    const p = await measure(page, '#llCsPrintArea .ll-cs-sheet');
    ok(!!p && p.art >= 19 && p.past <= 0.3, tag + `: the copy that prints keeps its middle (${p ? p.art.toFixed(1) : 'none'}cqmin)`);
    await page.emulateMedia({ media: null });
    for (let i = 0; i < sliders; i++) { const r = page.locator('.ll-cs-size input[type="range"]').nth(i); await r.focus(); await page.keyboard.press('Home'); for (let k = 0; k < 10; k++) await page.keyboard.press('ArrowUp'); }   // Home = 50%, ten steps up = 100% (a left or right arrow turns with the UI's direction)
    await page.waitForTimeout(250);
    const back = await page.evaluate(() => [...document.querySelectorAll('.ll-cs-size input[type="range"]')].map(r => r.value).join(','));
    ok(back === '100,100,100,100,100', tag + ': the sliders went back to 100% (' + back + ')');
    const d = await measure(page, '#llCsPreview .ll-cs-sheet[data-orient="portrait"]');
    ok(!!d && d.art > 28 && d.pic > 16, tag + `: back at 100% the middle stands ${d ? d.art.toFixed(1) : '?'}cqmin and the pictures ${d ? d.pic.toFixed(1) : '?'} (the default look)`);
  }
  ok(errs.length === 0, cell.id + ': page errors ' + errs.join(' | '));
  await c.close();
}
await browser.close(); server.close();
console.log(`S830 portrait sheet keeps its letter: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
