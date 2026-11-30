#!/usr/bin/env node
// S776 (pass K; patterns reading-named-in-english-in-the-hebrew-ui and pre-ready-i18n / never-re-rendered) — in the
// Torah Trainer's Hebrew interface the week-step buttons ("הקריאה הקודמת: Vayishlach", title and name), the triennial
// note's partner ("…יחד עם Pekudei") and the audio's loading line ("טוען שמע עבור Vayakhel") named the parasha in
// English, and the empty card's parasha picker kept the language it was built in across a switch (54 options).
//   EN / HE cold and EN → HE / HE → EN by I18n.setLang, light 1280×900 and dark 800×700 (Sefaria unreachable, so
//   the empty card stands): both week-step buttons' title and aria-label, the cycle note under Triennial with a
//   doubled parasha read together (by the real radios and picker), the karaoke status loadKaraoke() writes first —
//   each with the Hebrew name in Hebrew and the English in English; every #ttCardParsha option equal to
//   parshaOptionText() in the language shown, its value kept, and a pick there still drives #parshaSelect; 0 errors.
//
//   node scripts/loop/probes/S776-torah-labels-name-the-reading-in-the-ui-language.mjs     exit 1 on any failure
//   ROOT=<a git archive of another tree> runs that copy (the tree before S776 fails every Hebrew and switched cell)
import pkg from '/opt/node22/lib/node_modules/playwright/index.js';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const { chromium } = pkg;
const ROOT = process.env.ROOT || path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..', '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.css': 'text/css', '.mp3': 'audio/mpeg' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch();
let fails = 0, cells = 0;
const report = (good, msg) => { cells++; if (!good) fails++; console.log(`${good ? 'PASS' : 'FAIL'} ${msg}`); };
const HEB = /[א-ת]/;
const measure = page => page.evaluate(async () => {
  const wait = ms => new Promise(z => setTimeout(z, ms));
  const cp = document.getElementById('ttCardParsha');
  const card = cp && { n: cp.options.length, wrong: [...cp.options].filter(o => { const p = parshiyotData.find(x => x.en === o.value); return !p || o.textContent !== parshaOptionText(p); }).length, value: cp.value };
  const cur = parshiyotData.find(p => p.en === settings.parshahKey);
  const steps = ['ttWeekPrev', 'ttWeekNext'].map(id => { const b = document.getElementById(id); return b ? [b.title, b.getAttribute('aria-label')] : [null, null]; });
  const stepNames = [-1, 1].map(d => parshiyotData[(parshiyotData.indexOf(cur) + d + parshiyotData.length) % parshiyotData.length]);
  document.querySelector('input[name="optCycle"][value="triennial"]').click(); await wait(300);
  const sel = document.getElementById('parshaSelect'); let note = null, partner = null;
  for (const en of ['Vayakhel', 'Tazria', 'Behar', 'Chukat', 'Matot', 'Nitzavim']) {
    if (![...sel.options].some(o => o.value === en)) continue;
    sel.value = en; sel.dispatchEvent(new Event('change')); await wait(250);
    for (const y of ['1', '2', '3']) {
      document.querySelector(`input[name="optTriYear"][value="${y}"]`).click(); await wait(150);
      const p = parshiyotData.find(x => x.en === en), ctx = triennialContext(p), pt = ctx && triennialPartner(p, ctx);
      if (pt) { note = document.getElementById('cycleNote').textContent; partner = pt; break; }
    }
    if (note) break;
  }
  document.querySelector('input[name="optCycle"][value="full"]').click(); await wait(200);
  const entry = parshiyotData.find(p => p.en === settings.parshahKey);
  try { loadKaraoke(entry, '1', 0); } catch (e) {}
  const karaoke = document.getElementById('optKaraokeStatus').textContent;
  return { card, steps, stepNames: stepNames.map(p => ({ en: p.en, he: p.he })), note, partner: partner && { en: partner.en, he: partner.he }, karaoke, entry: { en: entry.en, he: entry.he } };
});
for (const [lang, sw, dark, w, h] of [['en', null, false, 1280, 900], ['he', null, false, 1280, 900], ['en', 'he', false, 1280, 900], ['he', 'en', false, 1280, 900], ['he', null, true, 800, 700], ['en', 'he', true, 800, 700]]) {
  const shown = sw || lang, he = shown === 'he';
  const tag = `${w}×${h} ${lang}${sw ? '→' + sw : ''} ${dark ? 'dark' : 'light'}`;
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block' });
  await ctx.route('**/*', r => { const u = r.request().url(); return (u.startsWith(BASE) || /^(data|blob):/.test(u)) ? r.continue() : r.abort(); });
  await ctx.addInitScript(([l, d]) => { try { localStorage.setItem('hebrewBlender_lang', l); localStorage.setItem('hebrewBlender_darkMode', d ? '1' : '0'); localStorage.setItem('hebrewTorahTrainer_tourSeen', '1'); } catch (e) {} }, [lang, dark]);
  const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(String(e.message || e)));
  await page.goto(`${BASE}/torah_trainer.html`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.I18n && typeof parshiyotData !== 'undefined' && parshiyotData.length && document.getElementById('ttCardParsha'), null, { timeout: 20000 });
  await page.evaluate(() => I18n.ready);
  await page.evaluate(() => document.querySelectorAll('.overlay.open').forEach(o => o.classList.remove('open')));
  await page.waitForTimeout(1500);
  const before = await page.evaluate(() => document.getElementById('ttCardParsha').value);
  if (sw) { await page.evaluate(l => I18n.setLang(l), sw); await page.waitForTimeout(1200); }
  const m = await measure(page);
  const nm = p => he ? p.he : p.en;
  const problems = [];
  if (!m.card || m.card.n < 50 || m.card.wrong) problems.push(`card picker ${m.card ? m.card.wrong + ' / ' + m.card.n + ' options in the other language' : 'missing'}`);
  if (m.card && m.card.value !== before) problems.push('card picker lost its value');
  m.steps.forEach(([t, a], i) => { if (!t || !t.endsWith(nm(m.stepNames[i])) || a !== t) problems.push(`week-step ${i ? 'next' : 'prev'} «${a}»`); });
  if (!m.note || !m.partner || !m.note.includes(nm(m.partner)) || HEB.test(m.note) !== he) problems.push(`cycle note «${m.note}»`);
  if (!m.karaoke.includes(nm(m.entry))) problems.push(`loading line «${m.karaoke}»`);
  const drives = await page.evaluate(() => { const cp = document.getElementById('ttCardParsha'); if (!cp) return false; cp.value = cp.options[5].value; cp.dispatchEvent(new Event('change')); return document.getElementById('parshaSelect').value === cp.options[5].value; });
  if (!drives) problems.push('card pick does not drive the picker');
  report(!problems.length && !errs.length, `${tag}: ${problems.length ? problems.join('; ') : 'week-step ×2, cycle note, loading line and the card picker in the language shown'}; ${errs.length} page errors`);
  await ctx.close();
}
await browser.close(); server.close();
console.log(`${cells - fails} / ${cells} cells pass`);
process.exit(fails ? 1 : 0);
