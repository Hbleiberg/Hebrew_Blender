#!/usr/bin/env node
// S847 — Font Maker, Align step of a letter that came from a font file or an SVG: the note about it sits in the line under
// the stage (it was drawn across the frame and the "letter width" label), it names step 3 only while the letter has that
// step, and an empty letter's note no longer points "below" to a box that stands beside the stage.
//   node scripts/loop/probes/S847-font-maker-align-note-names-a-step-that-is-there.mjs    (ROOT=<another tree>: the control)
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
for (const [lang, dark, width] of CELLS) {
  const at = `${lang} ${dark === '1' ? 'dark' : 'light'} ${width}: `;
  const { ctx, page, errors } = await open('Hebrew_Font_Maker.html', lang, dark, width);
  await page.waitForSelector('#wizardOverlay.open', { timeout: 15000 });
  await page.evaluate(() => { document.querySelectorAll('.overlay.open').forEach(o => o.classList.remove('open')); setCatTab('letter'); selectItem('letter', '05D1'); setWorkMode('align'); });
  const read = (cp, kind, nikkud) => page.evaluate(([cp, kind, nikkud]) => {
    project.font.nikkud.enabled = nikkud; project.font.trop.enabled = false; selectItem('letter', cp);
    const l = curLetter(); if (kind) { l.contours = [{ points: [[100, 0], [400, 0], [400, 600], [100, 600]], winding: 1 }]; l.source = { kind }; }
    _setWorkMode('align'); updateTabs();
    return { stage: document.getElementById('stage').textContent, line: document.getElementById('stageLegend').textContent.trim(), step3: getComputedStyle(document.getElementById('tabAnchors')).display !== 'none' };
  }, [cp, kind, nikkud]);
  const three = lang === 'he' ? /בשלב 3/ : /step 3/;
  let r = await read('05D2', '', true);
  ok(!/below|למטה/.test(r.stage) && /No image yet|אין תמונה/.test(r.stage), at + 'the empty letter reads: ' + r.stage.slice(0, 200));
  for (const kind of ['font', 'svg']) {
    r = await read('05D1', kind, true);
    ok(r.step3 && three.test(r.line) && !three.test(r.stage), at + `${kind}, nikkud on: line "${r.line}"`);
    r = await read('05D1', kind, false);
    ok(!r.step3 && !three.test(r.line + r.stage) && r.line.length > 4 && !/◻/.test(r.line), at + `${kind}, nikkud off: line "${r.line}"`);
  }
  ok(!errors.length, at + 'page errors: ' + errors.join(' | '));
  await ctx.close();
}
await done();
