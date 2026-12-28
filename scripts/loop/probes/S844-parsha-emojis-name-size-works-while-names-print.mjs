#!/usr/bin/env node
// S844 (pass H) — Parsha Emojis, Print coloring sheets: with the Name line switched off, a class list's names still print on
// one, and its size slider works then (it stayed disabled at whatever size it had). No class: disabled as before; every other
// part's slider still follows its own switch. EN / HE × light / dark × 1280 / 800.
//
//   node scripts/loop/probes/S844-parsha-emojis-name-size-works-while-names-print.mjs   exit 1 on a failing cell or a page error
//   ROOT=<a git archive of the tree> runs another copy (the tree before S844 fails).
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
const CELLS = [['en', '0', 1280], ['he', '1', 800], ['en', '1', 800], ['he', '0', 1280]];
await Promise.all(CELLS.map(async ([lang, dark, w]) => {
  const tag = `${lang} ${dark === '1' ? 'dark' : 'light'} ${w}`;
  const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: w, height: 900 } });
  await ctx.addInitScript(([l, d]) => { try { localStorage.setItem('hebrewBlender_lang', l); localStorage.setItem('hebrewBlender_darkMode', d); } catch (e) {} }, [lang, dark]);
  await ctx.route('**/*', (r) => (r.request().url().startsWith(BASE) || /^(data|blob):/.test(r.request().url())) ? r.continue() : r.abort());
  const p = await ctx.newPage(), errs = []; p.setDefaultTimeout(8000); p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto(`${BASE}/parsha_emojis.html`); await p.waitForSelector('#etCards .et-card');
  await p.evaluate(() => { const id = IvritClasses.addClass('Gimel'); IvritClasses.addStudents(id, [{ he: 'דָּוִד', en: 'David' }, { he: '', en: 'Ava' }]); });
  await p.click('#etCsOpen'); await p.waitForSelector('#etCsPages .et-cs-sheet');
  const off = () => p.isDisabled('#etCsSizeName');
  const lineSize = () => p.evaluate(() => { const b = document.querySelector('#etCsPages .et-cs-blank'); return b ? parseFloat(getComputedStyle(b).fontSize) : 0; });
  check(`${tag}: Name line on: its size works`, !(await off()), null);
  await p.uncheck('#etCsOverlay input[data-field="showName"]');
  check(`${tag}: Name line off, no class: its size is disabled`, await off(), null);
  await p.check('#etCsFillNames'); await p.selectOption('#etCsClass', { index: 1 }); await p.waitForTimeout(300);
  check(`${tag}: names on: the line prints and its size works`, !(await off()) && (await lineSize()) > 0, [await off(), await lineSize()]);
  const s0 = await lineSize();
  if (!(await off())) { await p.focus('#etCsSizeName'); await p.keyboard.press('End'); await p.waitForTimeout(300); }
  check(`${tag}: End makes the name bigger`, (await lineSize()) > s0 * 1.3, [s0, await lineSize()]);
  await p.uncheck('#etCsOverlay input[data-field="showSummary"]');
  check(`${tag}: another part's slider follows its own switch`, (await p.isDisabled('#etCsSizeSummary')) && !(await off()), null);
  await p.uncheck('#etCsFillNames'); await p.waitForTimeout(200);
  check(`${tag}: names off again: disabled again`, await off(), null);
  check(`${tag}: 0 page errors`, !errs.length, errs);
  await ctx.close();
}));
console.log(`\n${n - fail}/${n} passed`);
await browser.close(); server.close(); process.exit(fail ? 1 : 0);
