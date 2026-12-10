#!/usr/bin/env node
// S823 — Bulk Copy's text box and the Transliteration Style.
//  (1) In Word, Word — Definition and Definition modes the box prints no transliteration, so Select all matching must not
//      run the transliteration library at all (it ran it over all 13,081 words: 5–6 s with the page frozen).
//  (2) In the two modes that print one, the box must follow the style: after a change of style every selected line
//      carries the transliteration its card shows (the box kept the style the words were picked in).
// The library is a counted stand-in served in place of esm.sh (each style answers with its own letters, each call is
// counted), so the probe needs no network and its zero is a count, not a timing. Real clicks × EN light 1280 / HE dark 800.
//
//   node scripts/loop/probes/S823-dictionary-bulk-box-and-the-transliteration-style.mjs
//   exit 1 when a step fails or a handle is missing. ROOT=<a git archive of the tree> runs another copy (the tree before
//   S823 fails steps 2, 4, 5 and 6); --json prints the record.
import pkg from '/opt/node22/lib/node_modules/playwright/index.js';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const { chromium } = pkg;
const ROOT = process.env.ROOT || path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..', '..');
const JSON_OUT = process.argv.includes('--json');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.css': 'text/css' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(p).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;
// The stand-in: every schema object gets a letter in the order the page builds them (sbl a, modernIsraeli b, ashkenazi c,
// simpleStressed d), transliterate() answers "t" + that letter + one "x" per Hebrew letter, and counts its calls.
const LIB = `let n = 0; export class SBL { constructor(o) { this.k = 'abcdefgh'[n++] || 'z'; } }
export function transliterate(t, s) { window.__s823calls = (window.__s823calls || 0) + 1; return 't' + ((s && s.k) || 'a') + 'x'.repeat((String(t).match(/[\\u05D0-\\u05EA]/g) || []).length); }`;
const SCHEMAS = `export const brillAcademic = { k: 'r' };`;
const browser = await chromium.launch();
const record = []; let fail = 0;
const CELLS = [{ lang: 'en', dark: false, w: 1280 }, { lang: 'he', dark: true, w: 800 }];
for (const cell of (process.env.ONE ? CELLS.slice(0, 1) : CELLS)) {
  const id = `${cell.lang} ${cell.dark ? 'dark' : 'light'} ${cell.w}`;
  const ctx = await browser.newContext({ viewport: { width: cell.w, height: 900 }, serviceWorkers: 'block' });
  const page = await ctx.newPage(); page.setDefaultTimeout(8000); const errors = []; page.on('pageerror', e => errors.push(String(e)));
  let libHits = 0;
  await page.route('**/*', r => {
    const u = r.request().url();
    if (u.startsWith(base) || u.startsWith('data:') || u.startsWith('blob:')) return r.continue();
    if (u.startsWith('https://esm.sh/hebrew-transliteration@')) { libHits++; return r.fulfill({ status: 200, contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: /\/schemas$/.test(u) ? SCHEMAS : LIB }); }
    return r.abort();
  });
  await page.addInitScript(([lang, dark]) => { if (sessionStorage.getItem('s823')) return; sessionStorage.setItem('s823', '1'); localStorage.setItem('hebrewBlender_lang', lang); localStorage.setItem('hebrewBlender_darkMode', dark ? '1' : '0'); localStorage.setItem('hebrewDictionary_tourSeen', '1'); }, [cell.lang, cell.dark]);
  await page.goto(base + '/hebrew_dictionary.html', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.querySelectorAll('#resultsGrid .word-card').length > 10, null, { timeout: 60000 });
  await page.evaluate(() => window.I18n.ready); await page.waitForTimeout(300);
  // what the box says against what the cards show: per selected line on screen, the transliteration its card prints
  const read = () => page.evaluate(() => {
    const lines = document.getElementById('bulkTextarea').value.split('\n').filter(Boolean);
    const picked = [...document.querySelectorAll('#resultsGrid .word-card')].filter(c => c.querySelector('.wc-bulk-cb:checked'));
    const cards = picked.filter(c => c.querySelector('.wc-translit'));
    const shown = cards.map(c => c.querySelector('.wc-translit').textContent.trim());
    const want = new Set(shown.map(t => ' — ' + t));
    return { lines: lines.length, picked: picked.length, cards: cards.length, sample: shown[0] || null, line0: lines[0] || null,
      carrying: lines.filter(l => [...want].some(t => l.includes(t + ' — ') || l.endsWith(t))).length,
      calls: window.__s823calls || 0, count: document.getElementById('bulkCount').textContent.trim(), ready: !!(window.HebrewTransliterator && window.HebrewTransliterator.ready) };
  });
  const step = async (name, fn, check) => {
    let r = null;
    try { await fn(); await page.waitForTimeout(350); r = await read(); } catch (e) { r = { error: String(e).split('\n')[0] }; }
    const ok = !!(r && !r.error && check(r)); if (!ok) fail++;
    record.push({ cell: id, name, ok, r });
    if (!JSON_OUT) console.log(`${ok ? '✔' : '✘'} ${id} — ${name}: ${JSON.stringify(r)}`);
  };
  // the folds opened by their own headers, as a teacher opens them
  await page.evaluate(() => { const s = document.getElementById('appSidebar'); if (s.getBoundingClientRect().width < 50) { const b = document.getElementById('sidebarShowBtn'); if (b) b.click(); } });
  const openFold = async sel => { const t = page.locator(sel); if (await t.evaluate(e => e.closest('.adv-section,.panel').classList.contains('collapsed'))) await t.click(); };
  await openFold('#panelAdvanced > .panel-title');
  await openFold('.adv-section-title[data-i18n="dictionary.copy.opts_head"]');
  await openFold('.adv-section:has(#translitStyleSelect) > .adv-section-title');
  const style = async v => { await page.selectOption('#translitStyleSelect', v); if (v !== 'default') await page.waitForFunction(() => window.HebrewTransliterator.ready, null, { timeout: 15000 }); };
  const mode = v => page.click(`input[name="copyMode"][value="${v}"]`);
  const press = sel => page.click(`#bulkPanel button[onclick="${sel}"]`);
  const zero = () => page.evaluate(() => { window.__s823calls = 0; });

  // 1 the control: a library style reaches the cards (the stand-in is live and counted)
  await step('1 control: Modern Israeli reaches the cards through the library', () => style('modernIsraeli'),
    r => r.ready && r.calls >= 50 && libHits >= 2);
  await page.click('#bulkModeCb'); await page.waitForTimeout(300);
  // 2 Word mode: Select all matching selects the corpus without one library call
  await zero();
  await step('2 Word mode: Select all matching runs the library 0 times', () => press('selectAllMatching()'), r => r.lines > 10000 && r.calls === 0);
  // 3 the control for 2's count: the mode that prints a transliteration does call it, once per word not yet styled
  await press('clearBulkSelection()'); await mode('transdef'); await zero();
  await step('3 control: Word — Transliteration — Definition, Select page — every line carries its card\'s transliteration', () => press('selectAllOnPage()'),
    r => r.cards >= 50 && r.lines === r.picked && r.carrying >= r.cards && /^tb/.test(r.sample));
  // 4 the box follows a change of style
  await step('4 style → Ashkenazi: every selected line carries the new transliteration', () => style('ashkenazi'),
    r => r.cards >= 50 && r.lines === r.picked && r.carrying >= r.cards && /^tc/.test(r.sample));
  // 5 … and back to the built-in one
  await step('5 style → Default: every selected line carries the built-in transliteration', () => style('default'),
    r => r.cards >= 50 && r.lines === r.picked && r.carrying >= r.cards && !/^t[a-d]x+$/.test(r.sample));
  // 6 All info follows it too
  await mode('allinfo');
  await step('6 All info, style → Simple Stressed: every selected line carries the new transliteration', () => style('simpleStressed'),
    r => r.cards >= 50 && r.lines === r.picked && r.carrying >= r.cards && /^td/.test(r.sample));
  // 7 a mode that prints none stays as it was through a style change (and costs nothing)
  await mode('definition'); await zero(); const before = await page.evaluate(() => document.getElementById('bulkTextarea').value);
  await step('7 Word — Definition: a style change leaves the box as it was', () => style('ashkenazi'),
    r => r.lines === r.picked && r.carrying === 0);
  const same = before === await page.evaluate(() => document.getElementById('bulkTextarea').value);
  if (!same) { fail++; if (!JSON_OUT) console.log(`✘ ${id} — 7b the box changed in a mode that prints no transliteration`); }
  record.push({ cell: id, name: '7b box unchanged', ok: same });
  if (errors.length) { fail++; if (!JSON_OUT) console.log(`✘ ${id} — page errors: ${errors[0]}`); }
  record.push({ cell: id, name: 'page errors', ok: !errors.length, errors });
  await ctx.close();
}
await browser.close(); server.close();
if (JSON_OUT) console.log(JSON.stringify({ fail, record }, null, 1));
else console.log(fail ? `FAIL ${fail}` : `PASS ${record.length} checks`);
process.exit(fail ? 1 : 0);
