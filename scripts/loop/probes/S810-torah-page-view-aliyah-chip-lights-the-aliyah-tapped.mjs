#!/usr/bin/env node
// S810 — Torah Trainer, Page view (layout 'biblepage'): an aliyah chip's jump lights the chip tapped and the readout names
// that aliyah's first verse. Page view runs the verses inline, so the aliyah's marker shares its line with the tail of the
// verse before it, and the "you are here" band (the earliest-starting verse it sees) named the aliyah before (S803: 4 of 6
// cells). The S803 probe's cells and arms, in Page view: (a) chips 2…7, gold chip + aria-current + readout; (c) the
// reader's own scroll right after a jump is never pulled back; (d) after a jump, the reader's own scroll hands the
// readout back to the band (a wheel / drag down a screen, the readout is no longer the pinned verse); 0 page errors.
//
//   node scripts/loop/probes/S810-torah-page-view-aliyah-chip-lights-the-aliyah-tapped.mjs     exit 1 on any failure
//   ROOT=<a git archive of another tree> runs that copy (the tree before S810 fails (a))
import pkg from '/opt/node22/lib/node_modules/playwright/index.js';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const { chromium, devices } = pkg;
const ROOT = process.env.ROOT || path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..', '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.css': 'text/css' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}`;
const EX = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/trope/trope_phrase_examples.json'), 'utf8')).melodies.torah.flatMap(r => r.ex.map(e => e.he));
let k = 0; const verse = () => { const n = 1 + (k * 7) % 9; const out = []; for (let i = 0; i < n; i++) out.push(EX[(k * 13 + i * 5) % EX.length]); k++; return out.join(' '); };
const TEXT = [31, 25, 24, 26, 32, 8].map(n => Array.from({ length: n }, verse));   // Genesis 1:1–6:8
const sef = u => u.includes('/v3/texts/') ? { ref: 'Genesis 1:1-6:8', sections: ['1', '1'], versions: [{ language: 'he', text: TEXT }] } : u.includes('/calendars') ? { calendar_items: [] } : [];
let stub = 0, fails = 0, cells = 0;
const report = (good, msg) => { cells++; if (!good) fails++; console.log(`${good ? 'PASS' : 'FAIL'} ${msg}`); };
const browser = await chromium.launch();
const CELLS = [['1280 EN light', { viewport: { width: 1280, height: 900 } }, 'en', false], ['800 HE dark', { viewport: { width: 800, height: 900 } }, 'he', true],
  ['iPhone 13 EN', devices['iPhone 13'], 'en', false], ['iPhone 13 landscape HE dark', devices['iPhone 13 landscape'], 'he', true], ['320 phone EN', { ...devices['iPhone SE'], viewport: { width: 320, height: 568 } }, 'en', false]];
async function open(d, lang, dark, reduce, layout = 'biblepage') {
  const ctx = await browser.newContext({ ...d, serviceWorkers: 'block', colorScheme: dark ? 'dark' : 'light', reducedMotion: reduce ? 'reduce' : 'no-preference' });
  await ctx.addInitScript(c => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('hebrewBlender_lang', c.lang); localStorage.setItem('hebrewTorahTrainer_tourSeen', '1'); localStorage.setItem('hebrewTorahTrainer_hintSeen', '1');
    localStorage.setItem('hebrewTorahTrainer_settings', JSON.stringify({ parshahKey: 'Bereshit', scope: 'parsha-full', layout: c.layout })); }, { lang, layout });
  const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(String(e.message || e)));
  await page.route('**/*', r => { const u = r.request().url();
    if (u.startsWith('https://www.sefaria.org/api/')) { stub++; return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(sef(u)) }); }
    return (u.startsWith(BASE) || /^(data|blob):/.test(u)) ? r.continue() : r.abort(); });
  await page.goto(`${BASE}/torah_trainer.html`, { waitUntil: 'load' });
  await page.waitForFunction(() => document.querySelectorAll('#ttReading .tt-word').length > 200 && document.querySelectorAll('.tt-jump-chip').length >= 7, null, { timeout: 30000 });
  await page.waitForTimeout(700);
  return { ctx, page, errors };
}
const settle = async page => { let last = -1; for (let i = 0; i < 40; i++) { await page.waitForTimeout(150); const y = await page.evaluate(() => scrollY); if (y === last) break; last = y; } await page.waitForTimeout(250); };
const offset = (page, n) => page.evaluate(n => { const e = document.getElementById('tt-aliyah-' + n); if (!e) return null; const r = e.getBoundingClientRect(); return Math.round(r.top + r.height / 2 - innerHeight / 2); }, n);
const press = (page, d, sel) => d.hasTouch ? page.locator(sel).first().tap() : page.locator(sel).first().click();

const FIRST = { 2: '2:4', 3: '2:20', 4: '3:22', 5: '4:19', 6: '4:23', 7: '5:25' };
const state = (page, n) => page.evaluate(n => { const e = document.getElementById('tt-aliyah-' + n);
  const act = [...document.querySelectorAll('.tt-jump-chip.active')].map(b => +b.dataset.aliyah), cur = [...document.querySelectorAll('.tt-jump-chip[aria-current="true"]')].map(b => +b.dataset.aliyah);
  return { off: e ? Math.round(e.getBoundingClientRect().top - parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)) : null,
    read: (document.getElementById('ttJumpPos') || {}).textContent, act: act.join(), cur: cur.join() }; }, n);
const atLine = page => page.evaluate(() => { const line = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop);
  for (const n of [1, 2, 3, 4, 5, 6, 7]) { const e = document.getElementById('tt-aliyah-' + n); if (e && Math.abs(e.getBoundingClientRect().top - line) <= 3) return n; } return 'off'; });
for (const [name, d, lang, dark] of CELLS) for (const reduce of [true, false]) {
  const { ctx, page, errors } = await open(d, lang, dark, reduce); const tag = `${name}${reduce ? ' (reduced motion)' : ''}`;
  const bad = [];
  for (const n of [2, 3, 4, 5, 6, 7]) { await press(page, d, `.tt-jump-chip[data-aliyah="${n}"]`); await settle(page); await page.waitForTimeout(250);
    const s = await state(page, n); if (!(s.off !== null && Math.abs(s.off) <= 24 && s.act === String(n) && s.cur === String(n) && s.read === FIRST[n])) bad.push(`${n}: off ${s.off} gold ${s.act} current ${s.cur} read ${s.read}`); }
  report(!bad.length, `${tag} (a): chips 2…7 land on the line and light themselves${bad.length ? ' — ' + bad.join(' | ') : ''}`);
  { await press(page, d, '.tt-jump-chip[data-aliyah="3"]'); await settle(page); await page.waitForTimeout(250);
    const before = (await state(page, 3)).read;
    if (d.hasTouch) { const cdp = await ctx.newCDPSession(page); const x = Math.round(d.viewport.width / 2); let y = Math.round(d.viewport.height * 0.8);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); for (let i = 0; i < 10; i++) { y -= 30; await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y }] }); } await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); }
    else { await page.mouse.move(400, 500); await page.mouse.wheel(0, 700); }
    await settle(page); await page.waitForTimeout(300); const after = (await state(page, 3)).read;
    report(before === FIRST[3] && after && after !== FIRST[3], `${tag} (d): the reader's own scroll after a jump moves the readout on (${before} → ${after})`); }
  if (!reduce) {
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await page.waitForTimeout(300);
    await press(page, d, '.tt-jump-chip[data-aliyah="6"]'); await page.waitForTimeout(120);
    if (d.hasTouch) { const cdp = await ctx.newCDPSession(page); const x = Math.round(d.viewport.width / 2); let y = Math.round(d.viewport.height * 0.4);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); for (let i = 0; i < 8; i++) { y += 20; await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y }] }); } await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); }
    else { await page.mouse.move(400, 400); await page.mouse.wheel(0, -600); }
    await settle(page); const y1 = await page.evaluate(() => scrollY); await page.waitForTimeout(1500); const y2 = await page.evaluate(() => scrollY);
    report(y1 === y2, `${tag} (c): after the reader's own scroll the page stays put (${y1} → ${y2})`);
  }
  if (d.viewport.width >= 390) {
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await press(page, d, '#fsBtn'); await page.waitForTimeout(700);
    const fw = [], bw = [];
    for (let i = 0; i < 6; i++) { await press(page, d, '#ttFsAliyahNext'); await settle(page); fw.push(await atLine(page)); }
    for (let i = 0; i < 6; i++) { await press(page, d, '#ttFsAliyahPrev'); await settle(page); bw.push(await atLine(page)); }
    report(fw.join() === '2,3,4,5,6,7' && bw.join() === '6,5,4,3,2,1', `${tag} (b): full screen's › walks ${fw.join(', ')}; ‹ walks ${bw.join(', ')}`);
  }
  report(errors.length === 0, `${tag}: ${errors.length} page errors ${errors[0] || ''}`);
  await ctx.close();
}
await browser.close(); server.close();
report(stub > 0, `the Sefaria stub answered ${stub} requests`);
console.log(`${cells - fails}/${cells} passed`); process.exit(fails ? 1 : 0);
