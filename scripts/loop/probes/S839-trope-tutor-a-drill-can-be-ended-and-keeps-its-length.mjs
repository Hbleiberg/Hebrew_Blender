#!/usr/bin/env node
// S839 — a Trope Tutor drill has a way out, and keeps its length without sound.
//   end     "End drill" beside the streak: after two answers it shows the score out of two, the missed marks and the focus on
//           the heading; before any answer it goes back to the start screen with the choices kept; a new drill then runs whole.
//   length  with every recording blocked, a second and a third drill on a small family still ask the 5 questions chosen.
//
//   node scripts/loop/probes/S839-trope-tutor-a-drill-can-be-ended-and-keeps-its-length.mjs   exit 1 on a failing cell or a page error
//   ROOT=<a git archive of the tree> runs another copy (the tree before fails both arms).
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
await Promise.all([['en', '0', 1280], ['he', '1', 800], ['en', '1', 390], ['he', '0', 1280]].map(async ([lang, dark, w]) => {
  const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: w, height: 768 } }), errs = [], tag = `${lang} ${dark === '1' ? 'dark' : 'light'} ${w}`;
  await ctx.addInitScript(([l, d]) => { try { localStorage.setItem('hebrewBlender_lang', l); localStorage.setItem('hebrewBlender_darkMode', d); } catch (e) {} }, [lang, dark]);
  await ctx.route('**/*', (r) => { const u = r.request().url(); return u.startsWith(BASE) || /^(data|blob):/.test(u) ? r.continue() : r.abort(); });
  const p = await ctx.newPage(); p.setDefaultTimeout(8000); p.on('pageerror', (e) => errs.push(String(e)));
  await p.goto(`${BASE}/trope_tutor.html`, { waitUntil: 'load' });
  await p.click('#tabDrill'); await p.waitForFunction(() => !drillStartBtn.hasAttribute('aria-disabled'));
  const st = () => p.evaluate(() => ({ start: !drillStart.hidden, q: !drillQ.hidden, res: !drillResults.hidden, sub: resSub.textContent, focus: document.activeElement.id, total: drill.qs.length, len: drillLenSel.value, mel: drillMelodySel.value }));
  const key = () => p.evaluate(() => drill.qs[drill.i].key);
  // a real press of the answer (or of a wrong one); a Melody question's first press plays, its second answers
  const reply = async (right) => {
    const sel = `#qChoices .tu-choice${right ? '' : ':not('}[data-key="${await key()}"]${right ? '' : ')'}`;
    await p.locator(sel).first().click();
    if (!(await p.locator('#qNextBtn').count())) await p.locator('#qChoices .armed').click();
  };
  // Esther's drill plays the chart's own tunes: no recording is needed
  await p.selectOption('#drillMelodySel', 'esther'); await p.waitForTimeout(400); await p.selectOption('#drillLenSel', '20');
  await p.click('#drillStartBtn'); await reply(true); await p.click('#qNextBtn'); await reply(false);
  const end = await p.locator('#qEndBtn').count();
  if (!end) check(`${tag}: a running drill has an End drill button`, false, 'none');
  else {
    const box = await p.evaluate(() => { const b = qEndBtn.getBoundingClientRect(), s = qStreak.getBoundingClientRect(); return { h: b.height, inside: b.left >= 0 && b.right <= innerWidth, apart: b.left >= s.right - 0.5 || s.left >= b.right - 0.5, side: document.documentElement.scrollWidth - innerWidth, t: qEndBtn.textContent }; });
    check(`${tag}: the button is in view, 24px or more, clear of the streak`, box.h >= 24 && box.inside && box.apart && box.side <= 0 && (lang === 'he') === /[א-ת]/.test(box.t), box);
    await p.click('#qEndBtn'); let s = await st();
    check(`${tag}: ended after two answers, the score is out of two`, s.res && !s.q && /1 \/ 2/.test(s.sub) && s.focus === 'resHeading', s);
    check(`${tag}: the missed mark is listed`, await p.locator('#resReviewList .tu-review-row').count() === 1, 0);
    await p.click('#tabLearn'); await p.click('#tabDrill'); await p.click('#drillStartBtn'); await p.click('#qEndBtn'); s = await st();
    check(`${tag}: ended before an answer, the start screen returns with its choices`, s.start && !s.q && !s.res && s.len === '20' && s.mel === 'esther' && s.focus === 'drillStartBtn', s);
    await p.click('#drillStartBtn'); s = await st();
    check(`${tag}: the next drill is whole`, s.q && s.total === 20, s);
  }
  await p.reload(); await p.click('#tabDrill'); await p.waitForFunction(() => !drillStartBtn.hasAttribute('aria-disabled'));
  // every recording blocked: spend the family's clips, then ask how long the next drills are
  await p.selectOption('#drillMelodySel', 'torah'); await p.waitForTimeout(400);
  await p.selectOption('#drillScopeSel', 'revia'); await p.selectOption('#drillLenSel', '5');
  const lens = await p.evaluate(() => { for (const t of scopedDrillPool()) for (const x of examplesFor(t.key, 'torah')) _badFiles.add(clipFileKey(x)); const out = []; for (let i = 0; i < 12; i++) { startDrill(); out.push(drill.qs.length); drill.active = false; } return out; });
  check(`${tag}: with every recording blocked a 5-question drill asks 5`, lens.every((x) => x === 5), lens);
  check(`${tag}: 0 page errors`, errs.length === 0, errs);
  await ctx.close();
}));
await browser.close(); server.close();
console.log(`\n${n - fail} / ${n}`); process.exit(fail ? 1 : 0);
