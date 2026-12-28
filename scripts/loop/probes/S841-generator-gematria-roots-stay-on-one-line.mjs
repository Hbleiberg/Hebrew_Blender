#!/usr/bin/env node
// S841 — the Worksheet Generator: a root spelled letter by letter (ש־ט־ח) stays on one line of a Gematria sheet and its key,
// on the sheet as shown (the width Export PDF captures, where Landscape's ten columns dropped its last letter to a second
// line) and as printed, inside the sheet and clear of its neighbours; a two-word phrase still wraps.
//
//   node scripts/loop/probes/S841-generator-gematria-roots-stay-on-one-line.mjs   exit 1 on a failing cell or a page error
//   ROOT=<a git archive of the tree> runs another copy (the tree before S841 fails).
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
await Promise.all([['en', '0', 1280, 1], ['he', '1', 800, 1], ['en', '1', 800, 0], ['he', '0', 1280, 0]].map(async ([lang, dark, w, land]) => {
  const p = await open('hebrew_blend_generator', lang, dark, w), tag = `${lang} ${dark === '1' ? 'dark' : 'light'} ${w} ${land ? 'landscape' : 'portrait'}`;
  await p.evaluate((l) => {
    const L = document.getElementById('landscapeMode'); if (L.checked !== !!l) L.click();
    document.querySelector('.blend-type-btn[data-worksheet="gematria"]').click();
    const words = ['ש־ט־ח', 'א־פ־ל', 'ר־ע־ה', 'מ־ש־מ', 'שָׁלוֹם', 'בֹּקֶר טוֹב לְכֻלָּם'];
    const items = Array.from({ length: 30 }, (_, i) => ({ hebrewDisplay: words[i % 6], translit: 'x', translation: 'y' }));
    document.getElementById('answerKeyToggle').checked = true;
    const ws = document.getElementById('worksheet'); ws.innerHTML = ''; renderGematriaSheet(ws, items, true, true);
  }, land);
  for (const how of ['as exported', 'as printed']) {
  if (how === 'as printed') { await p.setViewportSize({ width: land ? 989 : 749, height: 980 }); await p.emulateMedia({ media: 'print' }); }
  else { await p.setViewportSize({ width: 1280, height: 900 }); await p.evaluate(() => { const w = document.getElementById('worksheet'); w.style.width = getComputedStyle(w).maxWidth; w.style.maxWidth = 'none'; }); }
  await p.waitForTimeout(200);
  const m = await p.evaluate(() => {
    const lines = (e) => { const r = document.createRange(); r.selectNodeContents(e); return new Set([...r.getClientRects()].map((q) => Math.round(q.top / 12))).size; };
    const W = document.getElementById('worksheet').getBoundingClientRect();
    const box = (e) => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect(); };
    const all = [...document.querySelectorAll('#worksheet .blend-hebrew')], roots = all.filter((e) => /^.־.־.$/.test(e.textContent)), rs = all.map(box);
    let hit = 0; rs.forEach((a, i) => rs.forEach((b, j) => { if (j > i && Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.5 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5) hit++; }));
    return { sheets: document.querySelectorAll('#worksheet .sheet').length, roots: roots.length, split: roots.filter((e) => lines(e) > 1).length, out: rs.filter((r) => r.left < W.left - 0.5 || r.right > W.right + 0.5).length, hit, phrase: lines(all.find((e) => / /.test(e.textContent))) };
  });
  check(`${tag}, ${how}: sheet and key hold 40 roots`, m.sheets === 2 && m.roots === 40, m);
  check(`${tag}, ${how}: no root is split`, m.split === 0, m);
  check(`${tag}, ${how}: none leaves the paper or touches another`, m.out === 0 && m.hit === 0, m);
  if (land) check(`${tag}, ${how}: control, a phrase still wraps`, m.phrase > 1, m);
  }
  check(`${tag}: 0 page errors`, p.errs.length === 0, p.errs);
}));
await browser.close(); server.close();
console.log(`${n - fail}/${n} passed`);
process.exit(fail ? 1 : 0);
