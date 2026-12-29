#!/usr/bin/env node
// S847 — Font Maker: the vowel and trop marks on the placement steps, the headings and hints about the picked one and the
// QA Check's column names read in the interface language (the letters' tiles already did). English is unchanged.
//   node scripts/loop/probes/S847-font-maker-mark-tiles-name-marks-in-the-ui-language.mjs    (ROOT=<another tree>: the control)
import pkg from '/opt/node22/lib/node_modules/playwright/index.js';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const ROOT = process.env.ROOT || path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..', '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ttf': 'font/ttf', '.woff2': 'font/woff2' };
const server = http.createServer((q, r) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}`;
const browser = await pkg.chromium.launch(); let pass = 0, fail = 0;
const ok = (c, what) => { if (c) pass++; else { fail++; console.log('FAIL ' + what); } };
const open = async (file, lang, dark, width) => {
  const ctx = await browser.newContext({ viewport: { width, height: 900 }, serviceWorkers: 'block' });
  await ctx.addInitScript(([l, d]) => { localStorage.setItem('hebrewBlender_lang', l); localStorage.setItem('hebrewBlender_darkMode', d); }, [lang, dark]);
  const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.route('**/*', r => { const u = r.request().url(); return u.startsWith(BASE) || /^(data|blob):/.test(u) ? r.continue() : r.abort(); });
  await page.goto(`${BASE}/${file}`, { waitUntil: 'domcontentloaded' }); await page.evaluate(() => I18n.ready);
  return { ctx, page, errors };
};
const done = async () => { await browser.close(); server.close(); console.log(`${pass}/${pass + fail} checks pass`); process.exit(fail ? 1 : 0); };
const CELLS = [['en', '0', 1280], ['he', '1', 1280], ['en', '1', 800], ['he', '0', 800]];
await Promise.all(CELLS.map(async ([lang, dark, width]) => {
  const at = `${lang} ${dark === '1' ? 'dark' : 'light'} ${width}: `;
  const { ctx, page, errors } = await open('Hebrew_Font_Maker.html', lang, dark, width);
  await page.waitForSelector('#wizardOverlay.open', { timeout: 30000 });
  const got = await page.evaluate(() => {
    document.querySelectorAll('.overlay.open').forEach(o => o.classList.remove('open'));
    project.font.nikkud.enabled = true; project.font.trop.enabled = true; setCatTab('letter');
    const l = project.letters.find(x => x.codepoint === '05D1'); l.contours = [{ winding: 'cw', points: [[100, 0], [100, 600], [500, 600], [500, 0]] }]; l.advance = 600;
    selectItem('letter', '05D1'); const out = {};
    const grab = k => { out[k] = [...document.querySelectorAll('.mark-grid2 .mark-sq > span:last-child')].filter(e => e.checkVisibility()).map(e => e.textContent.trim()); };
    gotoAnchors('nikkud'); for (const c of ['below', 'above', 'center']) { setAnchorClass(c); renderControlsNow(); grab(c); }
    setAnchorClass('below'); renderControlsNow(); out.heads = [...document.querySelectorAll('.ws-side-title')].map(e => e.textContent);
    gotoAnchors('trop'); renderControlsNow(); grab('trop'); out.heads.push(...[...document.querySelectorAll('.ws-side-title')].map(e => e.textContent));
    out.qa = ['nikkud', 'trop', 'pairs', 'stack'].flatMap(t => qaColumns(t).map(c => c.name));
    return out;
  });
  const latin = /[A-Za-z]/, heb = /[\u05D0-\u05EA]/;
  for (const [k, min] of [['below', 12], ['above', 1], ['center', 1], ['trop', 5], ['qa', 40]]) {
    const L = got[k], bad = L.filter(n => lang === 'he' ? latin.test(n) || !heb.test(n) : !latin.test(n));
    ok(L.length >= min && !bad.length, at + `${k}: ${L.length} names, wrong: ${bad.slice(0, 6).join(', ')}`);
  }
  if (lang === 'he') ok(!got.heads.some(h => latin.test(h)), at + 'headings: ' + got.heads.filter(h => latin.test(h)).join(' | '));
  else ok(got.heads.some(h => /Qamats/.test(h)), at + 'the English heading names Qamats');
  ok(!errors.length, at + 'page errors: ' + errors.join(' | '));
  await ctx.close();
}));
await done();
