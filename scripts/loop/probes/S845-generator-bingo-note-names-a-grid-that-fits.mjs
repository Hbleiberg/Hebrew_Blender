#!/usr/bin/env node
// S845 (the S772 candidate; wording the maintainer's choice, gate 2) — Real Words Bingo on too few words said "Only 8
// match your filters" for a teacher's own pasted list, where no filter is set, and never that a smaller grid would do.
// Now it counts what "you have" and names the largest smaller grid the words fill, only when there is one.
//   Per cell EN light 1280 / HE dark 800, a list pasted into Imported List and the page's own Generate button:
//   8 words → 3×3 named; 16 → 4×4; 5 → no grid named; the free space off: 8 words → no grid named (3×3 then needs 9);
//   a language switch re-renders the note; another drill clears it; the named grid does draw cards; 0 page errors.
//
//   node scripts/loop/probes/S845-generator-bingo-note-names-a-grid-that-fits.mjs     exit 1 on any failure
//   ROOT=<a git archive of another tree> runs that copy
import pkg from '/opt/node22/lib/node_modules/playwright/index.js';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const ROOT = process.env.ROOT || path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..', '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.css': 'text/css' };
const server = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}`;
const browser = await pkg.chromium.launch();
let fail = 0, n = 0;
const check = (name, ok, detail) => { n++; if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}: ${JSON.stringify(detail)}`); };
const WORDS = 'אבא אמא בית גן דג הר ורד זית חתול טלה ילד כלב לחם מים נר ספר עץ פרח צב קוף רגל שמש תפוח אור'.split(' ');
await Promise.all([['en', 'false', 1280], ['he', 'true', 800]].map(async ([lang, dark, w]) => {
  const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: w, height: 900 } });
  await ctx.addInitScript(([l, d]) => { localStorage.setItem('hebrewBlender_lang', l); localStorage.setItem('hebrewBlender_darkMode', d); }, [lang, dark]);
  await ctx.route('**/*', (r) => (r.request().url().startsWith(BASE) || /^(data|blob):/.test(r.request().url())) ? r.continue() : r.abort());
  const p = await ctx.newPage(), errs = []; p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto(`${BASE}/hebrew_blend_generator.html`, { waitUntil: 'load' }); await p.waitForTimeout(1000);
  const tag = `${lang} ${w}`, click = (s) => p.evaluate((s) => document.querySelector(s).click(), s);
  await click('.blend-type-btn[data-type="realwords"]'); await p.waitForTimeout(700);
  const run = async (count, grid, free) => {
    await p.evaluate(([words, grid, free]) => {
      setRwSource('imported');
      const t = document.querySelector('#rwImportWrap textarea'); t.value = words.join('\n'); t.dispatchEvent(new Event('input', { bubbles: true }));  importCustomWordlist();
      document.querySelector('.rw-drill-btn[data-drill="bingo"]').click();
      const g = document.getElementById('rwBingoGrid'); g.value = grid; g.dispatchEvent(new Event('change', { bubbles: true }));
      const f = document.getElementById('rwBingoFreeSpace'); if (f.checked !== free) f.click();
    }, [WORDS.slice(0, count), grid, free]);
    await p.waitForTimeout(400); await click('#generateBtn'); await p.waitForTimeout(400);
    return p.evaluate(() => document.querySelector('.gen-note').textContent);
  };
  const he = lang === 'he', names = (t, g) => t.includes(he ? `נסו רשת ${g}×${g}` : `Try a ${g}×${g} grid`), none = (t) => !/נסו רשת|Try a/.test(t);
  const counts = (t, need, have) => t.includes(`5×5`) && t.includes(String(need)) && t.includes(he ? `ויש לכם ${have}` : `you have ${have}`) && !/filters|למסננים/.test(t);
  let t = await run(8, '5', true); check(`${tag}: 8 words name 3×3`, counts(t, 24, 8) && names(t, 3), t);
  t = await run(16, '5', true); check(`${tag}: 16 words name 4×4`, counts(t, 24, 16) && names(t, 4), t);
  t = await run(5, '5', true); check(`${tag}: 5 words name no grid`, counts(t, 24, 5) && none(t), t);
  t = await run(8, '5', false); check(`${tag}: free space off, 8 words name no grid`, counts(t, 25, 8) && none(t), t);
  await run(8, '5', true); await p.evaluate((l) => I18n.setLang(l), he ? 'en' : 'he'); await p.waitForTimeout(500);
  t = await p.evaluate(() => document.querySelector('.gen-note').textContent); check(`${tag}: a language switch re-renders it`, t.includes(he ? 'Try a 3×3 grid' : 'נסו רשת 3×3'), t);
  await click('.rw-drill-btn[data-drill="wordsearch"]'); t = await p.evaluate(() => document.querySelector('.gen-note').textContent); check(`${tag}: another drill clears it`, t === '', t);
  t = await run(8, '3', true); const cards = await p.evaluate(() => { flushWorksheetBuild(); return document.querySelectorAll('#worksheet .bingo-card').length; });
  check(`${tag}: control, the 3×3 it names draws cards`, t === '' && cards > 0, [t, cards]);
  check(`${tag}: 0 page errors`, errs.length === 0, errs);
}));
await browser.close(); server.close();
console.log(`${n - fail}/${n} passed`);
process.exit(fail ? 1 : 0);
