#!/usr/bin/env node
// S805 (pass C, pattern popup-closed-by-scroll-drops-focus) — the shared folder-tree block's Move ▾ menu closes itself
// when the page scrolls or the window resizes (it is placed against its button). Its own keys (↓ / ↑ / Tab / Escape)
// keep the keyboard, but Page Down and End scroll the page and a resize (a rotation) closes it too: the menu was
// removed under the focus, which fell to <body>, and the next Tab began again at the page's skip link. Now a close
// by scroll or resize hands the focus back to the Move button, without scrolling the page back.
//   Three of the six carriers (the block is byte-identical: sha-verify the rest), a folder and two presets seeded:
//   Flash Cards EN light 1280×900, the generator HE dark 800×900, the dashboard EN dark 1280×900. Per carrier, by
//   real keys on the first preset's Move button: (1) Enter opens the menu into its first item; (2) Page Down scrolls
//   and closes it: aria-expanded false, the focus on the Move button, the page not scrolled back, and Tab from there
//   reaches the next control (not <body>, not the skip link); (3) End: the same; (4) a resize: the same;
//   (5) control: ↓ keeps it open and moves inside it; (6) control: Escape closes back to the button; (7) control:
//   choosing the folder moves the preset into it, the focus on its Move button; 0 page errors.
//
//   node scripts/loop/probes/S805-folder-move-menu-scroll-keeps-the-focus.mjs     exit 1 on any failure
//   ROOT=<a git archive of another tree> runs that copy (the tree before S805's second fix fails (2)–(4))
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
const tree = JSON.stringify({ root: [{ t: 'folder', id: 'f805', name: 'Unit 1', open: true, children: [] }, { t: 'item', name: 'Alef-Bet' }, { t: 'item', name: 'Vowels' }] });
const CARRIERS = [
  ['Flash Cards EN light 1280', 'flash_cards.html', 1280, 'en', false, { hebrewFlashCards_presets: JSON.stringify({ 'Alef-Bet': { mode: 'letters' }, 'Vowels': { mode: 'vowels' } }), hebrewFlashCards_presetsFolders: tree }],
  ['generator HE dark 800', 'hebrew_blend_generator.html', 800, 'he', true, { hebrewBlender_presets: JSON.stringify({ 'Alef-Bet': {}, 'Vowels': {} }), hebrewBlender_presetsFolders: tree }],
  ['dashboard EN dark 1280', 'classroom_dashboard.html', 1280, 'en', true, { hebrewDashboard_setupSeen: '1', hebrewDashboard_presets: JSON.stringify({ 'Alef-Bet': {}, 'Vowels': {} }), hebrewDashboard_presetsFolders: tree }],
];
const browser = await chromium.launch();
for (const [name, file, w, lang, dark, store] of CARRIERS) {
  const h = 900;
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block', colorScheme: dark ? 'dark' : 'light' });
  await ctx.addInitScript(([lang, dark, store]) => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('hebrewBlender_lang', lang); localStorage.setItem('hebrewBlender_darkMode', dark ? '1' : '0'); for (const k in store) localStorage.setItem(k, store[k]); } }, [lang, dark, store]);
  const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(String(e.message || e)));
  page.on('dialog', d => d.dismiss().catch(() => {}));
  await page.route('**/*', r => { const u = r.request().url(); return (u.startsWith(BASE) || /^(data|blob):/.test(u)) ? r.continue() : r.abort(); });
  await page.goto(`${BASE}/${file}`, { waitUntil: 'load' });
  await page.waitForTimeout(1500);
  const tag = s => `${name} ${s}`;
  // the preset list's folds open (a collapsed panel, a closed <details>, a closed drawer), as a teacher opens them
  await page.evaluate(() => {
    const l = document.getElementById('presetList');
    for (let e = l; e && e !== document.body; e = e.parentElement) {
      if (e.classList.contains('collapsed')) e.classList.remove('collapsed');
      if (e.tagName === 'DETAILS') e.open = true;
      if (e.hidden) e.hidden = false;
    }
  });
  if (!(await page.locator('#presetList .ft-move-btn').first().isVisible())) {   // the dashboard: its settings drawer, the Presets tab
    await page.evaluate(() => { if (typeof openSettings === 'function') openSettings(); });
    await page.waitForTimeout(600);
    await page.evaluate(() => { const t = document.querySelector('[role=tab][aria-controls="dashTabPanelPresets"]'); if (t) t.click(); });
    await page.waitForTimeout(600);
  }
  const moveBtn = page.locator('#presetList [data-ft-item] .ft-move-btn').first();
  if (!(await moveBtn.isVisible())) { report(false, tag('the seeded preset\'s Move button is not visible (harness)')); await ctx.close(); continue; }
  const st = () => page.evaluate(() => {
    const a = document.activeElement, b = document.querySelector('#presetList [data-ft-item] .ft-move-btn');
    return { menu: !!document.querySelector('.ft-move-menu'), exp: b && b.getAttribute('aria-expanded'), onBtn: a === b, act: a === document.body ? 'BODY' : (a.getAttribute('role') || a.className || a.tagName), y: Math.round(scrollY), sy: Math.round([...document.querySelectorAll('*')].filter(e => e.scrollTop > 0).reduce((n, e) => n + e.scrollTop, 0)) };
  });
  const openByKeys = async () => {
    await page.evaluate(() => { document.querySelector('.ft-move-menu')?.remove(); scrollTo(0, 0); document.querySelectorAll('*').forEach(e => { if (e.scrollTop) e.scrollTop = 0; }); });
    await page.locator('#presetList [data-ft-item] .ft-move-btn').first().focus(); await page.waitForTimeout(500);
    await page.keyboard.press('Enter'); await page.waitForTimeout(300);
    return st();
  };
  const scrolled = (a, b) => b.y > a.y || b.sy > a.sy;
  // (1)
  let s = await openByKeys();
  report(s.menu && s.exp === 'true' && s.act === 'menuitem', tag(`(1) Enter opens the menu into its first item ${JSON.stringify(s)}`));
  // (2), (3)
  for (const [n, key] of [['(2)', 'PageDown'], ['(3)', 'End']]) {
    s = await openByKeys();
    await page.keyboard.press(key); await page.waitForTimeout(500);
    const t = await st();
    await page.keyboard.press('Tab'); await page.waitForTimeout(200);
    const next = await page.evaluate(() => document.activeElement === document.body ? 'BODY' : document.activeElement.classList.contains('skip-link') ? 'SKIP' : (document.activeElement.className || document.activeElement.tagName));
    report(s.menu && scrolled(s, t) && !t.menu && t.exp === 'false' && t.onBtn && next !== 'BODY' && next !== 'SKIP', tag(`${n} ${key}: scrolled, closed, the focus on Move, not scrolled back; then Tab → ${next} ${JSON.stringify(t)}`));
  }
  // (4)
  s = await openByKeys();
  await page.setViewportSize({ width: w - 40, height: h }); await page.waitForTimeout(500);
  const s4 = await st();
  report(s.menu && !s4.menu && s4.onBtn, tag(`(4) a resize: closed, the focus on Move ${JSON.stringify(s4)}`));
  await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(300);
  // (5) control
  s = await openByKeys();
  const f0 = await page.evaluate(() => document.activeElement.textContent);
  await page.keyboard.press('ArrowDown'); await page.waitForTimeout(200);
  const s5 = await st(); const f1 = await page.evaluate(() => document.activeElement.textContent);
  report(s5.menu && s5.act === 'menuitem' && f0 !== f1, tag(`(5) control: ↓ keeps it open, ${f0.trim()} → ${f1.trim()}`));
  // (6) control
  await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  const s6 = await st();
  report(!s6.menu && s6.onBtn && s6.exp === 'false', tag(`(6) control: Escape closes back to Move ${JSON.stringify(s6)}`));
  // (7) control: the folder chosen by keys
  s = await openByKeys();
  const items = await page.evaluate(() => [...document.querySelectorAll('.ft-move-menu [role=menuitem]')].map(b => b.textContent.trim()));
  const k = items.findIndex(t => /Unit 1/.test(t));
  for (let i = 0; i < k; i++) await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter'); await page.waitForTimeout(500);
  const s7 = await page.evaluate(() => { const t = JSON.parse(localStorage.getItem(Object.keys(localStorage).find(x => /_presetsFolders$/.test(x)))); const f = t.root.find(x => x.t === 'folder'); const a = document.activeElement; return { inFolder: f.children.map(x => x.name), act: a.className, row: a.closest('[data-ft-item]')?.dataset.ftItem }; });
  report(k >= 0 && s7.inFolder.length === 1 && /ft-move-btn/.test(s7.act) && s7.row === s7.inFolder[0], tag(`(7) control: the folder chosen, the preset in it, the focus on its Move ${JSON.stringify(s7)} (items ${JSON.stringify(items)})`));
  report(errors.length === 0, tag(`page errors ${errors.length} ${errors.join(' | ')}`));
  await ctx.close();
}
await browser.close(); server.close();
console.log(`\n${cells - fails} / ${cells}`);
process.exit(fails ? 1 : 0);
