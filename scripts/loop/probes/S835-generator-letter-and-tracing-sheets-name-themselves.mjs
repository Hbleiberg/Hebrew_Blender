#!/usr/bin/env node
// S835 (gate 2 answered: "use their own name") — hebrew_blend_generator.html: a Name the Letter sheet and a Tracing sheet are
// headed with their own name while the Title box holds its default. They printed "Hebrew Blends", the blend sheets' default;
// the sheets' own names stood in the code but showed only with the box emptied.
//   own     — default Title: Name the Letter (sheet, answer key, QR payload, Self-Check) and Tracing print their own heading.
//   typed   — a typed Title prints as typed on all of them; emptied, the own heading again.
//   blends  — a 2-Letter reading sheet keeps "Hebrew Blends".
//   Each in EN light 1280 and HE dark 800 (sheet text is English in both UIs), 0 page errors.
//
//   node scripts/loop/probes/S835-generator-letter-and-tracing-sheets-name-themselves.mjs     exit 1 on a failing cell
//   ROOT=<a git archive of the tree> runs another copy (the tree before fails every default-Title cell).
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
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch();
let fail = 0, n = 0;
const check = (name, ok, detail) => { n++; if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${ok ? '' : ' — ' + JSON.stringify(detail)}`); };
async function open(lang, dark, w) {
  const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: w, height: 900 } });
  await ctx.addInitScript(([l, d]) => { localStorage.setItem('hebrewBlender_lang', l); localStorage.setItem('hebrewBlender_darkMode', d); }, [lang, dark]);
  await ctx.route('**/*', (r) => (r.request().url().startsWith(BASE) || /^(data|blob):/.test(r.request().url())) ? r.continue() : r.abort());
  const p = await ctx.newPage(), errs = []; p.setDefaultTimeout(8000);
  p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto(`${BASE}/hebrew_blend_generator.html`, { waitUntil: 'load' }); await p.waitForTimeout(900);
  await p.evaluate(() => { document.querySelectorAll('.overlay.open').forEach((o) => o.classList.remove('open')); const a = akPayload; window.__qr = []; akPayload = function (k, t) { window.__qr.push([k, t]); return a.apply(this, arguments); }; });
  return { ctx, p, errs };
}
const gen = async (p) => { await p.evaluate(() => { window.__qr = []; }); await p.click('#generateBtn'); await p.waitForTimeout(500); await p.evaluate(() => { try { flushWorksheetBuild(); } catch (e) {} }); };
const wtype = async (p, t) => { await p.click(`#worksheetTypeSelector .blend-type-btn[data-worksheet="${t}"]`); await p.waitForTimeout(200); await gen(p); };
const heads = (p) => p.evaluate(() => [...document.querySelectorAll('#worksheet .ws-title')].map((e) => e.textContent.trim()));
const all = (h, t, min) => h.length >= min && h.every((x) => x === t);
await Promise.all([['en', '0', 1280], ['he', '1', 800]].map(async ([lang, dark, w]) => {
  const tag = `${lang} ${dark === '1' ? 'dark' : 'light'} ${w}`;
  const { ctx, p, errs } = await open(lang, dark, w); let h;
  await gen(p); h = await heads(p); check(`[${tag}] blends: a 2-Letter sheet keeps "Hebrew Blends"`, all(h, 'Hebrew Blends', 1), h);
  await p.click('#blendTypeSelector .blend-type-btn[data-type="one"]');
  await wtype(p, 'tracing'); h = await heads(p); check(`[${tag}] own: Tracing`, all(h, 'Hebrew Tracing', 1), h);
  await p.fill('#wsTitle', 'Kitah Alef'); await gen(p); h = await heads(p); check(`[${tag}] typed: Tracing`, all(h, 'Kitah Alef', 1), h);
  await p.fill('#wsTitle', 'Hebrew Blends');
  await wtype(p, 'nametheletter');
  await p.evaluate(() => { for (const id of ['ntlAnswerKey', 'qrAnswerKeyToggle']) { const e = document.getElementById(id); if (!e.checked) e.click(); } });
  await gen(p); h = await heads(p); const qr = await p.evaluate(() => window.__qr);
  check(`[${tag}] own: Name the Letter, sheet and key`, all(h, 'Name the Letter', 2), h);
  check(`[${tag}] own: the QR key carries the same heading`, qr.length > 0 && qr.every(([k, t]) => k === 'ntl' && t === 'Name the Letter'), qr);
  await p.fill('#wsTitle', 'Kitah Alef'); await gen(p); h = await heads(p); check(`[${tag}] typed: Name the Letter, sheet and key`, all(h, 'Kitah Alef', 2), h);
  await p.fill('#wsTitle', ''); await gen(p); h = await heads(p); check(`[${tag}] emptied: Name the Letter`, all(h, 'Name the Letter', 2), h);
  await p.fill('#wsTitle', 'Hebrew Blends');
  await p.evaluate(() => { const e = document.getElementById('ntlSelfCheck'); if (!e.checked) e.click(); });
  await gen(p); h = await heads(p); check(`[${tag}] own: Name the Letter's Self-Check cards`, all(h, 'Name the Letter', 1), h);
  check(`[${tag}] 0 page errors`, errs.length === 0, errs);
  await ctx.close();
}));
await browser.close(); server.close();
console.log(`\n${n - fail} / ${n} passed`);
process.exit(fail ? 1 : 0);
