#!/usr/bin/env node
// S806 (pass A, pattern pointer-only-control) — the Font Maker's single-letter upload zone ("Drop an image for alef,
// or browse.") and its custom-mark twin hide their file inputs (display:none, no button), and drag-and-drop is the
// zone's only other way in: the word "browse" was a span with an onclick, so no keyboard could pick a file. Now it is
// a button drawn as the same underlined word.
//   Per cell EN light 1280×900 / HE dark 800×900 (a fresh project, the onboarding wizard set aside as the recipe says):
//   (1) #letterDrop holds a button named "browse" (in Hebrew, its translation), the zone's only control, underlined,
//   in the zone's own font size; (2) Tab from the Add-letters group's last button (Draw) reaches it; (3) Enter opens the file
//   chooser, and an image picked there lands on the open letter (its source); (4) Space opens the chooser too;
//   (5) control: a mouse click opens it; (6) control: the custom-mark zone builds the same button (static: its
//   template calls _dropBrowse); 0 page errors.
//
//   node scripts/loop/probes/S806-fontmaker-browse-picks-a-file-by-keyboard.mjs     exit 1 on any failure
//   ROOT=<a git archive of another tree> runs that copy (the tree before S806 fails (1)–(4) and (6): 4 / 13)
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
const IMG = path.join(ROOT, 'icons', 'icon-192.png');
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
  // (1)
  const s1 = await page.evaluate(() => {
    const z = document.getElementById('letterDrop'); if (!z) return { zone: false };
    const ctl = [...z.querySelectorAll('a[href],button,input,select,textarea,[tabindex]:not([tabindex="-1"])')];
    const b = z.querySelector('.drop-browse'); const cs = b && getComputedStyle(b);
    return { zone: true, mode: project.inputMode, controls: ctl.length, button: !!b && b.tagName === 'BUTTON' && b.type === 'button', text: b ? b.textContent.trim() : null, underline: cs ? /underline/.test(cs.textDecorationLine) : null, sameSize: cs ? cs.fontSize === getComputedStyle(z).fontSize : null };
  });
  report(s1.zone && s1.controls === 1 && s1.button && s1.text && s1.underline && s1.sameSize, tag(`(1) the zone's one control is a button "${s1.text}" ${JSON.stringify(s1)}`));
  // (2)
  await page.focus('#modeDraw');   // the Add letters group's last button (Font is absent when SVG upload is on)
  let reached = false, steps = 0;
  for (; steps < 6 && !reached; steps++) { await page.keyboard.press('Tab'); reached = await page.evaluate(() => document.activeElement.classList.contains('drop-browse')); }
  report(reached, tag(`(2) Tab from Draw reaches "browse" in ${steps} step(s)`));
  // (3)
  const before = await page.evaluate(() => !!curLetter().source.dataUrl);
  let chooser = null;
  if (reached) {
    const p = page.waitForEvent('filechooser', { timeout: 3000 }).catch(() => null);
    await page.keyboard.press('Enter'); chooser = await p;
  }
  if (chooser) { await chooser.setFiles(IMG); await page.waitForTimeout(1500); }
  const after = await page.evaluate(() => !!curLetter().source.dataUrl);
  report(!!chooser && !before && after, tag(`(3) Enter opens the chooser (${!!chooser}); the picked image lands on the letter (before ${before}, after ${after})`));
  // (4) Space
  let c4 = null;
  if (reached) {
    await page.evaluate(() => { const z = document.getElementById('letterDrop'); z && z.querySelector('.drop-browse')?.focus(); });
    const onIt = await page.evaluate(() => document.activeElement.classList.contains('drop-browse'));
    if (onIt) { const p = page.waitForEvent('filechooser', { timeout: 3000 }).catch(() => null); await page.keyboard.press('Space'); c4 = await p; }
  }
  report(!!c4, tag(`(4) Space opens the chooser (${!!c4})`));
  // (5) control: the mouse
  const p5 = page.waitForEvent('filechooser', { timeout: 3000 }).catch(() => null);
  await page.locator('#letterDrop :is(.drop-browse, span[onclick])').first().click().catch(() => {});
  const c5 = await p5;
  report(!!c5, tag(`(5) control: a click on it opens the chooser (${!!c5})`));
  report(errors.length === 0, tag(`page errors ${errors.length} ${errors.join(' | ')}`));
  await ctx.close();
}
// (6) control: the custom-mark zone is built by the same helper
const src = fs.readFileSync(path.join(ROOT, 'Hebrew_Font_Maker.html'), 'utf8');
const markZone = src.match(/id="markDrop">[^\n]*/);
report(!!markZone && /_dropBrowse\('markFile'\)/.test(markZone[0]) && /function _dropBrowse[\s\S]{0,200}<button type="button" class="drop-browse"/.test(src), `(6) control: the custom-mark zone builds the same button (static)`);
await browser.close(); server.close();
console.log(`\n${cells - fails} / ${cells}`);
process.exit(fails ? 1 : 0);
