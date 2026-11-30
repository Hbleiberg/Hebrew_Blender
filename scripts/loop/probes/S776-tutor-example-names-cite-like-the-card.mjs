#!/usr/bin/env node
// S776 (pass K, pattern reading-named-in-english-in-the-hebrew-ui) — the Trope Tutor's Learn and Phrases cards cite a
// Torah example by its parasha's Hebrew name and Hebrew numbers in the Hebrew interface (בְּרֵאשִׁית א׳:א׳), but each
// example's play button and YouTube link were named "…מ-Bereshit 1:1"; exCiteParts() hands those names the citation's
// own two halves.
//   EN / HE × light / dark × 1280×900 / 800×700, plus EN → HE and HE → EN by I18n.setLang: the Torah melody's Learn
//   and Phrases tabs and the Conservative melody's Learn tab (its Total Torah links) by their real controls; every
//   visible example's play button name and video link name contains the citation shown beside it, in Hebrew the
//   citation carries Hebrew letters; 0 page errors.
//
//   node scripts/loop/probes/S776-tutor-example-names-cite-like-the-card.mjs     exit 1 on any failure
//   ROOT=<a git archive of another tree> runs that copy (the tree before S776 fails every Hebrew cell)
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
const rows = page => page.evaluate(() => [...document.querySelectorAll('.tu-ex-ref')].filter(e => e.offsetParent).map(e => {
  const li = e.closest('li'); const play = li && li.querySelector('button[aria-label]'); const yt = li && li.querySelector('a.tu-ex-yt');
  return { ref: e.textContent.trim(), play: play && play.getAttribute('aria-label'), yt: yt && yt.getAttribute('aria-label') };
}));
const cellsList = [];
for (const [w, h] of [[1280, 900], [800, 700]]) for (const lang of ['en', 'he']) for (const dark of [false, true]) cellsList.push({ w, h, lang, dark, sw: null });
cellsList.push({ w: 1280, h: 900, lang: 'en', dark: false, sw: 'he' }, { w: 1280, h: 900, lang: 'he', dark: true, sw: 'en' });
for (const { w, h, lang, dark, sw } of cellsList) {
  const shown = sw || lang;
  const tag = `${w}×${h} ${lang}${sw ? '→' + sw : ''} ${dark ? 'dark' : 'light'}`;
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block' });
  await ctx.route('**/*', r => { const u = r.request().url(); return (u.startsWith(BASE) || /^(data|blob):/.test(u)) ? r.continue() : r.abort(); });
  await ctx.addInitScript(([l, d]) => { try { localStorage.setItem('hebrewBlender_lang', l); localStorage.setItem('hebrewBlender_darkMode', d ? '1' : '0'); localStorage.setItem('hebrewTropeTutor_tourSeen', '1'); } catch (e) {} }, [lang, dark]);
  const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(String(e.message || e)));
  await page.goto(`${BASE}/trope_tutor.html`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.I18n && document.getElementById('tuMelodySel') && document.getElementById('tabPhrases'), null, { timeout: 20000 });
  await page.evaluate(() => I18n.ready);
  await page.evaluate(() => document.querySelectorAll('.overlay.open').forEach(o => o.classList.remove('open')));
  await page.waitForTimeout(800);
  if (sw) { await page.evaluate(l => I18n.setLang(l), sw); await page.waitForTimeout(1500); }
  const all = [];
  for (const [mel, tab] of [['torah', 'tabLearn'], ['torah', 'tabPhrases'], ['conservative', 'tabLearn']]) {
    await page.selectOption('#tuMelodySel', mel); await page.waitForTimeout(600);
    await page.click('#' + tab); await page.waitForTimeout(1200);   // the Hebrew names load once and re-render the cards
    for (const r of await rows(page)) all.push({ ...r, where: mel + '/' + tab });
  }
  const yt = all.filter(r => r.yt).length;
  const bad = all.filter(r => !r.play || !r.play.includes(r.ref) || (r.yt && !r.yt.includes(r.ref)) || (shown === 'he' && !/[א-ת]/.test(r.ref)));
  report(all.length >= 30 && yt > 0 && !bad.length && !errs.length,
    `${tag}: ${all.length} examples (${yt} video links), ${bad.length} named unlike their citation${bad[0] ? ` — e.g. ${bad[0].where} «${bad[0].ref}» ‖ «${bad[0].play}»` : ''}; ${errs.length} page errors`);
  await ctx.close();
}
await browser.close(); server.close();
console.log(`${cells - fails} / ${cells} cells pass`);
process.exit(fails ? 1 : 0);
