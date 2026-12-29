#!/usr/bin/env node
// S846 N (pattern horizontal-overflow-at-narrow-widths) — the Letter Learner's Hebrew voice menu took the width of its
// longest name: with Edge's two Hebrew voices the page scrolled 9–31px sideways, on a phone and on a computer.
//   Per cell (iPhone 13 / a 320px phone / 1280 / 800, EN and HE): the menu is shown, stays inside its panel, the page
//   does not scroll sideways, the label keeps one line, 0 page errors. Control: the longest name is really in the menu.
//
//   node scripts/loop/probes/S846-letter-learner-long-voice-name-keeps-the-page-width.mjs     exit 1 on any failure
//   ROOT=<a git archive of another tree> runs that copy
import pkg from '/opt/node22/lib/node_modules/playwright/index.js';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const ROOT = process.env.ROOT || path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..', '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.css': 'text/css' };
const server = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}`, D = pkg.devices;
const browser = await pkg.chromium.launch();
let fail = 0, n = 0;
const check = (name, ok, detail) => { n++; if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}: ${JSON.stringify(detail)}`); };
const VOICES = ['Microsoft Avri Online (Natural) - Hebrew (Israel)', 'Microsoft Hila Online (Natural) - Hebrew (Israel)'];
const DEV = { 'iPhone 13': D['iPhone 13'], 'phone 320': { ...D['iPhone SE'], viewport: { width: 320, height: 568 } }, 1280: { viewport: { width: 1280, height: 900 } }, 800: { viewport: { width: 800, height: 900 } } };
for (const lang of ['en', 'he']) await Promise.all(Object.entries(DEV).map(async ([dn, o]) => {
  const ctx = await browser.newContext({ ...o, serviceWorkers: 'block' });
  await ctx.addInitScript(([l, names]) => { localStorage.setItem('hebrewBlender_lang', l); const v = names.map((name, i) => ({ name, lang: 'he-IL', voiceURI: 'v' + i })); speechSynthesis.getVoices = () => v; }, [lang, VOICES]);
  await ctx.route('**/*', (r) => (r.request().url().startsWith(BASE) || /^(data|blob):/.test(r.request().url())) ? r.continue() : r.abort());
  const p = await ctx.newPage(), errs = []; p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto(`${BASE}/letter_learner.html`, { waitUntil: 'load' }); await p.waitForTimeout(700);
  const m = await p.evaluate(() => {
    const s = document.getElementById('llVoice'), r = s.getBoundingClientRect(), panel = s.closest('.panel').getBoundingClientRect(), lb = document.querySelector('label[for="llVoice"]'), de = document.documentElement;
    return { shown: r.width > 60, inside: r.left >= panel.left && r.right <= panel.right, over: de.scrollWidth - de.clientWidth, lines: Math.round(lb.getBoundingClientRect().height / parseFloat(getComputedStyle(lb).fontSize) / 1.6), longest: Math.max(...[...s.options].map((x) => x.text.length)) };
  });
  const tag = `${dn} ${lang}`;
  check(`${tag}: control, the menu shows the long names`, m.shown && m.longest > 45, [m.shown, m.longest]);
  check(`${tag}: the menu stays in its panel`, m.inside, m);
  check(`${tag}: no sideways scroll`, m.over === 0, m.over);
  check(`${tag}: the label is one line`, m.lines === 1, m.lines);
  check(`${tag}: 0 page errors`, errs.length === 0, errs);
  await ctx.close();
}));
await browser.close(); server.close();
console.log(`${n - fail}/${n} passed`);
process.exit(fail ? 1 : 0);
