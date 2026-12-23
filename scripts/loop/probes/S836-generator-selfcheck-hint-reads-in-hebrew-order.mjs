#!/usr/bin/env node
// S836 (pattern translated-text-in-a-pinned-ltr-box) — the Worksheet Generator's Self-Check hint: in the Hebrew interface
// its full stop closes the sentence (left of its last letter), the line stays under the title's start edge, a subtitle the
// teacher typed keeps the sheet's own direction, and English is as it was.
//
//   node scripts/loop/probes/S836-generator-selfcheck-hint-reads-in-hebrew-order.mjs   exit 1 on a failing cell or a page error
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
await Promise.all([['en', '0', 1280], ['he', '0', 1280], ['he', '1', 800]].flatMap(([lang, dark, w]) => ['two', 'ntl', 'typed'].map(async (kind) => {
  const p = await open('hebrew_blend_generator', lang, dark, w), tag = `${lang} ${w} ${kind}`;
  await p.evaluate((k) => {
    const ev = (e) => { e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); };
    if (k === 'typed') { const s = document.getElementById('wsSubtitle'); s.value = 'שלום, כיתה.'; ev(s); }
    if (k === 'ntl') document.querySelector('[data-worksheet="nametheletter"], [data-worksheet="ntl"]')?.click();
    const t = document.getElementById('selfCheckToggle'); if (!t.checked) { t.checked = true; ev(t); }
    document.getElementById('generateBtn').click();
  }, kind);
  await p.waitForTimeout(900);
  const r = await p.evaluate(() => {
    const e = document.querySelector('#worksheet .ws-header .ws-subtitle'); if (!e) return null;
    const node = e.firstChild, s = node.data, x = (i) => { const q = document.createRange(); q.setStart(node, i); q.setEnd(node, i + 1); return q.getBoundingClientRect().x; };
    return { s, tap: e.classList.contains('sc-tap-sub'), dir: getComputedStyle(e).direction, first: x(0), last: x(s.length - 2), stop: x(s.length - 1), left: e.getBoundingClientRect().left, textLeft: Math.min(x(0), x(s.length - 1)), title: document.querySelector('.ws-title').getBoundingClientRect().left };
  });
  if (kind === 'typed') check(`${tag}: a typed subtitle keeps the sheet's direction`, r && !r.tap && r.dir === 'ltr', r);
  else {
    check(`${tag}: the hint ends in its full stop`, r && r.tap && /[.]$/.test(r.s) && (lang === 'he' ? r.stop < r.last && r.last < r.first : r.first < r.last && r.last < r.stop), r);
    check(`${tag}: it starts where the title does`, r && Math.abs(r.textLeft - r.title) <= 2, r);
  }
  check(`${tag}: 0 page errors`, p.errs.length === 0, p.errs);
  await p.context().close();
})));
await browser.close(); server.close();
console.log(`${n - fail}/${n} passed`);
process.exit(fail ? 1 : 0);
