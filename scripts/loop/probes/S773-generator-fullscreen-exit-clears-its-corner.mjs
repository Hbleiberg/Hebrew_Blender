#!/usr/bin/env node
// S773 (the S704 H P4, pattern logical-inset-mirrors-onto-pinned-content) — the generator's full-screen #fsExitBtn is
// pinned to the physical top right, and what starts there ran under it: left to right the zoom bar's end (the slider
// and the zoom %), in Hebrew the Quick start drawer of the sidebar on the right (its summary and first chip) or, with
// the sidebar hidden, the zoom bar's start, and at phone width (stacked) the sidebar's top in both UIs. In full
// screen the zoom bar now stops 132px short of that edge and a sidebar there starts 78px down.
//   600×800, 800×700, 1024×768, 1280×800, 1920×1080 × EN / HE × light / dark × sidebar shown (Quick start closed and
//   open) / hidden: Full Screen by its real button; no leaf text or control has any of 25 sample points of its overlap
//   with the plate under it (elementFromPoint); 0 page errors.
//
//   node scripts/loop/probes/S773-generator-fullscreen-exit-clears-its-corner.mjs     exit 1 on any failure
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
const covered = page => page.evaluate(() => {
  const ex = document.getElementById('fsExitBtn'), b = ex.getBoundingClientRect();
  if (!document.body.classList.contains('fullscreen') || !b.width) return null;   // the handle must resolve
  const leaf = el => el.matches('button,a,input,select,summary,[role=button],label') || [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
  const hits = [];
  for (const el of document.body.querySelectorAll('*')) {
    if (el === ex || ex.contains(el) || !leaf(el)) continue;
    const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue;
    const ix = Math.min(r.right, b.right) - Math.max(r.left, b.left), iy = Math.min(r.bottom, b.bottom) - Math.max(r.top, b.top);
    if (ix <= 0 || iy <= 0) continue;
    let n = 0;
    for (let fx = 0.1; fx < 1; fx += 0.2) for (let fy = 0.1; fy < 1; fy += 0.2) {
      const t = document.elementFromPoint(Math.max(r.left, b.left) + ix * fx, Math.max(r.top, b.top) + iy * fy); if (t && (t === ex || ex.contains(t))) n++; }
    if (n) hits.push(`${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''} "${(el.textContent || el.value || '').trim().slice(0, 20)}"`);
  }
  return hits;
});
for (const [w, h] of [[600, 800], [800, 700], [1024, 768], [1280, 800], [1920, 1080]]) for (const lang of ['en', 'he']) for (const dark of [false, true]) for (const sb of ['shown', 'hidden']) {
  const tag = `${w}×${h} ${lang} ${dark ? 'dark' : 'light'} sidebar ${sb}`;
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block', reducedMotion: 'reduce' });
  await ctx.route('**/*', r => { const u = r.request().url(); return (u.startsWith(BASE) || /^(data|blob):/.test(u)) ? r.continue() : r.abort(); });
  await ctx.addInitScript(([l, d]) => { try { localStorage.setItem('hebrewBlender_lang', l); localStorage.setItem('hebrewBlender_darkMode', d ? '1' : '0'); } catch (e) {} }, [lang, dark]);
  const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(String(e.message || e)));
  await page.goto(`${BASE}/hebrew_blend_generator.html`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.I18n && typeof window.toggleFullscreen === 'function' && typeof window.toggleSidebar === 'function', null, { timeout: 20000 });
  await page.evaluate(() => I18n.ready);
  await page.evaluate(() => document.querySelectorAll('.overlay.open').forEach(o => o.classList.remove('open')));
  await page.waitForTimeout(300);
  await page.click('#fsBtn'); await page.waitForTimeout(300);
  if (sb === 'hidden') { await page.evaluate(() => toggleSidebar()); await page.waitForTimeout(200); }
  const a = await covered(page);
  report(Array.isArray(a) && !a.length, `${tag}: under the Exit plate ${a === null ? 'NO PLATE' : a.length ? a.join(', ') : 'nothing'}`);
  if (sb === 'shown') {
    await page.evaluate(() => { document.getElementById('quickStartDrawer').open = true; }); await page.waitForTimeout(150);
    const b = await covered(page);
    report(Array.isArray(b) && !b.length, `${tag}, Quick start open: under the Exit plate ${b === null ? 'NO PLATE' : b.length ? b.join(', ') : 'nothing'}`);
  }
  report(!errs.length, `${tag} page errors ${errs.length} ${errs.join(' | ')}`);
  await ctx.close();
}
await browser.close(); server.close();
console.log(`\n${cells - fails} / ${cells} checks pass`);
process.exit(fails ? 1 : 0);
