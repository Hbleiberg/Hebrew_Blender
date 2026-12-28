#!/usr/bin/env node
// S840 — the Worksheet Generator: after Name the Letter, a Real Words drill or Number Practice draws its own sheet. Its flag
// outlived the switch, and the renderer asks it first, so every drill button showed the Name the Letter sheet again; a
// setup saved in that state (both flags on) now restores as Real Words. Going back to 1-Letter gives the Reading sheet.
//
//   node scripts/loop/probes/S840-generator-real-words-after-name-the-letter.mjs   exit 1 on a failing cell or a page error
//   ROOT=<a git archive of the tree> runs another copy (the tree before S840 fails).
import pkg from '/opt/node22/lib/node_modules/playwright/index.js';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const { chromium } = pkg;
const ROOT = process.env.ROOT || path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..', '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.css': 'text/css' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch();
let fail = 0, n = 0;
const check = (name, ok, detail) => { n++; if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${ok ? '' : ' — ' + JSON.stringify(detail)}`); };
const open = async (page, lang, dark, w) => {
  const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: w, height: 900 } });
  await ctx.addInitScript(([l, d]) => { try { localStorage.setItem('hebrewBlender_lang', l); localStorage.setItem('hebrewBlender_darkMode', d); } catch (e) {} }, [lang, dark]);
  await ctx.route('**/*', (r) => (r.request().url().startsWith(BASE) || /^(data|blob):/.test(r.request().url())) ? r.continue() : r.abort());
  const p = await ctx.newPage(); p.errs = []; p.on('pageerror', (e) => p.errs.push(String(e)));
  await p.goto(`${BASE}/${page}.html`, { waitUntil: 'load' }); await p.waitForTimeout(1000);
  await p.evaluate(() => document.querySelectorAll('.overlay.open').forEach((o) => o.classList.remove('open')));
  return p;
};
await Promise.all([['en', '0', 1280], ['he', '1', 800], ['en', '1', 800], ['he', '0', 1280]].map(async ([lang, dark, w]) => {
  const p = await open('hebrew_blend_generator', lang, dark, w), tag = `${lang} ${dark === '1' ? 'dark' : 'light'} ${w}`;
  const click = (sel) => p.evaluate((s) => document.querySelector(s).click(), sel);
  const title = async () => { await p.waitForTimeout(500); return p.evaluate(() => { flushWorksheetBuild(); const t = document.querySelector('#worksheet .ws-title'); return t && t.textContent; }); };
  const ntl = async () => { await click('.blend-type-btn[data-type="one"]'); await click('.blend-type-btn[data-worksheet="nametheletter"]'); await click('#generateBtn'); return title(); };
  check(`${tag}: control, Name the Letter draws its sheet`, /Name the Letter/.test(await ntl()));
  await click('.blend-type-btn[data-type="realwords"]'); await p.waitForTimeout(700); await click('#generateBtn');
  const a = await title(); check(`${tag}: Real Words draws a word sheet`, !!a && !/Name the Letter/.test(a), a);
  await click('.rw-drill-btn[data-drill="wordsearch"]'); await click('#generateBtn');
  const b = await title(); check(`${tag}: Word Search draws its own`, /Word Search/.test(b), b);
  await click('.blend-type-btn[data-type="one"]'); await click('#generateBtn');
  const c = await title(); check(`${tag}: back to 1-Letter, a Reading sheet`, !!c && !/Name the Letter|Word/.test(c), c);
  const d = await p.evaluate(() => { const s = getSettings(); s.nameTheLetter = true; s.realWords = true; applySettings(s); return [document.getElementById('nameTheLetterToggle').checked, document.getElementById('realWordsToggle').checked]; });
  check(`${tag}: a setup saved with both restores as Real Words`, !d[0] && d[1], d);
  check(`${tag}: 0 page errors`, p.errs.length === 0, p.errs);
}));
await browser.close(); server.close();
console.log(`${n - fail}/${n} passed`);
process.exit(fail ? 1 : 0);
