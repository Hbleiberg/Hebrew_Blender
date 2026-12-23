#!/usr/bin/env node
// S835 (pattern pinned-english-prose-in-rtl-paragraph) — letter_learner.html: a letter card's memory sentence is English in
// both UIs, but in Hebrew it took the page's direction, so its final "!" stood left of its last line's first word ("!from the
// sky"). The handwriting and vowel cards' sentences already carried dir="ltr".
//   Every block card with a sentence, the handwriting cards and a vowel card × HE dark 800 / HE light 1280 / EN light 1280: the last character of the
//   sentence is the rightmost on its line (Range rects); the sentence keeps lang="en"; 0 page errors.
//
//   node scripts/loop/probes/S835-letter-learner-memory-sentence-reads-left-to-right.mjs     exit 1 on a failing cell
//   ROOT=<a git archive of the tree> runs another copy (the tree before fails the HE cells).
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
await Promise.all([['he', '1', 800], ['he', '0', 1280], ['en', '0', 1280]].map(async ([lang, dark, w]) => {
  const tag = `${lang} ${dark === '1' ? 'dark' : 'light'} ${w}`;
  const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: w, height: 900 }, reducedMotion: 'reduce' });
  await ctx.addInitScript(([l, d]) => { localStorage.setItem('hebrewBlender_lang', l); localStorage.setItem('hebrewBlender_darkMode', d); }, [lang, dark]);
  await ctx.route('**/*', (r) => (r.request().url().startsWith(BASE) || /^(data|blob):/.test(r.request().url())) ? r.continue() : r.abort());
  const p = await ctx.newPage(), errs = []; p.on('pageerror', (e) => errs.push(String(e)));
  const read = () => p.evaluate(() => { const f = document.querySelector('.ll-hint figcaption'); if (!f) return null;
    const w = document.createTreeWalker(f, 4); let n, last; while ((n = w.nextNode())) if (n.nodeValue.trim()) last = n;
    const s = last.nodeValue.trimEnd(), box = (i) => { const r = document.createRange(); r.setStart(last, i); r.setEnd(last, i + 1); return r.getBoundingClientRect(); };
    const e = box(s.length - 1); let right = -Infinity; for (let i = 0; i < s.length - 1; i++) { const b = box(i); if (b.width && Math.abs(b.bottom - e.bottom) < 6) right = Math.max(right, b.right); }
    return { ok: e.left >= right - 1, lang: (f.closest('[lang]') || {}).lang, end: s.slice(-14), punct: /[.!?)]$/.test(s) }; });
  for (const mode of ['letters', 'cursive', 'vowels']) {
    await p.goto(`${BASE}/letter_learner.html?mode=${mode}${mode === 'vowels' ? '&vowel=patach' : '&letter=alef'}`, { waitUntil: 'load' }); await p.waitForTimeout(900);
    const bad = []; let read1 = 0, punct = 0;
    for (let i = 0; i < 40; i++) { const r = await read(); if (r) { read1++; if (r.punct) punct++; if (!r.ok || r.lang !== 'en') bad.push(r); } if (await p.isDisabled('#llNext')) break; await p.click('#llNext'); await p.waitForTimeout(25); }
    check(`[${tag}] ${mode}: ${read1} cards' sentences read left to right (${punct} end in a mark)`, read1 >= 8 && punct > 0 && !bad.length, { read1, punct, bad: bad.slice(0, 3), n: bad.length });
  }
  check(`[${tag}] 0 page errors`, errs.length === 0, errs);
  await ctx.close();
}));
await browser.close(); server.close();
console.log(`\n${n - fail} / ${n} passed`);
process.exit(fail ? 1 : 0);
