#!/usr/bin/env node
// S825 — a printed board keeps every card whole. A rail is a flex column of cards and a card is a flex column that
// clips (overflow:hidden); Chrome sizes a flex box nested in a flex box before it breaks the page, so a block that
// break-inside:avoid moved to the next sheet (.weather-block, .omer-block, .shabbat-block, a .day-item) was cut off by
// its card: with a board message of about a dozen lines the Weather card printed its icon and nothing under it, and in
// landscape during the Omer the count's English line never reached paper. On paper a rail is now plain blocks.
//
//   node scripts/loop/probes/S825-dashboard-print-keeps-every-card-whole.mjs     exit 1 when a print loses a block
//   ROOT=<a git archive of the tree> runs it on another copy (the control: the tree before S825 loses blocks).
//
// Needs poppler's pdftotext (skips loudly). No network: the weather, the place lookup and Hebcal are answered here
// (each counted — a print is only read once its weather and Shabbat lines are in the page), every other origin is
// aborted, the worker is blocked, the clock is frozen. Two arms: (1) Thursday 10 December 2026, a message of 0–24
// lines × Letter / A4 portrait and Letter landscape — whatever the fallback fonts measure, some length sets the
// Weather card across a sheet's edge; (2) an Omer day (4 May 2027), the same sweep. Asserted per print: the
// temperature, the place, the weather credit, the candle-lighting and Havdalah lines, the message's last line and
// (arm 2) the Omer count's English line are all in the PDF's text.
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
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 's825-'));
const json = o => ({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(o) });
const SHABBAT = { items: [
  { title: 'Candle lighting: 4:11pm', date: '2026-12-11T16:11:00-05:00', category: 'candles', hebrew: 'הדלקת נרות' },
  { title: 'Parashat Miketz', date: '2026-12-12', category: 'parashat', hebrew: 'פרשת מקץ' },
  { title: 'Havdalah: 5:14pm', date: '2026-12-12T17:14:00-05:00', category: 'havdalah', hebrew: 'הבדלה' },
] };
const SHABBAT_MAY = { items: [
  { title: 'Candle lighting: 7:38pm', date: '2027-05-07T19:38:00-04:00', category: 'candles', hebrew: 'הדלקת נרות' },
  { title: 'Havdalah: 8:41pm', date: '2027-05-08T20:41:00-04:00', category: 'havdalah', hebrew: 'הבדלה' },
] };
const lines = n => Array.from({ length: n }, (_, i) => `<div>${i + 1}. Bring your siddur and a pencil to the rug.</div>`).join('');
const PAPERS = [['Letter', false], ['A4', false], ['Letter', true]];
const ARMS = [
  { id: 'December', now: '2026-12-10T10:20:00-05:00', shabbat: SHABBAT, want: ['38°F', 'NEW YORK', 'Open-Meteo', 'Candle lighting', 'Havdalah'] },
  { id: 'Omer', now: '2027-05-04T09:05:00-04:00', shabbat: SHABBAT_MAY, want: ['38°F', 'NEW YORK', 'Open-Meteo', 'Candle lighting', 'Havdalah', 'of the Omer'] },
];
const NS = [0, 4, 8, 10, 12, 14, 16, 18, 20, 24];
const browser = await chromium.launch();
let prints = 0; const bad = []; const hits = { wx: 0, shab: 0 }; let pageErrors = 0;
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
      localStorage.setItem('hebrewDashboard_settings', JSON.stringify({ dashTextHTML: html, enableDashText: true, scheduleEnabled: false }));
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
  for (const [format, landscape] of PAPERS) {
    const f = path.join(TMP, `${arm.id}-${n}-${format}${landscape ? '-land' : ''}.pdf`);
    await page.pdf({ path: f, format, landscape, margin: { top: '0.4in', bottom: '0.4in', left: '0.4in', right: '0.4in' } });
    const t = execFileSync('pdftotext', ['-layout', f, '-'], { encoding: 'utf8' }); prints++;
    const miss = arm.want.concat(n ? [`${n}. Bring`] : []).filter(w => !t.includes(w));
    if (miss.length) bad.push(`${arm.id}, ${n} lines, ${format}${landscape ? ' landscape' : ''}: missing ${miss.join(' | ')}`);
  }
  await ctx.close();
}
await browser.close(); server.close(); fs.rmSync(TMP, { recursive: true, force: true });
const handle = hits.wx >= ARMS.length * NS.length && hits.shab >= ARMS.length * NS.length;
for (const b of bad) console.log('FAIL ' + b);
console.log(`${prints} prints (2 dates × ${NS.length} message lengths × 3 papers), ${bad.length} lost a block; weather answered ${hits.wx}, Shabbat ${hits.shab}; page errors ${pageErrors}`);
if (!handle) { console.log('FAIL the stubs were not reached: the probe read nothing'); process.exit(1); }
process.exit(bad.length || pageErrors ? 1 : 0);
