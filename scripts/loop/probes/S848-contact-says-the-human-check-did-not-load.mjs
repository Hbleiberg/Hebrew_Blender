#!/usr/bin/env node
// S848 (wording the maintainer's choice, gate 2) — the Contact page's "I'm human" box never loaded (offline, or a school
// network that blocks hcaptcha.com), and Send still asked the visitor to "complete the check below". It now says the
// check could not load, with the e-mail address; with the box there, the message no longer says "below" (it is above).
//   Per cell EN light 1280 / HE dark 800, the form filled and Send clicked; the box simulated by an iframe.
//   Exit 1 on any failure. ROOT=<another tree> runs that copy.
import pkg from '/opt/node22/lib/node_modules/playwright/index.js';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const ROOT = process.env.ROOT || path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..', '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.css': 'text/css' };
const server = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}`;
const browser = await pkg.chromium.launch();
let fail = 0, n = 0;
const check = (name, ok, detail) => { n++; if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}: ${JSON.stringify(detail)}`); };
const CELLS = [['en', false, 1280], ['he', true, 800]];
async function open(file, [lang, dark, w], allow, block) {
  const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: w, height: 900 }, colorScheme: dark ? 'dark' : 'light' });
  await ctx.addInitScript(([l, d]) => { localStorage.setItem('hebrewBlender_lang', l); if (d) localStorage.setItem('hebrewBlender_darkMode', '1'); }, [lang, dark]);
  await ctx.route('**/*', (r) => { const u = r.request().url(); return (u.startsWith(BASE) || /^(data|blob):/.test(u) || (allow && allow.test(u))) && !(block && block.test(u)) ? r.continue() : r.abort(); });
  const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(BASE + file, { waitUntil: 'load' });
  if (dark !== await page.evaluate(() => /dark/.test(document.body.className + document.documentElement.className + (document.documentElement.dataset.theme || '')))) check(`${file} ${lang}: the theme asked for`, false, dark);
  return { ctx, page, errs };
}
const end = async () => { await browser.close(); server.close(); console.log(`${n - fail}/${n} ${fail ? 'FAIL' : 'PASS'}`); process.exit(fail ? 1 : 0); };
await Promise.all(CELLS.map(async (cell) => {
  const he = cell[0] === 'he', tag = `${cell[0]} ${cell[2]}`;
  const { ctx, page, errs } = await open('/contact.html', cell); await page.waitForTimeout(800);
  for (const e of await page.$$('#contactForm input, #contactForm textarea')) if (await e.isVisible() && !/checkbox|radio/.test(await e.getAttribute('type') || '')) await e.fill((await e.getAttribute('type')) === 'email' ? 'a@b.co' : 'hello');
  const send = async () => { await page.click('#contactForm button[type=submit]'); await page.waitForTimeout(400); return page.evaluate(() => statusEl.textContent.trim() + '|' + !!statusEl.querySelector('a[href^="mailto:"]')); };
  const a = await send(); check(`${tag}: no box: says it could not load, with the address`, a.includes(he ? 'לא נטענה' : 'couldn’t load') && a.endsWith('|true'), a);
  await page.evaluate(() => document.querySelector('.h-captcha').appendChild(document.createElement('iframe')));
  const b = await send(); check(`${tag}: box there: asks for it, no "below"`, b.includes(he ? 'אנא השלימו' : 'Please complete') && !/below|שלמטה/.test(b), b);
  check(`${tag}: no page errors`, !errs.length, errs); await ctx.close();
}));
await end();
