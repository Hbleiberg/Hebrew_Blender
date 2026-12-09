#!/usr/bin/env node
// Detector for the loop pattern `new-page-print-block-without-the-ink-remap` (docs/reference/loop-patterns.md), and
// the default-state arm of `dark-literal-escapes-the-print-tokens`.
//
// Shape: a page printed from dark mode keeps part of the dark theme on paper — its print block never restates the
// light tokens (pale text on white, dark tiles when "Background graphics" is on), or it does and a `body.dark` rule
// that names a literal or an unmapped token (`--navy-deep`, `--gold-light`) outranks the remap. Paper takes the light
// palette whatever the screen theme, so the two prints must be the same sheet.
//
// Rendered: an in-process static server over the repo root, Chromium with every foreign origin aborted and the service
// worker blocked. Each page is loaded twice at 1280×900, light and dark, `beforeprint` dispatched, then print media;
// every element that shows on paper is read in document order (its own text's colour, its background, its border
// colours, an SVG shape's fill and stroke, its shadow) and the two lists are compared. A hit is one element whose
// paper differs between the themes by more than a shade (20 a channel once laid over white). Computed styles, not PDFs: Chromium darkens light text itself in a PDF made
// without background graphics, which hides exactly this defect (findings, trap 327).
// Pages: every root page but the harnesses, plus one of each generated kind (parsha/, holidays/).
// KNOWN lists the carriers still open (reported, never failed); one that comes back clean fails the run, so the list
// is re-trued when a carrier is fixed. Exit 1 on hits.
//   --json          { id, hits: [{ file, line, note }], delta }
//   --only a,b      those pages only
//   --plant         loads index.html with a planted `body.dark .plant-ink{color:#f0d080;background:#0d1220}` box
//                   and must report it (exit 1 if it does not)
import { createServer } from 'node:http';
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, extname, normalize } from 'node:path';
import { createRequire } from 'node:module';

const ID = 'new-page-print-block-without-the-ink-remap';
const root = process.env.ROOT || join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const JSON_OUT = process.argv.includes('--json');
const PLANT = process.argv.includes('--plant');
const onlyAt = process.argv.indexOf('--only');
const ONLY = onlyAt > -1 ? process.argv[onlyAt + 1].split(',') : null;
const PW = ['/opt/node22/lib/node_modules/playwright/index.js', 'playwright'];
let chromium;
for (const p of PW) { try { chromium = (p.startsWith('/') ? (await import(p)).default : createRequire(import.meta.url)(p)).chromium; break; } catch (e) {} }
if (!chromium) { console.log(`${ID}: Playwright not found — skipped.`); process.exit(0); }

const SKIP = /^(account-test|saves-test|i18n-test|emoji_torah|googlee)/;
// Carriers still open: the reason is printed beside what was measured.
const KNOWN = {
  'Hebrew_Font_Maker.html': 'an app with no print design: Ctrl+P prints its screen (S669 P4)',
  'trope_review.html': "the maintainer's own review page (S820 P4)",
  'letter_discrimination.html': 'the unlisted research page has no print remap (S820 P4)',
  'classroom_dashboard.html': 'the clock prints gold-brown from dark, navy from light (S820 P4)',
  'torah_trainer.html': "the footer credit prints Sefaria's white badge from dark, its blue one from light: both readable (S820 P4)",
};
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.otf': 'font/otf', '.webmanifest': 'application/manifest+json', '.ico': 'image/x-icon', '.txt': 'text/plain', '.xml': 'application/xml' };
const PLANT_HTML = '<style>body.dark .plant-ink{color:#f0d080;background:#0d1220;}</style><div class="plant-ink">plant</div>';
const server = createServer((req, res) => {
  const u = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const f = normalize(join(root, u === '/' ? 'index.html' : u));
  if (!f.startsWith(root) || !existsSync(f) || statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  let body = readFileSync(f);
  if (PLANT && u === '/index.html') body = Buffer.from(body.toString('utf8').replace('</body>', PLANT_HTML + '</body>'));
  res.writeHead(200, { 'content-type': TYPES[extname(f)] || 'application/octet-stream' }); res.end(body);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;

const firstOf = (dir) => { const d = join(root, dir); if (!existsSync(d)) return []; const fs = readdirSync(d).filter(f => f.endsWith('.html')).sort(); return [...new Set(['index.html', fs.find(f => f !== 'index.html')].filter(f => f && fs.includes(f)))].map(f => `${dir}/${f}`); };
let pages = PLANT ? ['index.html'] : [...readdirSync(root).filter(f => f.endsWith('.html') && !SKIP.test(f)).sort(), ...firstOf('parsha'), ...firstOf('holidays')];
if (ONLY && !PLANT) pages = pages.filter(p => ONLY.includes(p));

// What one element puts on paper. Runs in the page, under print media.
const READ = () => {
  const out = [];
  const tr = (c) => !c || c === 'transparent' || /rgba\(\d+, \d+, \d+, 0\)/.test(c);
  for (const e of document.querySelectorAll('body, body *')) {
    if (e.closest('template') || !e.checkVisibility({ checkVisibilityCSS: true, checkOpacity: true }) || !e.getClientRects().length) { out.push(null); continue; }
    const s = getComputedStyle(e), svg = e instanceof SVGElement && e.tagName.toLowerCase() !== 'svg';
    const ownText = [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
    const p = [];
    if (ownText) p.push('text ' + s.color);
    if (!tr(s.backgroundColor)) p.push('background ' + s.backgroundColor);
    if (s.backgroundImage && s.backgroundImage !== 'none' && /gradient/.test(s.backgroundImage)) p.push('gradient ' + s.backgroundImage.slice(0, 80));
    for (const side of ['Top', 'Right', 'Bottom', 'Left']) if (parseFloat(s['border' + side + 'Width']) > 0 && s['border' + side + 'Style'] !== 'none' && !tr(s['border' + side + 'Color'])) p.push('border-' + side.toLowerCase() + ' ' + s['border' + side + 'Color']);
    if (s.boxShadow && s.boxShadow !== 'none') p.push('shadow ' + s.boxShadow);
    if (svg) { if (s.fill && s.fill !== 'none') p.push('fill ' + s.fill); if (s.stroke && s.stroke !== 'none') p.push('stroke ' + s.stroke); }
    const cls = typeof e.className === 'string' ? e.className : (e.className && e.className.baseVal) || '';
    out.push({ tag: e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (cls.trim() ? '.' + cls.trim().split(/\s+/).slice(0, 2).join('.') : ''), p });
  }
  return out;
};

// Two marks are alike when they are the same kind and their colours, laid over white paper, are within TOL a channel
// (a cream tint against white, two golds a shade apart): nobody sees that on a sheet, and a hit must be worth a fix.
const TOL = 20;
const onWhite = (str) => { const m = /rgba?\(([\d.]+), ([\d.]+), ([\d.]+)(?:, ([\d.]+))?\)/.exec(str); if (!m) return null; const a = m[4] === undefined ? 1 : +m[4]; return { rgb: [1, 2, 3].map(i => 255 - (255 - +m[i]) * a), rest: str.replace(m[0], '') }; };
const alike = (x, y) => { if (x.split(' ')[0] !== y.split(' ')[0]) return false; const a = onWhite(x), b = onWhite(y); return !!a && !!b && a.rest === b.rest && a.rgb.every((v, i) => Math.abs(v - b.rgb[i]) <= TOL); };

const browser = await chromium.launch();
const hits = [], known = [];
let measured = 0;
for (const file of pages) {
  const read = {};
  let failed = null;
  await Promise.all([false, true].map(async (dark) => {
    const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce', colorScheme: dark ? 'dark' : 'light' });
    await ctx.route('**/*', r => (r.request().url().startsWith(base) || /^(data|blob):/.test(r.request().url()) ? r.continue() : r.abort()));
    await ctx.addInitScript(d => { try { localStorage.setItem('hebrewBlender_darkMode', d ? '1' : '0'); } catch (e) {} window.print = () => {}; }, dark);
    const page = await ctx.newPage(); page.on('dialog', d => d.dismiss().catch(() => {}));
    try {
      await page.goto(`${base}/${file}`, { waitUntil: 'load', timeout: 30000 });
      await page.waitForTimeout(900);
      await page.evaluate(() => { try { window.dispatchEvent(new Event('beforeprint')); } catch (e) {} });
      await page.emulateMedia({ media: 'print' });
      await page.waitForTimeout(150);
      read[dark ? 'dark' : 'light'] = await page.evaluate(READ);
    } catch (e) { failed = `load failed: ${String(e.message).split('\n')[0]}`; }
    await ctx.close();
  }));
  const found = [];
  if (failed) found.push(failed);
  else {
    const L = read.light, D = read.dark;
    if (L.some(Boolean)) measured++;
    if (L.length !== D.length) found.push(`the two themes build different pages (${L.length} vs ${D.length} elements): not compared`);
    else {
      const seen = new Map();
      for (let i = 0; i < L.length; i++) {
        const a = L[i], b = D[i];
        if (!a && !b) continue;
        if (!a || !b) { const x = a || b; const k = x.tag + ' prints from ' + (a ? 'light' : 'dark') + ' only'; seen.set(k, (seen.get(k) || 0) + 1); continue; }
        const A = new Set(a.p), diff = b.p.filter(x => !A.has(x) && !a.p.some(y => alike(x, y)));
        if (a.p.length !== b.p.length && !diff.length) diff.push('fewer marks: ' + a.p.filter(x => !b.p.some(y => alike(x, y))).join(', '));
        for (const d of diff) { const kind = d.split(' ')[0], was = a.p.find(x => x.startsWith(kind + ' ')); const k = `${a.tag} ${d}${was ? ' (light: ' + was.slice(kind.length + 1) + ')' : ''}`; seen.set(k, (seen.get(k) || 0) + 1); }
      }
      for (const [k, n] of seen) found.push(n > 1 ? `${k} ×${n}` : k);
    }
  }
  if (KNOWN[file]) {
    if (found.length) known.push({ file, note: `${KNOWN[file]} — ${found.length} difference(s)` });
    else hits.push({ file, line: 0, note: 'listed in KNOWN but prints alike now: take it out of the list' });
    continue;
  }
  for (const note of found.slice(0, 12)) hits.push({ file, line: 0, note });
  if (found.length > 12) hits.push({ file, line: 0, note: `(+${found.length - 12} more)` });
}
await browser.close(); server.close();

if (PLANT) {
  const ok = hits.some(h => /\.plant-ink text /.test(h.note)) && hits.some(h => /\.plant-ink background /.test(h.note));
  if (JSON_OUT) console.log(JSON.stringify({ id: ID, plant: ok }));
  else console.log(ok ? `${ID}: plant reported (${hits.length} hit(s) with it).` : `${ID}: PLANT NOT REPORTED.`);
  process.exit(ok ? 0 : 1);
}
if (!measured) { console.log(`${ID}: nothing measured — the detector did not resolve.`); process.exit(1); }
if (JSON_OUT) console.log(JSON.stringify({ id: ID, hits, known, delta: null }, null, 1));
else {
  console.log(`${ID}: ${hits.length} hit(s) over ${pages.length} pages, dark vs light under print media (${known.length} known carrier(s)).`);
  for (const h of hits) console.log(`  ${h.file} ${h.note}`);
  for (const k of known) console.log(`  known: ${k.file} ${k.note}`);
}
process.exit(hits.length ? 1 : 0);
