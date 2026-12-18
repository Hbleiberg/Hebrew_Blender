#!/usr/bin/env node
// S834 (pass H) — the Worksheet Generator's Vowels Only practice and the two vowels written with a vav.
//   only    — Vowels Only, Vav Holam and Shuruk alone, "Count וֹ/וּ as a letter" ticked: every item is וֹ or וּ, keyed
//             "Oh" / "Oo" on the answer key. (The generator read the mark from a table that holds neither vowel, so each
//             item was a bare א keyed "Oh" / "Oo": about two items in nine on every default Vowels Only sheet.)
//   onAlef  — the option unticked: the same two vowels stand on the alef, like every other vowel (אוֹ / אוּ).
//   mix     — the default nine vowels, three draws: no item is a bare א, the vav vowels do turn up, every key is a sound.
//   types   — Fill Vowels (the bare vav and its sound; its key shows the vowel), Tracing, Matching and Self-Check carry the
//             same two forms.
//
//   node scripts/loop/probes/S834-generator-vowels-only-vav-vowels.mjs   exit 1 on a failing cell or a page error
//   ROOT=<a git archive of the tree> runs another copy.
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
const VO = 'וֹ', VU = 'וּ', AO = 'אוֹ', AU = 'אוּ', ALEF = 'א', VAV = 'ו';
async function open(lang, dark, w) {
  const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: w, height: 900 } });
  await ctx.addInitScript(([l, d]) => { try { if (!localStorage.getItem('__s')) { localStorage.setItem('__s', '1'); localStorage.setItem('hebrewBlender_lang', l); localStorage.setItem('hebrewBlender_darkMode', d); } } catch (e) {} }, [lang, dark]);
  await ctx.route('**/*', (r) => (r.request().url().startsWith(BASE) || /^(data|blob):/.test(r.request().url())) ? r.continue() : r.abort());
  const p = await ctx.newPage(), errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto(`${BASE}/hebrew_blend_generator.html`, { waitUntil: 'load' }); await p.waitForTimeout(900);
  await p.evaluate(() => document.querySelectorAll('.overlay.open').forEach((o) => o.classList.remove('open')));
  await p.click('#blendTypeSelector .blend-type-btn[data-type="nikud"]');
  return { ctx, p, errs };
}
const gen = async (p) => { await p.click('#generateBtn'); await p.waitForTimeout(500); await p.evaluate(() => { try { flushWorksheetBuild(); } catch (e) {} }); };
const wtype = async (p, t) => { await p.click(`#worksheetTypeSelector .blend-type-btn[data-worksheet="${t}"]`); await p.waitForTimeout(200); await gen(p); };
// What the paper carries: every Hebrew element of the student's sheet(s) and of the key, and each key cell's pair.
const read = (p) => p.evaluate(() => {
  const ws = document.getElementById('worksheet');
  const txt = (sel) => [...ws.querySelectorAll(sel)].map((e) => e.textContent.trim()).filter(Boolean);
  const pair = (c) => [(c.querySelector('.blend-hebrew') || {}).textContent || '', (c.querySelector('.blend-answer') || {}).textContent || ''];
  return { student: txt('.sheet:not(.answer-key-sheet) [lang="he"]'), cells: [...ws.querySelectorAll('.sheet:not(.answer-key-sheet) .blend-cell')].map(pair),
    key: [...ws.querySelectorAll('.answer-key-sheet .blend-cell')].map(pair), all: txt('[lang="he"]'), cards: txt('.flip-card [lang="he"]'), sheets: ws.querySelectorAll('.sheet').length };
});
const only = (arr, set) => arr.length > 0 && arr.every((t) => set.includes(t));
const keyed = (pairs, o, u) => pairs.length > 0 && pairs.every(([h, a]) => (h === o && a === 'Oh') || (h === u && a === 'Oo'));
for (const [lang, dark, w] of [['en', '0', 1280], ['he', '1', 800]]) {
  const tag = `${lang} ${dark === '1' ? 'dark' : 'light'} ${w}`;
  { // the default nine vowels
    const { ctx, p, errs } = await open(lang, dark, w);
    let bare = 0, vav = 0, items = 0, noSound = 0;
    await p.click('label.toggle:has(#answerKeyToggle)');
    for (let i = 0; i < 3; i++) { await gen(p); const r = await read(p); items += r.student.length; bare += r.student.filter((t) => t === ALEF).length; vav += r.student.filter((t) => t.includes(VAV)).length; noSound += r.key.filter(([, a]) => !a || a === '?').length; }
    check(`[${tag}] mix: no item is a bare alef (${items} items, ${vav} with a vav)`, items >= 60 && bare === 0 && vav > 0 && noSound === 0, { items, bare, vav, noSound });
    check(`[${tag}] mix: 0 page errors`, errs.length === 0, errs);
    await ctx.close();
  }
  const { ctx, p, errs } = await open(lang, dark, w);
  await p.click('#panelVowels button[onclick="setAllVowels(false)"]');
  await p.check('#vowelGrid label[data-key="vcholam"] input'); await p.check('#vowelGrid label[data-key="shuruk"] input');
  const optShown = await p.locator('#vavAsLetterRow').isVisible(), optTicked = await p.isChecked('#vavAsLetterCheck');
  check(`[${tag}] only: the "Count as a letter" option shows, ticked`, optShown && optTicked, { optShown, optTicked });
  await p.click('label.toggle:has(#answerKeyToggle)'); await gen(p);
  let r = await read(p);
  check(`[${tag}] only: every item is the vav with its dot`, only(r.student, [VO, VU]), [...new Set(r.student)]);
  check(`[${tag}] only: the key pairs each with its sound`, keyed(r.key, VO, VU), r.key.slice(0, 4));
  await p.uncheck('#vavAsLetterCheck'); await gen(p); r = await read(p);
  check(`[${tag}] onAlef: unticked, the two vowels stand on the alef`, only(r.student, [AO, AU]), [...new Set(r.student)]);
  check(`[${tag}] onAlef: the key pairs each with its sound`, keyed(r.key, AO, AU), r.key.slice(0, 4));
  await p.check('#vavAsLetterCheck');
  await wtype(p, 'fillvowels'); r = await read(p);
  check(`[${tag}] types: Fill Vowels shows the bare vav beside its sound`, r.cells.length > 0 && r.cells.every(([h, a]) => h === VAV && (a === 'Oh' || a === 'Oo')), r.cells.slice(0, 4));
  await p.click('label.toggle:has(#fillVowelsAnswerKey)'); await p.waitForTimeout(400); r = await read(p);
  check(`[${tag}] types: the Fill Vowels key shows the vowel`, keyed(r.key, VO, VU), r.key.slice(0, 4));
  await wtype(p, 'tracing'); r = await read(p);
  check(`[${tag}] types: Tracing models the two forms`, only(r.all, [VO, VU]) && r.sheets > 0, [...new Set(r.all)].slice(0, 6));
  await wtype(p, 'matching'); r = await read(p);
  check(`[${tag}] types: Matching lists the two forms`, only(r.all, [VO, VU]) && r.sheets > 0, [...new Set(r.all)].slice(0, 6));
  await wtype(p, 'reading'); await p.click('label.toggle:has(#selfCheckToggle)'); await p.waitForTimeout(600); r = await read(p);
  check(`[${tag}] types: the Self-Check cards carry the two forms`, only(r.cards, [VO, VU]), [...new Set(r.cards)].slice(0, 6));
  check(`[${tag}] 0 page errors`, errs.length === 0, errs);
  await ctx.close();
}
await browser.close(); server.close();
console.log(`\n${n - fail} / ${n} passed`);
process.exit(fail ? 1 : 0);
