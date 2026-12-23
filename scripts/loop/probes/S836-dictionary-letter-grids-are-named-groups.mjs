#!/usr/bin/env node
// S836 (pass C, pattern button-group-label-not-programmatic) — the dictionary: every grid of pressed-or-not tiles is a
// group a screen reader names by its visible heading, in both languages; two grids of the same letters never share a name.
//
//   node scripts/loop/probes/S836-dictionary-letter-grids-are-named-groups.mjs   exit 1 on a failing cell or a page error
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
const WANT = { en: ['Filter by Vowel', '1st Letter', 'Last Letter', 'All of these letters', 'Letters taught so far', 'Color Code Nikkud'], he: ['סינון לפי תנועה', 'אות ראשונה', 'אות אחרונה', 'האותיות שלמדנו עד כה', 'צביעת ניקוד'] };
await Promise.all([['en', '0', 1280], ['he', '1', 800]].map(async ([lang, dark, w]) => {
  const p = await open('hebrew_dictionary', lang, dark, w), tag = `${lang} ${w}`;
  await p.evaluate(() => {
    document.querySelectorAll('.panel.collapsed .panel-title, .adv-section.collapsed .adv-section-title, .pos-sec:not(.open) .pos-sec-hdr').forEach((e) => e.click());
    const t = document.getElementById('colorCodingToggle'); if (!t.checked) t.click();
  });
  await p.waitForTimeout(500);
  const cdp = await p.context().newCDPSession(p);
  const names = (await cdp.send('Accessibility.getFullAXTree')).nodes.filter((x) => !x.ignored && x.role?.value === 'group').map((x) => (x.name?.value || '').trim());
  for (const wn of WANT[lang]) check(`${tag}: a group named "${wn}"`, names.some((x) => x.toLowerCase() === wn.toLowerCase()), names);
  const grids = await p.$$eval('.letter-pos-grid', (g) => g.map((e) => ({ tiles: e.querySelectorAll('.lpt[aria-pressed]').length, name: (document.getElementById(e.getAttribute('aria-labelledby')) || {}).textContent })));
  check(`${tag}: ${grids.length} letter grids, each named, no two alike`, grids.length >= 9 && grids.every((g) => g.tiles > 20 && g.name) && new Set(grids.map((g) => g.name)).size === grids.length, grids);
  // the control still works, and by keyboard
  await p.locator('#pgTaught .lpt').first().focus(); await p.keyboard.press('Space');
  check(`${tag}: Space presses a tile`, await p.locator('#pgTaught .lpt').first().getAttribute('aria-pressed') === 'true', null);
  check(`${tag}: 0 page errors`, p.errs.length === 0, p.errs);
}));
await browser.close(); server.close();
console.log(`${n - fail}/${n} passed`);
process.exit(fail ? 1 : 0);
