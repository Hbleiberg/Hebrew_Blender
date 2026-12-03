#!/usr/bin/env node
// S805 (pass C) — Flash Cards' card-sheet menu closes itself when the page scrolls or the window resizes (it is placed
// against its button). With the keyboard inside it, ↓ / ↑ / Page Down scroll the page (its switches and its Print
// button take none of those keys), so the menu closed under the focus: the focus fell to <body> and the next Tab
// left the page. Now a close by scroll or resize hands the focus back to "Print sheet", without scrolling back.
//   Per cell EN light 1280×900 / HE dark 800×900 / EN dark 390×844, by real keys (Tab to the button from Start, Enter):
//   (1) Enter opens the menu, its first switch focused; (2) ↓ scrolls the page and closes the menu: aria-expanded
//   false, the focus on the button, the page not scrolled back; (3) Tab from there reaches a control of the page,
//   never <body>; (4) Page Down: the same; (5) a resize while the focus is inside: the same; (6) control: Escape still
//   closes back to the button; (7) control: an outside click closes it and keeps its own target (the focus is not
//   pulled to the button); 0 page errors.
//
//   node scripts/loop/probes/S805-flash-sheet-menu-scroll-keeps-the-focus.mjs     exit 1 on any failure
//   ROOT=<a git archive of another tree> runs that copy (the tree before S805 fails (2)–(5))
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
for (const [name, w, h, lang, dark] of [['EN light 1280', 1280, 900, 'en', false], ['HE dark 800', 800, 900, 'he', true], ['EN dark 390', 390, 844, 'en', true]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block', colorScheme: dark ? 'dark' : 'light' });
  await ctx.addInitScript(([lang, dark]) => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('hebrewBlender_lang', lang); localStorage.setItem('hebrewBlender_darkMode', dark ? '1' : '0'); } }, [lang, dark]);
  const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(String(e.message || e)));
  await page.route('**/*', r => { const u = r.request().url(); return (u.startsWith(BASE) || /^(data|blob):/.test(u)) ? r.continue() : r.abort(); });
  await page.goto(`${BASE}/flash_cards.html`, { waitUntil: 'load' });
  await page.waitForSelector('#startBtn'); await page.waitForTimeout(1000);
  const tag = s => `${name} ${s}`;
  const st = () => page.evaluate(() => ({ open: !document.getElementById('sheetMenu').hidden, exp: document.getElementById('printSheetBtn').getAttribute('aria-expanded'), act: document.activeElement.id || document.activeElement.tagName, y: Math.round(scrollY) }));
  const openByKeys = async () => {
    // each step from the page top with the menu shut (at the page's foot Page Down scrolls nothing, and Enter on an
    // open menu's button closes it)
    await page.evaluate(() => { if (!document.getElementById('sheetMenu').hidden) closeSheetMenu(); scrollTo(0, 0); document.getElementById('startBtn').focus(); });
    await page.keyboard.press('Tab'); await page.waitForTimeout(500);   // the browser's focus scroll settles first, as for a person
    await page.keyboard.press('Enter'); await page.waitForTimeout(300);
    return st();
  };
  // (1)
  let s = await openByKeys();
  report(s.open && s.exp === 'true' && s.act === 'sheetDuplexToggle', tag(`(1) Enter opens the menu into its first switch ${JSON.stringify(s)}`));
  // (2)
  await page.keyboard.press('ArrowDown'); await page.waitForTimeout(400);
  const s2 = await st();
  report(!s2.open && s2.exp === 'false' && s2.act === 'printSheetBtn' && s2.y > s.y, tag(`(2) ↓ scrolls and closes, the focus back on the button, not scrolled back ${JSON.stringify(s2)} (opened at y ${s.y})`));
  // (3)
  await page.keyboard.press('Tab'); await page.waitForTimeout(200);
  const a3 = await page.evaluate(() => document.activeElement === document.body ? 'BODY' : document.activeElement.id || document.activeElement.tagName);
  report(a3 !== 'BODY', tag(`(3) Tab from there reaches a control: ${a3}`));
  // (4)
  s = await openByKeys();
  await page.keyboard.press('PageDown'); await page.waitForTimeout(500);
  const s4 = await st();
  report(s.open && !s4.open && s4.act === 'printSheetBtn' && s4.y > s.y, tag(`(4) Page Down: closed, the focus on the button, not scrolled back ${JSON.stringify(s4)} (opened ${JSON.stringify(s)}, max y ${await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)})`));
  // (5)
  s = await openByKeys();
  await page.setViewportSize({ width: w - 40, height: h }); await page.waitForTimeout(400);
  const s5 = await st();
  report(s.open && !s5.open && s5.act === 'printSheetBtn', tag(`(5) a resize: closed, the focus on the button ${JSON.stringify(s5)}`));
  await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(300);
  // (6) control
  s = await openByKeys();
  await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  const s6 = await st();
  report(s.open && !s6.open && s6.act === 'printSheetBtn', tag(`(6) control: Escape closes back to the button ${JSON.stringify(s6)}`));
  // (7) control: an outside click keeps its own target
  s = await openByKeys();
  const box = await page.locator('#screenSetup h2, #screenSetup .panel-title').first().boundingBox();
  await page.mouse.click(box.x + 4, box.y + box.height / 2); await page.waitForTimeout(300);
  const s7 = await st();
  report(s.open && !s7.open && s7.act !== 'printSheetBtn', tag(`(7) control: an outside click closes it and leaves the focus where it fell ${JSON.stringify(s7)}`));
  report(errors.length === 0, tag(`page errors ${errors.length} ${errors.join(' | ')}`));
  await ctx.close();
}
await browser.close(); server.close();
console.log(`\n${cells - fails} / ${cells}`);
process.exit(fails ? 1 : 0);
