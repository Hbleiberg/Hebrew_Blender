#!/usr/bin/env node
// S845 (pass B) — the shared class editor (js/ivrit-classes.js, nine pages) saves a field on its `change`, which the
// browser fires when the field loses the focus. Escape and a click on the backdrop closed the window with the field
// still focused: closeEditor() cleared the editor's state first, the late `change` met a null (two uncaught errors) and
// the name just typed — a student's, the class's, its extra line — was dropped without a word. The × button always
// saved it (a click moves the focus first). Now closing takes the focus off the field first.
//   Per cell EN light 1280 (Name Tags) / HE dark 800 (the dashboard), the editor opened on a class of two students:
//   typed with real keys into (a) a student's Hebrew cell, (b) the blank row, (c) the class name, (d) the extra line,
//   then closed by Escape and by the backdrop (at 800 the window fills the screen: none) → the store holds what was typed; (e) control: the × saves it;
//   (f) control: Escape with nothing typed changes nothing; (g) control: the focus returns to the opener;
//   (h) control: Escape in the Paste box closes the box, not the window; 0 page errors.
//
//   node scripts/loop/probes/S845-class-editor-keeps-the-name-typed-at-close.mjs     exit 1 on any failure
//   ROOT=<a git archive of another tree> runs that copy (the tree before S845 fails every Escape and backdrop line)
import pkg from '/opt/node22/lib/node_modules/playwright/index.js';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const { chromium } = pkg;
const ROOT = process.env.ROOT || path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..', '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.css': 'text/css' };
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
await Promise.all([['EN light 1280', 1280, 'en', false, 'name_tags.html'], ['HE dark 800', 800, 'he', true, 'classroom_dashboard.html']].map(async ([name, w, lang, dark, file]) => {
  const ctx = await browser.newContext({ viewport: { width: w, height: 900 }, serviceWorkers: 'block' });
  await ctx.addInitScript(([lang, dark]) => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('hebrewBlender_lang', lang); localStorage.setItem('hebrewBlender_darkMode', String(dark)); } }, [lang, dark]);
  await ctx.route('**/*', r => { const u = r.request().url(); return (u.startsWith(BASE) || /^(data|blob):/.test(u)) ? r.continue() : r.abort(); });
  const page = await ctx.newPage(); page.setDefaultTimeout(5000);
  const errors = []; page.on('pageerror', e => errors.push(String(e.message || e))); page.on('dialog', d => d.accept().catch(() => {}));
  await page.goto(`${BASE}/${file}`, { waitUntil: 'load' }); await page.waitForTimeout(700);
  await page.evaluate(() => { if (typeof frSkip === 'function') frSkip(); });
  const tag = s => `${name} ${s}`;
  const openOn = () => page.evaluate(() => {
    const id = IvritClasses.addClass('Probe', [{ he: 'דנה', en: 'Dana' }, { he: 'יואב', en: 'Yoav' }]);
    let b = document.getElementById('probeOpener');
    if (!b) { b = document.createElement('button'); b.id = 'probeOpener'; b.textContent = 'open'; document.body.appendChild(b); }
    IvritClasses.openEditor({ classId: id, opener: b }); return id;
  });
  const read = id => page.evaluate(id => { const c = IvritClasses.get(id); return { name: c.name, extra: c.extra, he: c.students.map(s => s.he) }; }, id);
  const isOpen = () => page.locator('.ivc-dialog').count();
  const close = { escape: () => page.keyboard.press('Escape'), backdrop: async () => { const d = await page.locator('.ivc-dialog').boundingBox(); await page.mouse.click(d.x + d.width / 2, d.y / 2); }, x: () => page.locator('.ivc-dialog [data-k="close"]').click() };
  const fields = {
    'a student\'s cell': ['.ivc-table tbody tr:nth-child(1) input[data-f="he"]', 'מאיה', s => s.he[0] === 'מאיה' && s.he.length === 2],
    'the blank row': ['.ivc-table tbody tr:nth-child(3) input[data-f="he"]', 'נועם', s => s.he.length === 3 && s.he[2] === 'נועם'],
    'the class name': ['.ivc-dialog [data-k="name"]', 'Grade 2', s => s.name === 'Grade 2'],
    'the extra line': ['.ivc-dialog [data-k="extra"]', 'Room 4', s => s.extra === 'Room 4'],
  };
  for (const how of w > 1000 ? ['escape', 'backdrop', 'x'] : ['escape', 'x']) for (const [what, [sel, text, ok]] of Object.entries(fields)) {
    const id = await openOn(), f = page.locator(sel);
    await f.click(); await page.keyboard.press('Control+A'); await page.keyboard.type(text);
    const typed = await f.inputValue();
    await close[how](); await page.waitForTimeout(80);
    const s = await read(id), open = await isOpen();
    report(typed === text && !open && ok(s), tag(`${how === 'x' ? 'control: ' : ''}${what}, closed by ${how}: ${JSON.stringify(s)}${open ? ' STILL OPEN' : ''}`));
    if (open) await close.x();
  }
  const id = await openOn(), before = await page.evaluate(() => localStorage.getItem('ivritSuite_classes'));
  await page.locator(fields['a student\'s cell'][0]).click(); await page.keyboard.press('Escape'); await page.waitForTimeout(80);
  const after = await page.evaluate(() => [localStorage.getItem('ivritSuite_classes'), document.activeElement && document.activeElement.id]);
  report(!(await isOpen()) && after[0] === before, tag('control: Escape with nothing typed leaves the store byte-identical'));
  report(after[1] === 'probeOpener', tag(`control: the focus returns to the opener (${after[1]})`));
  await page.evaluate(id => IvritClasses.openEditor({ classId: id }), id);
  await page.locator('.ivc-dialog [data-k="paste"]').click(); await page.keyboard.type('Noa'); await page.keyboard.press('Escape'); await page.waitForTimeout(80);
  report(await isOpen() === 1 && await page.locator('[data-k="paste:text"]').count() === 0, tag('control: Escape in the Paste box closes the box, not the window'));
  report(errors.length === 0, tag(`0 page errors (${errors.length}${errors.length ? ': ' + errors[0].slice(0, 90) : ''})`));
  await ctx.close();
}));
await browser.close(); server.close();
console.log(`\n${cells - fails} / ${cells} passed`);
process.exit(fails ? 1 : 0);
