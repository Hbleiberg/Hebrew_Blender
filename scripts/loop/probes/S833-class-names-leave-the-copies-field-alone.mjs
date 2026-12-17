#!/usr/bin/env node
// S833 (review) — names from a class list on the coloring pages and the generator.
//   copies  — Parsha Emojis and the Letter Learner, names OFF: the Copies field is the teacher's own. Cleared it stays
//             empty, "5" then "0" reads "50" with the range note and Print aria-disabled. (The class menu's sync ran on
//             every keystroke and wrote the saved count back: a cleared field read "1", "5" became "15", "50" became "1".)
//   follow  — names ON shows the class size, disabled; OFF again gives back the teacher's own count, enabled.
//   live    — the generator: the chosen class loses a student in another tab → the sheets and the Generate label follow
//             (the listener compared the names with a fresh read of themselves and never redrew).
//   restore — the generator, names on: a restored count that is a number waits for the untick; anything else is never
//             kept raw (it was stored as "[object Object]" and saved back with the remembered setup).
//   card    — the Letter Learner: with "Name line" off, the bulk run's sheets carry the names, and the letter card's own
//             sheet behind the popup takes no Name line from them (an option changed in the popup rebuilt it with one).
//   beside  — all four pages: a Hebrew name on an English sheet stands beside the "Name:" label, like an English one (the
//             line took the name's own direction, so the name stood at its far end, away from the label).
//   menu    — all four pages: the closed class menu takes the chosen class's direction, so a long Hebrew class name in
//             the English UI keeps its first words ("No names" and a name without letters follow the page); the UI's
//             words in an option keep their own order inside it ("(3 students)", never "(students 3)" — they are
//             isolated), in the English and the Hebrew UI, and each row of the list reads its own class's way.
//   back    — the generator, names on, then another page and the browser's Back (no bfcache; Firefox does the same on a
//             reload): the browser's own form restore must not bring back the ticked checkbox without its menu, nor the
//             class size as the teacher's count (it was restored into the enabled field and saved as the remembered setup).
//
//   node scripts/loop/probes/S833-class-names-leave-the-copies-field-alone.mjs   exit 1 on a failing cell or a page error
//   ROOT=<a git archive of the tree> runs another copy.
import pkg from '/opt/node22/lib/node_modules/playwright/index.js';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const { chromium } = pkg;
const ROOT = process.env.ROOT || path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..', '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ttf': 'font/ttf', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}`;
const CLASSES = { v: 1, classes: { c1: { id: 'c1', name: 'Kitah Alef', order: 1, students: [{ id: 's1', he: 'דָּוִד', en: 'David' }, { id: 's2', he: 'שָׂרָה', en: 'Sarah' }, { id: 's3', he: '', en: 'Maya' }] } } };
const browser = await chromium.launch();
let fail = 0, n = 0;
const check = (name, ok, detail) => { n++; if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${ok ? '' : ' — ' + JSON.stringify(detail)}`); };
async function ctxFor() {
  const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 1280, height: 900 } });
  await ctx.addInitScript((c) => { try { if (!localStorage.getItem('ivritSuite_classes')) { localStorage.setItem('hebrewBlender_lang', 'en'); localStorage.setItem('ivritSuite_classes', JSON.stringify(c)); } } catch (e) {} }, CLASSES);
  await ctx.route('**/*', (r) => (r.request().url().startsWith(BASE) || /^(data|blob):/.test(r.request().url())) ? r.continue() : r.abort());
  return ctx;
}
async function load(ctx, page, errs) {
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto(`${BASE}/${page}`, { waitUntil: 'load' }); await p.waitForTimeout(800);
  await p.evaluate(() => document.querySelectorAll('.overlay.open').forEach((o) => o.classList.remove('open')));
  return p;
}
const PAGES = [
  ['parsha_emojis.html', (p) => p.click('#etCsOpen'), { fill: '#etCsFillNames', cls: '#etCsClass', copies: '#etCsCopies', note: '#etCsCopiesNote', print: '#etCsPrint' }],
  ['letter_learner.html', (p) => p.evaluate(() => { llBpOpen(); llBpSetChosen(['alef', 'gimel']); }), { fill: '#llBpFillNames', cls: '#llBpClass', copies: '#llBpCopies', note: '#llBpCopiesNote', print: '#llBpPrint' }],
];
for (const [page, openPopup, id] of PAGES) {
  const ctx = await ctxFor(), errs = [], p = await load(ctx, page, errs);
  await openPopup(p); await p.waitForTimeout(900);
  const f = p.locator(id.copies);
  const st = async () => ({ v: await f.inputValue(), dis: await f.isDisabled(), note: !!(await p.locator(id.note).textContent()).trim(), print: await p.locator(id.print).getAttribute('aria-disabled') });
  await f.click(); await f.press('Control+a'); await f.press('Backspace'); const cleared = await st();
  await p.keyboard.type('5'); const five = await st();
  await p.keyboard.type('0'); const fifty = await st();
  check(`${page} copies: a cleared field stays empty, with its note`, cleared.v === '' && cleared.note && cleared.print === 'true', cleared);
  check(`${page} copies: "5" stays 5`, five.v === '5' && !five.note && five.print === null, five);
  check(`${page} copies: "50" stays as typed, with its note and Print off`, fifty.v === '50' && fifty.note && fifty.print === 'true', fifty);
  await f.fill('7'); await f.blur();
  await p.check(id.fill); await p.selectOption(id.cls, 'c1'); await p.waitForTimeout(900); const on = await st();
  check(`${page} follow: names on → the class size, disabled`, on.v === '3' && on.dis && on.print === null, on);
  await p.uncheck(id.fill); await p.waitForTimeout(900); const off = await st();
  check(`${page} follow: names off → the teacher's own 7, enabled`, off.v === '7' && !off.dis, off);
  check(`${page}: 0 page errors`, errs.length === 0, errs);
  await ctx.close();
}
{ // the generator follows a class changed in another tab
  const ctx = await ctxFor(), errs = [], p = await load(ctx, 'hebrew_blend_generator.html', errs);
  await p.evaluate(() => { generate(); flushWorksheetBuild(); });
  await p.check('#gnFill'); await p.selectOption('#gnClass', 'c1'); await p.waitForTimeout(500); await p.evaluate(() => flushWorksheetBuild());
  const snap = () => p.evaluate(() => ({ named: [...document.querySelectorAll('#worksheet .ws-field-named')].map((e) => e.textContent), count: document.getElementById('classSetCount').value, btn: document.querySelector('#generateBtn .hi-lbl').textContent }));
  const a = await snap();
  check('generator live: three students, three named versions', a.named.join() === 'David,Sarah,Maya' && a.count === '3', a);
  const p2 = await load(ctx, 'name_tags.html', errs);
  await p2.evaluate(() => IvritClasses.removeStudent('c1', 's2')); await p.waitForTimeout(900); await p.evaluate(() => flushWorksheetBuild());
  const b = await snap();
  check('generator live: a student removed in another tab leaves the sheets and the Generate label', b.named.join() === 'David,Maya' && b.count === '2' && /2/.test(b.btn) && !/3/.test(b.btn), b);
  check('generator: 0 page errors', errs.length === 0, errs);
  await ctx.close();
}
{ // the generator: a restore while a class list holds the count
  const ctx = await ctxFor(), errs = [], p = await load(ctx, 'hebrew_blend_generator.html', errs);
  await p.evaluate(() => { generate(); flushWorksheetBuild(); });
  await p.fill('#classSetCount', '5'); await p.dispatchEvent('#classSetCount', 'change');
  await p.check('#gnFill'); await p.selectOption('#gnClass', 'c1'); await p.waitForTimeout(500);
  const restore = (v) => p.evaluate((val) => { const s = getSettings(); s.classSetCount = val; applySettings(s); return { field: document.getElementById('classSetCount').value, prev: _gnPrevCount, saved: getSettings().classSetCount }; }, v);
  const num = await restore(7), junk = await restore({}), flag = await restore(true);
  check('generator restore: a number waits for the untick', num.field === '3' && num.prev === '7' && num.saved === '7', num);
  check('generator restore: an object or a boolean is not kept', junk.prev === '7' && junk.saved === '7' && flag.prev === '7', { junk, flag });
  await p.uncheck('#gnFill'); await p.waitForTimeout(500);
  check('generator restore: unticked, the field holds the restored 7', await p.inputValue('#classSetCount') === '7');
  check('generator restore: 0 page errors', errs.length === 0, errs);
  await ctx.close();
}
{ // the Letter Learner: the card's own sheet and the bulk run
  const ctx = await ctxFor(), errs = [];
  const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto(`${BASE}/letter_learner.html?letter=alef&tab=coloring`, { waitUntil: 'load' }); await p.waitForTimeout(1500);
  await p.evaluate(() => { llSetSetting('colorName', false); llCsRefresh(); }); await p.waitForTimeout(600);
  await p.evaluate(() => llBpOpen('alef')); await p.waitForTimeout(900);
  await p.check('#llBpFillNames'); await p.selectOption('#llBpClass', 'c1'); await p.waitForTimeout(900);
  await p.evaluate(() => { const r = [...document.querySelectorAll('#llBpOverlay input[name="llCsOrient"]')].find((x) => !x.checked); r.click(); }); await p.waitForTimeout(1500);
  const run = await p.evaluate(() => { llBpFill(); return [...document.querySelectorAll('#llBpPrintArea .ll-cs-blank')].map((e) => e.textContent); });
  await p.evaluate(() => llBpClose()); await p.waitForTimeout(600);
  const card = await p.evaluate(() => ({ showing: llCsShowing(), rows: document.querySelectorAll('#llCsPreview .ll-cs-name').length }));
  check('letter_learner card: with "Name line" off the bulk run still prints each name', run.join() === 'David,Sarah,Maya', run);
  check('letter_learner card: the card\'s own sheet took no Name line', card.showing && card.rows === 0, card);
  check('letter_learner card: 0 page errors', errs.length === 0, errs);
  await ctx.close();
}
{ // the name stands beside its label whatever its own direction
  const gap = (p, sel) => p.evaluate((q) => { const e = document.querySelector(q); if (!e) return null; const r = e.getBoundingClientRect(), rg = document.createRange(); rg.selectNodeContents(e); const t = rg.getBoundingClientRect();
    const rtl = getComputedStyle(e.parentElement).direction === 'rtl'; return { text: e.textContent, dir: e.dir, near: Math.round(rtl ? r.right - t.right : t.left - r.left), far: Math.round(rtl ? t.left - r.left : r.right - t.right) }; }, sel);
  const CELLS = [
    ['parsha_emojis.html', async (p) => { await p.click('#etCsOpen'); await p.waitForTimeout(700); await p.check('#etCsFillNames'); await p.selectOption('#etCsClass', 'c1'); }, '#etCsWhich', '#etCsPages .et-cs-blank'],
    ['letter_learner.html', async (p) => { await p.evaluate(() => llBpOpen('alef')); await p.waitForTimeout(900); await p.check('#llBpFillNames'); await p.selectOption('#llBpClass', 'c1'); }, '#llBpWhich', '#llBpPages .ll-cs-blank'],
    ['holiday_guide.html', async (p) => { await p.evaluate(() => hgOpen(HG.list.find((h) => h.symbols.length).key, null)); await p.waitForTimeout(900); await p.check('#hgFillNames'); await p.selectOption('#hgClass', 'c1'); }, '#hgWhich', '#hgPages .hg-blank'],
    ['hebrew_blend_generator.html', async (p) => { await p.evaluate(() => { generate(); flushWorksheetBuild(); }); await p.check('#gnFill'); await p.selectOption('#gnClass', 'c1'); }, '#gnWhich', '#worksheet .ws-field-named'],
  ];
  for (const [page, setup, which, sel] of CELLS) {
    const ctx = await ctxFor(), errs = [], p = await load(ctx, page, errs);
    await setup(p); await p.waitForTimeout(700);
    await p.click(`${which} input[value="en"]`); await p.waitForTimeout(700); if (page === 'hebrew_blend_generator.html') await p.evaluate(() => flushWorksheetBuild());
    const en = await gap(p, sel);
    await p.click(`${which} input[value="he"]`); await p.waitForTimeout(700); if (page === 'hebrew_blend_generator.html') await p.evaluate(() => flushWorksheetBuild());
    const he = await gap(p, sel);
    check(`${page} beside: the Hebrew name stands where the English one does, beside the label`, !!en && !!he && en.dir === 'ltr' && he.dir === 'rtl' && he.near === en.near && he.near < he.far, { en, he });
    check(`${page} beside: 0 page errors`, errs.length === 0, errs);
    await ctx.close();
  }
}
{ // the class menu takes the chosen class's direction
  const MENU = { v: 1, classes: { c1: { id: 'c1', name: 'Kitah Alef', order: 1, students: CLASSES.classes.c1.students }, c2: { id: 'c2', name: 'קבוצת קריאה ושיחה מתקדמת בעברית לכיתה ב', order: 2, students: CLASSES.classes.c1.students }, c3: { id: 'c3', name: '5-2', order: 3, students: CLASSES.classes.c1.students }, c4: { id: 'c4', name: 'כיתה א', order: 4, students: CLASSES.classes.c1.students } } };
  // The chosen option's characters in the order they stand on screen, left to right (bidi controls dropped), laid out
  // the way the closed menu lays them out; and each option's own direction.
  const words = (p, sel) => p.evaluate((q) => { const s = document.querySelector(q), o = s.options[s.selectedIndex];
    const d = document.createElement('div'); d.style.cssText = 'position:fixed;top:0;left:0;font:16px Arial;white-space:nowrap;direction:' + getComputedStyle(s).direction; d.textContent = o.textContent; document.body.appendChild(d);
    const tn = d.firstChild, chars = []; for (let i = 0; i < tn.length; i++) { const c = tn.data.charCodeAt(i); if (c >= 0x2066 && c <= 0x2069) continue; const r = document.createRange(); r.setStart(tn, i); r.setEnd(tn, i + 1); const b = r.getBoundingClientRect(); if (b.width > 0 || tn.data[i] === ' ') chars.push({ ch: tn.data[i], x: b.left }); }
    chars.sort((x, y) => x.x - y.x); d.remove();
    return { closed: chars.map((c) => c.ch).join(''), rows: [...s.options].map((x) => getComputedStyle(x).direction).join() }; }, sel);
  const N = CLASSES.classes.c1.students.length;
  const CELLS = [
    ['parsha_emojis.html', async (p) => { await p.click('#etCsOpen'); await p.waitForTimeout(700); await p.check('#etCsFillNames'); }, '#etCsClass'],
    ['letter_learner.html', async (p) => { await p.evaluate(() => llBpOpen('alef')); await p.waitForTimeout(900); await p.check('#llBpFillNames'); }, '#llBpClass'],
    ['holiday_guide.html', async (p) => { await p.evaluate(() => hgOpen(HG.list.find((h) => h.symbols.length).key, null)); await p.waitForTimeout(900); await p.check('#hgFillNames'); }, '#hgClass'],
    ['hebrew_blend_generator.html', async (p) => { await p.check('#gnFill'); }, '#gnClass'],
  ];
  for (const [page, setup, sel] of CELLS) {
    const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 1280, height: 900 } });
    await ctx.addInitScript((c) => { try { localStorage.setItem('hebrewBlender_lang', 'en'); localStorage.setItem('ivritSuite_classes', JSON.stringify(c)); } catch (e) {} }, MENU);
    await ctx.route('**/*', (r) => (r.request().url().startsWith(BASE) || /^(data|blob):/.test(r.request().url())) ? r.continue() : r.abort());
    const errs = [], p = await load(ctx, page, errs);
    await setup(p); await p.waitForTimeout(500);
    const seen = [];
    for (const v of ['c2', 'c3', 'c1', '']) { await p.selectOption(sel, v); await p.waitForTimeout(300); seen.push(await p.evaluate((q) => document.querySelector(q).getAttribute('dir'), sel)); }
    check(`${page} menu: Hebrew class → rtl, no letters → the page's, English class → ltr, "No names" → the page's`, seen.join() === 'rtl,,ltr,', seen);
    await p.selectOption(sel, 'c4'); await p.waitForTimeout(300);
    const en = await words(p, sel);
    check(`${page} menu: a Hebrew class in the English UI reads "(${N} students)" beside its name, each row its own way`, en.closed === `(${N} students) א התיכ` && en.rows === 'ltr,ltr,rtl,ltr,rtl', en);
    check(`${page} menu: 0 page errors`, errs.length === 0, errs);
    await ctx.close();
    const ctx2 = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 1280, height: 900 } });
    await ctx2.addInitScript((c) => { try { localStorage.setItem('hebrewBlender_lang', 'he'); localStorage.setItem('ivritSuite_classes', JSON.stringify(c)); } catch (e) {} }, MENU);
    await ctx2.route('**/*', (r) => (r.request().url().startsWith(BASE) || /^(data|blob):/.test(r.request().url())) ? r.continue() : r.abort());
    const errs2 = [], p2 = await load(ctx2, page, errs2);
    await setup(p2); await p2.waitForTimeout(500);
    await p2.selectOption(sel, 'c1'); await p2.waitForTimeout(300);
    const he = await words(p2, sel);
    check(`${page} menu: an English class in the Hebrew UI reads its count the Hebrew way, each row its own way`, he.closed === `Kitah Alef )םידימלת ${N}(` && he.rows === 'rtl,ltr,rtl,rtl,rtl' && errs2.length === 0, { he, errs2 });
    await ctx2.close();
  }
}
{ // the generator after the browser's Back, without the back/forward cache
  const b2 = await chromium.launch({ args: ['--disable-features=BackForwardCache'] });
  const ctx = await b2.newContext({ serviceWorkers: 'block', viewport: { width: 1280, height: 900 } });
  await ctx.addInitScript((c) => { try { if (!localStorage.getItem('ivritSuite_classes')) { localStorage.setItem('hebrewBlender_lang', 'en'); localStorage.setItem('ivritSuite_classes', JSON.stringify(c)); } } catch (e) {} }, CLASSES);
  await ctx.route('**/*', (r) => (r.request().url().startsWith(BASE) || /^(data|blob):/.test(r.request().url())) ? r.continue() : r.abort());
  const errs = [], p = await load(ctx, 'hebrew_blend_generator.html', errs);
  await p.fill('#classSetCount', '2'); await p.dispatchEvent('#classSetCount', 'change');
  await p.click('#generateBtn'); await p.waitForTimeout(500);
  await p.check('#gnFill'); await p.selectOption('#gnClass', 'c1'); await p.waitForTimeout(700);
  const on = await p.evaluate(() => ({ count: document.getElementById('classSetCount').value, saved: getSettings().classSetCount }));
  await p.goto(`${BASE}/privacy.html`, { waitUntil: 'load' }); await p.waitForTimeout(300);
  await p.goBack({ waitUntil: 'load' }); await p.waitForTimeout(1500);
  const back = await p.evaluate(() => ({ fill: document.getElementById('gnFill').checked, boxHidden: document.getElementById('gnBox').hidden, count: document.getElementById('classSetCount').value, dis: document.getElementById('classSetCount').disabled, saved: getSettings().classSetCount }));
  check('generator back: names on held the class size over a saved 2 (the cell fires)', on.count === '3' && on.saved === '2', on);
  check('generator back: the checkbox and its menu agree', back.fill === !back.boxHidden, back);
  check('generator back: the count is the teacher\'s own 2, enabled, and saved as 2', back.count === '2' && !back.dis && back.saved === '2', back);
  check('generator back: 0 page errors', errs.length === 0, errs);
  await b2.close();
}
await browser.close(); server.close();
console.log(`${n - fail} / ${n}`);
process.exit(fail ? 1 : 0);
