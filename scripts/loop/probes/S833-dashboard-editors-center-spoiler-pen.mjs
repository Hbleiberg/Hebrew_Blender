#!/usr/bin/env node
// S833 (maintainer's report) — the dashboard's message editors: Center, the spoiler, the colour box, and the sizes a
// browser writes by itself. Five editors share one toolbar (a Bulk preset edit card, the drawer's message editor, the
// board in place, the Intermission section's editor, the Intermission sheet in place); every cell that can differ
// between them runs on all five.
//   flow    — the report replayed with real keys in a bulk card: two lines typed, three words made spoilers, both lines
//             XXL, the lines joined and split again, everything selected, Center, Save, the preset on the board. Both
//             lines are centred in the card and on the board, the three spoilers are hidden, the text is one size.
//             (Line 1 stayed left: its text was inside a <font>, which ignores text-align. Two spoilers showed their
//             words: the join had written the editor rule's colour into them, and it outranked the board's.)
//   align   — a loose first line inside a <font>, a second line in a <div>: Center moves both; a caret in line 2 +
//             Right moves that line alone; Left on both moves both. Read from each line's block and from where its
//             words stand.
//   hidden  — on the board, a spoiler stays hidden whatever is in it (a colour written on it, a <font color>, a link,
//             a highlighted word, a shadow); a click shows its own colours, another hides it; the editor shows letters.
//   forced  — in forced colours a hidden spoiler keeps its own (transparent) colour on a plate of the system's text
//             colour. (The system repainted the transparent text: every hidden word showed.)
//   pen     — the colour box shows its editor's text colour until a colour is picked, and a click then changes
//             nothing; after a pick, a click alone paints another word (a browser's colour control fires no `change`
//             when its popup closes on the colour it opened with, so the same colour could not be used twice, nor the
//             box's own black first). The popup itself cannot be opened headless; the events are sent as it sends them.
//   tidy    — joining two lines (Backspace at a line's start) leaves no font size and no colour in a style attribute
//             (the editor's 15px was written on every word moved, and drawn at that size on the board); on the
//             Intermission editor a sized word that moved is a <font size> step again, and the caret stays in place.
//
//   node scripts/loop/probes/S833-dashboard-editors-center-spoiler-pen.mjs   exit 1 on a failing cell or a page error
//   ROOT=<a git archive of the tree> runs another copy.
import pkg from '/opt/node22/lib/node_modules/playwright/index.js';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const { chromium } = pkg;
const ROOT = process.env.ROOT || path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..', '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.css': 'text/css' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch();
let fail = 0, n = 0;
const allErrs = [];
const check = (name, ok, detail) => { n++; if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${ok ? '' : ' — ' + JSON.stringify(detail).slice(0, 600)}`); };

// The five editors: the editable, its toolbar, how a teacher gets there.
const EDITORS = {
  'bulk card': { ed: '#bpeEd_0', tb: '.bpe-card .bpe-toolbar', open: (p) => p.evaluate(() => openBulkPresetEdit()) },
  'drawer': { ed: '#dashEditor', tb: '#drawerToolbar', open: (p) => p.evaluate(() => openSettingsAtPanel(document.getElementById('dashEditor').closest('.tt-set').dataset.set)) },
  'board in place': { ed: '#dashTextDisplay', tb: '#inplaceToolbarCmds', open: (p) => p.evaluate(() => { document.getElementById('dashTextDisplay').scrollIntoView({ block: 'center' }); enterInPlaceEdit(); }) },
  'Intermission editor': { ed: '#intermissionEditor', tb: '#intermissionToolbar', open: (p) => p.evaluate(() => openSettingsAtPanel(document.getElementById('intermissionEditor').closest('.tt-set').dataset.set)) },
  'Intermission sheet': { ed: '#intermissionText', tb: '#inplaceToolbarCmds', open: (p) => p.evaluate(() => { setIntermission(true); enterIntermissionEdit(); }) },
};
const BTN = { right: 6, center: 7, left: 8, spoiler: 10 };
const SEED = 'Alpha one<div>Beta two</div>';

async function open({ forced = false, settings = null, presets = null } = {}) {
  const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 1280, height: 900 }, forcedColors: forced ? 'active' : 'none' });
  await ctx.addInitScript(([st, pr]) => {
    try {
      if (localStorage.getItem('hebrewDashboard_tourSeen')) return;
      localStorage.setItem('hebrewBlender_lang', 'en'); localStorage.setItem('hebrewBlender_darkMode', '0');
      localStorage.setItem('hebrewDashboard_setupSeen', '1'); localStorage.setItem('hebrewDashboard_tourSeen', '1');
      localStorage.setItem('hebrewDashboard_settings', JSON.stringify(st));
      localStorage.setItem('hebrewDashboard_presets', JSON.stringify(pr));
    } catch (e) {}
  }, [settings || { dashTextHTML: SEED, enableDashText: true }, presets || { 'Kitah Alef': { dashTextHTML: SEED, enableDashText: true } }]);
  await ctx.route('**/*', (r) => (r.request().url().startsWith(BASE) || /^(data|blob):/.test(r.request().url())) ? r.continue() : r.abort());
  const p = await ctx.newPage();
  p.on('pageerror', (e) => allErrs.push(String(e)));
  p.on('dialog', (d) => d.accept());                       // the bulk Save asks before it writes
  await p.goto(`${BASE}/classroom_dashboard.html`, { waitUntil: 'load' }); await p.waitForTimeout(900);
  await p.evaluate(() => document.querySelectorAll('.overlay.open').forEach((o) => o.classList.remove('open')));
  await p.evaluate(() => {
    window.T = {
      set(sel, html) { const ed = document.querySelector(sel); ed.innerHTML = html; ed.dispatchEvent(new Event('input', { bubbles: true })); },
      find(ed, text) { const w = document.createTreeWalker(ed, NodeFilter.SHOW_TEXT); let x; while ((x = w.nextNode())) { const i = x.textContent.indexOf(text); if (i >= 0) return [x, i]; } throw new Error('text not found: ' + text); },
      // select `text`, or with no `whole` put the caret before it
      select(sel, text, whole) { const ed = document.querySelector(sel); ed.focus(); const [x, i] = T.find(ed, text); const r = document.createRange(); r.setStart(x, i); r.setEnd(x, whole ? i + text.length : i); const s = getSelection(); s.removeAllRanges(); s.addRange(r); },
      // where the line holding `text` stands: its block's text-align, and its words against the block's content box
      line(sel, text) {
        const ed = document.querySelector(sel); const [x] = T.find(ed, text);
        let b = x.parentElement; while (b !== ed && !/^(DIV|P|LI|BLOCKQUOTE|H[1-6])$/.test(b.nodeName)) b = b.parentElement;
        const cs = getComputedStyle(b), br = b.getBoundingClientRect(), r = document.createRange(); r.selectNodeContents(x); const rc = r.getBoundingClientRect();
        const cl = br.left + parseFloat(cs.borderLeftWidth) + parseFloat(cs.paddingLeft), cr = br.left + parseFloat(cs.borderLeftWidth) + b.clientWidth - parseFloat(cs.paddingRight);
        // every text rect of the line (same row as `text`), so a line of several runs is measured whole
        let l = rc.left, rr = rc.right; const w = document.createTreeWalker(b, NodeFilter.SHOW_TEXT); let y;
        while ((y = w.nextNode())) { const q = document.createRange(); q.selectNodeContents(y); for (const c of q.getClientRects()) if (c.width > 0.5 && Math.min(c.bottom, rc.bottom) - Math.max(c.top, rc.top) > 0.5 * Math.min(c.height, rc.height)) { l = Math.min(l, c.left); rr = Math.max(rr, c.right); } }
        const gl = l - cl, gr = cr - rr;
        const at = Math.abs(gl - gr) <= 4 ? (gl <= 4 ? 'full' : 'center') : gl <= 4 ? 'left' : gr <= 4 ? 'right' : 'odd';
        return { inBlock: b !== ed, ta: cs.textAlign, at };
      },
      alpha(c) { const m = /^rgba?\(([^)]+)\)$/.exec(c); if (!m) return c === 'transparent' ? 0 : 1; const v = m[1].split(',').map(parseFloat); return v.length > 3 ? v[3] : 1; },
      // every spoiler under `sel`: is anything of its text painted?
      spoilers(sel) {
        return Array.from(document.querySelectorAll(sel + ' .spoiler')).map((sp) => {
          const shown = [];
          [sp, ...sp.querySelectorAll('*')].forEach((el) => {
            const cs = getComputedStyle(el);
            if (T.alpha(cs.color) > 0) shown.push(el.nodeName + ' color ' + cs.color);
            if (T.alpha(cs.webkitTextFillColor) > 0) shown.push(el.nodeName + ' fill ' + cs.webkitTextFillColor);
            if (cs.textShadow !== 'none') shown.push(el.nodeName + ' shadow');
            if (el !== sp && T.alpha(cs.backgroundColor) > 0) shown.push(el.nodeName + ' background ' + cs.backgroundColor);
          });
          return { text: sp.textContent, shown };
        });
      },
      styles(sel) { return Array.from(document.querySelectorAll(sel + ' [style]')).map((el) => el.nodeName + '[' + el.getAttribute('style') + ']'); },
    };
  });
  return { ctx, p };
}
// The line is where it should be: its block carries the alignment, and its words stand there (a line as wide as its
// box shows nothing by position — the Intermission sheet's box shrinks to its longest line).
const isAt = (L, want) => L.inBlock && L.ta === want && (L.at === want || L.at === 'full');
const press = async (p, tbSel, i) => { await p.waitForTimeout(110); await p.locator(tbSel).first().locator('button.ed-btn').nth(i).click(); await p.waitForTimeout(110); };

// ── flow: the report, with real keys ─────────────────────────────────────────────────────────────────────────────────
{
  const { ctx, p } = await open({ settings: { dashTextHTML: '', enableDashText: true }, presets: { 'Kitah Alef': { dashTextHTML: '', enableDashText: true } } });
  await p.evaluate(() => openBulkPresetEdit()); await p.waitForTimeout(500);
  const E = '#bpeEd_0', TB = '.bpe-card .bpe-toolbar', ed = p.locator(E);
  await ed.click();
  await p.keyboard.type('Letter of the week: '); await p.keyboard.insertText('ל'); await p.keyboard.press('Enter');
  await p.keyboard.type('Middah of the week: '); await p.keyboard.insertText('תִּפְאֶרֶת'); await p.keyboard.type(' - Beauty');
  for (const w of ['ל', 'תִּפְאֶרֶת', 'Beauty']) { await p.evaluate(([s, w]) => T.select(s, w, true), [E, w]); await press(p, TB, BTN.spoiler); }
  await ed.click(); await p.keyboard.press('Control+a'); await p.waitForTimeout(120);
  await p.locator(TB).first().locator('select.ed-select:not(.ed-font-select)').selectOption('7'); await p.waitForTimeout(120);
  await p.evaluate((s) => T.select(s, 'Middah'), E); await p.waitForTimeout(110);
  await p.keyboard.press('Backspace'); await p.waitForTimeout(110); await p.keyboard.press('Enter'); await p.waitForTimeout(120);
  await ed.click(); await p.keyboard.press('Control+a'); await press(p, TB, BTN.center);
  const card = await p.evaluate((s) => [T.line(s, 'Letter'), T.line(s, 'Middah')], E);
  check('flow: Center moves both lines in the bulk card', card.every((L) => isAt(L, 'center')), card);
  await p.locator('#bpeSaveBtn').click(); await p.waitForTimeout(700);
  await p.evaluate(() => { document.querySelectorAll('.overlay.open').forEach((o) => o.classList.remove('open')); applySettings(presets['Kitah Alef']); });
  await p.waitForTimeout(400); await p.mouse.move(2, 2);
  const B = '#dashTextDisplay';
  const board = await p.evaluate((s) => ({ lines: [T.line(s, 'Letter'), T.line(s, 'Middah')], spoilers: T.spoilers(s), styles: T.styles(s),
    sizes: (() => { const w = document.createTreeWalker(document.querySelector(s), NodeFilter.SHOW_TEXT); let x; const out = new Set(); while ((x = w.nextNode())) if (x.textContent.trim()) out.add(getComputedStyle(x.parentElement).fontSize); return [...out]; })() }), B);
  check('flow: both lines are centred on the board', board.lines.every((L) => isAt(L, 'center')), board.lines);
  check('flow: the three spoilers are hidden on the board', board.spoilers.length === 3 && board.spoilers.every((s) => !s.shown.length), board.spoilers);
  check('flow: the board text is one size', board.sizes.length === 1, { sizes: board.sizes, styles: board.styles });
  await ctx.close();
}

// ── align, pen: every editor ─────────────────────────────────────────────────────────────────────────────────────────
for (const [name, S] of Object.entries(EDITORS)) {
  const { ctx, p } = await open();
  await S.open(p); await p.waitForTimeout(500);
  await p.evaluate(([s]) => T.set(s, '<font size="5">First line</font><div>Second line</div>'), [S.ed]);
  // everything selected the way a teacher selects it, with the keys: the range then starts inside the first line's
  // <font> (a range made by script starts at the editor, which the old code happened to handle)
  const selectAll = async () => { await p.evaluate((s) => T.select(s, 'First'), S.ed); await p.keyboard.press('Control+a'); };
  await selectAll(); await press(p, S.tb, BTN.center);
  const c = await p.evaluate((s) => [T.line(s, 'First'), T.line(s, 'Second')], S.ed);
  check(`${name} align: Center moves a loose first line and the line under it`, c.every((L) => isAt(L, 'center')), c);
  await p.evaluate((s) => T.select(s, 'Second'), S.ed); await press(p, S.tb, BTN.right);
  const r = await p.evaluate((s) => [T.line(s, 'First'), T.line(s, 'Second')], S.ed);
  check(`${name} align: a caret in line 2 + Right moves that line alone`, isAt(r[0], 'center') && isAt(r[1], 'right'), r);
  await selectAll(); await press(p, S.tb, BTN.left);
  const l = await p.evaluate((s) => [T.line(s, 'First'), T.line(s, 'Second')], S.ed);
  check(`${name} align: Left on both moves both`, l.every((L) => isAt(L, 'left')), l);

  // pen
  await p.evaluate(([s, html]) => { T.set(s, html); document.querySelector(s).blur(); }, [S.ed, 'Alpha one<div>Beta two</div>']);
  const box = p.locator(S.tb).first().locator('input.ed-color');
  const colorOf = (w) => p.evaluate(([s, w]) => getComputedStyle(T.find(document.querySelector(s), w)[0].parentElement).color, [S.ed, w]);
  const hex = (rgb) => { const m = /(\d+),\s*(\d+),\s*(\d+)/.exec(rgb); return '#' + [m[1], m[2], m[3]].map((v) => (+v).toString(16).padStart(2, '0')).join(''); };
  const send = (...kinds) => box.evaluate((el, kinds) => kinds.forEach((k) => el.dispatchEvent(k === 'click' ? new MouseEvent('click', { bubbles: true }) : new Event(k, { bubbles: true }))), kinds);
  await p.evaluate(([s, w]) => T.select(s, w, true), [S.ed, 'Alpha']); await p.waitForTimeout(120);
  const own = await p.evaluate((s) => getComputedStyle(document.querySelector(s)).color, S.ed), before = await p.evaluate((s) => document.querySelector(s).innerHTML, S.ed);
  const shows = await box.inputValue();
  await send('click'); await p.waitForTimeout(80);
  const after = await p.evaluate((s) => document.querySelector(s).innerHTML, S.ed);
  check(`${name} pen: the box shows the editor's text colour until a colour is picked`, shows === hex(own), { shows, own });
  check(`${name} pen: a click before any pick leaves the message as it was`, after === before && (await colorOf('Alpha')) === own, { before, after });
  await p.evaluate(([s, w]) => T.select(s, w, true), [S.ed, 'Alpha']); await p.waitForTimeout(120);
  await box.evaluate((el) => { el.value = '#c0392b'; }); await send('input', 'change'); await p.waitForTimeout(80);
  check(`${name} pen: a picked colour paints the selection`, (await colorOf('Alpha')) === 'rgb(192, 57, 43)', await colorOf('Alpha'));
  await p.evaluate(([s, w]) => T.select(s, w, true), [S.ed, 'Beta']); await p.waitForTimeout(120);
  await send('click'); await p.waitForTimeout(80);              // the popup opened and closed on the same colour: no `change`
  check(`${name} pen: the same colour paints another word at the click`, (await colorOf('Beta')) === 'rgb(192, 57, 43)', await colorOf('Beta'));
  check(`${name} pen: a word nobody selected keeps the editor's colour`, (await colorOf('two')) === own && (await colorOf('one')) === own, [await colorOf('one'), await colorOf('two')]);
  await ctx.close();
}

// ── hidden: the board ────────────────────────────────────────────────────────────────────────────────────────────────
const HIDDEN = 'Plain <span class="spoiler">one</span> written <span class="spoiler" style="color: rgb(26, 39, 68);">two</span> font <span class="spoiler"><font color="#c0392b">three</font></span>'
  + '<div>link <span class="spoiler"><a href="https://example.org/">four</a> <span style="background-color: rgb(255, 255, 0); color: rgb(0, 0, 0);">five</span></span> shadow <span class="spoiler"><span class="fx-shadow">six</span></span></div>';
{
  const { ctx, p } = await open({ settings: { dashTextHTML: HIDDEN, enableDashText: true } });
  const B = '#dashTextDisplay'; await p.mouse.move(2, 2); await p.waitForTimeout(300);
  const sp = await p.evaluate((s) => T.spoilers(s), B);
  check('hidden: five spoilers on the board, nothing of any painted', sp.length === 5 && sp.every((s) => !s.shown.length), sp);
  const two = p.locator(`${B} .spoiler`).nth(1);
  await two.click(); await p.waitForTimeout(450);
  const open1 = await p.evaluate((s) => { const el = document.querySelectorAll(s + ' .spoiler')[1]; return { revealed: el.classList.contains('revealed'), color: getComputedStyle(el).color, pressed: el.getAttribute('aria-pressed') }; }, B);
  check('hidden: a click shows the word in its own colour', open1.revealed && open1.color === 'rgb(26, 39, 68)' && open1.pressed === 'true', open1);
  await two.click(); await p.waitForTimeout(450); await p.mouse.move(2, 2); await p.waitForTimeout(300);
  const again = await p.evaluate((s) => T.spoilers(s)[1], B);
  check('hidden: another click hides it again', !again.shown.length, again);
  await p.evaluate(() => { document.getElementById('dashTextDisplay').scrollIntoView({ block: 'center' }); enterInPlaceEdit(); }); await p.waitForTimeout(450);
  const editing = await p.evaluate((s) => T.spoilers(s).map((x) => x.shown.some((t) => / color /.test(t))), B);
  check('hidden: the editor shows every spoiler its letters', editing.length === 5 && editing.every(Boolean), editing);
  await ctx.close();
}
// ── forced: the system must not repaint a hidden word ────────────────────────────────────────────────────────────────
{
  const { ctx, p } = await open({ forced: true, settings: { dashTextHTML: HIDDEN, enableDashText: true } });
  await p.mouse.move(2, 2); await p.waitForTimeout(300);
  const f = await p.evaluate(() => {
    const probe = document.createElement('span'); probe.style.cssText = 'forced-color-adjust:none;color:CanvasText'; document.body.appendChild(probe);
    const sys = getComputedStyle(probe).color; probe.remove();
    return { sys, sp: Array.from(document.querySelectorAll('#dashTextDisplay .spoiler')).map((el) => { const cs = getComputedStyle(el); return { adjust: cs.forcedColorAdjust, color: cs.color, plate: cs.backgroundColor }; }) };
  });
  check('forced: a hidden spoiler keeps its own colours on a plate of the system text colour',
    f.sp.length === 5 && f.sp.every((s) => s.adjust === 'none' && /, 0\)$/.test(s.color) && s.plate === f.sys), f);
  await ctx.close();
}

// ── tidy: what a line join writes ────────────────────────────────────────────────────────────────────────────────────
{
  const { ctx, p } = await open();
  const S = EDITORS['drawer']; await S.open(p); await p.waitForTimeout(500);
  // what the browser writes by itself is the editor's own size (in px) and a matched rule's colour; a size the
  // teacher chose may come back in another spelling (font-size: xxx-large for <font size="7">) and must stay
  const own = (t) => /font-size:\s*[\d.]+px|(^|[^-])color:/.test(t);
  await p.evaluate(([s]) => T.set(s, 'Alpha<div>Beta <span class="spoiler">gamma</span> delta</div>'), [S.ed]);
  await p.evaluate((s) => T.select(s, 'Beta'), S.ed); await p.waitForTimeout(120);
  await p.keyboard.press('Backspace'); await p.waitForTimeout(200);
  const d = await p.evaluate((s) => ({ text: document.querySelector(s).textContent, styles: T.styles(s) }), S.ed);
  check('tidy: a joined line in the drawer editor carries no font size and no colour of the editor', d.text === 'AlphaBeta gamma delta' && !d.styles.some(own), d);
  const onBoard = await p.evaluate(() => { const B = document.getElementById('dashTextDisplay'); const size = (w) => getComputedStyle(T.find(B, w)[0].parentElement).fontSize;
    return { sizes: [size('Alpha'), size('Beta'), size('delta')], styles: T.styles('#dashTextDisplay'), spoilers: T.spoilers('#dashTextDisplay') }; });
  check('tidy: the board draws the joined line at its own size, its spoiler hidden', new Set(onBoard.sizes).size === 1 && !onBoard.styles.some(own) && onBoard.spoilers.length === 1 && !onBoard.spoilers[0].shown.length, onBoard);
  // a size the teacher chose survives the join
  await p.evaluate(([s]) => T.set(s, 'Alpha<div><font size="7">Beta</font></div>'), [S.ed]);
  await p.evaluate((s) => T.select(s, 'Beta'), S.ed); await p.waitForTimeout(120);
  await p.keyboard.press('Backspace'); await p.waitForTimeout(200);
  const k = await p.evaluate((s) => { const ed = document.querySelector(s); const probe = document.createElement('font'); probe.setAttribute('size', '7'); probe.textContent = 'x'; ed.appendChild(probe);
    const want = getComputedStyle(probe).fontSize; probe.remove();
    return { text: ed.textContent, want, beta: getComputedStyle(T.find(ed, 'Beta')[0].parentElement).fontSize, alpha: getComputedStyle(T.find(ed, 'Alpha')[0].parentElement).fontSize, html: ed.innerHTML }; }, S.ed);
  check('tidy: a size the teacher chose survives the join', k.text === 'AlphaBeta' && k.beta === k.want && k.alpha !== k.want, k);
  await ctx.close();
}
{
  const { ctx, p } = await open();
  const S = EDITORS['Intermission editor']; await S.open(p); await p.waitForTimeout(500);
  await p.evaluate(([s]) => T.set(s, 'Start<div><font size="7">Big</font></div>'), [S.ed]);
  await p.evaluate((s) => T.select(s, 'Big'), S.ed); await p.waitForTimeout(120);
  await p.keyboard.press('Backspace'); await p.waitForTimeout(200); await p.keyboard.type('X'); await p.waitForTimeout(200);
  const m = await p.evaluate((s) => { const ed = document.querySelector(s); const big = T.find(ed, 'Big')[0].parentElement; return { text: ed.textContent, styles: T.styles(s), step: big.closest('font[size]') && big.closest('font[size]').getAttribute('size') }; }, S.ed);
  check('tidy: on the Intermission editor a sized word that moved is a size step again, the caret where it was', m.text === 'StartXBig' && m.step === '7' && !m.styles.some((t) => /font-size/.test(t)), m);
  await ctx.close();
}

check('no page error', allErrs.length === 0, allErrs.slice(0, 3));
console.log(`\n${n - fail}/${n} passed${fail ? ` — ${fail} FAILED` : ''}`);
await browser.close(); server.close();
process.exit(fail ? 1 : 0);
