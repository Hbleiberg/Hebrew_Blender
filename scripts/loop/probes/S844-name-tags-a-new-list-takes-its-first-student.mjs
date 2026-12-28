#!/usr/bin/env node
// S844 (pass H) — Name Tags: once a new list is named, the cursor stands in its first student's name, so a name typed next is
// kept. It stood on the class menu, where typing a name picked another class that starts with the same letter. A rename still
// goes back to the menu; a new list kept under its first name goes to the student too. EN / HE × light / dark × 1280 / 800.
//
//   node scripts/loop/probes/S844-name-tags-a-new-list-takes-its-first-student.mjs   exit 1 on a failing cell or a page error
//   ROOT=<a git archive of the tree> runs another copy (the tree before S844 fails).
import pkg from '/opt/node22/lib/node_modules/playwright/index.js';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const { chromium } = pkg;
const ROOT = process.env.ROOT || path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..', '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.css': 'text/css' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch();
let fail = 0, n = 0;
const check = (name, ok, detail) => { n++; if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${ok ? '' : ' — ' + JSON.stringify(detail)}`); };
const CELLS = [['en', '0', 1280], ['he', '1', 800], ['en', '1', 800], ['he', '0', 1280]];
await Promise.all(CELLS.map(async ([lang, dark, w]) => {
  const tag = `${lang} ${dark === '1' ? 'dark' : 'light'} ${w}`;
  const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: w, height: 900 } });
  await ctx.addInitScript(([l, d]) => { try { localStorage.setItem('hebrewBlender_lang', l); localStorage.setItem('hebrewBlender_darkMode', d); } catch (e) {} }, [lang, dark]);
  await ctx.route('**/*', (r) => (r.request().url().startsWith(BASE) || /^(data|blob):/.test(r.request().url())) ? r.continue() : r.abort());
  const p = await ctx.newPage(), errs = []; p.setDefaultTimeout(8000); p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto(`${BASE}/name_tags.html`); await p.waitForFunction(() => window.I18n && document.querySelector('#ntRows input[data-f="he"]')); await p.waitForTimeout(400);
  const at = () => p.evaluate(() => { const a = document.activeElement; return a.dataset.f ? `${a.dataset.f}${a.dataset.r}` : a.id; });
  const cur = () => p.evaluate(() => ({ name: ntCur.name, rows: ntRows().map((r) => r.he || r.en) }));
  await p.locator('#ntRows input[data-f="en"]').first().click(); await p.keyboard.type('Ava'); await p.waitForTimeout(200);
  await p.click('#ntListRename'); await p.fill('#ntRenameInput', 'Kitah Gimel'); await p.keyboard.press('Enter');
  check(`${tag}: a rename goes back to the class menu`, (await at()) === 'ntListSel', await at());
  await p.click('#ntListNew'); await p.keyboard.type('Dalet'); await p.keyboard.press('Enter');
  check(`${tag}: a new list named with Enter: the first student's name has the cursor`, (await at()) === 'he0', await at());
  await p.keyboard.type('Kayla'); await p.waitForTimeout(1200);
  const c = await cur();
  check(`${tag}: a name typed next is the new list's first student, on that list`, c.name === 'Dalet' && c.rows[0] === 'Kayla', c);
  await p.click('#ntListNew'); await p.click('#ntRenameSave');
  check(`${tag}: a new list kept under its first name: the first student too`, (await at()) === 'he0', await at());
  await p.click('#ntListNew'); await p.keyboard.press('Escape');
  check(`${tag}: Escape leaves the naming on the class menu`, (await at()) === 'ntListSel', await at());
  check(`${tag}: 0 page errors`, !errs.length, errs);
  await ctx.close();
}));
console.log(`\n${n - fail}/${n} passed`);
await browser.close(); server.close(); process.exit(fail ? 1 : 0);
