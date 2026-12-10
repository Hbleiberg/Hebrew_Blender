#!/usr/bin/env node
// S824 — the IvritSuite lockup in a light contrast theme (forced colours on a light ground).
// The header and the footer are navy bars and the lockup's wordmark is drawn cream for them. Forced colours replace the
// bars' ground with the system's: on a light one "Ivrit" was cream on white (about 1.06:1) on every page. The shared
// header-icons block now gives the picture a navy plate there, and only there.
//
// Every root page that carries the lockup, plus one parsha page and one holiday page, at 1280 and 320 wide:
//   forced light : each shown lockup has the navy ground, its plate (the picture + 6px) stays inside the window and
//                  touches no text or control beside it, and the page does not scroll sideways because of it;
//   forced dark  : no plate (the cream wordmark already stands on the dark ground);
//   no forcing   : no plate.
// The picture's box is the same with and without forcing on a light system (the plate is a shadow, never layout).
//
//   node scripts/loop/probes/S824-lockup-keeps-a-navy-plate-in-light-contrast-themes.mjs
//   exit 1 when a check fails or no lockup is found. ROOT=<a git archive of the tree> runs another copy (the tree
//   before S824 fails every forced-light cell); --json prints the record.
import pkg from '/opt/node22/lib/node_modules/playwright/index.js';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const { chromium } = pkg;
const ROOT = process.env.ROOT || path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..', '..');
const JSON_OUT = process.argv.includes('--json');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.css': 'text/css' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(p).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;
const PAGES = [...fs.readdirSync(ROOT).filter(f => f.endsWith('.html') && /class="bl-img bl-screen"/.test(fs.readFileSync(path.join(ROOT, f), 'utf8'))).sort(), 'parsha/bereshit.html', 'holidays/chanukah.html']
  .filter(f => fs.existsSync(path.join(ROOT, f)));
const only = process.env.ONLY ? process.env.ONLY.split(',') : PAGES;
const MODES = [{ id: 'forced light', forcedColors: 'active', colorScheme: 'light' }, { id: 'forced dark', forcedColors: 'active', colorScheme: 'dark' }, { id: 'no forcing', forcedColors: 'none', colorScheme: 'light' }];
const NAVY = 'rgb(26, 39, 68)';
const browser = await chromium.launch();
const record = []; let fail = 0, lockups = 0;
for (const file of only) for (const w of [1280, 320]) {
  const boxes = {};
  for (const mode of MODES) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 800 }, serviceWorkers: 'block', forcedColors: mode.forcedColors, colorScheme: mode.colorScheme });
    const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(String(e).split('\n')[0]));
    page.on('dialog', d => d.dismiss().catch(() => {}));
    await page.route('**/*', r => { const u = r.request().url(); return (u.startsWith(base) || u.startsWith('data:') || u.startsWith('blob:')) ? r.continue() : r.abort(); });
    await page.goto(`${base}/${file}`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(file === 'Hebrew_Font_Maker.html' ? 1800 : 500);
    const r = await page.evaluate(() => {
      // whatever opened by itself stands over the header: set it aside for the reading
      document.querySelectorAll('.overlay.open').forEach(o => o.classList.remove('open'));
      const out = [];
      for (const img of document.querySelectorAll('img.bl-screen')) {
        const b = img.getBoundingClientRect(); if (b.width < 1 || b.height < 1) continue;
        const cs = getComputedStyle(img);
        const plate = { l: b.left - 6, t: b.top - 6, r: b.right + 6, b: b.bottom + 6 };
        // what the plate touches: any text or control outside the lockup whose box crosses it
        const lock = img.closest('.brand-lockup'); const bar = img.closest('header, .sf-bar, footer') || document.body; const touch = [];
        for (const e of bar.querySelectorAll('a, button, select, input, h1, h2, p, span, label')) {
          if (lock.contains(e) || e.contains(lock)) continue; const q = e.getBoundingClientRect(); if (q.width < 1 || q.height < 1 || getComputedStyle(e).visibility !== 'visible') continue;
          if (![...e.childNodes].some(n => n.nodeType === 3 && n.nodeValue.trim()) && !/^(A|BUTTON|SELECT|INPUT)$/.test(e.tagName)) continue;
          if (q.left < plate.r && q.right > plate.l && q.top < plate.b && q.bottom > plate.t) touch.push((e.id ? '#' + e.id : e.tagName.toLowerCase()) + ' "' + e.textContent.trim().slice(0, 16) + '"');
        }
        out.push({ where: img.closest('header') ? 'header' : 'footer', bg: cs.backgroundColor, shadow: cs.boxShadow !== 'none', box: [b.left + scrollX, b.top + scrollY, b.width, b.height].map(v => Math.round(v * 10) / 10).join(' '), inside: plate.l >= 0 && plate.r <= document.documentElement.clientWidth, touch });
      }
      return { imgs: out, sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth };
    });
    await ctx.close();
    boxes[mode.id] = r.imgs.map(i => i.box).join(' | ');
    lockups += r.imgs.length;
    for (const i of r.imgs) {
      const want = mode.id === 'forced light';
      const ok = want ? (i.bg === NAVY && i.shadow && i.inside && i.touch.length === 0) : (i.bg !== NAVY && !i.shadow);
      if (!ok) fail++;
      record.push({ file, w, mode: mode.id, where: i.where, ok, bg: i.bg, plate: i.shadow, inside: i.inside, touch: i.touch });
      if (!JSON_OUT && !ok) console.log(`✘ ${file} ${w} ${mode.id} ${i.where}: ground ${i.bg}, plate ${i.shadow}, inside ${i.inside}, touches ${i.touch.join(', ') || 'nothing'}`);
    }
    if (!r.imgs.length) { fail++; record.push({ file, w, mode: mode.id, ok: false, note: 'no lockup shown' }); if (!JSON_OUT) console.log(`✘ ${file} ${w} ${mode.id}: no lockup shown`); }
    if (errors.length) { fail++; if (!JSON_OUT) console.log(`✘ ${file} ${w} ${mode.id}: page errors ${errors.join(' ¦ ')}`); }
    boxes[mode.id + ' sideways'] = r.sideways;
  }
  const same = boxes['forced light'] === boxes['no forcing'] && boxes['forced light sideways'] <= Math.max(0, boxes['no forcing sideways']);   // both on a light system: a dark one also turns the page's own dark mode on
  if (!same) { fail++; if (!JSON_OUT) console.log(`✘ ${file} ${w}: the picture's box or the page's width differs with the plate — ${JSON.stringify(boxes)}`); }
  record.push({ file, w, sameBoxes: same });
}
await browser.close(); server.close();
if (!lockups) fail++;
if (JSON_OUT) console.log(JSON.stringify({ fail, lockups, record }));
else console.log(`${fail ? 'FAIL' : 'PASS'} — ${only.length} pages × 2 widths × 3 modes, ${lockups} lockups read, ${fail} failed check${fail === 1 ? '' : 's'}.`);
process.exit(fail ? 1 : 0);
