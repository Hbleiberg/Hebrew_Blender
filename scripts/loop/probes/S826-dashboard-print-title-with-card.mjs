#!/usr/bin/env node
// S826 — on a printed board a card's title never ends a sheet with its body on the next. A block that may not be split
// (.weather-block, a .day-item…) moves whole to the next sheet, and the title above it stayed behind: with a board
// message of 12–17 lines (Letter) or 15–20 (A4) the Weather title closed sheet 2 alone, and the Student Picker's did
// at 9 — its body is a flex column on screen, which Chrome breaks before whatever the title asks. On paper the title
// carries break-after: avoid and the picker's body is a plain block.
//
//   node scripts/loop/probes/S826-dashboard-print-title-with-card.mjs     exit 1 when a title is stranded
//   ROOT=<a git archive of the tree> runs it on another copy (the control: the tree before S826 strands titles).
//
// Needs poppler's pdftotext (skips loudly). No network (the weather, the place lookup and Hebcal are answered here and
// counted; every other origin is aborted, the worker is blocked, the clock is frozen). English card titles
// (headerLang en) so the PDF's text names them; a class of four so the picker card has a body. Per print, per card:
// the sheet that holds the title is the sheet that holds the card's first line.
import pkg from '/opt/node22/lib/node_modules/playwright/index.js';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
const { chromium } = pkg;
try { execFileSync('pdftotext', ['-v'], { stdio: 'ignore' }); } catch (e) { console.log('SKIP: poppler (pdftotext) is not installed'); process.exit(0); }
const ROOT = process.env.ROOT || path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..', '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.css': 'text/css' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}`;
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 's826-'));
const json = o => ({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(o) });
const SHABBAT = { items: [
  { title: 'Candle lighting: 4:11pm', date: '2026-12-11T16:11:00-05:00', category: 'candles', hebrew: 'הדלקת נרות' },
  { title: 'Parashat Miketz', date: '2026-12-12', category: 'parashat', hebrew: 'פרשת מקץ' },
  { title: 'Havdalah: 5:14pm', date: '2026-12-12T17:14:00-05:00', category: 'havdalah', hebrew: 'הבדלה' },
] };
const lines = n => Array.from({ length: n }, (_, i) => `<div>${i + 1}. Bring your siddur and a pencil to the rug.</div>`).join('');
const PAPERS = [['Letter', false], ['A4', false]];
const ARMS = [{ id: 'December', now: '2026-12-10T10:20:00-05:00', shabbat: SHABBAT }];
const CARDS = [['WEATHER', '38°F'], ['DAYS OF THE WEEK', 'Candle lighting'], ['STUDENT PICKER', 'Avigail']];
const NS = [0, 6, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 22, 24];
const browser = await chromium.launch();
let prints = 0, seen = 0; const bad = []; const hits = { wx: 0, shab: 0 }; let pageErrors = 0;
for (const arm of ARMS) for (const n of NS) {
  const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 1280, height: 900 }, timezoneId: 'America/New_York', locale: 'en-US' });
  await ctx.route('**/*', route => {
    const u = route.request().url();
    if (u.startsWith(BASE) || u.startsWith('data:') || u.startsWith('blob:')) return route.continue();
    if (u.startsWith('https://geocoding-api.open-meteo.com/')) return route.fulfill(json({ results: [{ name: 'New York', latitude: 40.7143, longitude: -74.006, timezone: 'America/New_York', country: 'United States' }] }));
    if (u.startsWith('https://api.open-meteo.com/')) { hits.wx++; return route.fulfill(json({ timezone: 'America/New_York', current: { temperature_2m: 3.4, weathercode: 71 }, daily: { time: ['2026-12-10'], temperature_2m_max: [5.1], temperature_2m_min: [-2.2] } })); }
    if (u.startsWith('https://www.hebcal.com/shabbat')) { hits.shab++; return route.fulfill(json(arm.shabbat)); }
    if (u.startsWith('https://www.hebcal.com/hebcal')) return route.fulfill(json({ items: [{ title: 'Shavuot I', date: '2027-06-11', category: 'holiday', subcat: 'major', hebrew: 'שבועות א׳' }] }));
    return route.abort();
  });
  await ctx.addInitScript(html => {
    try {
      localStorage.setItem('hebrewDashboard_setupSeen', '1'); localStorage.setItem('hebrewDashboard_tourSeen', '1');
      localStorage.setItem('hebrewDashboard_settings', JSON.stringify({ dashTextHTML: html, enableDashText: true, scheduleEnabled: false, headerLang: 'en', showStudentPicker: true }));
    } catch (e) {}
  }, lines(n));
  const page = await ctx.newPage(); page.setDefaultTimeout(15000); page.on('pageerror', () => pageErrors++);
  await page.clock.install({ time: new Date(arm.now) });
  await page.goto(BASE + '/classroom_dashboard.html', { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => window.I18n && window.I18n.ready);
  await page.clock.runFor(1500);
  // the handle: the board holds what the print must carry before anything is read off paper
  await page.waitForFunction(() => /38°F/.test(document.getElementById('weatherCol').innerText) && /Havdalah/.test(document.getElementById('dowCol').innerText));
  if (n) await page.waitForFunction(k => document.getElementById('dashTextDisplay').innerText.includes(k + '. Bring'), n);
  await page.evaluate(() => { const id = IvritClasses.addClass('Kitah Bet', ['Avigail', 'Binyamin', 'Chana', 'David'].map(en => ({ he: '', en }))); classesChanged(); switchClass(id); });
  await page.waitForFunction(() => /Avigail/.test(document.getElementById('pickerChips').innerText));
  for (const [format, landscape] of PAPERS) {
    const f = path.join(TMP, `${arm.id}-${n}-${format}${landscape ? '-land' : ''}.pdf`);
    await page.pdf({ path: f, format, landscape, margin: { top: '0.4in', bottom: '0.4in', left: '0.4in', right: '0.4in' } });
    const sheets = execFileSync('pdftotext', ['-layout', f, '-'], { encoding: 'utf8' }).split('\f'); prints++;
    for (const [title, first] of CARDS) {
      const tp = sheets.findIndex(s => s.includes(title)), bp = sheets.findIndex(s => s.includes(first));
      if (tp < 0 || bp < 0) bad.push(`${n} lines, ${format}: "${title}" or its first line is not on paper`);
      else if (tp !== bp) bad.push(`${n} lines, ${format}: "${title}" ends sheet ${tp + 1}, its card starts sheet ${bp + 1}`);
      else if (sheets.length > 1) seen++;
    }
  }
  await ctx.close();
}
await browser.close(); server.close(); fs.rmSync(TMP, { recursive: true, force: true });
const handle = hits.wx >= NS.length && hits.shab >= NS.length && seen > 0;
for (const b of bad) console.log('FAIL ' + b);
console.log(`${prints} prints (${NS.length} message lengths × Letter and A4), ${bad.length} stranded titles; ${seen} cards read whole on a board of more than one sheet; weather answered ${hits.wx}, Shabbat ${hits.shab}; page errors ${pageErrors}`);
if (!handle) { console.log('FAIL the stubs were not reached: the probe read nothing'); process.exit(1); }
process.exit(bad.length || pageErrors ? 1 : 0);
