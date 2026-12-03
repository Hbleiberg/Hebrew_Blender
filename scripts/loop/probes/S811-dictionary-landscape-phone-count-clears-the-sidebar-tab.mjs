#!/usr/bin/env node
// S811 — on a phone held sideways the dictionary's "show sidebar" tab (fixed at 50vh, 24px wide, at the start edge)
// lands on the toolbar's first row, whose start padding is 20px: with the sidebar hidden, the word count's first
// glyph sat 4px under the tab. Now the row starts 30px in there (pointer:coarse, max-height:500px, sidebar hidden).
//
//   node scripts/loop/probes/S811-dictionary-landscape-phone-count-clears-the-sidebar-tab.mjs   exit 1 when a cell fails
//   ROOT=<a git archive of the tree> runs it on another copy (the control: the tree before S811 fails its phone cells).
//
// iPhone 13 landscape and Pixel 7 landscape × EN / HE: the sidebar hidden by a tap on its tab, then no text rect of
// the page may meet the show tab's box. Desktop 1280 × EN / HE: the toolbar's start padding stays 20px either way.
import pkg from '/opt/node22/lib/node_modules/playwright/index.js';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const { chromium, devices } = pkg;
const ROOT = process.env.ROOT || path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..', '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.css': 'text/css' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}`;
const CELLS = [];
for (const lang of ['en', 'he']) { CELLS.push([lang, 'iPhone 13 landscape'], [lang, 'Pixel 7 landscape'], [lang, 'desktop']); }
const browser = await chromium.launch(); let failed = 0;
for (const [lang, dev] of CELLS) {
  const notes = []; const need = (ok, what) => { if (!ok) notes.push(what); };
  const phone = dev !== 'desktop';
  const ctx = await browser.newContext({ ...(phone ? devices[dev] : { viewport: { width: 1280, height: 800 } }), serviceWorkers: 'block' });
  await ctx.addInitScript(l => { try { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); localStorage.setItem('hebrewBlender_lang', l); localStorage.setItem('hebrewDictionary_tourSeen', '1'); } catch (e) {} }, lang);
  const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.route('**/*', r => { const u = r.request().url(); return (u.startsWith(BASE) || u.startsWith('data:') || u.startsWith('blob:')) ? r.continue() : r.abort(); });
  try {
    await page.goto(`${BASE}/hebrew_dictionary.html`, { waitUntil: 'load' });
    await page.waitForFunction(() => document.querySelectorAll('.word-card').length > 10 && document.querySelector('.result-count')?.textContent.trim(), null, { timeout: 30000 });
    await page.waitForTimeout(300);
    const pad = () => page.$eval('.toolbar', t => getComputedStyle(t).paddingInlineStart);
    const hide = page.locator('#sidebarToggleBtn');
    need(await hide.isVisible(), 'the sidebar starts hidden (no hide tab to press)');
    if (await hide.isVisible()) { if (phone) await hide.tap(); else await hide.click(); await page.waitForTimeout(300); }
    need(await page.locator('#sidebarShowBtn').isVisible(), 'the show tab is not on screen after hiding the sidebar');
    if (phone) {
      const under = await page.evaluate(() => { const b = document.getElementById('sidebarShowBtn').getBoundingClientRect(); const hits = [];
        const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
        while ((n = w.nextNode())) { if (!n.textContent.trim() || n.parentElement.closest('#sidebarShowBtn')) continue; const rg = document.createRange(); rg.selectNodeContents(n);
          for (const r of rg.getClientRects()) if (Math.min(r.right, b.right) > Math.max(r.left, b.left) && Math.min(r.bottom, b.bottom) > Math.max(r.top, b.top)) hits.push(`"${n.textContent.trim().slice(0, 20)}"`); }
        return hits; });
      need(!under.length, `text under the show tab: ${under.join(', ')}`);
    } else need(await pad() === '20px', `the desktop toolbar's start padding moved to ${await pad()}`);
  } catch (e) { notes.push('threw: ' + e.message.split('\n')[0]); }
  need(!errors.length, `page errors: ${errors.join(' | ')}`);
  console.log(`${notes.length ? 'FAIL' : 'ok  '} ${lang} ${dev}${notes.length ? '\n  - ' + notes.join('\n  - ') : ''}`);
  if (notes.length) failed++;
  await ctx.close();
}
await browser.close(); server.close();
console.log(failed ? `${failed} / ${CELLS.length} cells failed` : `all ${CELLS.length} cells pass`);
process.exit(failed ? 1 : 0);
