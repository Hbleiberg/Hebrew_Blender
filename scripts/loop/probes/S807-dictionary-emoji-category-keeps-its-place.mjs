#!/usr/bin/env node
// S807 (the S806 A candidate next to pattern pointer-only-control's fixed shape) — the dictionary's emoji filter lists
// its categories collapsed, each with a ▾ that opens its subcategories. The ▾ was a role=button span inside the
// category's checkbox label, so the checkbox's name began with the ▾'s own ("{name} subcategories …"); and a tick
// rebuilt the tree, closing every category and dropping the focus to <body>, so ticking one subcategory shut its list.
// Now the ▾ is a button beside the label (as Flash Cards' twin, S806), an opened category stays open through a
// rebuild, and the focus returns to the same control.
//   Per cell EN light 1280×900 / HE dark 800×900 / EN dark 390×844 (Filters by tap there), Emojis by a click:
//   (1) every category's ▾ is a button, aria-expanded false, named for its category, and no checkbox's name carries
//   it; (2) Tab from None lands on the first ▾, Enter opens it (aria-expanded true, its list shown); (3) Tab reaches
//   the category's box, then its first subcategory's; Space flips it, the category still open, the focus on that
//   subcategory's box; (4) Shift+Tab ×2 back to the ▾, Space closes it; (5) control: a mouse click on a ▾ opens it
//   without ticking its category; (6) control: Space on the opened category's box still flips all of its
//   subcategories, the focus kept, it stays open and the shut one stays shut; (7) a mouse click on a subcategory's
//   name ticks it (the label still works) and its category stays open; (8) a switch to Hebrew / English relabels the
//   ▾ in place, the open category still open; (9) the category's label fills its 24px row (a click at the row's top
//   edge ticks it); 0 page errors.
//
//   node scripts/loop/probes/S807-dictionary-emoji-category-keeps-its-place.mjs     exit 1 on any failure
//   ROOT=<a git archive of another tree> runs that copy (the tree before S807 fails (1), (3), (4), (6)–(9): 9 / 30,
//   its row being the label; e7e12c64 alone fails (9), a 14px label: 27 / 30)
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
const G = (i) => `#emojiCatTree .emoji-cat-group >> nth=${i}`;
const key = () => { const a = document.activeElement; if (!a || a === document.body) return 'BODY'; const g = a.closest('.emoji-cat-group'); if (!g) return a.tagName; const gi = [...document.querySelectorAll('#emojiCatTree .emoji-cat-group')].indexOf(g); if (a.classList.contains('emoji-cat-arrow')) return `open|${gi}`; if (a.closest('.emoji-sub-list')) return `sub|${gi}|${[...g.querySelectorAll('.emoji-sub-list input')].indexOf(a)}`; if (a.matches('input')) return `cat|${gi}`; return a.tagName; };
for (const [name, w, h, lang, dark] of [['EN light 1280', 1280, 900, 'en', false], ['HE dark 800', 800, 900, 'he', true], ['EN dark 390', 390, 844, 'en', true]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block', colorScheme: dark ? 'dark' : 'light', hasTouch: w < 500 });
  await ctx.addInitScript(([lang, dark]) => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('hebrewBlender_lang', lang); localStorage.setItem('hebrewBlender_darkMode', dark ? '1' : '0'); } }, [lang, dark]);
  const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(String(e.message || e)));
  await page.route('**/*', r => { const u = r.request().url(); return (u.startsWith(BASE) || /^(data|blob):/.test(u)) ? r.continue() : r.abort(); });
  await page.goto(`${BASE}/hebrew_dictionary.html`, { waitUntil: 'load' });
  await page.waitForTimeout(1500);
  const tag = s => `${name} ${s}`;
  await page.evaluate(() => document.querySelectorAll('.overlay.open').forEach(o => o.classList.remove('open')));
  const mf = page.locator('#mobileFiltersBtn');
  if (await mf.isVisible().catch(() => false)) { await mf.click(); await page.waitForTimeout(400); }
  const modeBtn = page.locator('[data-dict-mode="emojis"]').first();
  await modeBtn.scrollIntoViewIfNeeded(); await modeBtn.click();
  await page.waitForFunction(() => document.querySelectorAll('#emojiCatTree .emoji-cat-group').length >= 2, null, { timeout: 15000 }).catch(() => {});
  await page.waitForTimeout(400);
  if (!(await page.locator(G(0)).isVisible().catch(() => false))) { report(false, tag('the emoji tree is on screen (harness)')); await ctx.close(); continue; }
  const cdp = await ctx.newCDPSession(page); await cdp.send('Accessibility.enable');
  // (1)
  const s1 = await page.evaluate(() => {
    const gs = [...document.querySelectorAll('#emojiCatTree .emoji-cat-group')];
    const arrows = gs.map(g => g.querySelector('.emoji-cat-arrow'));
    return { n: gs.length, want: EMOJI_DATA.categories.length, buttons: arrows.filter(a => a && a.tagName === 'BUTTON' && a.type === 'button' && a.getAttribute('aria-expanded') === 'false').length, collapsed: gs.filter(g => g.classList.contains('collapsed')).length, name0: arrows[0]?.getAttribute('aria-label'), cat0: EMOJI_DATA.categories[0].name };
  });
  const { nodes } = await cdp.send('Accessibility.getFullAXTree');
  const boxNames = nodes.filter(n => !n.ignored && n.role?.value === 'checkbox').map(n => n.name?.value || '');
  const leaked = boxNames.filter(n => /subcategor|תת-קטגוריות/.test(n)).length;
  report(s1.n === s1.want && s1.n >= 2 && s1.buttons === s1.n && s1.collapsed === s1.n && s1.name0 && s1.name0.includes(s1.cat0) && leaked === 0, tag(`(1) ${s1.n} categories (the data has ${s1.want}), ${s1.buttons} ▾ buttons collapsed, the first named "${s1.name0}"; checkbox names carrying it: ${leaked} of ${boxNames.length} (e.g. "${boxNames.find(n => /subcategor|תת-קטגוריות/.test(n)) || boxNames[0] || ''}")`));
  // (2)
  await page.locator('.emoji-cat-controls .pos-all-btn').nth(1).focus();
  await page.keyboard.press('Tab'); await page.waitForTimeout(100);
  const a2 = await page.evaluate(key);
  await page.keyboard.press('Enter'); await page.waitForTimeout(200);
  const s2 = await page.evaluate(() => { const g = document.querySelector('#emojiCatTree .emoji-cat-group'); const l = g.querySelector('.emoji-sub-list'); return { exp: g.querySelector('.emoji-cat-arrow').getAttribute('aria-expanded'), shown: l.getBoundingClientRect().height > 0 }; });
  report(a2 === 'open|0' && s2.exp === 'true' && s2.shown, tag(`(2) Tab from None → ${a2}; Enter opens it ${JSON.stringify(s2)}`));
  // (3)
  await page.keyboard.press('Tab'); await page.waitForTimeout(80);
  const onCat = await page.evaluate(key);
  await page.keyboard.press('Tab'); await page.waitForTimeout(80);
  const onSub = await page.evaluate(key);
  const was3 = await page.evaluate(() => document.activeElement.checked);
  await page.keyboard.press('Space'); await page.waitForTimeout(250);
  const s3 = await page.evaluate((key) => { const k = (0, eval)('(' + key + ')')(); const a = document.activeElement; const g = document.querySelector('#emojiCatTree .emoji-cat-group'); return { focus: k, checked: a.checked, open: !g.classList.contains('collapsed'), exp: g.querySelector('.emoji-cat-arrow').getAttribute('aria-expanded') }; }, key.toString());
  report(onCat === 'cat|0' && onSub === 'sub|0|0' && s3.focus === onSub && s3.checked === !was3 && s3.open && s3.exp === 'true', tag(`(3) Tab → ${onCat} → ${onSub}; Space flips it ${JSON.stringify(s3)} (was ${was3})`));
  // (4)
  await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Shift+Tab'); await page.waitForTimeout(80);
  const back = await page.evaluate(key);
  await page.keyboard.press('Space'); await page.waitForTimeout(200);
  const s4 = await page.evaluate((key) => { const g = document.querySelector('#emojiCatTree .emoji-cat-group'); return { exp: g.querySelector('.emoji-cat-arrow').getAttribute('aria-expanded'), hidden: g.querySelector('.emoji-sub-list').getBoundingClientRect().height === 0, focus: (0, eval)('(' + key + ')')() }; }, key.toString());
  report(back === 'open|0' && s4.exp === 'false' && s4.hidden && s4.focus === 'open|0', tag(`(4) Shift+Tab ×2 → ${back}; Space closes it ${JSON.stringify(s4)}`));
  // (5) control: the mouse on the second ▾
  const before5 = await page.evaluate(() => document.querySelectorAll('#emojiCatTree .emoji-cat-group')[1].querySelector('.emoji-cat-row.is-cat input').checked);
  await page.locator(G(1)).locator('.emoji-cat-arrow').click(); await page.waitForTimeout(200);
  const s5 = await page.evaluate(() => { const g = document.querySelectorAll('#emojiCatTree .emoji-cat-group')[1]; return { open: !g.classList.contains('collapsed'), exp: g.querySelector('.emoji-cat-arrow').getAttribute('aria-expanded'), checked: g.querySelector('.emoji-cat-row.is-cat input').checked }; });
  report(s5.open && s5.exp === 'true' && s5.checked === before5, tag(`(5) control: a click on the second ▾ opens it, its box untouched ${JSON.stringify(s5)} (was ${before5})`));
  // (6) control: Space on the opened second category's box
  await page.locator(G(1)).locator('.emoji-cat-row.is-cat input').focus();
  const was6 = await page.evaluate(() => document.activeElement.checked);
  await page.keyboard.press('Space'); await page.waitForTimeout(250);
  const s6 = await page.evaluate(() => { const g = document.querySelectorAll('#emojiCatTree .emoji-cat-group')[1]; const a = document.activeElement; const subs = [...g.querySelectorAll('.emoji-sub-list input')]; return { focusSame: a === g.querySelector('.emoji-cat-row.is-cat input'), checked: a.checked, subsOn: subs.filter(x => x.checked).length, subs: subs.length, secondStillOpen: !g.classList.contains('collapsed'), firstStillShut: document.querySelectorAll('#emojiCatTree .emoji-cat-group')[0].classList.contains('collapsed') }; });
  report(s6.focusSame && s6.checked === !was6 && s6.subsOn === (was6 ? 0 : s6.subs) && s6.secondStillOpen && s6.firstStillShut, tag(`(6) control: Space on the (open) second category's box ${JSON.stringify(s6)} (was ${was6})`));
  // (7) a mouse click on a subcategory's name (the label)
  const sub7 = page.locator(G(1)).locator('.emoji-sub-list .emoji-cat-row').nth(1);
  const was7 = await sub7.locator('input').isChecked();
  const shown7 = await sub7.isVisible();
  if (shown7) { await sub7.locator('span').first().click(); await page.waitForTimeout(250); }
  const s7 = await page.evaluate(() => { const g = document.querySelectorAll('#emojiCatTree .emoji-cat-group')[1]; return { checked: g.querySelectorAll('.emoji-sub-list input')[1].checked, open: !g.classList.contains('collapsed') }; });
  report(shown7 && s7.checked === !was7 && s7.open, tag(`(7) a click on the second subcategory's name ticks it, its category still open ${JSON.stringify(s7)} (was ${was7}; shown ${shown7})`));
  // (8) the language switch relabels in place
  const other = lang === 'he' ? 'en' : 'he';
  await page.evaluate((l) => I18n.setLang(l), other); await page.waitForTimeout(700);
  const s8 = await page.evaluate(() => { const gs = document.querySelectorAll('#emojiCatTree .emoji-cat-group'); const a = gs[1].querySelector('.emoji-cat-arrow'); return { lab: a.getAttribute('aria-label'), open: !gs[1].classList.contains('collapsed'), exp: a.getAttribute('aria-expanded') }; });
  const heNow = other === 'he';
  report((heNow ? /תת-קטגוריות/ : /subcategories/).test(s8.lab || '') && s8.open && s8.exp === 'true', tag(`(8) the switch to ${other} relabels the ▾ in place ${JSON.stringify(s8)}`));
  // (9) the category's label fills its 24px row: a click 1px inside the row's top edge, in the name's column, flips it
  const row9 = await page.locator(G(1)).locator('.emoji-cat-row.is-cat').boundingBox();
  const nm9 = await page.locator(G(1)).locator('.emoji-cat-row.is-cat label span').first().boundingBox().catch(() => null);
  const was9 = await page.evaluate(() => document.querySelectorAll('#emojiCatTree .emoji-cat-group')[1].querySelector('.emoji-cat-row.is-cat input').checked);
  if (row9 && nm9) { await page.mouse.click(nm9.x + 3, row9.y + 1); await page.waitForTimeout(250); }
  const s9 = await page.evaluate(() => { const r = document.querySelectorAll('#emojiCatTree .emoji-cat-group')[1].querySelector('.emoji-cat-row.is-cat'); const l = r.querySelector('label') || r; return { row: Math.round(r.getBoundingClientRect().height), label: Math.round(l.getBoundingClientRect().height), checked: r.querySelector('input').checked }; });
  report(!!nm9 && s9.row >= 24 && s9.label >= s9.row && s9.checked === !was9, tag(`(9) the category's label fills its row and takes a click at its top edge ${JSON.stringify(s9)} (was ${was9})`));
  report(errors.length === 0, tag(`page errors ${errors.length} ${errors.join(' | ')}`));
  await ctx.close();
}
await browser.close(); server.close();
console.log(`\n${cells - fails} / ${cells}`);
process.exit(fails ? 1 : 0);
