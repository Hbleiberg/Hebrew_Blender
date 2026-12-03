#!/usr/bin/env node
// S806 (pass A, pattern pointer-only-control) — Flash Cards' emoji word source lists its categories collapsed, each
// with a ▾ that opens its subcategories. The ▾ was a span with only a click listener, inside the category's checkbox
// label: no keyboard reached it, so a keyboard could tick a whole category but never one subcategory. And a tick
// rebuilt the tree, closing every category and dropping the focus to <body>. Now the ▾ is a button beside the label
// (aria-expanded), an opened category stays open through a rebuild, and the focus returns to the same control.
//   Per cell EN light 1280×900 / HE dark 800×900 / EN dark 390×844, by real keys (Other → Emoji by clicks):
//   (1) every category's ▾ is a button, aria-expanded false, named for its category, and the checkbox's name does not
//   carry it; (2) Tab from "All" lands on the first ▾, Enter opens it (aria-expanded true, its list shown); (3) Tab
//   reaches the category's box, then its first subcategory's; Space flips it, the category still open, the
//   focus on that subcategory's box; (4) Shift+Tab back to the ▾, Space closes it; (5) control: a mouse click on a
//   ▾ opens it without ticking its category; (6) control: Space on the opened category's box still flips all of
//   its subcategories, the focus kept, it stays open and the shut one stays shut; 0 page errors.
//
//   node scripts/loop/probes/S806-flash-emoji-category-opens-by-keyboard.mjs     exit 1 on any failure
//   ROOT=<a git archive of another tree> runs that copy (the tree before S806 fails (1)–(6): 3 / 21)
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
  await ctx.addInitScript(([lang, dark]) => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('hebrewBlender_lang', lang); localStorage.setItem('hebrewBlender_darkMode', dark ? '1' : '0'); } }, [lang, dark]);
  const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(String(e.message || e)));
  await page.route('**/*', r => { const u = r.request().url(); return (u.startsWith(BASE) || /^(data|blob):/.test(u)) ? r.continue() : r.abort(); });
  await page.goto(`${BASE}/flash_cards.html`, { waitUntil: 'load' });
  await page.waitForSelector('#startBtn'); await page.waitForTimeout(800);
  const tag = s => `${name} ${s}`;
  await page.click('#otherModePill'); await page.waitForTimeout(150);
  await page.click('#otherSubPills [data-sub="emoji"]');
  await page.waitForFunction(() => document.querySelectorAll('#emojiCatTree .emoji-cat-group').length >= 2, null, { timeout: 10000 }).catch(() => {});
  await page.waitForTimeout(300);
  const cdp = await ctx.newCDPSession(page); await cdp.send('Accessibility.enable');
  // (1)
  const s1 = await page.evaluate(() => {
    const gs = [...document.querySelectorAll('#emojiCatTree .emoji-cat-group')];
    const arrows = gs.map(g => g.querySelector('.emoji-cat-arrow'));
    return { n: gs.length, want: EMOJI_VISIBLE_CATEGORIES.length, buttons: arrows.filter(a => a && a.tagName === 'BUTTON' && a.type === 'button' && a.getAttribute('aria-expanded') === 'false').length, collapsed: gs.filter(g => g.classList.contains('collapsed')).length, name0: arrows[0]?.getAttribute('aria-label'), cat0: gs[0]?.querySelector('.emoji-cat-row.is-cat span:not(.emoji-cat-arrow):not(.emoji-cat-count)')?.textContent };
  });
  const { nodes } = await cdp.send('Accessibility.getFullAXTree');
  const boxNames = nodes.filter(n => !n.ignored && n.role?.value === 'checkbox').map(n => n.name?.value || '');
  const leaked = boxNames.filter(n => /subcategor|תת-קטגוריות/.test(n)).length;
  report(s1.n === s1.want && s1.n >= 2 && s1.buttons === s1.n && s1.collapsed === s1.n && s1.name0 && s1.name0.includes(s1.cat0) && leaked === 0, tag(`(1) ${s1.n} categories (the page shows ${s1.want}), ${s1.buttons} ▾ buttons collapsed, the first named "${s1.name0}"; checkbox names carrying it: ${leaked}`));
  // (2)
  await page.focus('#emojiSelectAll');
  await page.keyboard.press('Tab'); await page.waitForTimeout(100);
  const a2 = await page.evaluate(() => { const a = document.activeElement; return { arrow: a.classList.contains('emoji-cat-arrow'), first: a === document.querySelector('#emojiCatTree .emoji-cat-arrow') }; });
  await page.keyboard.press('Enter'); await page.waitForTimeout(200);
  const s2 = await page.evaluate(() => { const g = document.querySelector('#emojiCatTree .emoji-cat-group'); const l = g.querySelector('.emoji-sub-list'); return { exp: g.querySelector('.emoji-cat-arrow').getAttribute('aria-expanded'), shown: l.getBoundingClientRect().height > 0 }; });
  report(a2.arrow && a2.first && s2.exp === 'true' && s2.shown, tag(`(2) Tab from All → the first ▾ (${JSON.stringify(a2)}); Enter opens it ${JSON.stringify(s2)}`));
  // (3)
  await page.keyboard.press('Tab'); await page.waitForTimeout(80);
  const onCat = await page.evaluate(() => document.activeElement.dataset.emojiFocus || document.activeElement.tagName);
  await page.keyboard.press('Tab'); await page.waitForTimeout(80);
  const onSub = await page.evaluate(() => document.activeElement.dataset.emojiFocus || document.activeElement.tagName);
  const was3 = await page.evaluate(() => document.activeElement.checked);
  await page.keyboard.press('Space'); await page.waitForTimeout(250);
  const s3 = await page.evaluate((k) => { const a = document.activeElement; const g = document.querySelector('#emojiCatTree .emoji-cat-group'); return { focus: a.dataset.emojiFocus || (a === document.body ? 'BODY' : a.tagName), checked: a.checked, open: !g.classList.contains('collapsed'), exp: g.querySelector('.emoji-cat-arrow').getAttribute('aria-expanded'), same: a.dataset.emojiFocus === k }; }, onSub);
  report(/^cat\|/.test(onCat) && /^sub\|/.test(onSub) && s3.same && s3.checked === !was3 && s3.open && s3.exp === 'true', tag(`(3) Tab → ${onCat} → ${onSub}; Space flips it ${JSON.stringify(s3)} (was ${was3})`));
  // (4)
  await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Shift+Tab'); await page.waitForTimeout(80);
  const back = await page.evaluate(() => document.activeElement.dataset.emojiFocus || document.activeElement.tagName);
  await page.keyboard.press('Space'); await page.waitForTimeout(200);
  const s4 = await page.evaluate(() => { const g = document.querySelector('#emojiCatTree .emoji-cat-group'); return { exp: g.querySelector('.emoji-cat-arrow').getAttribute('aria-expanded'), hidden: g.querySelector('.emoji-sub-list').getBoundingClientRect().height === 0, focus: document.activeElement.dataset.emojiFocus }; });
  report(/^open\|/.test(back) && s4.exp === 'false' && s4.hidden && /^open\|/.test(s4.focus || ''), tag(`(4) Shift+Tab ×2 → ${back}; Space closes it ${JSON.stringify(s4)}`));
  // (5) control: the mouse
  const before5 = await page.evaluate(() => { const g = document.querySelectorAll('#emojiCatTree .emoji-cat-group')[1]; return g.querySelector('.emoji-cat-row.is-cat input').checked; });
  await page.locator('#emojiCatTree .emoji-cat-group').nth(1).locator('.emoji-cat-arrow').click(); await page.waitForTimeout(200);
  const s5 = await page.evaluate(() => { const g = document.querySelectorAll('#emojiCatTree .emoji-cat-group')[1]; return { open: !g.classList.contains('collapsed'), exp: g.querySelector('.emoji-cat-arrow').getAttribute('aria-expanded'), checked: g.querySelector('.emoji-cat-row.is-cat input').checked }; });
  report(s5.open && s5.exp === 'true' && s5.checked === before5, tag(`(5) control: a click on the second ▾ opens it, its box untouched ${JSON.stringify(s5)} (was ${before5})`));
  // (6) control: Space on a category's box
  await page.locator('#emojiCatTree .emoji-cat-group').nth(1).locator('.emoji-cat-row.is-cat input').focus();
  const was6 = await page.evaluate(() => document.activeElement.checked);
  await page.keyboard.press('Space'); await page.waitForTimeout(250);
  const s6 = await page.evaluate(() => { const g = document.querySelectorAll('#emojiCatTree .emoji-cat-group')[1]; const a = document.activeElement; const subs = [...g.querySelectorAll('.emoji-sub-list input')]; return { focusSame: a === g.querySelector('.emoji-cat-row.is-cat input'), checked: a.checked, subsOn: subs.filter(x => x.checked).length, subs: subs.length, secondStillOpen: !g.classList.contains('collapsed'), firstStillShut: document.querySelectorAll('#emojiCatTree .emoji-cat-group')[0].classList.contains('collapsed') }; });
  report(s6.focusSame && s6.checked === !was6 && s6.subsOn === (was6 ? 0 : s6.subs) && s6.secondStillOpen && s6.firstStillShut, tag(`(6) control: Space on the (open) second category's box, a rebuild ${JSON.stringify(s6)} (was ${was6})`));
  report(errors.length === 0, tag(`page errors ${errors.length} ${errors.join(' | ')}`));
  await ctx.close();
}
await browser.close(); server.close();
console.log(`\n${cells - fails} / ${cells}`);
process.exit(fails ? 1 : 0);
