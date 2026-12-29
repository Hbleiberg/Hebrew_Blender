#!/usr/bin/env node
// S846 (the S825 seed) — the Group Maker's Print: the groups on the screen go to paper as one sheet, and nothing else does.
//   Per cell (EN light 1280 / HE dark 800 / EN dark 1280 with Hebrew titles and coloured nikkud), by real clicks: Make
//   Groups, Print once → one print() call; the sheet holds exactly the names on the screen, in the same groups, with the
//   class's name and the date; no board, header or button on it; dark ink on white; one page for 24 students in groups
//   of 4 and for 40 in pairs (Letter and A4); every card whole; the button's page dress comes off after the print, the
//   groups are still on the screen, and a plain Ctrl+P then prints the board, not the groups.
//
//   node scripts/loop/probes/S846-dashboard-groups-print-as-a-sheet.mjs     exit 1 on any failure   SHOTS=<dir> saves the PDFs
import pkg from '/opt/node22/lib/node_modules/playwright/index.js';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const ROOT = process.env.ROOT || path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..', '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.css': 'text/css' };
const server = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}`;
const browser = await pkg.chromium.launch();
let fail = 0, n = 0;
const check = (name, ok, detail) => { n++; if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}: ${JSON.stringify(detail)}`); };
const pages = (buf) => (buf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
const EN = 'Avi Batya Chaim Dina Eli Freida Gila Hillel Ilana Yosef Kayla Levi Miri Noa Ori Penina Rafi Sara Tali Uri Vered Ziva Adina Boaz'.split(' ');
const HE = ['אָבִי', 'בַּתְיָה', 'חַיִּים', 'דִּינָה', 'אֵלִי', 'גִּילָה', 'הִלֵּל', 'אִילָנָה'];
const CELLS = [
  { lang: 'en', dark: '0', w: 1280, count: 24, n: 4, set: { headerLang: 'en' } },
  { lang: 'he', dark: '1', w: 800, count: 40, n: 2, set: { headerLang: 'he' } },
  { lang: 'en', dark: '1', w: 1280, count: 24, n: 4, set: { headerLang: 'he', showNikkud: true, colorCodeNikkud: true } },
];
await Promise.all(CELLS.map(async (c, ci) => {
  const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: c.w, height: 900 } });
  await ctx.addInitScript((c) => {
    if (!sessionStorage.getItem('s')) { sessionStorage.setItem('s', '1'); localStorage.setItem('hebrewBlender_lang', c.lang); localStorage.setItem('hebrewBlender_darkMode', c.dark); }
    window.__prints = 0; window.print = () => { window.__prints++; };   // no afterprint here: the probe fires it, as a browser does
  }, c);
  await ctx.route('**/*', (r) => (r.request().url().startsWith(BASE) || /^(data|blob):/.test(r.request().url())) ? r.continue() : r.abort());
  const p = await ctx.newPage(), errs = [], tag = `${c.lang} ${c.dark === '1' ? 'dark' : 'light'} ${c.w}, ${c.count} students`; p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto(`${BASE}/classroom_dashboard.html`, { waitUntil: 'load' });
  await p.waitForFunction(() => window.I18n && document.getElementById('frModal').classList.contains('open'), null, { timeout: 20000 });
  await p.click('#frStarters .fr-starter:nth-child(3)'); await p.waitForTimeout(500);
  await p.evaluate(([c, EN, HE]) => {
    const st = Array.from({ length: c.count }, (_, i) => ({ en: EN[i % EN.length] + ' ' + (i + 1) + (i % 7 ? '' : ' Rosenbaum-Silverstein'), he: i % 3 ? HE[i % HE.length] : '' }));
    settings.activeRosterId = IvritClasses.addClass('Kitah <b>Bet</b> & Co', st); Object.assign(settings, c.set, { showStudentPicker: true, groupMode: 'size', groupN: c.n }); initStudentPicker(); makeGroups();
  }, [c, EN, HE]);
  await p.waitForTimeout(300);
  const groups = () => p.evaluate(() => [...document.querySelectorAll('.pick-group-card')].map((g) => g.innerText.replace(/\s+/g, ' ')).join('|'));
  const before = await groups(), btn = p.locator('#pickControls .pick-btn').nth(1);
  check(`${tag}: control, the groups are on the screen`, before.split('|').length === c.count / c.n, before.split('|').length);
  check(`${tag}: the Print button shows and names itself`, /^(Print|הדפסה)$/.test((await btn.innerText()).trim()) && await btn.isVisible(), await btn.innerText());
  await btn.click();
  check(`${tag}: one print`, await p.evaluate(() => window.__prints) === 1, 1);
  await p.emulateMedia({ media: 'print' }); await p.setViewportSize({ width: 720, height: 960 });
  const m = await p.evaluate(() => {
    const vis = (e) => e.checkVisibility({ visibilityProperty: true, opacityProperty: true }), lum = (c) => { const v = c.match(/[\d.]+/g).slice(0, 3).map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
    const ov = document.getElementById('pickOverlay'), leaves = [...ov.querySelectorAll('*')].filter((e) => vis(e) && [...e.childNodes].some((x) => x.nodeType === 3 && x.data.trim()));
    return { others: [...document.body.children].filter((e) => e !== ov && vis(e) && e.getBoundingClientRect().height > 0).map((e) => e.id || e.className || e.tagName), buttons: [...ov.querySelectorAll('button')].filter(vis).length,
      head: document.getElementById('pickPrintHead').innerText, worst: Math.min(...leaves.filter((e) => !/nik-/.test(e.className)).map((e) => 1.05 / (lum(getComputedStyle(e).color) + 0.05))), wide: document.documentElement.scrollWidth - innerWidth,
      spill: [...document.querySelectorAll('.pick-group-member')].filter((e) => e.scrollWidth > e.clientWidth + 1).length };
  });
  check(`${tag}: only the groups are on the sheet`, !m.others.length && !m.buttons, m);
  check(`${tag}: headed by the class and the date`, m.head.includes('Kitah <b>Bet</b> & Co') && m.head.includes(String(new Date().getFullYear())), m.head);
  check(`${tag}: ink reads on white (4.5:1; the vowel colours keep the suite's light palette), nothing spills`, m.worst >= 4.5 && !m.spill && m.wide <= 0, [m.worst, m.spill, m.wide]);
  check(`${tag}: the same groups`, await groups() === before, 1);
  for (const format of ['Letter', 'A4']) { await p.evaluate(() => { document.body.classList.contains('grp-printing') || printGroups(); });   // the browser's own afterprint undressed the page after the first PDF
    const pdf = await p.pdf({ format, margin: { top: '0.4in', bottom: '0.4in', left: '0.4in', right: '0.4in' } }); if (process.env.SHOTS) fs.writeFileSync(path.join(process.env.SHOTS, `groups-${ci}-${format}.pdf`), pdf); check(`${tag}: one ${format} page`, pages(pdf) === 1, pages(pdf)); }
  await p.emulateMedia({ media: null }); await p.setViewportSize({ width: c.w, height: 900 });
  await p.evaluate(() => window.dispatchEvent(new Event('afterprint'))).catch(() => {});
  check(`${tag}: after the print the groups are still up, undressed`, await groups() === before && !(await p.evaluate(() => document.body.classList.contains('grp-printing'))), 1);
  await p.emulateMedia({ media: 'print' });
  check(`${tag}: a plain print is still the board`, await p.evaluate(() => !document.getElementById('pickOverlay').checkVisibility() && document.querySelector('.dashboard').checkVisibility()), 1);
  await p.emulateMedia({ media: null });
  await p.locator('#pickControls .pick-btn').first().click(); await p.locator('#pickControls .pick-btn').nth(1).click();
  check(`${tag}: Reshuffle, then Print prints again`, await p.evaluate(() => window.__prints) === 3, 1);
  check(`${tag}: 0 page errors`, errs.length === 0, errs);
}));
await browser.close(); server.close();
console.log(`${n - fail}/${n} passed`);
process.exit(fail ? 1 : 0);
