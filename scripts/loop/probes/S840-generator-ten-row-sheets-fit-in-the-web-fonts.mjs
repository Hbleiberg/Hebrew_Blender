#!/usr/bin/env node
// S840 — the Worksheet Generator in its real web fonts: a ten-row sheet (50, 60, 80, 100 items) of Reading, Fill Vowels or
// Inverse is one Letter page and its answer key one more, alone and as a Class Set of two. In the system fallback faces a
// row is 7px shorter, so the earlier probe passed while a teacher's Reading sheet sent its footer line to a second page.
//
//   node scripts/loop/probes/S840-generator-ten-row-sheets-fit-in-the-web-fonts.mjs   exit 1 on a failing cell or a page error
//   prints SKIP when Google Fonts cannot be fetched (curl, through the session's proxy).
//   ROOT=<a git archive of the tree> runs another copy (the tree before S840 fails).
import pkg from '/opt/node22/lib/node_modules/playwright/index.js';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
const { chromium } = pkg;
const got = new Map();
const web = (u) => { if (!got.has(u)) { let b = null; try { b = execFileSync('curl', ['-sSf', '-m', '20', '-A', 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/130 Safari/537.36', u], { maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'ignore'] }); } catch (e) {} got.set(u, b); } return got.get(u); };
if (!web('https://fonts.googleapis.com/css2?family=Frank+Ruhl+Libre')) { console.log('SKIP — Google Fonts are out of reach'); process.exit(0); }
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
  await ctx.route('**/*', (r) => { const u = r.request().url();
    if (u.startsWith(BASE) || /^(data|blob):/.test(u)) return r.continue();
    if (!/^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(u)) return r.abort();
    const body = web(u); return body ? r.fulfill({ status: 200, body, headers: { 'access-control-allow-origin': '*', 'content-type': /googleapis/.test(u) ? 'text/css; charset=utf-8' : 'font/woff2' } }) : r.abort(); });
  const p = await ctx.newPage(); p.errs = []; p.on('pageerror', (e) => p.errs.push(String(e)));
  await p.goto(`${BASE}/${page}.html`, { waitUntil: 'load' }); await p.waitForTimeout(1000);
  await p.evaluate(() => document.querySelectorAll('.overlay.open').forEach((o) => o.classList.remove('open')));
  return p;
};
const pages = (buf) => (buf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
await Promise.all([['two', 'letter'], ['three', 'a4'], ['nikud', 'letter'], ['one', 'letter']].map(async ([type, paper], k) => {
  const p = await open('hebrew_blend_generator', k % 2 ? 'he' : 'en', String(k % 2), k % 2 ? 800 : 1280), tag = `${type} ${paper}`;
  await p.evaluate(() => document.fonts.ready);
  check(`${tag}: the web faces are in`, await p.evaluate(() => [...document.fonts].some((f) => /Frank Ruhl/.test(f.family) && f.status === 'loaded')));
  for (const [sheet, key, set] of [['reading', 0, 1], ['reading', 1, 1], ['fillvowels', 1, 1], ['inverse', 1, 1], ...(type === 'two' ? [['reading', 1, 2], ['inverse', 1, 2]] : [])]) for (const items of [50, 100]) {
    await p.evaluate(([t, s, c, k, n, pp]) => {
      setPracticeType(t); setWorksheetType(s);
      const put = (id, v) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); };
      put('blendCount', String(c)); put('classSetCount', String(n));
      const a = document.getElementById(s === 'fillvowels' ? 'fillVowelsAnswerKey' : 'answerKeyToggle'); if (a.checked !== !!k) a.click();
      pageSize = pp; _applyPageSizeStyle(); document.getElementById('generateBtn').click();
    }, [type, sheet, items, key, set, paper]);
    await p.waitForTimeout(350);
    const units = await p.evaluate(() => { flushWorksheetBuild(); return document.querySelectorAll('#worksheet .sheet').length; });
    const pg = pages(await p.pdf({ preferCSSPageSize: true, printBackground: true })), want = set * (key ? 2 : 1);
    check(`${tag}: ${sheet} × ${items}${key ? ' with its key' : ''}${set > 1 ? ', Class Set of 2' : ''} = ${want} page(s)`, units === want && pg === want, { units, pg });
  }
  check(`${tag}: 0 page errors`, p.errs.length === 0, p.errs);
}));
await browser.close(); server.close();
console.log(`${n - fail}/${n} passed`);
process.exit(fail ? 1 : 0);
