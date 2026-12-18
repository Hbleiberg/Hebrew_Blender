#!/usr/bin/env node
// S834 (pass H) — the Worksheet Generator: the Worksheet Type is honoured under 1-Letter and Vowels Only.
//   inverse — Inverse prints the sound over an empty write box (`.blend-cell-inv`), never the Hebrew itself, under its own
//             line; the answer key writes the Hebrew into the box, in the student's order. (That branch of the builder
//             never read the drill: Inverse printed the Reading sheet — the answers — under "Read each Hebrew letter
//             aloud." / "Say the vowel sound aloud.")
//   fill    — Fill Vowels keeps its cells (the bare letter beside its sound) and takes its own line.
//   reading — Reading keeps its line and its cells; a typed Subtitle still wins; 2-Letter Inverse is as it was.
//   fit     — the inverse grid stays inside its sheet at a narrow window, and the page never scrolls sideways.
//   qr      — with the QR answer key on, the payload names the drill (`inverse`, not `reading`).
//
//   node scripts/loop/probes/S834-generator-one-letter-and-vowels-only-follow-the-drill.mjs   exit 1 on a failing cell or a page error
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
const LINES = {
  one:   { reading: 'Read each Hebrew letter aloud.', inverse: 'Write the Hebrew letter that matches each sound.', fillvowels: 'Add the nikkud to each letter.' },
  nikud: { reading: 'Say the vowel sound aloud.', inverse: 'Write the vowel that matches each sound.', fillvowels: 'Add the vowel that matches each sound.' },
  two:   { inverse: 'Write the Hebrew blend that matches each sound.' },
};
const gen = async (p) => { await p.click('#generateBtn'); await p.waitForTimeout(500); await p.evaluate(() => { try { flushWorksheetBuild(); } catch (e) {} }); };
const practice = async (p, t) => { await p.click(`#blendTypeSelector .blend-type-btn[data-type="${t}"]`); await p.waitForTimeout(200); };
const wtype = async (p, t) => { await p.click(`#worksheetTypeSelector .blend-type-btn[data-worksheet="${t}"]`); await p.waitForTimeout(200); await gen(p); };
const read = (p) => p.evaluate(() => {
  const ws = document.getElementById('worksheet'), st = ws.querySelector('.sheet:not(.answer-key-sheet)'), key = ws.querySelector('.answer-key-sheet');
  const t = (e) => (e ? e.textContent.trim() : '');
  const inv = (root) => root ? [...root.querySelectorAll('.blend-cell-inv')].map((c) => ({ sound: t(c.querySelector('.blend-roman')), box: t(c.querySelector('.blend-write-box')), shown: !!c.querySelector('.blend-write-box.answer-shown') })) : [];
  const heb = (root) => root ? [...root.querySelectorAll('.blend-cell')].map((c) => ({ h: t(c.querySelector('.blend-hebrew')), a: t(c.querySelector('.blend-answer')), hidden: !!c.querySelector('.blend-answer.hidden') })) : [];
  const sr = st ? st.getBoundingClientRect() : null;
  const out = st ? [...st.querySelectorAll('.blends-grid > *')].filter((c) => { const r = c.getBoundingClientRect(); return r.left < sr.left - 1 || r.right > sr.right + 1; }).length : -1;
  const de = document.documentElement;
  return { line: t(st && st.querySelector('.ws-subtitle')), inv: inv(st), heb: heb(st), keyInv: inv(key), keyHeb: heb(key), hebOnStudent: st ? [...st.querySelectorAll('.blends-grid [lang="he"]')].map(t).filter(Boolean).length : -1,
    out, sideways: de.scrollWidth - de.clientWidth, items: Number(document.getElementById('blendCount').value) };
});
const HEB = /[\u05D0-\u05EA]/, NIK = /[\u05B0-\u05C7]/;
for (const [lang, dark, w] of [['en', '0', 1280], ['he', '1', 800]]) {
  const tag = `${lang} ${dark === '1' ? 'dark' : 'light'} ${w}`;
  const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: w, height: 900 } });
  await ctx.addInitScript(([l, d]) => { try { if (!localStorage.getItem('__s')) { localStorage.setItem('__s', '1'); localStorage.setItem('hebrewBlender_lang', l); localStorage.setItem('hebrewBlender_darkMode', d); } } catch (e) {} }, [lang, dark]);
  await ctx.route('**/*', (r) => (r.request().url().startsWith(BASE) || /^(data|blob):/.test(r.request().url())) ? r.continue() : r.abort());
  const p = await ctx.newPage(), errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto(`${BASE}/hebrew_blend_generator.html`, { waitUntil: 'load' }); await p.waitForTimeout(900);
  await p.evaluate(() => { document.querySelectorAll('.overlay.open').forEach((o) => o.classList.remove('open'));
    window.__ak = []; const real = window.akPayload; window.akPayload = function (type) { window.__ak.push(type); return real.apply(this, arguments); }; });
  for (const pt of ['one', 'nikud']) {
    await practice(p, pt);
    await wtype(p, 'reading'); let r = await read(p);
    check(`[${tag}] ${pt} reading: its line and its cells`, r.line === LINES[pt].reading && r.heb.length === r.items && r.inv.length === 0 && r.heb.every((c) => HEB.test(c.h) && c.hidden), { line: r.line, heb: r.heb.length, inv: r.inv.length });
    await wtype(p, 'inverse'); r = await read(p);
    check(`[${tag}] ${pt} inverse: its own line`, r.line === LINES[pt].inverse, r.line);
    check(`[${tag}] ${pt} inverse: the sound over an empty box, no Hebrew on the student's sheet`, r.inv.length === r.items && r.heb.length === 0 && r.hebOnStudent === 0 && r.inv.every((c) => c.sound && c.sound !== '?' && !c.box && !c.shown), { inv: r.inv.length, heb: r.heb.length, hebOnStudent: r.hebOnStudent, first: r.inv[0] });
    check(`[${tag}] ${pt} inverse: the grid stays in its sheet`, r.out === 0 && r.sideways <= 0, { out: r.out, sideways: r.sideways });
    const sounds = r.inv.map((c) => c.sound);
    await p.click('label.toggle:has(#answerKeyToggle)'); await p.waitForTimeout(400); r = await read(p);
    check(`[${tag}] ${pt} inverse: the key writes the Hebrew into each box, in the same order`, r.keyInv.length === r.items && r.keyInv.every((c, i) => c.shown && HEB.test(c.box) && c.sound === sounds[i]) && r.inv.every((c) => !c.box), { key: r.keyInv.length, first: r.keyInv[0] });
    await p.click('label.toggle:has(#qrAnswerKeyToggle)'); await p.waitForTimeout(400);
    const ak = await p.evaluate(() => window.__ak.slice(-1)[0]);
    check(`[${tag}] ${pt} inverse: the QR answer key names the drill`, ak === 'inverse', ak);
    await p.click('label.toggle:has(#qrAnswerKeyToggle)'); await p.click('label.toggle:has(#answerKeyToggle)'); await p.waitForTimeout(300);
    await p.fill('#wsSubtitle', 'Listen and write'); await p.waitForTimeout(500); await gen(p); r = await read(p);
    check(`[${tag}] ${pt} inverse: a typed Subtitle still wins`, r.line === 'Listen and write' && r.inv.length === r.items, r.line);
    await p.fill('#wsSubtitle', ''); await p.waitForTimeout(300);
    await wtype(p, 'fillvowels'); r = await read(p);
    check(`[${tag}] ${pt} fill: its own line`, r.line === LINES[pt].fillvowels, r.line);
    check(`[${tag}] ${pt} fill: the bare letter beside its sound`, r.heb.length === r.items && r.inv.length === 0 && r.heb.every((c) => HEB.test(c.h) && !NIK.test(c.h) && c.a && !c.hidden), { heb: r.heb.length, first: r.heb[0] });
  }
  await practice(p, 'two'); await wtype(p, 'inverse'); const r2 = await read(p);
  check(`[${tag}] two inverse: as it was`, r2.line === LINES.two.inverse && r2.inv.length === r2.items && r2.heb.length === 0, { line: r2.line, inv: r2.inv.length });
  check(`[${tag}] 0 page errors`, errs.length === 0, errs);
  await ctx.close();
}
await browser.close(); server.close();
console.log(`\n${n - fail} / ${n} passed`);
process.exit(fail ? 1 : 0);
