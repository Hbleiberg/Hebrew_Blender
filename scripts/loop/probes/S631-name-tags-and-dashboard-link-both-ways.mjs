#!/usr/bin/env node
// S631 — the Classroom Dashboard's class picker opens Name Tags on the class that is live there, and `?settings=picker`
// opens the Dashboard's Settings on that picker. (The two pages now show the same shared classes, so the box that copied a
// class into Name Tags, and its link back, are gone; until S835 this probe read them.) Each param is dropped on arrival.
//
//   node scripts/loop/probes/S631-name-tags-and-dashboard-link-both-ways.mjs
//   EN light 1280 / HE dark 800 / EN dark 800 / HE light 1280, a fresh profile, every foreign origin aborted:
//   (1) `?settings=picker`: Settings on the Class tab with the Student Picker heading focused, no starter card, the address
//   clean. (2) Two shared classes, the second picked: "Open Name Tags" pressed opens a tab on that class (not the first),
//   its three students in the rows, the class menu focused, the address clean. (6) `?settings=bogus`: no Settings, the
//   starter card as before, the param dropped. 0 page errors. exit 1 when a step fails or a handle is missing.
//   ROOT=<a git archive of the tree> runs another copy (a tree whose ntFromDashboard() returns at once fails (2)).
import pkg from '/opt/node22/lib/node_modules/playwright/index.js';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const { chromium } = pkg;
const ROOT = path.resolve(process.env.ROOT || path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..', '..'));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.css': 'text/css' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(p).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;
let fail = 0;
const ok = (cond, msg) => { if (!cond) fail++; console.log(`${cond ? '✔' : '✘'} ${msg}`); };
const browser = await chromium.launch();
// A real click at the control's centre, checked to land on it first.
async function press(page, sel) {
  const loc = page.locator(sel).first(); await loc.scrollIntoViewIfNeeded();
  const b = await loc.boundingBox(); if (!b) throw new Error('no box: ' + sel);
  const x = b.x + b.width / 2, y = b.y + b.height / 2;
  const hit = await page.evaluate(([s, x, y]) => { const t = document.querySelector(s), e = document.elementFromPoint(x, y); return !!t && !!e && t.contains(e); }, [sel, x, y]);
  if (!hit) throw new Error('covered: ' + sel);
  await page.mouse.click(x, y);
  return b;
}
async function ready(page) { await page.waitForFunction(() => window.I18n, null, { timeout: 30000 }); await page.evaluate(() => window.I18n.ready); await page.waitForTimeout(600); }
async function newCtx(cell) {
  const ctx = await browser.newContext({ viewport: { width: cell.w, height: 900 }, serviceWorkers: 'block', colorScheme: cell.dark ? 'dark' : 'light' });
  await ctx.route('**/*', r => { const u = r.request().url(); (u.startsWith(base) || u.startsWith('data:') || u.startsWith('blob:')) ? r.continue() : r.abort(); });
  // (a new tab's first document is about:blank, whose localStorage throws: the seed waits for the served page)
  await ctx.addInitScript(([lang, dark]) => { try { if (location.protocol !== 'http:' || localStorage.getItem('__seeded')) return; localStorage.setItem('__seeded', '1'); localStorage.setItem('hebrewBlender_lang', lang); localStorage.setItem('hebrewBlender_darkMode', dark ? '1' : '0'); } catch (e) {} }, [cell.lang, cell.dark]);
  const errors = [];
  ctx.on('page', p => { p.on('pageerror', e => errors.push(String(e))); p.on('dialog', d => d.accept().catch(() => {})); });
  return { ctx, errors };
}
for (const cell of [{ lang: 'en', dark: false, w: 1280 }, { lang: 'he', dark: true, w: 800 }, { lang: 'en', dark: true, w: 800 }, { lang: 'he', dark: false, w: 1280 }]) {
  const L = `${cell.lang} ${cell.dark ? 'dark' : 'light'} ${cell.w}`;
  const { ctx, errors } = await newCtx(cell);
  try {
    const dash = await ctx.newPage(); dash.setDefaultTimeout(20000);
    await dash.goto(base + '/classroom_dashboard.html?settings=picker', { waitUntil: 'load' }); await ready(dash);
    await dash.waitForFunction(() => document.getElementById('settingsModal').classList.contains('open'), null, { timeout: 10000 }).catch(() => {});
    const b = await dash.evaluate(() => { const ae = document.activeElement; return { open: document.getElementById('settingsModal').classList.contains('open'), tab: (document.querySelector('#settingsModal [role="tab"][aria-selected="true"]') || {}).id, focus: !!ae && !!ae.closest('.tt-set[data-set="picker"]') && ae.classList.contains('tt-set-title'), starter: document.getElementById('frBackdrop').classList.contains('open'), search: location.search }; });
    ok(b.open && b.tab === 'dashTabClass' && b.focus && !b.starter && b.search === '', `${L} (1) ?settings=picker: Settings ${b.open}, tab ${b.tab}, the Student Picker heading focused ${b.focus}, starter card ${b.starter}, address «${b.search}»`);
    const live = await dash.evaluate(() => { IvritClasses.addClass('First class', [{ en: 'Zoe' }]); return IvritClasses.addClass('Live class', [{ en: 'Ava' }, { en: 'Noah' }, { he: 'דָּוִד' }]); });
    await dash.waitForTimeout(400); await dash.selectOption('#pickerClassSel', live); await dash.waitForTimeout(800);
    const [nt] = await Promise.all([ctx.waitForEvent('page'), press(dash, '#pickerNtLink')]);
    nt.setDefaultTimeout(20000); await nt.waitForLoadState('load'); await ready(nt);
    const e = await nt.evaluate(() => { const s = document.getElementById('ntListSel'), o = s.selectedOptions[0]; return { cls: o ? o.textContent : '', names: [...document.querySelectorAll('#ntRows input[data-f="en"],#ntRows input[data-f="he"]')].map(i => i.value).filter(Boolean).join(','), focus: document.activeElement && document.activeElement.id, search: location.search, folded: document.getElementById('ntListSection').classList.contains('collapsed') }; });
    ok(/Live class/.test(e.cls) && /Ava/.test(e.names) && /Noah/.test(e.names) && !/Zoe/.test(e.names) && e.focus === 'ntListSel' && e.search === '' && !e.folded, `${L} (2) Open Name Tags: class «${e.cls}», students ${e.names}, focus #${e.focus}, address «${e.search}», list folded ${e.folded}`);
    ok(errors.length === 0, `${L} 0 page errors across both tabs (${errors.length}${errors.length ? ': ' + errors[0].slice(0, 120) : ''})`);
  } catch (err) { fail++; console.log(`✘ ${L}: ${String(err).split('\n')[0]}`); }
  await ctx.close();
  // (6) a bogus section on a fresh profile
  const f = await newCtx(cell);
  try {
    const p = await f.ctx.newPage(); p.setDefaultTimeout(20000);
    await p.goto(base + '/classroom_dashboard.html?settings=bogus#x', { waitUntil: 'load' }); await ready(p); await p.waitForTimeout(400);
    const g = await p.evaluate(() => ({ open: document.getElementById('settingsModal').classList.contains('open'), starter: document.getElementById('frBackdrop').classList.contains('open'), url: location.search + location.hash }));
    ok(!g.open && g.starter && g.url === '#x' && f.errors.length === 0, `${L} (6) ?settings=bogus: Settings ${g.open}, the starter card ${g.starter}, address «${g.url}», ${f.errors.length} errors`);
  } catch (err) { fail++; console.log(`✘ ${L} (6): ${String(err).split('\n')[0]}`); }
  await f.ctx.close();
}
await browser.close(); server.close();
console.log(fail ? `FAIL: ${fail}` : 'PASS: Name Tags and the Classroom Dashboard open on the same live class');
process.exit(fail ? 1 : 0);
