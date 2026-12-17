#!/usr/bin/env node
// S833 (review) — the dictionary's "Letters taught so far" and its everyday-spelling search, at their edges.
//   all     — every tile picked filters nothing out, in both tav modes (no letter of the corpus is beyond a pick).
//   tav     — the dagesh-tav switch turned off keeps Tav in the taught set (it dropped it: 13 words became 5).
//   shoresh — the "not spelled that way here" line is the Words list's: Shoresh mode does not show it.
//   short   — a two-letter skeleton (חייל → ח־ל) matches only words the query spells with ו / י added, alone or in a
//             phrase (it matched 185 words holding ח־ל); three letters keep the wider match (כיתה → כִּתָּה).
//   latin   — a query with a Latin word in it gets no everyday-spelling match (the Latin part was silently set aside).
//   paper   — in print the line sits under the print header, not above the sheet's own title.
//   spoken  — the line is said once through the page's live region when it applies (the count alone, "2 words",
//             does not say the words are other spellings), and not again while the same search stands.
//   phone   — the "Every word must have:" menu is 16px under a coarse pointer, like the page's other fields (at 12px an
//             iPhone zooms the page when it is tapped), and still 12px with a mouse.
//   tile    — a chosen letter tile reads as chosen: a real click on a "Letters taught so far" tile changes its picture in
//             the dark theme (its navy fill was 1.04:1 from the tile beside it: 6 on the mean channel difference, now 27)
//             and in forced colours, light and dark (0: Canvas on Canvas either way; now the selection pair), and the
//             light theme is the control (unchanged, 152). Clips are decoded in the page's own canvas.
//
//   node scripts/loop/probes/S833-dictionary-taught-and-everyday-edges.mjs   exit 1 on a failing cell or a page error
//   ROOT=<a git archive of the tree> runs another copy.
import pkg from '/opt/node22/lib/node_modules/playwright/index.js';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const { chromium, devices } = pkg;
const ROOT = process.env.ROOT || path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..', '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ttf': 'font/ttf', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch();
let fail = 0, n = 0;
const check = (name, ok, detail) => { n++; if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${ok ? '' : ' — ' + JSON.stringify(detail)}`); };
const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 1280, height: 900 } });
await ctx.addInitScript(() => { try { localStorage.setItem('hebrewBlender_lang', 'en'); } catch (e) {} });
const p = await ctx.newPage(); const errs = [];
p.on('pageerror', (e) => errs.push(String(e)));
await p.route('**/*', (r) => (r.request().url().startsWith(BASE) || /^(data|blob):/.test(r.request().url())) ? r.continue() : r.abort());
await p.goto(`${BASE}/hebrew_dictionary.html`, { waitUntil: 'load' });
await p.waitForFunction(() => typeof ALL_WORDS !== 'undefined' && ALL_WORDS.length > 10000 && _wordsReady, null, { timeout: 30000 });
await p.evaluate(() => document.querySelectorAll('.overlay.open').forEach((o) => o.classList.remove('open')));
const pickAll = () => p.evaluate(() => { document.querySelectorAll('#pgTaught .lpt').forEach((t) => { if (!t.classList.contains('selected')) t.click(); }); const r = filtered.length; clearTaughtLetters(); return r; });
const total = await p.evaluate(() => { onFilter(); return filtered.length; });
const all = await pickAll();
await p.evaluate(() => setDictDageshTav(true)); const allDt = await pickAll();
check('all: every tile picked keeps every word (plain tav, then dagesh tav)', total > 10000 && all === total && allDt === total, { total, all, allDt });
const tav = await p.evaluate(() => { const pick = (h) => [...document.querySelectorAll('#pgTaught .lpt')].find((t) => t.dataset.h === h).click();
  ['א', 'ב', 'תּ'].forEach(pick); const on = filtered.length; setDictDageshTav(false); const r = { on, off: filtered.length, set: [...taughtLetterFilter].join(' '), sel: document.querySelectorAll('#pgTaught .lpt.selected').length }; clearTaughtLetters(); return r; });
check('tav: the dagesh-tav switch off keeps Tav among the taught letters', tav.on > 0 && tav.off === tav.on && tav.set === 'א ב ת' && tav.sel === 3, tav);
const search = async (q) => { await p.fill('#searchInput', q); await p.evaluate(() => onFilter()); await p.waitForTimeout(150);
  return p.evaluate(() => ({ n: filtered.length, skel: _dictSkelQuery, top: filtered.slice(0, 3).map((w) => w.word), words: filtered.map((w) => w.bareWords || w.bare), shown: !document.getElementById('everydayNote').hidden && getComputedStyle(document.getElementById('everydayNote')).display !== 'none' })); };
const said = []; await p.exposeFunction('__said', (t) => said.push(t));
await p.evaluate(() => new MutationObserver(() => window.__said(document.getElementById('a11yStatus').textContent)).observe(document.getElementById('a11yStatus'), { childList: true, characterData: true, subtree: true }));
await search('ילד');
const kita = await search('כיתה');
await search('כיתה'); await p.waitForTimeout(150);
check('spoken: the line is said once when it applies, not for a word found as typed', said.length === 1 && said[0] === await p.evaluate(() => document.getElementById('everydayNote').textContent), said);
check('short: כיתה (three letters left) still finds כִּתָּה, with its line', kita.skel === 'כתה' && kita.top[0] === 'כִּתָּה' && kita.shown, { n: kita.n, skel: kita.skel, top: kita.top });
const drops = (from, to) => { let j = 0; for (const ch of from) { if (j < to.length && ch === to[j]) j++; else if (ch !== 'ו' && ch !== 'י') return false; } return j === to.length; };
const hayal = await search('חייל');
const loose = hayal.words.filter((w) => !w.split(' ').some((x) => { const y = x.replace(/[^א-ת]/g, ''); return y.length >= 2 && drops('חייל', y); }));
check('short: חייל (two letters left) lists only words it spells with ו / י added', hayal.skel === 'חל' && hayal.n > 0 && hayal.n < 40 && loose.length === 0 && hayal.top.includes('חַיָּל'), { n: hayal.n, top: hayal.top, loose: loose.slice(0, 5) });
const latin = await search('kita כיתה');
check('latin: a query holding a Latin word gets no everyday-spelling match', latin.n === 0 && !latin.skel && !latin.shown, { n: latin.n, skel: latin.skel });
await search('כיתה');
await p.evaluate(() => setDictMode('shoresh')); await p.waitForTimeout(300);
const inShoresh = await p.evaluate(() => getComputedStyle(document.getElementById('everydayNote')).display);
await p.evaluate(() => setDictMode('words')); await p.waitForTimeout(300);
const back = await p.evaluate(() => !document.getElementById('everydayNote').hidden && getComputedStyle(document.getElementById('everydayNote')).display !== 'none');
check('shoresh: the line is hidden in Shoresh mode and back in Words', inShoresh === 'none' && back, { inShoresh, back });
await p.evaluate(() => { fillPrintHead(); document.getElementById('printHead').hidden = false; });
await p.emulateMedia({ media: 'print' });
const paper = await p.evaluate(() => ({ note: document.getElementById('everydayNote').getBoundingClientRect().top, head: document.getElementById('printHead').getBoundingClientRect().bottom }));
await p.emulateMedia({ media: 'screen' });
check('paper: the line prints under the print header', paper.note >= paper.head - 0.5, paper);
check('0 page errors', errs.length === 0, errs);
{ // the must-have vowel menu on a phone
  const desk = await p.evaluate(() => getComputedStyle(document.getElementById('mustVowelSel')).fontSize);
  const sizes = [];
  for (const name of ['iPhone 13', 'Pixel 7']) {
    const c2 = await browser.newContext({ ...devices[name], serviceWorkers: 'block' });
    const p2 = await c2.newPage(); const e2 = [];
    p2.on('pageerror', (e) => e2.push(String(e)));
    await p2.route('**/*', (r) => (r.request().url().startsWith(BASE) || /^(data|blob):/.test(r.request().url())) ? r.continue() : r.abort());
    await p2.goto(`${BASE}/hebrew_dictionary.html`, { waitUntil: 'load' }); await p2.waitForTimeout(600);
    sizes.push(await p2.evaluate(() => ({ coarse: matchMedia('(pointer:coarse)').matches, px: parseFloat(getComputedStyle(document.getElementById('mustVowelSel')).fontSize) })));
    if (e2.length) sizes.push({ errs: e2 });
    await c2.close();
  }
  check('phone: the must-have vowel menu is 16px under a coarse pointer, 12px with a mouse', sizes.length === 2 && sizes.every((x) => x.coarse && x.px >= 16) && desk === '12px', { sizes, desk });
}
{ // a chosen letter tile, by its picture
  const diff = (page, x, y) => page.evaluate(async ([x, y]) => {
    const load = (v) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = 'data:image/png;base64,' + v; });
    const [A, B] = await Promise.all([load(x), load(y)]); const c = document.createElement('canvas'); c.width = A.width; c.height = A.height; const g = c.getContext('2d');
    g.drawImage(A, 0, 0); const da = g.getImageData(0, 0, c.width, c.height).data; g.clearRect(0, 0, c.width, c.height); g.drawImage(B, 0, 0); const db = g.getImageData(0, 0, c.width, c.height).data;
    let t = 0; for (let i = 0; i < da.length; i += 4) t += Math.abs(da[i] - db[i]) + Math.abs(da[i + 1] - db[i + 1]) + Math.abs(da[i + 2] - db[i + 2]); return t / (da.length / 4) / 3;
  }, [x.toString('base64'), y.toString('base64')]);
  for (const [label, forced, scheme, dark, floor] of [['light theme (the control)', 'none', 'light', 0, 50], ['dark theme', 'none', 'dark', 1, 17], ['forced colours, light', 'active', 'light', 0, 50], ['forced colours, dark', 'active', 'dark', 1, 50]]) {
    const c3 = await browser.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block', colorScheme: scheme, forcedColors: forced });
    await c3.addInitScript((d) => { try { localStorage.setItem('hebrewBlender_lang', 'en'); localStorage.setItem('hebrewBlender_darkMode', d ? '1' : '0'); } catch (e) {} }, dark);
    const p3 = await c3.newPage(); const e3 = [];
    p3.on('pageerror', (e) => e3.push(String(e)));
    await p3.route('**/*', (r) => (r.request().url().startsWith(BASE) || /^(data|blob):/.test(r.request().url())) ? r.continue() : r.abort());
    await p3.goto(`${BASE}/hebrew_dictionary.html`, { waitUntil: 'load' });
    await p3.waitForFunction(() => document.querySelectorAll('#pgTaught .lpt').length > 0, null, { timeout: 30000 }); await p3.waitForTimeout(600);
    await p3.evaluate(() => { const sec = document.getElementById('pgTaught').closest('.pos-sec'); sec.querySelector('.pos-sec-hdr').click(); sec.scrollIntoView({ block: 'center' }); });
    await p3.waitForTimeout(300);
    const tile = p3.locator('#pgTaught .lpt').nth(5); const bb = await tile.boundingBox();
    const clip = { x: bb.x - 3, y: bb.y - 3, width: bb.width + 6, height: bb.height + 6 };
    await p3.mouse.move(2, 2); await p3.waitForTimeout(150); const before = await p3.screenshot({ clip });
    await tile.click(); await p3.mouse.move(2, 2); await p3.waitForTimeout(450); const after = await p3.screenshot({ clip });
    await tile.hover(); await p3.waitForTimeout(300); const hovered = await p3.screenshot({ clip });
    const d = await diff(p3, before, after), dh = await diff(p3, before, hovered), sel = await tile.evaluate((t) => t.classList.contains('selected') && t.getAttribute('aria-pressed') === 'true');
    check(`tile: a chosen letter tile reads as chosen — ${label}`, sel && d > floor && dh > floor && !e3.length, { changed: +d.toFixed(1), hovered: +dh.toFixed(1), floor, sel, errs: e3 });
    await c3.close();
  }
}
await browser.close(); server.close();
console.log(`${n - fail} / ${n}`);
process.exit(fail ? 1 : 0);
