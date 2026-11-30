#!/usr/bin/env node
// S773 (pass M's second fix-hunt, pattern flex-column-crushing-its-own-rows) — in full screen the generator's sidebar is
// a height-bound scrolling flex column, and the Quick start drawer (`overflow:hidden`, so a min-height floor of 0) took
// the whole squeeze: 31px of summary in a 2px box, in every language and window size, so Quick start vanished and could
// not be opened. The drawer is now `flex-shrink:0`.
//   1024×768, 1280×800, 800×700, 1920×1080 × EN / HE × light / dark: Full Screen by its real button; no sidebar child
//   is more than 3px shorter than its content (drawer closed and open); the summary opens the drawer by a real click;
//   at least one ready-made worksheet chip is then hit-testable at its centre; 0 page errors. Windowed, nothing in
//   the sidebar is squeezed either.
//
//   node scripts/loop/probes/S773-generator-quick-start-survives-full-screen.mjs     exit 1 on any failure
//   ROOT=<a git archive of another tree> runs that copy (the tree before S773 fails every cell)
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
const browser = await chromium.launch();
let fails = 0, cells = 0;
const report = (good, msg) => { cells++; if (!good) fails++; console.log(`${good ? 'PASS' : 'FAIL'} ${msg}`); };
const squeezed = page => page.evaluate(() => [...document.querySelectorAll('#appSidebar > *')]
  .filter(c => c.getBoundingClientRect().width && c.scrollHeight - c.getBoundingClientRect().height > 3)
  .map(c => `${c.id || c.className}: ${Math.round(c.getBoundingClientRect().height)}px for ${c.scrollHeight}`));
for (const [w, h] of [[1024, 768], [1280, 800], [800, 700], [1920, 1080]]) for (const lang of ['en', 'he']) for (const dark of [false, true]) {
  const tag = `${w}×${h} ${lang} ${dark ? 'dark' : 'light'}`;
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block', reducedMotion: 'reduce' });
  await ctx.route('**/*', r => { const u = r.request().url(); return (u.startsWith(BASE) || /^(data|blob):/.test(u)) ? r.continue() : r.abort(); });
  await ctx.addInitScript(([l, d]) => { try { localStorage.setItem('hebrewBlender_lang', l); localStorage.setItem('hebrewBlender_darkMode', d ? '1' : '0'); } catch (e) {} }, [lang, dark]);
  const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(String(e.message || e)));
  await page.goto(`${BASE}/hebrew_blend_generator.html`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.I18n && typeof window.toggleFullscreen === 'function', null, { timeout: 20000 });
  await page.evaluate(() => I18n.ready);
  await page.evaluate(() => document.querySelectorAll('.overlay.open').forEach(o => o.classList.remove('open')));
  await page.waitForTimeout(300);
  const win = await squeezed(page);
  report(!win.length, `${tag} windowed: squeezed ${win.length ? win.join(', ') : 'none'}`);
  await page.click('#fsBtn'); await page.waitForTimeout(300);
  const on = await page.evaluate(() => document.body.classList.contains('fullscreen'));
  report(on, `${tag} Full Screen is on`);
  const fs1 = await squeezed(page);
  report(!fs1.length, `${tag} full screen, Quick start closed: squeezed ${fs1.length ? fs1.join(', ') : 'none'}`);
  let opened = false;
  try { await page.locator('#quickStartDrawer > summary').click({ timeout: 2000 }); opened = await page.evaluate(() => document.getElementById('quickStartDrawer').open); } catch (e) {}
  report(opened, `${tag} full screen: the Quick start summary opens the drawer by a click`);
  await page.waitForTimeout(150);
  const fs2 = await squeezed(page);
  report(!fs2.length, `${tag} full screen, Quick start open: squeezed ${fs2.length ? fs2.join(', ') : 'none'}`);
  const chips = await page.evaluate(() => [...document.querySelectorAll('#sidebarQuickStartsRow button')].filter(b => {
    const r = b.getBoundingClientRect(); if (!r.width) return false; const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return t && b.contains(t); }).length);
  report(chips > 0, `${tag} full screen: ${chips} ready-made worksheet chips hit-testable`);
  report(!errs.length, `${tag} page errors ${errs.length} ${errs.join(' | ')}`);
  await ctx.close();
}
await browser.close(); server.close();
console.log(`\n${cells - fails} / ${cells} checks pass`);
process.exit(fails ? 1 : 0);
