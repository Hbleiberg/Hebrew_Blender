#!/usr/bin/env node
// S837 — the Worksheet Generator, two lines that said the wrong thing.
//   count  under Name the Letter no "N possible combinations" stands below the letters (it multiplied the letters by the
//          vowels that type hides): by the type's button, through a reload that restores the setup, and after a letter is
//          clicked; Reading brings the count back.
//   name   a Class Set version named from a class list prints the student's name as the class spells it (no capitals, no
//          tracking) on the sheet's label and the answer key's; "Version A" keeps its capitals (the control).
//
//   node scripts/loop/probes/S837-generator-letter-count-and-student-name-labels.mjs   exit 1 on a failing cell or a page error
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
const CLASSES = { v: 1, classes: { c1: { id: 'c1', name: 'Kitah Alef', order: 1, students: [{ id: 's1', he: 'דָּוִד', en: 'David' }, { id: 's2', he: 'שָׂרָה', en: 'Sarah McCoy' }] } } };
const browser = await chromium.launch();
let fail = 0, n = 0;
const check = (name, ok, detail) => { n++; if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${ok ? '' : ' — ' + JSON.stringify(detail)}`); };
await Promise.all([['en', '0', 1280], ['he', '1', 800]].map(async ([lang, dark, w]) => {
  const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: w, height: 900 } }), errs = [], tag = `${lang} ${w}`;
  await ctx.addInitScript(([l, d, c]) => { try { localStorage.setItem('hebrewBlender_lang', l); localStorage.setItem('hebrewBlender_darkMode', d); localStorage.setItem('ivritSuite_classes', JSON.stringify(c)); } catch (e) {} }, [lang, dark, CLASSES]);
  await ctx.route('**/*', (r) => (r.request().url().startsWith(BASE) || /^(data|blob):/.test(r.request().url())) ? r.continue() : r.abort());
  const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(String(e)));
  const ready = async () => { await p.waitForTimeout(1000); await p.evaluate(() => { document.querySelectorAll('.overlay.open').forEach((o) => o.classList.remove('open')); document.querySelectorAll('.panel.collapsed').forEach((e) => e.classList.remove('collapsed')); }); };
  const press = (sel) => p.evaluate((s) => document.querySelector(s).click(), sel);
  const count = () => p.evaluate(() => document.getElementById('combosCount').textContent);
  await p.goto(`${BASE}/hebrew_blend_generator.html`, { waitUntil: 'load' }); await ready();
  await press('[data-type="one"]'); const before = await count();
  check(`${tag} count: 1-Letter Reading has one (the control)`, /\d/.test(before), before);
  await press('[data-worksheet="nametheletter"]'); check(`${tag} count: Name the Letter has none`, (await count()) === '', await count());
  await press('#letterGrid .letter-tile, .letter-tile'); check(`${tag} count: none after a letter is clicked`, (await count()) === '', await count());
  await press('#generateBtn'); await p.waitForTimeout(900);
  await p.reload({ waitUntil: 'load' }); await ready();
  const restored = await p.evaluate(() => document.getElementById('nameTheLetterToggle').checked);
  check(`${tag} count: none after a reload that restores the setup`, restored && (await count()) === '', [restored, await count()]);
  await press('[data-worksheet="reading"]'); check(`${tag} count: Reading brings it back`, /\d/.test(await count()), await count());

  const labels = () => p.evaluate(() => [...document.querySelectorAll('#worksheet .ws-version-label')].map((e) => { const c = getComputedStyle(e); return { t: e.textContent, seen: e.innerText, sp: c.letterSpacing, lang: e.lang }; }));
  await press('[data-type="two"]');
  await p.evaluate(() => { const s = document.getElementById('classSetCount'); s.value = '2'; s.dispatchEvent(new Event('input', { bubbles: true })); s.dispatchEvent(new Event('change', { bubbles: true })); const k = document.getElementById('answerKeyToggle'); if (!k.checked) k.click(); });
  await press('#generateBtn'); await p.waitForTimeout(1200); const plain = (await labels()).filter((l) => !l.lang);
  if (lang === 'en') check(`${tag} name: "Version A" keeps its capitals (the control)`, plain.length > 0 && plain.every((l) => l.seen === l.t.toUpperCase()), plain);
  await press('#gnFill'); await p.selectOption('#gnClass', 'c1'); await p.waitForTimeout(400);
  await p.evaluate(() => { const r = [...document.querySelectorAll('#gnWhich input')].find((x) => x.value === 'en'); if (r) r.click(); });
  await press('#generateBtn'); await p.waitForTimeout(1500); const named = await labels();
  check(`${tag} name: a student's name is spelt as the class spells it`, named.some((l) => l.t.includes('Sarah McCoy')) && named.every((l) => l.seen === l.t && l.sp === 'normal'), named);
  check(`${tag}: 0 page errors`, errs.length === 0, errs);
  await ctx.close();
}));
await browser.close(); server.close();
console.log(`${n - fail}/${n} passed`);
process.exit(fail ? 1 : 0);
