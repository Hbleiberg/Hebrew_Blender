#!/usr/bin/env node
// S829 — the class editor's Hebrew keyboard button carries its name from the first paint. The shared hebrew-keyboard
// block labels its toggle only in applyI18n() and setOpen(); a page calls applyI18n() at load, but the class editor
// (js/ivrit-classes.js) mounts the keyboard when its window opens, and without that call the button was an empty
// 30×14 pill with no text and no accessible name until someone pressed it, on both pages that hand the editor a
// keyboard (the dashboard and Name Tags).
//
//   node scripts/loop/probes/S829-class-editor-keyboard-button-named.mjs     exit 1 when a check fails
//   ROOT=<a git archive of the tree> runs it on another copy (the control: the tree before S829 fails 4 checks a cell).
//
// No network (every other origin is aborted, the worker is blocked). Per page × EN light 1280 / HE dark 800: the
// editor opened by a real click; the button's text is shared.kbd.show_toggle, it draws its icon and stands at least
// 24px tall, closed; a click opens the panel and renames it; a key types into a Hebrew cell; a language change
// renames it and keeps it open; no page error.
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
await new Promise(r => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}`;
const CELLS = [{ id: 'en-light-1280', lang: 'en', dark: false, w: 1280, h: 800 }, { id: 'he-dark-800', lang: 'he', dark: true, w: 800, h: 1000 }];
const PAGES = [
  { p: 'classroom_dashboard.html', seed: { hebrewDashboard_setupSeen: '1' }, open: async page => { await page.click('#gearBtn'); await page.click('#dashTabClass'); await page.click('#pickerEditClasses'); } },
  { p: 'name_tags.html', seed: {}, open: async page => { await page.click('#ntClassesEdit'); } },
];
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; if (!c) console.log('  FAIL ' + m); };
const browser = await chromium.launch();
for (const cell of CELLS) for (const P of PAGES) {
  const c = await browser.newContext({ viewport: { width: cell.w, height: cell.h }, serviceWorkers: 'block' });
  await c.route('**/*', r => { const u = r.request().url(); return (u.startsWith(BASE) || u.startsWith('data:') || u.startsWith('blob:')) ? r.continue() : r.abort(); });
  await c.addInitScript(seed => { try { if (!sessionStorage.getItem('s829')) { sessionStorage.setItem('s829', '1'); for (const k in seed) localStorage.setItem(k, seed[k]); } } catch (e) {} }, { hebrewBlender_lang: cell.lang, hebrewBlender_darkMode: cell.dark ? '1' : '0', ...P.seed });
  const page = await c.newPage(); page.setDefaultTimeout(8000); const errs = []; page.on('pageerror', e => errs.push(String(e).split('\n')[0]));
  const tag = cell.id + ' ' + P.p;
  await page.goto(BASE + '/' + P.p, { waitUntil: 'domcontentloaded' }); await page.evaluate(() => window.I18n && window.I18n.ready); await page.waitForTimeout(800);
  await page.evaluate(() => { document.querySelectorAll('.overlay.open, .modal-overlay.open').forEach(o => o.classList.remove('open')); IvritClasses.addClass('Kitah Bet', [{ he: 'דָּוִד', en: 'David' }, { he: 'לֵאָה', en: 'Leah' }]); if (typeof classesChanged === 'function') classesChanged(); });
  try { await P.open(page); await page.waitForSelector('.ivc-dialog', { timeout: 5000 }); } catch (e) { ok(false, tag + ': the editor did not open — ' + String(e).split('\n')[0]); await c.close(); continue; }
  await page.waitForTimeout(300);
  const read = () => page.evaluate(() => { const b = document.querySelector('.ivc-dialog .hk-toggle'); if (!b) return null; const r = b.getBoundingClientRect(); return { txt: b.textContent.trim(), h: Math.round(r.height), svg: !!b.querySelector('svg'), exp: b.getAttribute('aria-expanded'), hidden: document.querySelector('.ivc-dialog .hk-panel').hidden }; });
  const a = await read(); ok(!!a, tag + ': the editor shows a keyboard button'); if (!a) { await c.close(); continue; }
  const want = await page.evaluate(() => [I18n.t('shared.kbd.show_toggle'), I18n.t('shared.kbd.hide_toggle')]);
  ok(want[0] && want[0] !== 'shared.kbd.show_toggle', tag + ': the label key resolves');
  ok(a.txt === want[0], tag + `: the button reads "${a.txt}" at first paint, want "${want[0]}"`);
  ok(a.svg && a.h >= 24, tag + ': the button draws its icon and stands ' + a.h + 'px');
  ok(a.exp === 'false' && a.hidden, tag + ': closed at first paint');
  await page.click('.ivc-dialog .hk-toggle'); await page.waitForTimeout(200); const b = await read();
  ok(b.txt === want[1] && b.exp === 'true' && !b.hidden, tag + `: a click opens it and renames it ("${b.txt}")`);
  const typed = await page.evaluate(() => { const cells = () => [...document.querySelectorAll('.ivc-dialog input.ivc-cell[data-f="he"]')].map(i => i.value).join('|'); const k = document.querySelector('.ivc-dialog .hk-panel [data-hk="ins"]'); if (!k) return null; const before = cells(); k.click(); return before !== cells(); });
  ok(typed === true, tag + ': a key types into a Hebrew cell');
  await page.evaluate(l => I18n.setLang(l), cell.lang === 'en' ? 'he' : 'en'); await page.waitForTimeout(500);
  const d = await read(), want2 = await page.evaluate(() => I18n.t('shared.kbd.hide_toggle'));
  ok(d && d.txt === want2 && d.exp === 'true', tag + `: a language change renames it and keeps it open ("${d && d.txt}")`);
  ok(errs.length === 0, tag + ': page errors ' + errs.join(' | '));
  await c.close();
}
await browser.close(); server.close();
console.log(`S829-class-editor-keyboard-button-named: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
