#!/usr/bin/env node
// S807 (pattern symbol-only accessible name, a transient carrier the S806 census logged) — while the dashboard looks up
// the place for "📍 Current Location", both copies of the button (the drawer's and the first-run card's) read "…" and
// are disabled: for that moment a screen reader's name for the control has no letter, and the card's button shrinks to
// one character. Now the busy button keeps its label with an ellipsis ("📍 Current Location…").
//   Per cell EN light 1280 / HE dark 800 / EN dark 390, the geolocation answer held until the probe releases it:
//   (1) the first-run card's button pressed by a click: both buttons disabled, each one's accessible name (CDP AX)
//   holds the label's letters (the drawer's, hidden then, by its text), its text ends in "…", nothing overflows, the card's button keeps ≥ 90% of its width;
//   (2) control: the refusal released — the label back without "…", enabled, the focus back on the card's button, the
//   refusal note shown; (3) the drawer's button (Weather → Location) pressed by Enter: the same busy name; (4) control:
//   a position released (the place lookup is offline here, so the catch path) — idle again, enabled; 0 page errors.
//
//   node scripts/loop/probes/S807-dashboard-location-button-keeps-its-name.mjs     exit 1 on any failure
//   ROOT=<a git archive of another tree> runs that copy (the tree before S807 fails (1) and (3): 9 / 15)
import pkg from '/opt/node22/lib/node_modules/playwright/index.js';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const { chromium } = pkg;
const ROOT = process.env.ROOT || path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..', '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.css': 'text/css' };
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
for (const [name, w, h, lang, dark] of [['EN light 1280', 1280, 900, 'en', false], ['HE dark 800', 800, 900, 'he', true], ['EN dark 390', 390, 844, 'en', true]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block', colorScheme: dark ? 'dark' : 'light' });
  await ctx.addInitScript(([lang, dark]) => {
    if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('hebrewBlender_lang', lang); localStorage.setItem('hebrewBlender_darkMode', dark ? '1' : '0'); }
    window.__geo = { calls: 0, hold: null };
    Object.defineProperty(navigator, 'geolocation', { configurable: true, value: { getCurrentPosition(ok, err) { window.__geo.calls++; window.__geo.hold = { ok, err }; } } });
  }, [lang, dark]);
  const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(String(e.message || e)));
  await page.route('**/*', r => { const u = r.request().url(); return (u.startsWith(BASE) || /^(data|blob):/.test(u)) ? r.continue() : r.abort(); });
  await page.goto(`${BASE}/classroom_dashboard.html`, { waitUntil: 'load' }); await page.waitForTimeout(1500);
  const tag = s => `${name} ${s}`;
  const cdp = await ctx.newCDPSession(page); await cdp.send('Accessibility.enable');
  const axName = async (id) => { const { nodes } = await cdp.send('Accessibility.getFullAXTree'); const be = await page.evaluate((id) => { const el = document.getElementById(id); return !!el; }, id); if (!be) return null; const { root } = await cdp.send('DOM.getDocument', { depth: 0 }); const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector: '#' + id }); const { node } = await cdp.send('DOM.describeNode', { nodeId }); const n = nodes.find(x => x.backendDOMNodeId === node.backendNodeId); return n ? (n.name?.value ?? '') : '(not in tree)'; };
  const label = await page.evaluate(() => I18n.t('dashboard.display.current_location'));
  const letters = label.replace(/[^\p{L}]/gu, '');
  const st = () => page.evaluate(() => ['frCurrentLocBtn', 'currentLocBtn'].map(id => { const b = document.getElementById(id); return b ? { id, text: b.textContent, dis: b.disabled, w: Math.round(b.getBoundingClientRect().width), over: b.scrollWidth > b.clientWidth + 1 } : { id, missing: true }; }));
  // (1) the first-run card
  const fr = page.locator('#frCurrentLocBtn');
  if (!(await fr.isVisible().catch(() => false))) { report(false, tag('the first-run card\'s location button is on screen (harness)')); await ctx.close(); continue; }
  await fr.scrollIntoViewIfNeeded();
  const w0 = await page.evaluate(() => Math.round(document.getElementById('frCurrentLocBtn').getBoundingClientRect().width));
  await fr.click(); await page.waitForTimeout(250);
  const s1 = await st(); const n1a = await axName('frCurrentLocBtn'); const n1b = await axName('currentLocBtn');
  const calls1 = await page.evaluate(() => window.__geo.calls);
  const busyOk = (s, n) => s.dis && s.text.endsWith('…') && !s.over && n !== null && n.replace(/[^\p{L}]/gu, '').includes(letters);
  report(calls1 === 1 && busyOk(s1[0], n1a) && busyOk(s1[1], n1b === '(not in tree)' ? s1[1].text : n1b) && s1[0].w >= w0 * 0.9, tag(`(1) the card's button pressed: busy ${JSON.stringify(s1)}, names "${n1a}" / "${n1b}" (label "${label}", width before ${w0})`));
  // (2) control: the refusal
  await page.evaluate(() => window.__geo.hold.err({ code: 1, message: 'User denied Geolocation' })); await page.waitForTimeout(250);
  const s2 = await st();
  const f2 = await page.evaluate(() => ({ focus: document.activeElement && document.activeElement.id, note: [...document.querySelectorAll('.sched-warn')].some(d => d.offsetParent && d.textContent.length > 0) }));
  report(s2.every(s => !s.dis && s.text === label) && f2.focus === 'frCurrentLocBtn' && f2.note, tag(`(2) control: refused — idle ${JSON.stringify(s2.map(s => [s.text, s.dis]))}, ${JSON.stringify(f2)}`));
  // (3) the drawer's button by Enter
  await page.evaluate(() => { if (typeof frSkip === 'function') try { frSkip(); } catch (e) {} document.querySelectorAll('.fr-backdrop.open').forEach(o => o.classList.remove('open')); openSettingsAtPanel('location'); });
  await page.waitForTimeout(500);
  const db = page.locator('#currentLocBtn');
  if (!(await db.isVisible().catch(() => false))) { report(false, tag('the drawer\'s location button is on screen (harness)')); await ctx.close(); continue; }
  await db.scrollIntoViewIfNeeded(); await db.focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(250);
  const s3 = await st(); const n3 = await axName('currentLocBtn');
  const calls3 = await page.evaluate(() => window.__geo.calls);
  report(calls3 === 2 && busyOk(s3[1], n3), tag(`(3) the drawer's button by Enter: busy ${JSON.stringify(s3[1])}, name "${n3}"`));
  // (4) control: a position (the place lookup is aborted: the catch path)
  await page.evaluate(() => window.__geo.hold.ok({ coords: { latitude: 40.7, longitude: -74 } })); await page.waitForTimeout(1200);
  const s4 = await st();
  report(s4.every(s => !s.dis && s.text === label), tag(`(4) control: a position — idle ${JSON.stringify(s4.map(s => [s.text, s.dis]))}`));
  report(errors.length === 0, tag(`page errors ${errors.length} ${errors.join(' | ')}`));
  await ctx.close();
}
await browser.close(); server.close();
console.log(`\n${cells - fails} / ${cells}`);
process.exit(fails ? 1 : 0);
