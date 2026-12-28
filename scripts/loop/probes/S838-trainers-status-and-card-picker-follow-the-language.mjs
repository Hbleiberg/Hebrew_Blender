#!/usr/bin/env node
// S838 — the two Trainers name a reading in the interface's language on the lines drawn before its text arrives.
//   status  the Torah Trainer's "Loading …" and "Failed to load …" lines name the parasha in Hebrew in the Hebrew UI, cold
//           and after a live switch, for a whole parasha and for an aliyah; a typed range keeps its own label.
//   card    the Tefillah Trainer's empty-card prayer picker (#ttCardPrayer) and its "Failed to load …" line follow a live
//           switch, both ways: every option and group reads as the main picker's; the value chosen stays.
//
//   node scripts/loop/probes/S838-trainers-status-and-card-picker-follow-the-language.mjs   exit 1 on a failing cell or a page error
//   ROOT=<a git archive of the tree> runs another copy (the tree before fails the Hebrew cells).
// Sefaria is never reached: its requests hang for the loading line, then fail for the failure line.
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
const HE = /[א-ת]/;
await Promise.all([['en', '0', 1280], ['he', '1', 800], ['en', '1', 800], ['he', '0', 1280]].map(async ([lang, dark, w]) => {
  const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: w, height: 900 } }), errs = [], tag = `${lang} ${dark === '1' ? 'dark' : 'light'} ${w}`;
  await ctx.addInitScript(([l, d]) => { try { if (!localStorage.getItem('hebrewBlender_lang')) { localStorage.setItem('hebrewBlender_lang', l); localStorage.setItem('hebrewBlender_darkMode', d); } } catch (e) {} }, [lang, dark]);
  let hang = true; const held = [];
  await ctx.route('**/*', (r) => { const u = r.request().url();
    if (u.startsWith(BASE) || /^(data|blob):/.test(u)) return r.continue();
    if (hang && /sefaria/.test(u)) return held.push(r);
    return r.abort(); });
  const drop = () => { hang = false; held.splice(0).forEach((r) => r.abort().catch(() => {})); };
  const other = lang === 'en' ? 'he' : 'en';
  const right = (t, l) => l === 'he' ? HE.test(t) && !/Shemot|Exodus|Genesis|Modeh|Ashkenaz/.test(t) : !HE.test(t.replace(/\([^)]*\)/g, ''));

  const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(String(e)));
  const status = () => p.evaluate(() => document.getElementById('ttStatus').textContent);
  const to = async (l) => { await p.evaluate((x) => I18n.setLang(x), l); await p.waitForFunction((x) => I18n.lang === x, l); await p.waitForTimeout(400); };
  await p.goto(`${BASE}/torah_trainer.html?parsha=Shemot`, { waitUntil: 'load' });
  await p.waitForFunction(() => /Shemot|שְׁמוֹת/.test(document.getElementById('ttStatus').textContent)); await p.waitForTimeout(500);
  let t = await status(); check(`${tag} torah: the loading line, cold`, right(t, lang), t);
  await to(other); t = await status(); check(`${tag} torah: the loading line after a switch`, right(t, other), t); await to(lang);
  drop(); await p.waitForFunction(() => /fetch|Failed/.test(document.getElementById('ttStatus').textContent)); await p.waitForTimeout(400);
  t = await status(); check(`${tag} torah: the failure line, cold`, right(t.replace(/Failed to fetch|API|Sefaria/g, ''), lang), t);
  await to(other); t = await status(); check(`${tag} torah: the failure line after a switch`, right(t.replace(/Failed to fetch|API|Sefaria/g, ''), other), t);
  await to('he'); t = await p.evaluate(() => { settings.scope = 'custom'; settings.holidayKey = ''; return statusReadingLabel ? statusReadingLabel({ ref: 'Genesis 1:1', label: 'My range' }) : null; }).catch(() => null);
  check(`${tag} torah: a typed range keeps its own label`, t === 'My range', t);

  await ctx.addInitScript((l) => { try { localStorage.setItem('hebrewBlender_lang', l); } catch (e) {} }, lang);
  await p.goto(`${BASE}/tefillah_trainer.html`, { waitUntil: 'load' }); await p.waitForSelector('#ttCardPrayer', { state: 'attached' }); await p.waitForTimeout(400);
  const pick = () => p.evaluate(() => { const read = (id) => { const s = document.getElementById(id); return { v: s.value, o: [...s.options].map((o) => o.value + '|' + o.textContent).sort().join('\n'), g: [...s.querySelectorAll('optgroup')].map((g) => g.label).join('|'), n: s.options.length }; };
    return { card: read('ttCardPrayer'), main: read('prayerSelect') }; });
  const same = (x) => x.card.n > 40 && x.card.o === x.main.o && x.card.g === x.main.g;
  const brief = (x) => [x.card.n, x.card.o.slice(0, 60), x.main.o.slice(0, 60), x.card.g.slice(0, 40), x.main.g.slice(0, 40)];
  let c = await pick(); check(`${tag} tefillah: the card's picker reads as the main one, cold (the control)`, same(c), brief(c));
  const val = c.card.v;
  await to(other); c = await pick(); check(`${tag} tefillah: the card's picker after a switch`, same(c) && c.card.v === val, brief(c));
  t = await status(); check(`${tag} tefillah: the failure line after a switch`, right(t.replace(/Failed to fetch|API|Sefaria/g, ''), other), t);
  await to(lang); c = await pick(); check(`${tag} tefillah: the card's picker switched back`, same(c) && c.card.v === val, brief(c));
  check(`${tag}: 0 page errors`, errs.length === 0, errs);
  await ctx.close();
}));
await browser.close(); server.close();
console.log(`\n${n - fail} / ${n}`); process.exit(fail ? 1 : 0);
