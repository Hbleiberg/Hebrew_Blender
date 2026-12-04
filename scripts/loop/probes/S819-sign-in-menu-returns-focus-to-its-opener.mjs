#!/usr/bin/env node
// S819 — a settings drawer's own "Sign in" button opens the header chip's menu (IvritAccount.openMenu()). Escape
// used to hand the focus to the chip, which sits under the drawer's backdrop and outside its Tab loop: the next
// Tabs walked the covered header behind an open dialog. The menu now hands the focus back to the button that
// opened it while that button is still shown, and to the chip otherwise (the chip's own click, as before).
//
//   node scripts/loop/probes/S819-sign-in-menu-returns-focus-to-its-opener.mjs   exit 1 when a cell fails
//   PAGES=… picks pages; ROOT=<a git archive of the tree> runs it on another copy (the control).
//
// Signed out, EN light 1280 / HE dark 800 per page: the gear by Enter, the More tab, Enter on the drawer's Sign in
// button → the focus inside the chip's menu; Escape → the menu closed, the focus on that same button, inside the
// open drawer; four Tabs stay inside the drawer; Escape again closes the drawer onto the gear. Then the chip by
// itself: Enter opens its menu, Escape puts the focus back on the chip.
import pkg from '/opt/node22/lib/node_modules/playwright/index.js';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const { chromium } = pkg;
const ROOT = process.env.ROOT || path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..', '..');
const PAGES = (process.env.PAGES || 'classroom_dashboard.html,torah_trainer.html,tefillah_trainer.html').split(',');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.css': 'text/css' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch(); let failed = 0;
const where = page => page.evaluate(() => {
  const a = document.activeElement, m = document.getElementById('settingsModal'), c = document.querySelector('.ivacct-menu');
  return { body: !a || a === document.body, cls: a ? String(a.className) : '', inDrawer: !!(m && m.contains(a)), drawerOpen: !!(m && m.classList.contains('open')), inMenu: !!(c && c.contains(a)), menuShown: !!(c && !c.hidden), id: a ? a.id : '' };
});
for (const file of PAGES) for (const [lang, dark, w, h] of [['en', false, 1280, 860], ['he', true, 800, 900]]) {
  const notes = []; const need = (ok, what) => { if (!ok) notes.push(what); };
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block' });
  await ctx.addInitScript(([l, d]) => { try { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); localStorage.setItem('hebrewBlender_lang', l); localStorage.setItem('hebrewBlender_darkMode', d ? '1' : '0');
    for (const k of ['hebrewTorahTrainer_tourSeen', 'hebrewTorahTrainer_hintSeen', 'hebrewTefillahTrainer_tourSeen', 'hebrewDashboard_setupSeen', 'hebrewDashboard_tourSeen']) localStorage.setItem(k, '1'); } catch (e) {} }, [lang, dark]);
  const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.route('**/*', r => { const u = r.request().url(); return (u.startsWith(BASE) || u.startsWith('data:') || u.startsWith('blob:')) ? r.continue() : r.abort(); });
  try {
    await page.goto(`${BASE}/${file}`, { waitUntil: 'load' }); await page.waitForTimeout(1500);
    need(await page.evaluate(() => typeof setSettingsTab === 'function' && !!window.IvritAccount), 'setSettingsTab and IvritAccount exist');
    await page.focus('#gearBtn'); await page.keyboard.press('Enter'); await page.waitForTimeout(400);
    await page.evaluate(() => setSettingsTab('more')); await page.waitForTimeout(300);
    const btn = page.locator('#settingsModal .ivsav-btn.ivsav-primary');
    need(await btn.count() === 1 && await btn.isVisible(), "the drawer's Sign in button is shown");
    await btn.focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(400);
    let s = await where(page); need(s.menuShown && s.inMenu, 'Enter opens the menu and moves the focus into it');
    await page.keyboard.press('Escape'); await page.waitForTimeout(300);
    s = await where(page);
    need(!s.menuShown, 'Escape closes the menu'); need(s.drawerOpen, 'the drawer stays open');
    need(s.inDrawer && /ivsav-primary/.test(s.cls), `Escape puts the focus back on the drawer's Sign in button (it is on ${s.body ? '<body>' : (s.id || s.cls)})`);
    let outside = 0; for (let i = 0; i < 4; i++) { await page.keyboard.press('Tab'); if (!(await where(page)).inDrawer) outside++; }
    need(outside === 0, `four Tabs stay inside the drawer (${outside} outside)`);
    await page.keyboard.press('Escape'); await page.waitForTimeout(300);
    s = await where(page); need(!s.drawerOpen && s.id === 'gearBtn', 'Escape then closes the drawer onto the gear');
    // the chip by itself: unchanged
    const chip = page.locator('.ivacct-btn').first();
    if (await chip.isVisible()) {
      await chip.focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(300);
      s = await where(page); need(s.menuShown && s.inMenu, 'the chip opens its menu');
      await page.keyboard.press('Escape'); await page.waitForTimeout(300);
      s = await where(page); need(!s.menuShown && /ivacct-btn/.test(s.cls), 'Escape from the chip-opened menu returns to the chip');
    } else need(false, 'the chip is shown');
    need(errors.length === 0, 'no page errors: ' + errors[0]);
  } catch (e) { notes.push('threw: ' + e.message.split('\n')[0]); }
  if (notes.length) failed++;
  console.log(`${notes.length ? 'FAIL' : 'ok  '} ${file} ${lang} ${dark ? 'dark' : 'light'} ${w}${notes.length ? ' — ' + notes.join('; ') : ''}`);
  await ctx.close();
}
await browser.close(); server.close();
console.log(failed ? `${failed} cell(s) failed` : 'all cells pass');
process.exit(failed ? 1 : 0);
