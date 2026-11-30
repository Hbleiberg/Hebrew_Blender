#!/usr/bin/env node
// S777 (pass H, the S672 P4 answered; pattern synced-reading-follows-the-other-tab) — Flash Cards applied a settings
// download (another device's setup at a late hydration, another tab's write, a merge after a mid-drill write) over a
// drill on screen: the next card came up answer side first (`inverse`), or with a blank "—" front (Words), and the
// drill's speed buttons then saved this tab's whole older setup over the newer one.
//   EN light 1280×900 and HE dark 800×700 (the account layer signed out; the page's own attach() hook is captured and
//   called the way the module calls it after writing the store): a drill started by the real Start button; the store
//   given another setup (inverse flipped, Words mode with English first) and onLocalChanged('settings') called — the
//   next two cards keep their Hebrew front, the drill's globals stay; the drill's + speed button then writes only the
//   speed onto the stored download; End Practice Early → Back to options shows the download (the switch on, Words
//   mode) and the store keeps it; the control — the same download on the setup screen — applies at once. 0 errors.
//
//   node scripts/loop/probes/S777-flash-drill-keeps-its-setup-through-a-download.mjs     exit 1 on any failure
//   ROOT=<a git archive of another tree> runs that copy (the tree before S777 fails the drill checks in both cells)
import pkg from '/opt/node22/lib/node_modules/playwright/index.js';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const { chromium } = pkg;
const ROOT = process.env.ROOT || path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..', '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.css': 'text/css', '.mp3': 'audio/mpeg' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch();
let fails = 0, cells = 0;
const report = (good, msg) => { cells++; if (!good) fails++; console.log(`${good ? 'PASS' : 'FAIL'} ${msg}`); };
const HEB = /[א-ת]/;
const KEY = 'hebrewFlashCards_settings';

async function open(lang, dark, w, h) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block', colorScheme: dark ? 'dark' : 'light' });
  await ctx.addInitScript(lang => {
    try { localStorage.setItem('hebrewBlender_lang', lang); localStorage.setItem('hebrewFlashCards_tourSeen', '1'); } catch (e) {}
    // The page's attach() config, as the module receives it: the probe calls its onLocalChanged as the module does.
    let v;
    Object.defineProperty(window, 'IvritSaves', { configurable: true, get() { return v; }, set(x) {
      v = x;
      if (x && typeof x.attach === 'function') { const a = x.attach; x.attach = function (cfg) { if (cfg && cfg.tool === 'FlashCards') window.__fcCfg = cfg; return a.apply(this, arguments); }; }
    } });
  }, lang);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.route('**/*', r => { const u = r.request().url(); (u.startsWith(BASE) || u.startsWith('data:') || u.startsWith('blob:')) ? r.continue() : r.abort(); });
  await page.goto(`${BASE}/flash_cards.html?lang=${lang}`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.I18n && window.__fcCfg && typeof window.__fcCfg.onLocalChanged === 'function', null, { timeout: 15000 });
  await page.evaluate(() => window.I18n.ready);
  await page.evaluate(() => document.querySelectorAll('.overlay.open').forEach(o => o.classList.remove('open')));
  await page.waitForTimeout(400);
  return { ctx, page, errors };
}
// Another device's setup lands: the module writes the store, then tells the page.
const download = page => page.evaluate(KEY => {
  const s = JSON.parse(localStorage.getItem(KEY) || '{}');
  s.inverse = !s.inverse; s.otherModeActive = true; s.otherSubMode = 'words'; s.wordsFront = 'english';
  localStorage.setItem(KEY, JSON.stringify(s));
  window.__fcCfg.onLocalChanged('settings', null, []);
  return { inverse: s.inverse };
}, KEY);
const face = page => page.evaluate(() => ({ front: document.getElementById('fcFrontHeb').innerText.trim(), back: document.getElementById('fcBackTr').innerText.trim(), i: currentIndex }));
const stored = page => page.evaluate(KEY => JSON.parse(localStorage.getItem(KEY) || '{}'), KEY);

for (const [lang, dark, w, h] of [['en', false, 1280, 900], ['he', true, 800, 700]]) {
  const tag = `${lang} ${dark ? 'dark' : 'light'} ${w}`;
  const { ctx, page, errors } = await open(lang, dark, w, h);
  // The control: on the setup screen a download applies at once.
  const before = await page.evaluate(() => document.getElementById('inverseToggle').checked);
  const sent0 = await download(page);
  await page.waitForTimeout(200);
  const ctl = await page.evaluate(() => ({ inv: document.getElementById('inverseToggle').checked, words: otherModeActive && otherSubMode === 'words' }));
  report(ctl.inv === sent0.inverse && ctl.inv !== before && ctl.words, `${tag}: control — a download on the setup screen applies now (switch ${before} → ${ctl.inv}, Words ${ctl.words})`);
  // Back to a letters drill with the voice on (the drill's speed buttons show with it), then Start by the real button.
  await page.evaluate(KEY => { const s = JSON.parse(localStorage.getItem(KEY)); s.inverse = false; s.otherModeActive = false; s.audioEnabled = true; localStorage.setItem(KEY, JSON.stringify(s)); window.__fcCfg.onLocalChanged('settings', null, []); }, KEY);
  await page.waitForTimeout(200);
  await page.click('#startBtn'); await page.waitForTimeout(700);
  const f0 = await face(page);
  const sent = await download(page);
  await page.waitForTimeout(250);
  const g = await page.evaluate(() => ({ inverse, other: otherModeActive }));
  const cards = [];
  for (let k = 0; k < 2; k++) { await page.click('#nextBtn'); await page.waitForTimeout(300); cards.push(await face(page)); }
  report(HEB.test(f0.front) && cards.every(c => HEB.test(c.front) && c.front !== '—' && !HEB.test(c.back)), `${tag}: the drill keeps its faces through the download — fronts ${JSON.stringify([f0.front, ...cards.map(c => c.front)])}, backs ${JSON.stringify(cards.map(c => c.back))}`);
  report(g.inverse === false && g.other === false, `${tag}: the drill's setup stays in memory (inverse ${g.inverse}, other mode ${g.other})`);
  const s1 = await stored(page);
  const rate0 = s1.ttsRate;
  await page.click('#fcSpeedUp'); await page.waitForTimeout(300);
  const s2 = await stored(page);
  report(s1.inverse === sent.inverse && s2.inverse === sent.inverse && s2.otherSubMode === 'words' && s2.otherModeActive === true && s2.ttsRate !== rate0, `${tag}: the store keeps the download through a mid-drill speed change (inverse ${s2.inverse}, ${s2.otherSubMode}, speed ${rate0} → ${s2.ttsRate})`);
  await page.click('#endEarlyBtn'); await page.waitForTimeout(500);
  const toSetup = page.locator('#backToSetupBtn');
  if (await toSetup.isVisible()) await toSetup.click(); else await page.evaluate(() => showScreen('screenSetup'));
  await page.waitForTimeout(500);
  const back = await page.evaluate(() => ({ setup: document.getElementById('screenSetup').classList.contains('active'), inv: document.getElementById('inverseToggle').checked, words: otherModeActive && otherSubMode === 'words' }));
  const s3 = await stored(page);
  report(back.setup && back.inv === sent.inverse && back.words && s3.inverse === sent.inverse && s3.otherSubMode === 'words' && s3.ttsRate === s2.ttsRate, `${tag}: back on the setup screen the download shows (switch ${back.inv}, Words ${back.words}) and the store keeps it and the new speed`);
  report(errors.length === 0, `${tag}: page errors ${errors.length}${errors.length ? ' ' + errors[0].slice(0, 120) : ''}`);
  await ctx.close();
}
await browser.close(); server.close();
console.log(`${cells - fails}/${cells} passed`);
process.exit(fails ? 1 : 0);
