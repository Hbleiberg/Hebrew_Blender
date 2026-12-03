#!/usr/bin/env node
// S806 (pass A, pattern parse-per-call on a growing store) — the Torah and Tefillah Trainers' Favorites list built
// each row from readFavorites()[name]: one parse of the whole store (every favorite, each with its settings) per row,
// 102 per redraw of 100 favorites — ~50 ms at 1×, ~210 ms at 4× — and the list redraws on every favorite action.
// Now the rows read one copy kept against the stored text (favRowRead): one parse per change of the store.
//   Per Trainer × EN light 1280×900 / HE dark 800×900, 100 favorites seeded (each with the page's own settings
//   snapshot, four colours in turn): (1) a redraw parses the store at most 3 times and draws 100 rows; (2) every row's
//   colour dot is its own favorite's colour; (3) a write between two redraws in one task (this tab's writeFavorites, and
//   a bare setItem as a download lands) shows on the next redraw; (4) a redraw at 4× CPU takes < 100 ms (it took ~210);
//   (5) control: the drawer's Favorites tab open, a real click on a row's delete (the confirm accepted) leaves 99 rows
//   and the store without it; 0 page errors.
//
//   node scripts/loop/probes/S806-trainer-favorites-list-parses-once.mjs     exit 1 on any failure
//   ROOT=<a git archive of another tree> runs that copy (the tree before S806 fails (1) and (4))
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
const COLORS = ['#c9922a', '#2a6fc9', '#3a9a5b', '#b4446c'];
for (const [file, ref] of [['torah_trainer.html', { parsha: 'Bereshit', aliyah: 1 }], ['tefillah_trainer.html', { id: 'ashrei', nusach: 'ashkenaz' }]]) {
  for (const [cell, w, lang, dark] of [['EN light 1280', 1280, 'en', false], ['HE dark 800', 800, 'he', true]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 900 }, serviceWorkers: 'block', colorScheme: dark ? 'dark' : 'light' });
    await ctx.addInitScript(([lang, dark]) => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('hebrewBlender_lang', lang); localStorage.setItem('hebrewBlender_darkMode', dark ? '1' : '0'); } }, [lang, dark]);
    const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(String(e.message || e)));
    page.on('dialog', d => d.accept().catch(() => {}));
    await page.route('**/*', r => { const u = r.request().url(); return (u.startsWith(BASE) || /^(data|blob):/.test(u)) ? r.continue() : r.abort(); });
    await page.goto(`${BASE}/${file}`, { waitUntil: 'load' }); await page.waitForTimeout(1500);
    const tag = s => `${file.replace('.html', '')} ${cell} ${s}`;
    const ok = await page.evaluate(() => typeof readFavorites === 'function' && typeof renderFavorites === 'function' && typeof FAV_KEY === 'string' && typeof favoriteSettingsNow === 'function');
    if (!ok) { report(false, tag('the page\'s favorites functions resolve (harness)')); await ctx.close(); continue; }
    await page.evaluate(([ref, COLORS]) => {
      const s = favoriteSettingsNow(), map = {};
      for (let i = 0; i < 100; i++) map['Favorite ' + i] = { v: 1, ref, color: COLORS[i % 4], ts: Date.now() - i, settings: s };
      localStorage.setItem(FAV_KEY, JSON.stringify(map));
    }, [ref, COLORS]);
    // (1) + (2)
    const s1 = await page.evaluate((COLORS) => {
      let calls = 0; const orig = window.readFavorites; window.readFavorites = function () { calls++; return orig.apply(this, arguments); };
      renderFavorites();
      window.readFavorites = orig;
      const rows = [...document.querySelectorAll('#ttFavList [data-ft-item]')];
      const wrong = rows.filter(r => { const i = +r.dataset.ftItem.split(' ')[1]; const dot = r.querySelector('.tt-fav-dot'); return !dot || dot.style.getPropertyValue('--fav-c').trim().toLowerCase() !== COLORS[i % 4]; }).length;
      return { calls, rows: rows.length, wrong };
    }, COLORS);
    report(s1.calls <= 3 && s1.rows === 100, tag(`(1) a redraw of 100 favorites parses the store ${s1.calls}× (rows ${s1.rows})`));
    report(s1.wrong === 0, tag(`(2) every row's dot is its own colour (${s1.wrong} wrong)`));
    // (3) a write between two redraws in one task
    const s3 = await page.evaluate(() => {
      renderFavorites();
      const m = readFavorites(); m['Favorite 7'].color = '#123456'; writeFavorites(m);
      renderFavorites();
      const a = document.querySelector('#ttFavList [data-ft-item="Favorite 7"] .tt-fav-dot').style.getPropertyValue('--fav-c').trim();
      const raw = JSON.parse(localStorage.getItem(FAV_KEY)); raw['Favorite 9'].color = '#654321'; localStorage.setItem(FAV_KEY, JSON.stringify(raw));
      renderFavorites();
      const b = document.querySelector('#ttFavList [data-ft-item="Favorite 9"] .tt-fav-dot').style.getPropertyValue('--fav-c').trim();
      return { a, b };
    });
    report(s3.a === '#123456' && s3.b === '#654321', tag(`(3) writes between redraws in one task show: this tab's ${s3.a}, a bare setItem ${s3.b}`));
    // (4) 4× CPU
    const cdp = await ctx.newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    const t4 = await page.evaluate(() => { const r = []; for (let i = 0; i < 3; i++) { const t0 = performance.now(); renderFavorites(); r.push(Math.round(performance.now() - t0)); } return r; });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    report(Math.min(...t4) < 100, tag(`(4) a redraw at 4× CPU: ${t4.join(' / ')} ms`));
    // (5) control: a real delete
    await page.evaluate(() => { if (typeof openSettings === 'function') openSettings(); if (typeof setSettingsTab === 'function') setSettingsTab('favorites'); });
    await page.waitForTimeout(500);
    const delTitle = await page.evaluate((f) => I18n.t((f.startsWith('torah') ? 'torah' : 'tefillah') + '.fav.delete_title'), file);
    const del = page.locator(`#ttFavList [data-ft-item="Favorite 3"] button[title="${delTitle}"]`);
    let s5 = { n: await del.count(), vis: (await del.count()) === 1 && await del.isVisible() };
    if (s5.vis) { await del.click(); await page.waitForTimeout(400); }
    s5 = { ...s5, ...(await page.evaluate(() => ({ rows: document.querySelectorAll('#ttFavList [data-ft-item]').length, stored: Object.prototype.hasOwnProperty.call(readFavorites(), 'Favorite 3'), count: Object.keys(readFavorites()).length }))) };
    report(s5.vis && s5.rows === 99 && !s5.stored && s5.count === 99, tag(`(5) control: a click on Favorite 3's delete ${JSON.stringify(s5)}`));
    report(errors.length === 0, tag(`page errors ${errors.length} ${errors.join(' | ')}`));
    await ctx.close();
  }
}
await browser.close(); server.close();
console.log(`\n${cells - fails} / ${cells}`);
process.exit(fails ? 1 : 0);
