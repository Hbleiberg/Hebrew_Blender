#!/usr/bin/env node
// S804 (pass D) — in the Trope Atlas a press on a chip that is already pressed (the Grid or Stacked view the table is
// in, All while every reading shows) changes nothing, so it rebuilds nothing: before, it redrew all ~1,200 staffs
// (a 250–320 ms freeze on a desktop, 1.2–1.5 s at 4× CPU) and the view chips stopped a figure that was singing.
//   Per cell EN light 1280×900 (fresh profile) / HE dark 800×900 / EN light 390×844, by real clicks:
//   (1) the longest figure in the table sings; (2) Grid, pressed → the same table (a marked staff survives), still
//   singing; (3) All, pressed → the same table, still singing; (4) control: Stacked → the table rebuilt as cards
//   (the press works and, by design, stops the figure); (5) Stacked, pressed → the same cards; (6) control: one
//   reading's chip → rebuilt with fewer staffs, then All → every staff back; (7) Grid → rebuilt as the grid;
//   0 page errors. The long tasks of each press are printed (not asserted: they are the machine's).
//
//   node scripts/loop/probes/S804-atlas-pressed-chip-keeps-the-table.mjs     exit 1 on any failure
//   ROOT=<a git archive of another tree> runs that copy (the tree before S804 fails (2), (3) and (5))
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
  await ctx.addInitScript(() => { window.__lt = []; try { new PerformanceObserver(l => { for (const e of l.getEntries()) window.__lt.push({ s: e.startTime, d: e.duration }); }).observe({ type: 'longtask', buffered: true }); } catch (e) {} });
  const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(String(e.message || e)));
  await page.route('**/*', r => { const u = r.request().url(); return (u.startsWith(BASE) || /^(data|blob):/.test(u)) ? r.continue() : r.abort(); });
  await page.goto(`${BASE}/trope_atlas.html`, { waitUntil: 'load' });
  await page.waitForFunction(() => document.querySelectorAll('#atTable svg.tu-pstaff').length > 50 && document.querySelector('#atGroups button'), null, { timeout: 60000 });
  await page.waitForTimeout(800);
  const tag = s => `${name} ${s}`;
  const st = () => page.evaluate(() => ({
    kept: !!document.querySelector('#atTable svg[data-probe804]'), staffs: document.querySelectorAll('#atTable svg.tu-pstaff').length,
    cards: document.querySelectorAll('#atTable .at-card').length, grid: document.getElementById('atTable').classList.contains('at-grid'),
    pressed: [document.getElementById('atViewGrid').getAttribute('aria-pressed'), document.getElementById('atViewCards').getAttribute('aria-pressed'), document.querySelector('#atGroups button').getAttribute('aria-pressed')].join('/'),
    singing: typeof SING === 'object' ? SING.id : '(no SING)', pressedSing: document.querySelectorAll('#atTable .at-sing[aria-pressed="true"]').length }));
  const mark = () => page.evaluate(() => { document.querySelector('#atTable svg.tu-pstaff').dataset.probe804 = '1'; return performance.now(); });
  const tasks = t0 => page.evaluate(t0 => window.__lt.filter(e => e.s >= t0).map(e => Math.round(e.d)), t0);
  const press = async (sel) => { const t0 = await mark(); await page.locator(sel).click(); await page.waitForTimeout(450); return { ...(await st()), lt: await tasks(t0) }; };
  // (1) the longest figure sings (most notes), by its own button
  const idx = await page.evaluate(() => { const b = [...document.querySelectorAll('#atTable .at-sing')]; let best = 0, n = -1; b.forEach((x, i) => { const c = x.parentElement.querySelectorAll('.tu-pn').length; if (c > n) { n = c; best = i; } }); return best; });
  await page.locator('#atTable .at-sing').nth(idx).click(); await page.waitForTimeout(200);
  let r = await st(); const id = r.singing;
  report(!!id && id !== '(no SING)' && r.pressedSing === 1, tag(`(1) a figure sings: ${id}, ${r.pressedSing} button pressed, ${r.staffs} staffs, view ${r.pressed}`));
  r = await press('#atViewGrid');
  report(r.kept && r.grid && r.singing === id && r.pressedSing === 1, tag(`(2) Grid, pressed → table ${r.kept ? 'kept' : 'REBUILT'}, ${r.singing === id ? 'still singing' : 'singing ' + r.singing} (tasks ${JSON.stringify(r.lt)})`));
  r = await press('#atGroups button >> nth=0');
  report(r.kept && r.singing === id && r.pressedSing === 1, tag(`(3) All, pressed → table ${r.kept ? 'kept' : 'REBUILT'}, ${r.singing === id ? 'still singing' : 'singing ' + r.singing} (tasks ${JSON.stringify(r.lt)})`));
  r = await press('#atViewCards');
  report(!r.kept && !r.grid && r.cards > 0 && r.pressed.startsWith('false/true') && r.singing === null, tag(`(4) control: Stacked → rebuilt as ${r.cards} cards, view ${r.pressed}, the figure ${r.singing === null ? 'stopped' : 'still ' + r.singing} (tasks ${JSON.stringify(r.lt)})`));
  r = await press('#atViewCards');
  report(r.kept && r.cards > 0 && r.pressed.startsWith('false/true'), tag(`(5) Stacked, pressed → cards ${r.kept ? 'kept' : 'REBUILT'} (tasks ${JSON.stringify(r.lt)})`));
  const all = r.staffs;
  r = await press('#atGroups button >> nth=1');
  const one = r;
  r = await press('#atGroups button >> nth=0');
  report(!one.kept && one.staffs > 0 && one.staffs < all && !r.kept && r.staffs === all && r.pressed.endsWith('/true'), tag(`(6) control: one reading → ${one.staffs} of ${all} staffs; All → ${r.staffs}, All ${r.pressed.split('/')[2]}`));
  r = await press('#atViewGrid');
  report(!r.kept && r.grid && r.pressed.startsWith('true/false') && r.staffs === all, tag(`(7) control: Grid → rebuilt as the grid, ${r.staffs} staffs`));
  report(!errors.length, tag(`page errors: ${errors[0] || 0}`));
  await ctx.close();
}
await browser.close(); server.close();
console.log(`${cells - fails}/${cells} passed`); process.exit(fails ? 1 : 0);
