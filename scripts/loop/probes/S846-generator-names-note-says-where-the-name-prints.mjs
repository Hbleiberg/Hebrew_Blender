#!/usr/bin/env node
// S846 (the S833 candidate; wording the maintainer's choice, gate 2) — Class Set names with "Name / Date line" off: the
// note said "on the Name line" while the name stands above the sheet's title. It now says where the name prints.
//   EN light 1280 / HE dark 800, by the page's own controls: line on → "Name line", the name on it; off → "top of the
//   sheet", the name above the title; on again; one student → the singular, and the
//   name does stand there (a class of one printed no name at all); a restored setup with the line off.
//
//   node scripts/loop/probes/S846-generator-names-note-says-where-the-name-prints.mjs     exit 1 on any failure
import pkg from '/opt/node22/lib/node_modules/playwright/index.js';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const ROOT = process.env.ROOT || path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..', '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.css': 'text/css' };
const server = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}`;
const browser = await pkg.chromium.launch();
let fail = 0, n = 0;
const check = (name, ok, detail) => { n++; if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}: ${JSON.stringify(detail)}`); };
await Promise.all([['en', 'false', 1280], ['he', 'true', 800]].map(async ([lang, dark, w]) => {
  const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: w, height: 900 } });
  await ctx.addInitScript(([l, d]) => { localStorage.setItem('hebrewBlender_lang', l); localStorage.setItem('hebrewBlender_darkMode', d); }, [lang, dark]);
  await ctx.route('**/*', (r) => (r.request().url().startsWith(BASE) || /^(data|blob):/.test(r.request().url())) ? r.continue() : r.abort());
  const p = await ctx.newPage(), errs = [], he = lang === 'he'; p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto(`${BASE}/hebrew_blend_generator.html`, { waitUntil: 'load' }); await p.waitForTimeout(1000);
  const st = () => p.evaluate(() => { flushWorksheetBuild(); const s = document.querySelector('#worksheet .sheet'); return { note: document.getElementById('gnNote').textContent, line: s.querySelector('.ws-field-named')?.textContent || '', top: s.querySelector('.ws-version-name')?.textContent || '' }; });
  const line = async () => { await p.evaluate(() => document.getElementById('nameDateToggle').click()); await p.waitForTimeout(400); return st(); };
  await p.evaluate(() => {
    const three = IvritClasses.addClass('Three', [{ en: 'David' }, { en: 'Kayla' }, { en: 'Noa' }]); IvritClasses.addClass('One', [{ en: 'Dov' }]);
    document.querySelector('.blend-type-btn[data-type="two"]').click();
    document.getElementById('gnFill').click(); const s = document.getElementById('gnClass'); s.value = three; s.dispatchEvent(new Event('change', { bubbles: true })); document.getElementById('generateBtn').click();
  }); await p.waitForTimeout(600);
  const LINE = he ? 'בשורת השם' : 'on the Name line', TOP = he ? 'בראש הדף' : 'at the top of the sheet', tag = `${lang} ${w}`;
  let s = await st(); check(`${tag}: line on, the note and the name agree`, s.note.includes(LINE) && s.line === 'David', s);
  s = await line(); check(`${tag}: line off, the note and the name agree`, s.note.includes(TOP) && s.note.includes('3') && !s.note.includes(LINE) && !s.line && s.top === 'David', s);
  await p.evaluate(() => { const s = document.getElementById('gnClass'); s.value = [...s.options].find((o) => /One/.test(o.text)).value; s.dispatchEvent(new Event('change', { bubbles: true })); }); await p.waitForTimeout(400);
  s = await st(); check(`${tag}: one student, the singular`, s.note.includes(TOP) && /once,|פעם אחת,/.test(s.note) && s.top === 'Dov', s);
  s = await line(); check(`${tag}: line on again`, s.note.includes(LINE) && s.line === 'Dov', s);
  await p.evaluate(() => { const g = getSettings(); g.showNameDate = false; applySettings(g); }); await p.waitForTimeout(400);
  const r = await p.evaluate(() => [document.getElementById('gnNote').textContent, document.getElementById('nameDateToggle').checked]);
  check(`${tag}: a setup restored with the line off`, !r[1] && !r[0].includes(LINE), r);
  check(`${tag}: 0 page errors`, errs.length === 0, errs);
}));
await browser.close(); server.close();
console.log(`${n - fail}/${n} passed`);
process.exit(fail ? 1 : 0);
