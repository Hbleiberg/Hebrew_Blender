#!/usr/bin/env node
// S806 (pattern popup-closed-by-scroll-drops-focus, its third carrier) — the dashboard week editor's ⋯ day menu
// closes itself when anything scrolls or the window resizes (it is placed against its ⋯). Its own keys (↓ / ↑ / Tab /
// Escape) keep the keyboard, but Page Down and End scroll, and a resize (a rotation) closes it too: the menu was removed
// under the focus, which fell to <body>, outside the editor's Tab trap. Now a close by scroll or resize hands the focus
// back to the ⋯, without scrolling back.
//   Per cell EN light 1280×640 / HE dark 800×640 / EN dark 1280×640 (short, so the editor scrolls), the editor opened
//   and six periods added by its Add period button, by real keys on the first day's ⋯: (1) Enter opens the menu into its first item; (2) Page Down scrolls and closes
//   it: aria-expanded false, the focus on that ⋯, not scrolled back, and Tab from there stays in the editor; (3) End:
//   the same; (4) a resize: the same; (5) control: ↓ keeps it open and moves inside; (6) control: Escape closes back to
//   the ⋯, the editor still open; (7) control: an outside click closes it and leaves the focus where it fell (not on
//   the ⋯); (8) control: an item chosen by keys (Clear the day) closes it, the focus on the same day's ⋯; 0 page errors.
//
//   node scripts/loop/probes/S806-dashboard-day-menu-scroll-keeps-the-focus.mjs     exit 1 on any failure
//   ROOT=<a git archive of another tree> runs that copy (the tree before S806 fails (2)–(4): 18 / 27)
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
for (const [name, w, lang, dark] of [['EN light 1280', 1280, 'en', false], ['HE dark 800', 800, 'he', true], ['EN dark 1280', 1280, 'en', true]]) {
  const h = 640;
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block', colorScheme: dark ? 'dark' : 'light' });
  await ctx.addInitScript(([lang, dark]) => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('hebrewBlender_lang', lang); localStorage.setItem('hebrewBlender_darkMode', dark ? '1' : '0'); localStorage.setItem('hebrewDashboard_setupSeen', '1'); } }, [lang, dark]);
  const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(String(e.message || e)));
  page.on('dialog', d => d.accept().catch(() => {}));
  await page.route('**/*', r => { const u = r.request().url(); return (u.startsWith(BASE) || /^(data|blob):/.test(u)) ? r.continue() : r.abort(); });
  await page.goto(`${BASE}/classroom_dashboard.html`, { waitUntil: 'load' }); await page.waitForTimeout(1500);
  const tag = s => `${name} ${s}`;
  await page.evaluate(() => { document.querySelectorAll('.fr-backdrop.open, .overlay.open').forEach(o => o.classList.remove('open')); if (typeof frSkip === 'function') try { frSkip(); } catch (e) {} });
  await page.evaluate(() => openWeekEditor()); await page.waitForTimeout(500);
  for (let i = 0; i < 6; i++) { await page.click('#swmAddPeriod'); await page.waitForTimeout(80); }   // a week of six periods: the grid, and a box that scrolls
  await page.waitForTimeout(300);
  const BTN = '#swmModal .swm-daymenu-btn';
  if (!(await page.locator(BTN).first().isVisible())) { report(false, tag('the first day\'s ⋯ is visible (harness)')); await ctx.close(); continue; }
  const st = () => page.evaluate((BTN) => {
    const a = document.activeElement, b = document.querySelector(BTN), m = document.getElementById('swmModal');
    return { menu: !!document.querySelector('body > .ft-move-menu'), exp: b && b.getAttribute('aria-expanded'), onBtn: a === b, act: a === document.body ? 'BODY' : (a.getAttribute('role') || a.className || a.tagName), y: Math.round(scrollY), my: Math.round(m.scrollTop), editor: m.classList.contains('open') };
  }, BTN);
  const openByKeys = async () => {
    await page.evaluate(() => { if (typeof closeWeekDayMenu === 'function') closeWeekDayMenu(); scrollTo(0, 0); document.getElementById('swmModal').scrollTop = 0; });
    await page.locator(BTN).first().focus(); await page.waitForTimeout(400);
    await page.keyboard.press('Enter'); await page.waitForTimeout(300);
    return st();
  };
  const scrolled = (a, b) => b.y > a.y || b.my > a.my;
  // (1)
  let s = await openByKeys();
  report(s.menu && s.exp === 'true' && s.act === 'menuitem', tag(`(1) Enter opens the menu into its first item ${JSON.stringify(s)}`));
  // (2), (3)
  for (const [n, key] of [['(2)', 'PageDown'], ['(3)', 'End']]) {
    s = await openByKeys();
    await page.keyboard.press(key); await page.waitForTimeout(500);
    const t = await st();
    await page.keyboard.press('Tab'); await page.waitForTimeout(150);
    const inEditor = await page.evaluate(() => document.activeElement !== document.body && !!document.activeElement.closest('#swmModal'));
    report(s.menu && scrolled(s, t) && !t.menu && t.exp === 'false' && t.onBtn && inEditor, tag(`${n} ${key}: scrolled, closed, the focus on ⋯, not scrolled back; Tab stays in the editor (${inEditor}) ${JSON.stringify(t)} (opened at ${s.y}/${s.my})`));
  }
  // (4)
  s = await openByKeys();
  await page.setViewportSize({ width: w - 40, height: h }); await page.waitForTimeout(500);
  const s4 = await st();
  report(s.menu && !s4.menu && s4.onBtn, tag(`(4) a resize: closed, the focus on ⋯ ${JSON.stringify(s4)}`));
  await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(300);
  // (5) control
  s = await openByKeys();
  const f0 = await page.evaluate(() => document.activeElement.textContent);
  await page.keyboard.press('ArrowDown'); await page.waitForTimeout(150);
  const s5 = await st(); const f1 = await page.evaluate(() => document.activeElement.textContent);
  report(s5.menu && s5.act === 'menuitem' && f0 !== f1, tag(`(5) control: ↓ keeps it open, ${f0.trim()} → ${f1.trim()}`));
  // (6) control
  await page.keyboard.press('Escape'); await page.waitForTimeout(250);
  const s6 = await st();
  report(!s6.menu && s6.onBtn && s6.editor, tag(`(6) control: Escape closes back to ⋯, the editor open ${JSON.stringify(s6)}`));
  // (7) control: an outside click
  s = await openByKeys();
  const box = await page.locator('#swmTitle').boundingBox();
  await page.mouse.click(box.x + 4, box.y + box.height / 2); await page.waitForTimeout(300);
  const s7 = await st();
  report(s.menu && !s7.menu && !s7.onBtn, tag(`(7) control: an outside click closes it and leaves the focus where it fell ${JSON.stringify(s7)}`));
  // (8) control: the last item (Clear the day) by keys
  s = await openByKeys();
  await page.keyboard.press('ArrowUp'); await page.waitForTimeout(100);
  const item = await page.evaluate(() => document.activeElement.textContent.trim());
  await page.keyboard.press('Enter'); await page.waitForTimeout(400);
  const s8 = await page.evaluate((BTN) => { const a = document.activeElement; return { menu: !!document.querySelector('body > .ft-move-menu'), onFirstDayBtn: a === document.querySelector(BTN) }; }, BTN);
  report(s.menu && !s8.menu && s8.onFirstDayBtn, tag(`(8) control: "${item}" by keys closes it, the focus on the same day's ⋯ ${JSON.stringify(s8)}`));
  report(errors.length === 0, tag(`page errors ${errors.length} ${errors.join(' | ')}`));
  await ctx.close();
}
await browser.close(); server.close();
console.log(`\n${cells - fails} / ${cells}`);
process.exit(fails ? 1 : 0);
