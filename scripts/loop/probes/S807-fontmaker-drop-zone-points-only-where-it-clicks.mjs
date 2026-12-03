#!/usr/bin/env node
// S807 (the S806 A candidate beside pattern pointer-only-control) — every Font Maker upload zone (`.drop`) drew a
// pointer cursor over its whole area. Three zones take a click anywhere ("…or click to browse": the sheet, the font,
// a mark sheet), but the single-letter zone and the custom mark's ("…or browse.") take a click only on the word
// "browse" (a button since S806): over the rest of them the hand promised a click that did nothing. Now a zone that
// holds the browse button draws the ordinary cursor; the button keeps its pointer.
//   Per cell EN light 1280×900 / HE dark 800×900 (a fresh project, the onboarding wizard set aside):
//   (1) #letterDrop's cursor is not a pointer, its "browse" button's is; (2) control: a click on the zone's text opens
//   no file chooser (the behaviour the cursor now states); (3) control: a click on "browse" opens one; (4) a zone built
//   from the mark zone's markup (`_dropBrowse('markFile')` inside `.drop`, the custom mark's template) draws the same;
//   (5) control: the sheet zone (#combinedDrop, Sheet mode) keeps its pointer and a click on it opens the chooser;
//   (6) control: a file dragged over #letterDrop still lights it (`.drag`); 0 page errors.
//
//   node scripts/loop/probes/S807-fontmaker-drop-zone-points-only-where-it-clicks.mjs     exit 1 on any failure
//   ROOT=<a git archive of another tree> runs that copy (the tree before S807 fails (1) and (4): 10 / 14)
import pkg from '/opt/node22/lib/node_modules/playwright/index.js';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const { chromium } = pkg;
const ROOT = process.env.ROOT || path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..', '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.css': 'text/css', '.wasm': 'application/wasm' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(p).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}`;
let fails = 0, cells = 0;
const report = (good, msg) => { cells++; if (!good) fails++; console.log(`${good ? 'PASS' : 'FAIL'} ${msg}`); };
const browser = await chromium.launch();
for (const [name, w, lang, dark] of [['EN light 1280', 1280, 'en', false], ['HE dark 800', 800, 'he', true]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: 900 }, serviceWorkers: 'block', colorScheme: dark ? 'dark' : 'light' });
  await ctx.addInitScript(([lang, dark]) => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('hebrewBlender_lang', lang); localStorage.setItem('hebrewBlender_darkMode', dark ? '1' : '0'); } }, [lang, dark]);
  const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(String(e.message || e)));
  page.on('dialog', d => d.dismiss().catch(() => {}));
  await page.route('**/*', r => { const u = r.request().url(); return (u.startsWith(BASE) || /^(data|blob):/.test(u)) ? r.continue() : r.abort(); });
  await page.goto(`${BASE}/Hebrew_Font_Maker.html`, { waitUntil: 'load' }); await page.waitForTimeout(2500);
  await page.evaluate(() => document.querySelectorAll('.overlay.open').forEach(o => o.classList.remove('open')));
  await page.waitForTimeout(300);
  const tag = s => `${name} ${s}`;
  const chooserOn = async (fn) => { const p = page.waitForEvent('filechooser', { timeout: 1500 }).catch(() => null); await fn(); return !!(await p); };
  // (1)
  const s1 = await page.evaluate(() => { const z = document.getElementById('letterDrop'); const b = z && z.querySelector('.drop-browse'); return z && b ? { zone: getComputedStyle(z).cursor, browse: getComputedStyle(b).cursor, mode: project.inputMode } : { missing: !z ? 'zone' : 'browse' }; });
  report(!s1.missing && s1.zone !== 'pointer' && s1.browse === 'pointer', tag(`(1) the letter zone's cursor ${JSON.stringify(s1)}`));
  // (2) control: a click on the zone's text (its top-start corner, clear of the word "browse")
  const box = await page.locator('#letterDrop').boundingBox();
  const c2 = box ? await chooserOn(() => page.mouse.click(box.x + (lang === 'he' ? box.width - 12 : 12), box.y + 8)) : null;
  report(box && c2 === false, tag(`(2) control: a click on the zone's corner opens no chooser (${c2})`));
  // (3) control: "browse"
  const c3 = await chooserOn(() => page.locator('#letterDrop .drop-browse').click());
  report(c3, tag(`(3) control: a click on "browse" opens the chooser (${c3})`));
  // (4) the custom mark's zone markup
  const s4 = await page.evaluate(() => { if (typeof _dropBrowse !== 'function') return { helper: false }; const d = document.createElement('div'); d.className = 'drop'; d.id = 'probeMarkDrop'; d.innerHTML = 'Drop an image of <b>x</b>, or ' + _dropBrowse('markFile') + '.'; document.getElementById('letterDrop').parentNode.appendChild(d); const r = { helper: true, zone: getComputedStyle(d).cursor, browse: getComputedStyle(d.querySelector('.drop-browse')).cursor }; d.remove(); return r; });
  const src = fs.readFileSync(path.join(ROOT, 'Hebrew_Font_Maker.html'), 'utf8');
  const tmpl = /id="markDrop">[^\n]*_dropBrowse\('markFile'\)/.test(src);
  report(s4.helper && tmpl && s4.zone !== 'pointer' && s4.browse === 'pointer', tag(`(4) the mark zone's markup (its template calls _dropBrowse: ${tmpl}) ${JSON.stringify(s4)}`));
  // (6) control: a drag still lights the letter zone (before (5) rebuilds the panel)
  const s6 = await page.evaluate(() => { const z = document.getElementById('letterDrop'); const dt = new DataTransfer(); z.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt })); const on = z.classList.contains('drag'); z.dispatchEvent(new DragEvent('dragleave', { bubbles: true, dataTransfer: dt })); return { on, off: !z.classList.contains('drag') }; });
  report(s6.on && s6.off, tag(`(6) control: a drag lights the letter zone and leaving unlights it ${JSON.stringify(s6)}`));
  // (5) control: the sheet zone
  const sheetBtn = page.locator('#modeCombined');
  if (await sheetBtn.count()) { await sheetBtn.click(); await page.waitForTimeout(500); } else await page.evaluate(() => setInputMode('combined'));
  const s5 = await page.evaluate(() => { const z = document.getElementById('combinedDrop'); return z && z.offsetParent ? { cursor: getComputedStyle(z).cursor, browseInside: !!z.querySelector('.drop-browse') } : { missing: true }; });
  const c5 = !s5.missing ? await chooserOn(() => page.locator('#combinedDrop').click()) : null;
  report(!s5.missing && s5.cursor === 'pointer' && !s5.browseInside && c5, tag(`(5) control: the sheet zone keeps its pointer and opens the chooser ${JSON.stringify(s5)} (${c5})`));
  report(errors.length === 0, tag(`page errors ${errors.length} ${errors.join(' | ')}`));
  await ctx.close();
}
await browser.close(); server.close();
console.log(`\n${cells - fails} / ${cells}`);
process.exit(fails ? 1 : 0);
