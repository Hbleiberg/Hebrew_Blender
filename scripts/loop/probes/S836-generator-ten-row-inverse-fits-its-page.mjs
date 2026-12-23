#!/usr/bin/env node
// S836 — the Worksheet Generator: an Inverse sheet of any size prints on the one page the count under Print promises
// (50, 60, 80 and 100 items are ten rows: the last row and the footer used to go over), on Letter and A4, its write boxes
// full size and its last column inside the paper (ten columns ran 30px off an A4 page); a sheet of 40 keeps its roomy cells; Reading is untouched; and with the answer key it is two pages.
// Left open, and not asserted: 100 three-letter sounds are wider than ten columns of paper (the ledger's candidate).
//
//   node scripts/loop/probes/S836-generator-ten-row-inverse-fits-its-page.mjs   exit 1 on a failing cell or a page error
//   ROOT=<a git archive of the tree> runs another copy.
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
const pages = (buf) => (buf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
await Promise.all([['two', 'letter'], ['two', 'a4'], ['one', 'letter'], ['nikud', 'letter'], ['three', 'letter']].map(async ([type, paper]) => {
  const p = await open('hebrew_blend_generator', 'en', '0', 1280), tag = `${type} ${paper}`;
  await p.click(`#blendTypeSelector .blend-type-btn[data-type="${type}"]`);
  const gen = async (sheet, items, key) => {
    await p.click(`#worksheetTypeSelector .blend-type-btn[data-worksheet="${sheet}"]`);
    await p.evaluate(([c, k, pp]) => {
      const s = document.getElementById('blendCount'), a = document.getElementById('answerKeyToggle');
      s.value = c; s.dispatchEvent(new Event('input', { bubbles: true })); s.dispatchEvent(new Event('change', { bubbles: true }));
      if (a.checked !== k) a.click();
      pageSize = pp; _applyPageSizeStyle();
    }, [String(items), !!key, paper]);
    await p.click('#generateBtn'); await p.waitForTimeout(350); await p.evaluate(() => { try { flushWorksheetBuild(); } catch (e) {} });
    const pg = pages(await p.pdf({ preferCSSPageSize: true, printBackground: true }));
    await p.setViewportSize({ width: paper === 'a4' ? 726 : 749, height: 980 }); await p.emulateMedia({ media: 'print' }); await p.waitForTimeout(120);
    const m = await p.evaluate(() => { const c = document.querySelector('#worksheet .blend-cell-inv'), x = c && c.querySelector('.blend-write-box').getBoundingClientRect(); const g = document.querySelector('#worksheet .blends-grid'), gr = g.getBoundingClientRect(); return { over: Math.round(Math.max(0, ...[...g.children].map((e) => e.getBoundingClientRect()).map((r) => Math.max(gr.left - r.left, r.right - gr.right)))), cells: document.querySelectorAll('#worksheet .sheet:first-child .blend-cell-inv, #worksheet .sheet:first-child .blend-cell').length, pad: c && getComputedStyle(c).paddingTop, box: x && [Math.round(x.width), Math.round(x.height)] }; });
    await p.emulateMedia({ media: null }); await p.setViewportSize({ width: 1280, height: 900 });
    return { pg, ...m };
  };
  for (const items of [50, 60, 80, 100]) { const r = await gen('inverse', items); check(`${tag}: Inverse × ${items} is one page, its boxes full size`, r.pg === 1 && (r.over <= 1 || (type === 'three' && items === 100)) && r.cells === items && r.box[0] >= 50 && r.box[1] >= 28, r); }
  if (type === 'two') {
    const k = await gen('inverse', 100, true); check(`${tag}: with the answer key, two pages`, k.pg === 2, k);
    const s = await gen('inverse', 40); check(`${tag}: Inverse × 40 keeps its roomy cells`, s.pg === 1 && s.pad === '8px', s);
    const r = await gen('reading', 100); check(`${tag}: Reading × 100 stays one page`, r.pg === 1 && r.cells === 100, r);
  }
  check(`${tag}: 0 page errors`, p.errs.length === 0, p.errs);
}));
await browser.close(); server.close();
console.log(`${n - fail}/${n} passed`);
process.exit(fail ? 1 : 0);
