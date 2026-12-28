#!/usr/bin/env node
// S843 (pass F, loading states) — on a slow connection the Torah and Tefillah Trainers say their list is loading, in the
// interface's language, as the Dictionary and the Trope Atlas do (their menus stood empty with no word). Per page × EN
// light 1280 / HE dark 800: (1) the list held 3 s: the live status line says it within 2 s, follows a language switch, and
// is gone once the menu is filled; (2) the list refused: the failed line stands, never the loading one; (3) a quick
// connection: the line is never written. 0 page errors.
//
//   node scripts/loop/probes/S843-trainers-say-their-list-is-loading.mjs   exit 1 on a failing cell or a page error
//   ROOT=<a git archive of the tree> runs another copy (the tree before S843 fails).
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
const PAGES = [['torah_trainer', /\/data\/parshiyot\.json/, '#ttParshaSelect, #parshaSelect, select', 'Loading the Torah readings…', 'טוען את קריאות התורה…', /Couldn't load|לא ניתן/],
  ['tefillah_trainer', /\/data\/tefillah\/catalog\.json/, 'select', 'Loading the list of prayers…', 'טוען את רשימת התפילות…', /Couldn't load|לא ניתן/]];
const cells = PAGES.flatMap((pg) => [['en', '0', 1280], ['he', '1', 800]].flatMap((c) => ['slow', 'refused', 'quick'].map((m) => [pg, c, m])));
await Promise.all([0, 1, 2].map(async () => { for (let cell; (cell = cells.shift());) {
  const [[page, pat, sel, en, he, failed], [lang, dark, w], mode] = cell, tag = `${page} ${lang} ${w} ${mode}`;
  const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: w, height: 900 } });
  await ctx.addInitScript(([l, d]) => { try { localStorage.setItem('hebrewBlender_lang', l); localStorage.setItem('hebrewBlender_darkMode', d); } catch (e) {}
    window.__said = []; document.addEventListener('DOMContentLoaded', () => { const el = document.getElementById('ttStatus'); new MutationObserver(() => window.__said.push(el.textContent)).observe(el, { childList: true, characterData: true, subtree: true }); }); }, [lang, dark]);
  await ctx.route('**/*', (r) => (r.request().url().startsWith(BASE) || /^(data|blob):/.test(r.request().url())) ? r.continue() : r.abort());
  await ctx.route((u) => pat.test(u.pathname), async (r) => { if (mode === 'refused') return r.abort(); if (mode === 'slow') await new Promise((s) => setTimeout(s, 3000)); return r.continue(); });
  const p = await ctx.newPage(), errs = []; p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto(`${BASE}/${page}.html`, { waitUntil: 'domcontentloaded' });
  const own = lang === 'he' ? he : en, other = lang === 'he' ? en : he, line = () => p.evaluate(() => document.getElementById('ttStatus').textContent);
  if (mode === 'slow') {
    await p.waitForTimeout(1500); const a = await line(); check(`${tag}: the line says it`, a === own, a);
    await p.evaluate((l) => I18n.setLang(l), lang === 'he' ? 'en' : 'he'); await p.waitForTimeout(400);
    const b = await line(); check(`${tag}: it follows the language`, b === other, b);
    await p.waitForTimeout(3000); const c = await line(), o = await p.evaluate(() => Math.max(...[...document.querySelectorAll('select')].map((s) => s.options.length)));
    check(`${tag}: gone once the menu is filled`, c !== other && c !== own && o > 20, { c, o });
  } else {
    await p.waitForTimeout(2200); const said = await p.evaluate(() => window.__said), now = await line();
    if (mode === 'refused') check(`${tag}: the failed line stands`, failed.test(now), now);
    if (mode === 'quick') check(`${tag}: never written`, !said.some((s) => s === en || s === he), said);
  }
  check(`${tag}: 0 page errors`, errs.length === 0, errs);
  await ctx.close();
} }));
await browser.close(); server.close();
console.log(`${n - fail}/${n} passed`);
process.exit(fail ? 1 : 0);
