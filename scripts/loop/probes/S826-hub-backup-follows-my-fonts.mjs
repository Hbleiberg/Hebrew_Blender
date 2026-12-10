#!/usr/bin/env node
// S826 — the hub's backup follows My IvritSuite Fonts. The AllTools file and the Manual text block take their fonts from a
// cache read ahead of time (the export is synchronous, the font store is not). The cache was refreshed after an upload but
// never after a removal, and the "This file will contain:" line was drawn before a refresh landed: a backup saved right
// after a font was removed still carried it (a restore brought it back), and the line said "no saved items yet" beside a
// font in the list — after an upload, and on a page opened at ?alltools=open.
//
//   node scripts/loop/probes/S826-hub-backup-follows-my-fonts.mjs     exit 1 when a step fails
//   ROOT=<a git archive of the tree> runs it on another copy (the control: the tree before S826 fails).
//
// No network: every origin but the local server is aborted, the worker is blocked. EN light 1280 and HE dark 800, by
// the footer's real buttons, the real file input and the real Save / Export / Remove buttons. Per cell:
//   (1) upload a font            → the line counts one font; the saved file holds it
//   (2) remove it                → the line counts none; the saved file and the Manual text block hold none
//   (3) upload, reload the page at ?alltools=open → the line counts one font on the first draw
import pkg from '/opt/node22/lib/node_modules/playwright/index.js';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const { chromium } = pkg;
const ROOT = process.env.ROOT || path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..', '..');
const FONT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..', '..', 'starting-fonts', 'alef', 'Alef-regular.ttf');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.css': 'text/css' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}`;
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 's826-'));
const CELLS = [{ id: 'en light 1280', lang: 'en', dark: false, w: 1280, h: 900 }, { id: 'he dark 800', lang: 'he', dark: true, w: 800, h: 1000 }];
const ONE = { en: '1 custom font', he: 'גופן מותאם אחד' }, NONE = { en: 'no saved items yet', he: 'אין עדיין פריטים שמורים' };
const browser = await chromium.launch();
let failed = 0, steps = 0, errors = 0;
const check = (cell, what, ok, got) => { steps++; if (!ok) { failed++; console.log(`  FAIL [${cell.id}] ${what}${got === undefined ? '' : ' — got ' + JSON.stringify(got)}`); } };
for (const cell of CELLS) {
  const ctx = await browser.newContext({ viewport: { width: cell.w, height: cell.h }, serviceWorkers: 'block', acceptDownloads: true });
  await ctx.route('**/*', r => { const u = r.request().url(); return (u.startsWith(BASE) || u.startsWith('data:') || u.startsWith('blob:')) ? r.continue() : r.abort(); });
  await ctx.addInitScript(([lang, dark]) => { if (sessionStorage.getItem('s826')) return; sessionStorage.setItem('s826', '1'); localStorage.setItem('hebrewBlender_lang', lang); localStorage.setItem('hebrewBlender_darkMode', dark ? '1' : '0'); localStorage.setItem('hebrewBlender_whatsNewSeen', '2026-12-sefaria-extension'); localStorage.setItem('hebrewBlender_inputMode', 'auto'); }, [cell.lang, cell.dark]);
  const page = await ctx.newPage(); page.setDefaultTimeout(8000);
  page.on('pageerror', () => errors++); page.on('dialog', d => d.accept());
  const ready = async () => { await page.evaluate(() => window.I18n && window.I18n.ready); await page.waitForTimeout(400); };
  const line = () => page.evaluate(() => document.getElementById('ivritInventory').textContent);
  const lineHas = async (want, ms = 3000) => { const t0 = Date.now(); let got = ''; while (Date.now() - t0 < ms) { got = await line(); if (got.includes(want)) return [true, got]; await page.waitForTimeout(100); } return [false, got]; };
  const saved = async () => { const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#ivritAuto .ie-action-btn.primary')]); const f = path.join(TMP, `${steps}.ivrit`); await dl.saveAs(f); return (JSON.parse(fs.readFileSync(f, 'utf8')).data.userFonts || []).map(x => x.name); };
  await page.goto(BASE + '/index.html', { waitUntil: 'domcontentloaded' }); await ready();
  await page.locator('footer button.hf-link').nth(1).click();   // Import / Export All Settings
  check(cell, 'the window opened', await page.evaluate(() => document.getElementById('ieBackdrop').classList.contains('open')));
  let [ok, got] = await lineHas(NONE[cell.lang]); check(cell, 'an empty profile: the line counts nothing', ok, got);
  // (1) upload
  await page.locator('#myFontsSection input[type=file]').setInputFiles(FONT);
  await page.waitForFunction(() => document.querySelectorAll('#myFontsList > div').length === 1);
  [ok, got] = await lineHas(ONE[cell.lang]); check(cell, 'after an upload the line counts one font', ok, got);
  let names = await saved(); check(cell, 'the file saved after the upload holds the font', names.length === 1, names);
  // (2) remove
  await page.locator('#myFontsList > div button').last().click();
  await page.waitForFunction(() => document.querySelectorAll('#myFontsList > div').length === 0);
  [ok, got] = await lineHas(NONE[cell.lang]); check(cell, 'after the removal the line counts nothing', ok, got);
  names = await saved(); check(cell, 'the file saved after the removal holds no font', names.length === 0, names);
  await page.click('#ivritModeManual'); await page.click('#ivritManual .btn-row button:first-child'); await page.waitForTimeout(200);
  const manual = JSON.parse(await page.inputValue('#ieTextarea')); check(cell, 'the Manual text block exported after the removal holds no font', (manual.userFonts || []).length === 0, (manual.userFonts || []).map(x => x.name));
  await page.click('#ivritModeAuto');
  // (3) a page opened at ?alltools=open over a stored font
  await page.locator('#myFontsSection input[type=file]').setInputFiles(FONT);
  await page.waitForFunction(() => document.querySelectorAll('#myFontsList > div').length === 1);
  await page.goto(BASE + '/index.html?alltools=open', { waitUntil: 'domcontentloaded' }); await ready();
  check(cell, '?alltools=open opened the window', await page.evaluate(() => document.getElementById('ieBackdrop').classList.contains('open')));
  [ok, got] = await lineHas(ONE[cell.lang]); check(cell, 'opened at ?alltools=open over a stored font, the line counts it', ok, got);
  await ctx.close();
}
await browser.close(); server.close(); fs.rmSync(TMP, { recursive: true, force: true });
console.log(`S826 hub backup follows My Fonts: ${steps} steps in ${CELLS.length} cells, ${failed} failed; page errors ${errors}`);
process.exit(failed || errors ? 1 : 0);
