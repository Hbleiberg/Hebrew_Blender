#!/usr/bin/env node
// S833 — the shared holiday-icons block (classroom_dashboard, holiday_guide, parsha_emojis, torah_trainer, the generated
// holidays/ pages): an icon's outline is the block's own --hol-line token, and forced colours never replace a colour an
// SVG sets for itself. With a stored theme opposite the system palette the outline drew navy on black or cream on white
// (1.31–1.42:1). In forced colours it now follows the system's text colour (pattern
// svg-ink-keeps-the-page-theme-in-forced-colors, the S666 staffs' sibling).
//   Per carrier × forced colours × (system dark, stored light | system light, stored dark | system dark, stored dark):
//     outline — a Purim icon (holidayIconFor where the page has it, else a bare .hol-ico) strokes at least 3:1 on its ground;
//   and per carrier × stored (light | dark) WITHOUT forced colours:
//     own     — the outline is still the block's palette (#1a2744 light, #e8e0d0 dark): the rule stays inside the media query.
//
//   node scripts/loop/probes/S833-holiday-icon-outline-follows-forced-colours.mjs   exit 1 on a failing cell or a page error
//   ROOT=<a git archive of the tree> runs another copy (the tree before S833 fails both mismatched cells on every carrier).
import pkg from '/opt/node22/lib/node_modules/playwright/index.js';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const { chromium } = pkg;
const ROOT = process.env.ROOT || path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..', '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ttf': 'font/ttf', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}`;
const PAGES = ['classroom_dashboard.html', 'holiday_guide.html', 'parsha_emojis.html', 'torah_trainer.html', 'holidays/purim.html'];
const OWN = { '0': 'rgb(26, 39, 68)', '1': 'rgb(232, 224, 208)' };

const measure = () => {
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const P = (c) => { const m = /rgba?\(([^)]+)\)/.exec(c || ''); return m ? m[1].split(/[, \/]+/).map(Number) : null; };
  const host = document.createElement('div');
  host.innerHTML = typeof holidayIconFor === 'function' ? holidayIconFor('Purim') : '<span class="hol-ico" aria-hidden="true"><svg viewBox="0 0 48 48"><path d="M4 4 L44 44"/></svg></span>';
  document.body.prepend(host);
  const svg = host.querySelector('.hol-ico svg');
  if (!svg) return { found: false };
  let bg = null;
  for (let a = host; a && !bg; a = a.parentElement) { const c = P(getComputedStyle(a).backgroundColor); if (c && (c[3] === undefined || c[3] > 0)) bg = c; }
  if (!bg) { const s = document.createElement('span'); s.style.color = 'Canvas'; document.body.append(s); bg = P(getComputedStyle(s).color); s.remove(); }
  const stroke = getComputedStyle(svg).stroke, ink = P(stroke);
  const x = lum(ink), y = lum(bg);
  return { found: true, stroke, ratio: (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) };
};

const browser = await chromium.launch();
let fail = 0, n = 0;
async function cell(page, opts, stored) {
  const ctx = await browser.newContext({ serviceWorkers: 'block', ...opts });
  await ctx.addInitScript((d) => { try { localStorage.setItem('hebrewBlender_darkMode', d); } catch (e) {} }, stored);
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  await p.route('**/*', (r) => (r.request().url().startsWith(BASE) || /^(data|blob):/.test(r.request().url())) ? r.continue() : r.abort());
  await p.goto(`${BASE}/${page}`, { waitUntil: 'load' }); await p.waitForTimeout(400);
  const m = await p.evaluate(measure); await ctx.close();
  return { m, errs };
}
for (const page of PAGES) {
  for (const [scheme, stored] of [['dark', '0'], ['light', '1'], ['dark', '1']]) {
    const { m, errs } = await cell(page, { colorScheme: scheme, forcedColors: 'active' }, stored);
    const ok = m.found && m.ratio >= 3 && !errs.length; n++; if (!ok) fail++;
    console.log(`${ok ? 'PASS' : 'FAIL'} ${page} forced, system ${scheme}, stored ${stored === '1' ? 'dark' : 'light'}: outline ${m.stroke} ${m.found ? m.ratio.toFixed(2) + ':1' : 'NO ICON'}${errs.length ? ' errors ' + errs.length : ''}`);
  }
  for (const stored of ['0', '1']) {
    const { m, errs } = await cell(page, { colorScheme: 'light' }, stored);
    const ok = m.found && m.stroke === OWN[stored] && !errs.length; n++; if (!ok) fail++;
    console.log(`${ok ? 'PASS' : 'FAIL'} ${page} not forced, stored ${stored === '1' ? 'dark' : 'light'}: outline ${m.stroke} (want ${OWN[stored]})`);
  }
}
await browser.close(); server.close();
console.log(`${n - fail} / ${n}`);
process.exit(fail ? 1 : 0);
