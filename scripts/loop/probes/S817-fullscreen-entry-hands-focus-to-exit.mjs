#!/usr/bin/env node
// S817 — full screen hides the header, and #fsBtn with it, so a keyboard user who pressed it stood on <body>
// (a screen reader announced nothing; the next Tab started over). The Trainers now hand the focus to the button's
// twin, #fsExitBtn, as leaving full screen already hands it back to #fsBtn.
//
//   node scripts/loop/probes/S817-fullscreen-entry-hands-focus-to-exit.mjs   exit 1 when a cell fails
//   PAGES=torah_trainer.html,… picks pages; ROOT=<a git archive of the tree> runs it on another copy (the control).
//
// EN light 1280 / HE dark 800 per page. Keyboard: Tab to #fsBtn, Enter → full screen, the focus on #fsExitBtn and
// :focus-visible; Enter on it → full screen off, the focus back on #fsBtn. Mouse: a click on #fsBtn → the focus is
// not left on <body>, nothing shows a ring, and after the 3 s idle the Exit button fades (opacity 0) as before.
// The Font Maker (S819) hands the focus over only after a key press; a click leaves it on <body>, as before.
import pkg from '/opt/node22/lib/node_modules/playwright/index.js';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const { chromium } = pkg;
const ROOT = process.env.ROOT || path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..', '..');
const PAGES = (process.env.PAGES || 'torah_trainer.html,tefillah_trainer.html,classroom_dashboard.html,hebrew_blend_generator.html,Hebrew_Font_Maker.html').split(',');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.css': 'text/css' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch(); let failed = 0;
const ae = page => page.evaluate(() => { const a = document.activeElement; return { id: !a || a === document.body ? 'BODY' : (a.id || a.tagName), fv: !!(a && a.matches(':focus-visible')) }; });
for (const file of PAGES) for (const [lang, dark, w, h] of [['en', false, 1280, 860], ['he', true, 800, 900]]) for (const how of ['keyboard', 'mouse']) {
  const notes = []; const need = (ok, what) => { if (!ok) notes.push(what); };
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block' });
  await ctx.addInitScript(([l, d]) => { try { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); localStorage.setItem('hebrewBlender_lang', l); localStorage.setItem('hebrewBlender_darkMode', d ? '1' : '0');
    for (const k of ['hebrewTorahTrainer_tourSeen', 'hebrewTorahTrainer_hintSeen', 'hebrewTefillahTrainer_tourSeen', 'hebrewDashboard_setupSeen', 'hebrewDashboard_tourSeen', 'hebrewBlender_tourSeen']) localStorage.setItem(k, '1'); } catch (e) {} }, [lang, dark]);
  const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.route('**/*', r => { const u = r.request().url(); return (u.startsWith(BASE) || u.startsWith('data:') || u.startsWith('blob:')) ? r.continue() : r.abort(); });
  try {
    await page.goto(`${BASE}/${file}`, { waitUntil: 'load' }); await page.waitForTimeout(1200);
    if (/Font_Maker/.test(file)) {   // a clean profile opens the onboarding window by itself: wait for it, then close it (ops.md)
      await page.waitForSelector('#wizardOverlay.open', { timeout: 10000 }).catch(() => {});
      await page.evaluate(() => { document.querySelectorAll('.overlay.open').forEach(o => o.classList.remove('open')); if (document.activeElement) document.activeElement.blur(); });
    }
    need(await page.locator('#fsBtn').isVisible(), '#fsBtn visible');
    if (how === 'keyboard') {
      await page.focus('#fsBtn'); await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Tab');
      need((await ae(page)).id === 'fsBtn', 'Tab reaches #fsBtn');
      await page.keyboard.press('Enter'); await page.waitForTimeout(600);
      need(await page.evaluate(() => !!document.fullscreenElement), 'full screen on');
      const a = await ae(page); need(a.id === 'fsExitBtn' && a.fv, `focus on #fsExitBtn with a ring (got ${a.id}${a.fv ? ' fv' : ''})`);
      await page.keyboard.press('Enter'); await page.waitForTimeout(600);
      need(await page.evaluate(() => !document.fullscreenElement), 'Enter on Exit leaves full screen');
      need((await ae(page)).id === 'fsBtn', 'the focus back on #fsBtn');
    } else {
      await page.click('#fsBtn'); await page.waitForTimeout(600);
      need(await page.evaluate(() => !!document.fullscreenElement), 'full screen on');
      const a = await ae(page);
      // The Font Maker hands the focus over only after a key press: its Enter and Space are editor shortcuts, so a
      // mouse press must leave them with the page (the focus on <body>, as before the fix).
      if (/Font_Maker/.test(file)) need(a.id === 'BODY', `a click leaves the focus on <body> (got ${a.id})`);
      else need(a.id !== 'BODY' && !a.fv, `a click leaves no ring and not <body> (got ${a.id}${a.fv ? ' fv' : ''})`);
      await page.waitForTimeout(3600);
      need(await page.$eval('#fsExitBtn', e => +getComputedStyle(e).opacity) < 0.05, 'the Exit button fades after the idle');
    }
    need(errors.length === 0, `0 page errors (${errors[0] || ''})`);
  } catch (e) { notes.push('threw: ' + e.message.split('\n')[0]); }
  const tag = `${file} ${lang}${dark ? ' dark' : ' light'} ${w} ${how}`;
  if (notes.length) { failed++; console.log('FAIL', tag, '—', notes.join('; ')); } else console.log('ok  ', tag);
  await ctx.close();
}
await browser.close(); server.close();
console.log(failed ? `${failed} cell(s) failed` : 'all cells pass'); process.exit(failed ? 1 : 0);
