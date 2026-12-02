#!/usr/bin/env node
// S803 (gate 2 answered: "show the link") — a Copy link button whose two copy routes are both refused (the async clipboard
// and the textarea's execCommand) says so and shows the link, as letter_discrimination.html's study link always has:
// "Could not copy. The link is: {url}" (shared.toast.copy_link_failed) where each page confirms a copy — the app toast on
// the Worksheet Generator, the Dictionary, Flash Cards and the Tefillah Trainer, the hint toast on the Torah Trainer — and,
// for a link over 300 characters (a Flash Cards deck's runs to thousands, a screenful), "Could not copy the link: this
// browser blocked copying." (shared.toast.copy_link_blocked). Both toasts now wrap a word longer than their box
// (overflow-wrap). Before, the five buttons did nothing visible.
//   Per page × EN light 1280×900 / HE dark 800×900 / EN light 390×844, by a real click on the button:
//   (refused) both routes refuse → the toast is shown with exactly the message, its {url} the link the working route copies
//   (or the link-free message past 300 characters), the whole text inside the toast's box and the window;
//   (control: clipboard) the async route works → it receives the link, no failure message;
//   (control: textarea) only execCommand works → the page confirms the copy and shows no failure message; 0 page errors.
//   The Torah Trainer reads a stubbed Sefaria (Bereshit 1:1–6:8); the Tefillah Trainer's prayer parts are answered
//   with one public-domain Hebrew version of a few lines.
//
//   node scripts/loop/probes/S803-copy-link-shows-the-link-when-refused.mjs     exit 1 on any failure
//   ROOT=<a git archive of another tree> runs that copy (the tree before S803 fails every (refused) cell)
import pkg from '/opt/node22/lib/node_modules/playwright/index.js';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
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
const EX = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/trope/trope_phrase_examples.json'), 'utf8')).melodies.torah.flatMap(r => r.ex.map(e => e.he));
let k = 0; const verse = () => { const n = 1 + (k * 7) % 9; const out = []; for (let i = 0; i < n; i++) out.push(EX[(k * 13 + i * 5) % EX.length]); k++; return out.join(' '); };
const TEXT = [31, 25, 24, 26, 32, 8].map(n => Array.from({ length: n }, verse));
const sef = u => u.includes('/v3/texts/') ? { ref: 'Genesis 1:1-6:8', sections: ['1', '1'], versions: [{ language: 'he', text: TEXT }] } : u.includes('/calendars') ? { calendar_items: [] } : [];
// The Tefillah Trainer: every prayer part answers with one public-domain Hebrew version of a few lines
const SIDDUR = { versionTitle: 'Probe Siddur', license: 'Public Domain' };
const tef = () => ({ versions: [{ language: 'he', ...SIDDUR, text: TEXT[0].slice(0, 6) }], available_versions: [{ language: 'he', actualLanguage: 'he', ...SIDDUR }] });
let fails = 0, cells = 0;
const report = (good, msg) => { cells++; if (!good) fails++; console.log(`${good ? 'PASS' : 'FAIL'} ${msg}`); };
// A page's way to its button; `toast` is the element its confirmation and failure use.
const PAGES = [
  { file: 'hebrew_blend_generator.html', btn: '#shareBtn', toast: '#appToast' },
  { file: 'hebrew_dictionary.html', btn: '#dictShareBtn', toast: '#appToast', ready: '.word-card, .dict-card, [data-word]' },
  { file: 'flash_cards.html', btn: '#copyShareLinkBtn', toast: '#appToast' },
  { file: 'torah_trainer.html', btn: '#ttShareBtn', toast: '#ttHintToast', sefaria: true, drawer: true,
    seed: { hebrewTorahTrainer_settings: JSON.stringify({ parshahKey: 'Bereshit', scope: 'parsha-full' }) }, ready: '#ttReading .tt-word' },
  { file: 'tefillah_trainer.html', btn: '#ttShareBtn', toast: '#appToast', drawer: true, sefaria: 'siddur', ready: '#ttReading .tt-word' }
];
const CELLS = [['EN light 1280', 1280, 900, 'en', false], ['HE dark 800', 800, 900, 'he', true], ['EN light 390', 390, 844, 'en', false]];
const browser = await chromium.launch();
async function run(pg, w, h, lang, dark, mode) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block', colorScheme: dark ? 'dark' : 'light' });
  await ctx.addInitScript(({ lang, dark, mode, seed }) => {
    if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1');
      localStorage.setItem('hebrewBlender_lang', lang); localStorage.setItem('hebrewBlender_darkMode', dark ? '1' : '0');
      for (const [key, v] of Object.entries(seed || {})) localStorage.setItem(key, v);
      for (const t of ['Torah', 'Tefillah', 'Dictionary', 'FlashCards', 'Blender']) { localStorage.setItem(`hebrew${t}_tourSeen`, '1'); localStorage.setItem(`hebrew${t}_hintSeen`, '1'); } }
    window.__copied = []; window.__exec = 0;
    const cb = { writeText: t => mode === 'clipboard' ? (window.__copied.push(t), Promise.resolve()) : Promise.reject(new DOMException('refused', 'NotAllowedError')),
                 write: () => Promise.reject(new DOMException('refused', 'NotAllowedError')), readText: () => Promise.reject(new DOMException('refused', 'NotAllowedError')) };
    try { Object.defineProperty(Navigator.prototype, 'clipboard', { get: () => cb, configurable: true }); } catch (e) {}
    const exec = Document.prototype.execCommand;
    Document.prototype.execCommand = function (c, ...a) {
      if (String(c).toLowerCase() !== 'copy') return exec.call(this, c, ...a);
      window.__exec++;
      if (mode !== 'textarea') return false;
      const el = document.activeElement; window.__copied.push(el && 'value' in el ? el.value : String(getSelection())); return true;
    };
  }, { lang, dark, mode, seed: pg.seed });
  const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(String(e.message || e)));
  await page.route('**/*', r => { const u = r.request().url();
    if (pg.sefaria && u.startsWith('https://www.sefaria.org/api/')) return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(pg.sefaria === 'siddur' ? tef(u) : sef(u)) });
    return (u.startsWith(BASE) || /^(data|blob):/.test(u)) ? r.continue() : r.abort(); });
  await page.goto(`${BASE}/${pg.file}`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.I18n && document.documentElement.lang, null, { timeout: 20000 });
  if (pg.ready) await page.waitForSelector(pg.ready, { timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(900);
  await page.evaluate(() => document.querySelectorAll('.overlay.open, .modal.open').forEach(o => o.classList.remove('open')));
  if (pg.drawer) { await page.locator('#gearBtn').click(); await page.waitForTimeout(400); await page.locator('#ttTabShare').click(); await page.waitForTimeout(300); }
  // a button inside a folded panel: open its fold by its own heading (the panel-collapse block) before the click
  const folded = await page.evaluate(sel => { const b = document.querySelector(sel); const p = b && b.closest('.collapsed'); if (!p) return null; const t = p.querySelector('.panel-title, .panel-header, h2, h3'); if (t) t.click(); return !!t; }, pg.btn);
  if (folded === false) await page.evaluate(sel => document.querySelector(sel).closest('.collapsed').classList.remove('collapsed'), pg.btn);
  const btn = page.locator(pg.btn).first();
  const handle = await btn.count();
  if (!handle) { await ctx.close(); return { handle: false }; }
  await btn.scrollIntoViewIfNeeded(); await btn.click(); await page.waitForTimeout(700);
  const out = await page.evaluate(sel => { const t = document.querySelector(sel); const r = t ? t.getBoundingClientRect() : null;
    return { text: t ? t.textContent : null, shown: !!t && t.classList.contains('show') && getComputedStyle(t).opacity > 0.5,
      fits: !!t && t.scrollWidth <= t.clientWidth + 1 && r.left >= 0 && r.right <= innerWidth + 0.5, w: r ? Math.round(r.width) : 0,
      copied: window.__copied, exec: window.__exec, failMsg: I18n.t('shared.toast.copy_link_failed', { url: '\u0000' }), blockMsg: I18n.t('shared.toast.copy_link_blocked') }; }, pg.toast);
  await ctx.close();
  return { handle: true, ...out, errors };
}
const ONLY = process.env.ONLY;   // ONLY=flash_cards runs the pages whose file name holds it
for (const pg of PAGES.filter(p => !ONLY || p.file.includes(ONLY))) for (const [name, w, h, lang, dark] of CELLS) {
  const tag = `${pg.file} ${name}`;
  const ok = await run(pg, w, h, lang, dark, 'clipboard');
  if (!ok.handle) { report(false, `${tag}: the button ${pg.btn} was not found`); continue; }
  const link = ok.copied[0];
  report(!!link && /^https?:\/\//.test(link) && !(ok.text || '').includes(ok.failMsg.split('\u0000')[0]), `${tag} (control: clipboard): the async route got ${link ? link.length + ' chars' : 'nothing'}, no failure message`);
  const ta = await run(pg, w, h, lang, dark, 'textarea');
  report(ta.copied[0] === link && !(ta.text || '').includes(ta.failMsg.split('\u0000')[0]), `${tag} (control: textarea): execCommand got the same link (${ta.exec} call), no failure message`);
  const no = await run(pg, w, h, lang, dark, 'refuse');
  const want = link.length <= 300 ? no.failMsg.replace('\u0000', link) : no.blockMsg;
  report(no.exec > 0 && no.shown && no.text === want, `${tag} (refused): ${no.shown ? 'shown' : 'NOT shown'} "${(no.text || '').slice(0, 60)}${(no.text || '').length > 60 ? '…' : ''}" ${no.text === want ? '= the message with the link' : '≠ ' + want.slice(0, 50)}`);
  report(no.fits, `${tag} (refused): the toast's text inside its ${no.w}px box and the window`);
  report(!ok.errors.length && !ta.errors.length && !no.errors.length, `${tag}: page errors ${[...ok.errors, ...ta.errors, ...no.errors][0] || 0}`);
}
await browser.close(); server.close();
console.log(`${cells - fails}/${cells} passed`); process.exit(fails ? 1 : 0);
