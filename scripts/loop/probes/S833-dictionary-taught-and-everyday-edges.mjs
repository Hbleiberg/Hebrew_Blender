#!/usr/bin/env node
// S833 (review) — the dictionary's "Letters taught so far" and its everyday-spelling search, at their edges.
//   all     — every tile picked filters nothing out, in both tav modes (no letter of the corpus is beyond a pick).
//   tav     — the dagesh-tav switch turned off keeps Tav in the taught set (it dropped it: 13 words became 5).
//   shoresh — the "not spelled that way here" line is the Words list's: Shoresh mode does not show it.
//   short   — a two-letter skeleton (חייל → ח־ל) matches only words the query spells with ו / י added, alone or in a
//             phrase (it matched 185 words holding ח־ל); three letters keep the wider match (כיתה → כִּתָּה).
//   latin   — a query with a Latin word in it gets no everyday-spelling match (the Latin part was silently set aside).
//   paper   — in print the line sits under the print header, not above the sheet's own title.
//   spoken  — the line is said once through the page's live region when it applies (the count alone, "2 words",
//             does not say the words are other spellings), and not again while the same search stands.
//   first   — a search that finds only words holding the typed letters lists the typed word first, in the dictionary's
//             spelling (אישה → אִשָּׁה, which found only בַּחוּרָה through its definition; גינה → גִּנָּה, which found נְגִינָה), then
//             the phrases holding it, then everything found as typed, with a line that says how many were put first.
//   strict  — only the word whose pointing accounts for the added ו / י goes first (מיטה: מִטָּה, not מַטֶּה or מַטָּה), and a
//             search with no such word is left as it was (שירי is not שָׂרַי, פורי is not פְּרִי, הולך is not הָלַךְ).
//   same    — a search that finds the typed word itself, and is no other word's everyday spelling, is left alone (יום,
//             ספר, שלום, חתול: no line, nothing added).
//   also    — a search that finds the typed word itself, which is also the everyday spelling of words the dictionary spells
//             without a ו / י, lists them right after it (אדום: אֱדוֹם, then אָדֹם — it listed Edom alone; בוקר: בּוֹקֵר, then
//             בֹּקֶר; מילה: מִלָּה after מִילָה and מֵילָה), with a line that counts them. A word typed that stands only inside a
//             phrase gets its word before that phrase (פינה → פִּנָּה, כוח → כֹּחַ). Everything found as typed stays, in its order.
//   habit   — nothing joins the typed word on a spelling habit (חדירה is not חֲדֵרָה, פריחה not פְרֵחָה, אים not אִם, מין not
//             מִן, שמואל not שְׂמֹאל, אילו not אֵלּוּ), no vowel accounts for two added letters (עוות is not עֹת, האיים not
//             הַאִם), and no phrase is brought in (בוקר, חור, אדום, חול: only single words are set in).
//   also+   — the words set in passed every other filter, lead under another sort order right after the typed word, are
//             said once through the live region, read rightly in the Hebrew interface, and are hidden with the line in
//             the Emojis and Shoresh views.
//   order   — when nothing is found as typed, the word whose pointing accounts for the added letters leads (חודש → חֹדֶשׁ,
//             which stood fourth of the five words of ח־ד־ש; סוכה → סֻכָּה, which stood behind סִכָּה, a hairpin).
//   one     — a query whose skeleton is one letter finds its word (וידוי → וִדּוּי, ציווי → צִוּוּי: they found nothing).
//   kept    — a two-letter skeleton keeps what it listed: a ו / י set aside at the word's edge still counts there (וגם → גַּם,
//             וילד → יֶלֶד); only the one-letter skeleton asks for the added letters to stand inside the word.
//   initial — a word's first letter is never doubled: "ייד" is not יָד and "יים" is not יָם, so nothing is put first.
//   pass    — the words put first passed every other filter (גִּנָּה's length box unticked: it is not brought back).
//   sorted  — under another sort order the words put first still lead.
//   typing  — on the way to a longer word nothing is put first for letters that are no word's everyday spelling
//             (שול is not שֶׁל, כית is not כַּת).
//   fit     — the pointing rule itself, on real spellings: what everyday spelling adds (a י after hiriq or an open tsere, a ו
//             after holam, kubutz or a short kamatz, a doubled consonant, the dual ending) and what it never does (a
//             doubled first letter; a י before a last guttural's patah — "יודיע" is not יוֹדֵעַ — or in a segolate, מֵצַח; two
//             added letters for one vowel) — and its stricter reading, used beside a typed word that was found.
//   hebrew  — the line in the Hebrew interface, one word and several.
//   phone   — the "Every word must have:" menu is 16px under a coarse pointer, like the page's other fields (at 12px an
//             iPhone zooms the page when it is tapped), and still 12px with a mouse.
//   tile    — a chosen letter tile reads as chosen: a real click on a "Letters taught so far" tile changes its picture in
//             the dark theme (its navy fill was 1.04:1 from the tile beside it: 6 on the mean channel difference, now 27)
//             and in forced colours, light and dark (0: Canvas on Canvas either way; now the selection pair), and the
//             light theme is the control (unchanged, 152). Clips are decoded in the page's own canvas.
//
//   node scripts/loop/probes/S833-dictionary-taught-and-everyday-edges.mjs   exit 1 on a failing cell or a page error
//   ROOT=<a git archive of the tree> runs another copy.
import pkg from '/opt/node22/lib/node_modules/playwright/index.js';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const { chromium, devices } = pkg;
const ROOT = process.env.ROOT || path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..', '..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ttf': 'font/ttf', '.woff2': 'font/woff2' };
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
const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 1280, height: 900 } });
await ctx.addInitScript(() => { try { localStorage.setItem('hebrewBlender_lang', 'en'); } catch (e) {} });
const p = await ctx.newPage(); const errs = [];
p.on('pageerror', (e) => errs.push(String(e)));
await p.route('**/*', (r) => (r.request().url().startsWith(BASE) || /^(data|blob):/.test(r.request().url())) ? r.continue() : r.abort());
await p.goto(`${BASE}/hebrew_dictionary.html`, { waitUntil: 'load' });
await p.waitForFunction(() => typeof ALL_WORDS !== 'undefined' && ALL_WORDS.length > 10000 && _wordsReady, null, { timeout: 30000 });
await p.evaluate(() => document.querySelectorAll('.overlay.open').forEach((o) => o.classList.remove('open')));
const pickAll = () => p.evaluate(() => { document.querySelectorAll('#pgTaught .lpt').forEach((t) => { if (!t.classList.contains('selected')) t.click(); }); const r = filtered.length; clearTaughtLetters(); return r; });
const total = await p.evaluate(() => { onFilter(); return filtered.length; });
const all = await pickAll();
await p.evaluate(() => setDictDageshTav(true)); const allDt = await pickAll();
check('all: every tile picked keeps every word (plain tav, then dagesh tav)', total > 10000 && all === total && allDt === total, { total, all, allDt });
const tav = await p.evaluate(() => { const pick = (h) => [...document.querySelectorAll('#pgTaught .lpt')].find((t) => t.dataset.h === h).click();
  ['א', 'ב', 'תּ'].forEach(pick); const on = filtered.length; setDictDageshTav(false); const r = { on, off: filtered.length, set: [...taughtLetterFilter].join(' '), sel: document.querySelectorAll('#pgTaught .lpt.selected').length }; clearTaughtLetters(); return r; });
check('tav: the dagesh-tav switch off keeps Tav among the taught letters', tav.on > 0 && tav.off === tav.on && tav.set === 'א ב ת' && tav.sel === 3, tav);
const search = async (q) => { await p.fill('#searchInput', q); await p.evaluate(() => onFilter()); await p.waitForTimeout(150);
  return p.evaluate(() => ({ n: filtered.length, skel: _dictSkelQuery, top: filtered.slice(0, 3).map((w) => w.word), words: filtered.map((w) => w.bareWords || w.bare), shown: !document.getElementById('everydayNote').hidden && getComputedStyle(document.getElementById('everydayNote')).display !== 'none' })); };
const said = []; await p.exposeFunction('__said', (t) => said.push(t));
await p.evaluate(() => new MutationObserver(() => window.__said(document.getElementById('a11yStatus').textContent)).observe(document.getElementById('a11yStatus'), { childList: true, characterData: true, subtree: true }));
await search('ילד');
const kita = await search('כיתה');
await search('כיתה'); await p.waitForTimeout(150);
check('spoken: the line is said once when it applies, not for a word found as typed', said.length === 1 && said[0] === await p.evaluate(() => document.getElementById('everydayNote').textContent), said);
check('short: כיתה (three letters left) still finds כִּתָּה, with its line', kita.skel === 'כתה' && kita.top[0] === 'כִּתָּה' && kita.shown, { n: kita.n, skel: kita.skel, top: kita.top });
const drops = (from, to) => { let j = 0; for (const ch of from) { if (j < to.length && ch === to[j]) j++; else if (ch !== 'ו' && ch !== 'י') return false; } return j === to.length; };
const hayal = await search('חייל');
const loose = hayal.words.filter((w) => !w.split(' ').some((x) => { const y = x.replace(/[^א-ת]/g, ''); return y.length >= 2 && drops('חייל', y); }));
check('short: חייל (two letters left) lists only words it spells with ו / י added', hayal.skel === 'חל' && hayal.n > 0 && hayal.n < 40 && loose.length === 0 && hayal.top.includes('חַיָּל'), { n: hayal.n, top: hayal.top, loose: loose.slice(0, 5) });
const latin = await search('kita כיתה');
check('latin: a query holding a Latin word gets no everyday-spelling match', latin.n === 0 && !latin.skel && !latin.shown, { n: latin.n, skel: latin.skel });
await search('כיתה');
await p.evaluate(() => setDictMode('shoresh')); await p.waitForTimeout(300);
const inShoresh = await p.evaluate(() => getComputedStyle(document.getElementById('everydayNote')).display);
await p.evaluate(() => setDictMode('words')); await p.waitForTimeout(300);
const back = await p.evaluate(() => !document.getElementById('everydayNote').hidden && getComputedStyle(document.getElementById('everydayNote')).display !== 'none');
check('shoresh: the line is hidden in Shoresh mode and back in Words', inShoresh === 'none' && back, { inShoresh, back });
await p.evaluate(() => { fillPrintHead(); document.getElementById('printHead').hidden = false; });
await p.emulateMedia({ media: 'print' });
const paper = await p.evaluate(() => ({ note: document.getElementById('everydayNote').getBoundingClientRect().top, head: document.getElementById('printHead').getBoundingClientRect().bottom }));
await p.emulateMedia({ media: 'screen' });
check('paper: the line prints under the print header', paper.note >= paper.head - 0.5, paper);
await p.evaluate(() => { document.getElementById('printHead').hidden = true; });
{ // the typed word first
  const find = async (q) => { await p.fill('#searchInput', q); await p.evaluate(() => onFilter()); await p.waitForTimeout(120);
    return p.evaluate((q) => { const ev = document.getElementById('everydayNote'), first = typeof _dictEverydayFirst === 'undefined' ? 0 : _dictEverydayFirst, also = typeof _dictEverydayAlso === 'undefined' ? 0 : _dictEverydayAlso;
      return { q, first, also, skel: _dictSkelQuery, list: filtered.map((w) => w.word), phrase: filtered.map((w) => !!w.bareWords), bare: filtered.map((w) => w.bare), typed: _dictPreQuery.filter((w) => dictTextMatch(w, q)).map((w) => w.word), line: (ev.hidden || getComputedStyle(ev).display === 'none') ? '' : ev.textContent }; }, q); };
  const firstOk = (r, word) => { const at = r.list.indexOf(word); return r.first > 0 && at >= 0 && at <= 1 && at < r.first && !r.skel && r.typed.length > 0 && r.typed.every((w) => r.list.includes(w)) && r.list.slice(r.first).every((w) => r.typed.includes(w)) && /first/.test(r.line) && r.line.includes(r.q); };
  const brief = (r) => ({ q: r.q, first: r.first, also: r.also, top: r.list.slice(0, 5), typed: r.typed.slice(0, 3), line: r.line });
  for (const [label, pairs] of [['the six words of the report', [['אישה', 'אִשָּׁה'], ['אימא', 'אִמָּא'], ['מיטה', 'מִטָּה'], ['גינה', 'גִּנָּה'], ['ציפור', 'צִפּוֹר'], ['דיבר', 'דִּבֵּר']]],
    ['colours, a two-letter word, a doubled ו, an open tsere', [['כחול', 'כָּחֹל'], ['ירוק', 'יָרֹק'], ['חוק', 'חֹק'], ['תוף', 'תֹּף'], ['תקווה', 'תִּקְוָה'], ['לידה', 'לֵדָה'], ['יופי', 'יֹפִי']]]]) {
    const bad = []; for (const [q, word] of pairs) { const r = await find(q); if (!firstOk(r, word)) bad.push(brief(r)); }
    check(`first: the typed word leads, what was found as typed follows — ${label}`, bad.length === 0, bad);
  }
  const mita = await find('מיטה'), dibber = await find('דיבר'), tsipor = await find('ציפור');
  const loose = [];
  for (const [r, words] of [[mita, ['מַטֶּה', 'מַטָּה']], [dibber, ['דָּבָר', 'דֶּבֶר']], [tsipor, ['צָפַר']]]) for (const w of words) if (r.list.includes(w)) loose.push(r.q + ' lists ' + w);
  for (const q of ['שירי', 'פורי', 'הולך']) { const r = await find(q); if (r.first || r.line || r.list.length !== r.typed.length) loose.push(brief(r)); }
  check('strict: only the word whose pointing accounts for the added letters goes first', mita.first > 0 && loose.length === 0, loose);
  const same = [];
  for (const [q, top] of [['יום', 'יוֹם'], ['ספר', 'סֵפֶר'], ['שלום', 'שָׁלוֹם'], ['חתול', 'חָתוּל'], ['שיר', 'שִׁיר']]) { const r = await find(q); if (r.first || r.also || r.skel || r.line || !r.list.slice(0, 3).includes(top) || r.list.length !== r.typed.length) same.push(brief(r)); }
  check('same: a search that finds the typed word itself, and is no other word\'s everyday spelling, is left alone', same.length === 0, same);
  // the typed word itself found: the words it is the everyday spelling of come right after it
  const alsoOk = (r, exact, words) => { const at = words.map((w) => r.list.indexOf(w)), ex = r.list.map((w, i) => r.bare[i] === r.q ? i : -1).filter((i) => i >= 0);
    const setIn = r.list.filter((w) => !r.typed.includes(w));   // what the page added to what was found as typed
    return r.also === words.length && !r.first && !r.skel && ex.length === exact && ex.every((i) => i < exact) && at.every((i) => i >= exact && i < exact + words.length) &&
      setIn.length === words.length && setIn.every((w) => words.includes(w)) && r.typed.every((w) => r.list.includes(w)) && r.list.length === r.typed.length + words.length &&
      /^Also listed: /.test(r.line) && r.line.includes(r.q) && (words.length === 1 ? /a word that matches/.test(r.line) : r.line.includes(words.length + ' words that match')); };
  const also = [];
  for (const [q, exact, words] of [['אדום', 1, ['אָדֹם']], ['בוקר', 1, ['בֹּקֶר', 'בֻּקַּר']], ['מילה', 2, ['מִלָּה']], ['סגול', 1, ['סָגֹל']], ['שחור', 1, ['שָׁחֹר']], ['אפור', 1, ['אָפֹר']], ['עגול', 1, ['עָגֹל']], ['אורז', 1, ['אֹרֶז']],
    ['קור', 1, ['קֹר']], ['חום', 1, ['חֹם']], ['סידר', 1, ['סִדֵּר']], ['סיכה', 1, ['סִכָּה']], ['שיטה', 1, ['שִׁטָּה']], ['יוון', 1, ['יִוֵּן', 'יָוָן']], ['צוות', 1, ['צִוֵּת', 'צֶוֶת']], ['נוח', 4, ['נֹחַ']], ['אומן', 1, ['אֻמַּן', 'אֻמָּן', 'אׇמָּן']]]) {
    const r = await find(q); if (!alsoOk(r, exact, words)) also.push(brief(r)); }
  check('also: the typed word itself found — the words it is the everyday spelling of are listed right after it, with their line', also.length === 0, also);
  const inPhrase = [];
  for (const [q, word] of [['פינה', 'פִּנָּה'], ['כוח', 'כֹּחַ'], ['כיפור', 'כִּפּוּר'], ['תואר', 'תֹּאַר'], ['כתובת', 'כְּתֹבֶת']]) { const r = await find(q);
    const ph = r.list.findIndex((w, i) => r.phrase[i] && w.replace(/[\u0591-\u05C7]/g, '').split(/[^א-ת]+/).includes(q));
    if (r.also !== 1 || r.first || r.list[0] !== word || ph < 1 || r.bare.includes(q) || !/^Also listed: a word/.test(r.line) || r.list.length !== r.typed.length + 1) inPhrase.push(brief(r)); }
  check('also: a typed word that stands only inside a phrase gets its word before that phrase', inPhrase.length === 0, inPhrase);
  const habit = [];
  for (const [q, word] of [['חדירה', 'חֲדֵרָה'], ['פריחה', 'פְרֵחָה'], ['אים', 'אִם'], ['מין', 'מִן'], ['שמואל', 'שְׂמֹאל'], ['אילו', 'אֵלּוּ'], ['האיים', 'הַאִם']]) { const r = await find(q); if (r.also || r.first || r.line || r.list.includes(word) || r.list.length !== r.typed.length) habit.push(brief(r)); }
  { const r = await find('עוות'); if (r.also !== 1 || r.list.includes('עֹת') || !r.list.includes('עִוֵּת')) habit.push(brief(r)); }
  for (const q of ['בוקר', 'חור', 'אדום', 'חול', 'שחור', 'מידי']) { const r = await find(q); const setIn = r.list.map((w, i) => [w, r.phrase[i]]).filter(([w]) => !r.typed.includes(w)); if (!r.also || setIn.length !== r.also || setIn.some(([, ph]) => ph)) habit.push({ q, setIn }); }
  check('habit: nothing joins the typed word on a spelling habit, on one vowel twice, or as a phrase', habit.length === 0, habit);
  const alsoMore = await p.evaluate(() => { const inp = document.getElementById('searchInput'), sel = document.getElementById('sortSel'), out = { sorts: {} };
    const w = ALL_WORDS.find((x) => x.word === 'אָדֹם'), box = document.querySelector('.lcb[value="' + w.lenKey + '"]');
    inp.value = 'אדום'; onFilter(); out.on = filtered.includes(w); box.checked = false; onFilter(); out.off = filtered.includes(w); out.offAlso = typeof _dictEverydayAlso === 'undefined' ? -1 : _dictEverydayAlso; out.offLine = document.getElementById('everydayNote').hidden; box.checked = true; onFilter(); out.back = filtered.includes(w);
    for (const v of ['transl', 'len-desc', 'gem-desc', 'len-asc']) { sel.value = v; inp.value = 'אדום'; onFilter(); out.sorts[v] = filtered.slice(0, 2).map((x) => x.word).join(' '); } sel.value = 'alpha'; onFilter(); return out; });
  check('also+: a word set in passed the other filters, and follows the typed word under every sort order', alsoMore.on && !alsoMore.off && alsoMore.offAlso === 0 && alsoMore.offLine && alsoMore.back && Object.values(alsoMore.sorts).every((v) => v === 'אֱדוֹם אָדֹם'), alsoMore);
  { await find('ילד'); await p.waitForTimeout(150);   // another search first: a line that already stands is not said again
    const before = said.length; const r = await find('אדום'); await find('אדום'); await p.waitForTimeout(150);
    check('also+: the line of the words set in is said once', said.length === before + 1 && said[said.length - 1] === r.line && /^Also listed: a word/.test(r.line), { said: said.slice(before), line: r.line });
    await p.evaluate(() => setDictMode('emojis')); await p.waitForTimeout(250);
    const inEmoji = await p.evaluate(() => { const ev = document.getElementById('everydayNote'); return ev.hidden || getComputedStyle(ev).display === 'none'; });
    await p.evaluate(() => setDictMode('shoresh')); await p.waitForTimeout(250);
    const inShoresh2 = await p.evaluate(() => getComputedStyle(document.getElementById('everydayNote')).display === 'none');
    await p.evaluate(() => setDictMode('words')); await p.waitForTimeout(250);
    const back2 = await p.evaluate(() => { const ev = document.getElementById('everydayNote'); return !ev.hidden && getComputedStyle(ev).display !== 'none' && /^Also listed/.test(ev.textContent); });
    check('also+: the line is hidden in the Emojis and Shoresh views and back in Words', inEmoji && inShoresh2 && back2, { inEmoji, inShoresh2, back2 }); }
  const order = [];
  for (const [q, word] of [['חודש', 'חֹדֶשׁ'], ['סוכה', 'סֻכָּה'], ['חורף', 'חֹרֶף'], ['מצווה', 'מִצְוָה'], ['אונייה', 'אֳנִיָּה'], ['אוזן', 'אֹזֶן']]) { const r = await find(q); if (!r.skel || r.first || r.list[0] !== word || !r.line) order.push(brief(r)); }
  check('order: nothing found as typed — the word whose pointing accounts for the added letters leads', order.length === 0, order);
  const one = [];
  for (const [q, word] of [['וידוי', 'וִדּוּי'], ['ציווי', 'צִוּוּי']]) { const r = await find(q); if (!r.skel || r.list[0] !== word || r.list.length > 6 || !r.line) one.push(brief(r)); }
  check('one: a skeleton of one letter finds its word', one.length === 0, one);
  const kept = [];
  for (const [q, word] of [['וגם', 'גַּם'], ['וילד', 'יֶלֶד']]) { const r = await find(q); if (!r.skel || r.first || !r.list.includes(word) || !r.line) kept.push(brief(r)); }
  check('kept: a two-letter skeleton still lists the word under a ו / י at its edge', kept.length === 0, kept);
  const initial = [];
  for (const q of ['ייד', 'יים']) { const r = await find(q); if (r.first || r.line || r.list.length !== r.typed.length) initial.push(brief(r)); }
  check('initial: a doubled first letter puts nothing first', initial.length === 0, initial);
  const pass = await p.evaluate(() => { const w = ALL_WORDS.find((x) => x.word === 'גִּנָּה'), box = document.querySelector('.lcb[value="' + w.lenKey + '"]'), inp = document.getElementById('searchInput');
    inp.value = 'גינה'; onFilter(); const on = filtered.includes(w); box.checked = false; onFilter(); const off = filtered.includes(w), first = typeof _dictEverydayFirst === 'undefined' ? 0 : _dictEverydayFirst, n = filtered.length; box.checked = true; onFilter(); return { on, off, first, n, back: filtered.includes(w) }; });
  check('pass: a word put first passed the other filters', pass.on && !pass.off && pass.first === 0 && pass.back, pass);
  const sorted = await p.evaluate(() => { const sel = document.getElementById('sortSel'), inp = document.getElementById('searchInput'), out = {};
    for (const v of ['transl', 'len-desc', 'gem-desc']) { sel.value = v; inp.value = 'דיבר'; onFilter(); out[v] = filtered[0] && filtered[0].word; } sel.value = 'alpha'; onFilter(); return out; });
  check('sorted: under another sort order the word put first still leads', Object.values(sorted).every((w) => w === 'דִּבֵּר'), sorted);
  const typing = [];
  for (const q of ['שול', 'כית', 'סיפ', 'דיב']) { const r = await find(q); if (r.first || r.line) typing.push(brief(r)); }
  check('typing: letters that are no word\'s everyday spelling put nothing first', typing.length === 0, typing);
  const before = said.length; const isha = await find('אישה'); await find('אישה'); await p.waitForTimeout(150);
  check('spoken: the line of the words put first is said once', said.length === before + 1 && said[said.length - 1] === isha.line && /first 3 words/.test(isha.line), { said: said.slice(before), line: isha.line });
  const fit = await p.evaluate(() => { if (typeof dictPleneFit !== 'function') return { missing: true };
    const yes = [['אישה', 'אִשָּׁה'], ['מיטה', 'מִטָּה'], ['ציפור', 'צִפּוֹר'], ['דיבר', 'דִּבֵּר'], ['שולחן', 'שֻׁלְחָן'], ['סוכה', 'סֻכָּה'], ['בוקר', 'בֹּקֶר'], ['חודש', 'חֹדֶשׁ'], ['אדום', 'אָדֹם'], ['כוח', 'כֹּחַ'], ['חוכמה', 'חׇכְמָה'], ['צהריים', 'צׇהֳרַיִם'], ['אונייה', 'אֳנִיָּה'],
      ['שיער', 'שֵׂעָר'], ['לידה', 'לֵדָה'], ['תיאבון', 'תֵּאָבוֹן'], ['פירוש', 'פֵּרוּשׁ'], ['בירך', 'בֵּרֵךְ'], ['חייל', 'חַיָּל'], ['צייר', 'צִיֵּר'], ['תקווה', 'תִּקְוָה'], ['מצווה', 'מִצְוָה'], ['עיוור', 'עִוֵּר'], ['עוון', 'עָוֹן'], ['מוות', 'מָוֶת'], ['אוויר', 'אֲוִיר'],
      ['עכשיו', 'עַכְשָׁו'], ['סתיו', 'סְתָו'], ['שמיים', 'שָׁמַיִם'], ['אופניים', 'אוֹפַנַּיִם'], ['יישוב', 'יִשּׁוּב'], ['יופי', 'יֹפִי'], ['ארוחתבוקר', 'אֲרוּחַת בֹּקֶר'], ['מילה', 'מִילָה'],
      ['ייעוץ', 'יֵעוּץ'], ['ייתן', 'יִתֵּן'], ['טייח', 'טִיֵּחַ'], ['ויו', 'וָו'], ['שירות', 'שֵׁרוּת'], ['בריכה', 'בְּרֵכָה'], ['ניצח', 'נִצֵּחַ'], ['דיעה', 'דֵּעָה']];
    const no = [['מיטה', 'מַטֶּה'], ['מיטה', 'מַטָּה'], ['דיבר', 'דָּבָר'], ['ציפור', 'צָפַר'], ['חודש', 'חָדָשׁ'], ['בוקר', 'בָּקָר'], ['יום', 'יָם'], ['שיר', 'שַׂר'], ['עיר', 'עֵר'], ['סיפר', 'סֵפֶר'], ['ביית', 'בַּיִת'], ['חייל', 'חַיִל'], ['מיים', 'מַיִם'], ['עיין', 'עַיִן'],
      ['סייר', 'סִיר'], ['עוור', 'עוֹר'], ['כוון', 'כּוּן'], ['כותב', 'כ־ת־ב'], ['לומד', 'לָמַד'], ['שול', 'שֶׁל'], ['פורי', 'פְּרִי'], ['שירי', 'שָׂרַי'], ['יושב', 'שָׁב'], ['ספרי', 'סֵפֶר'], ['כותבת', 'כָּתַב'],
      ['ייד', 'יָד'], ['יים', 'יָם'], ['ייש', 'יֵשׁ'], ['ווילון', 'וִילוֹן'], ['יודיע', 'יוֹדֵעַ'], ['יריח', 'יָרֵחַ'], ['הכריח', 'הֶכְרֵחַ'], ['הושיע', 'הוֹשֵׁעַ'], ['משמיע', 'מִשְׁמֵעַ'], ['מטביע', 'מַטְבֵּעַ'], ['ניצח', 'נֵצַח'], ['ניתח', 'נֵתַח'], ['מיצח', 'מֵצַח']];
    const twice = [['עוות', 'עֹת'], ['האיים', 'הַאִם'], ['איים', 'אִם'], ['מיידי', 'מִדַּי'], ['רווק', 'רֹק'], ['אוון', 'אֹן'], ['עוולה', 'עֹלָה']];   // one vowel, one added letter
    // the stricter reading: what it still takes, and what only the looser one does
    const strictYes = [['אדום', 'אָדֹם'], ['בוקר', 'בֹּקֶר'], ['מילה', 'מִלָּה'], ['פינה', 'פִּנָּה'], ['כוח', 'כֹּחַ'], ['בוא', 'בֹּא'], ['ויבוא', 'וַיָּבֹא'], ['תואר', 'תֹּאַר'], ['שירות', 'שֵׁרוּת'], ['תיאר', 'תֵּאֵר'], ['שיער', 'שֵׂעָר'], ['פירוש', 'פֵּרוּשׁ'],
      ['שמיים', 'שָׁמַיִם'], ['עכשיו', 'עַכְשָׁו'], ['יוון', 'יָוָן'], ['צוות', 'צֶוֶת'], ['מידי', 'מִדַּי'], ['אומן', 'אׇמָּן'], ['צהריים', 'צׇהֳרַיִם']];
    const strictNo = [['אים', 'אִם'], ['מין', 'מִן'], ['עים', 'עִם'], ['חדירה', 'חֲדֵרָה'], ['פריחה', 'פְרֵחָה'], ['נבילה', 'נְבֵלָה'], ['אילת', 'אֵלַת'], ['אילו', 'אֵלּוּ'], ['לידה', 'לֵדָה'], ['שמואל', 'שְׂמֹאל'], ['רואש', 'רֹאשׁ'], ['זואת', 'זֹאת'], ['צואן', 'צֹאן']];
    return { yes: yes.filter(([q, w]) => !dictPleneFit(q, w)).map((x) => x.join('←')), no: no.concat(twice).filter(([q, w]) => dictPleneFit(q, w) || dictPleneFit(q, w, true)).map((x) => x.join('←')),
      strictYes: strictYes.filter(([q, w]) => !dictPleneFit(q, w, true) || !dictPleneFit(q, w)).map((x) => x.join('←')), strictNo: strictNo.filter(([q, w]) => dictPleneFit(q, w, true) || !dictPleneFit(q, w)).map((x) => x.join('←')),
      counts: [yes.length, no.length + twice.length, strictYes.length, strictNo.length] }; });
  check('fit: the pointing accounts for what everyday spelling adds, and for nothing else', !fit.missing && fit.yes.length === 0 && fit.no.length === 0, fit);
  check('fit: the stricter reading takes what the rule writes and leaves what only habit does', !fit.missing && fit.strictYes && fit.strictYes.length === 0 && fit.strictNo.length === 0, fit);
  const paperFirst = await (async () => { await find('אישה'); await p.evaluate(() => { fillPrintHead(); document.getElementById('printHead').hidden = false; }); await p.emulateMedia({ media: 'print' });
    const r = await p.evaluate(() => { const ev = document.getElementById('everydayNote'); return { note: ev.getBoundingClientRect().top, head: document.getElementById('printHead').getBoundingClientRect().bottom, shown: !ev.hidden && getComputedStyle(ev).display !== 'none', first: filtered[0] && filtered[0].word }; });
    await p.emulateMedia({ media: 'screen' }); await p.evaluate(() => { document.getElementById('printHead').hidden = true; }); return r; })();
  check('paper: the line of the words put first prints under the print header, the words in that order', paperFirst.shown && paperFirst.note >= paperFirst.head - 0.5 && paperFirst.first === 'אִשֶּׁה', paperFirst);
  { const c4 = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 1280, height: 900 } });
    await c4.addInitScript(() => { try { localStorage.setItem('hebrewBlender_lang', 'he'); } catch (e) {} });
    const p4 = await c4.newPage(); const e4 = []; p4.on('pageerror', (e) => e4.push(String(e)));
    await p4.route('**/*', (r) => (r.request().url().startsWith(BASE) || /^(data|blob):/.test(r.request().url())) ? r.continue() : r.abort());
    await p4.goto(`${BASE}/hebrew_dictionary.html`, { waitUntil: 'load' });
    await p4.waitForFunction(() => typeof ALL_WORDS !== 'undefined' && ALL_WORDS.length > 10000 && _wordsReady && document.documentElement.lang === 'he', null, { timeout: 30000 });
    const line = async (q) => { await p4.fill('#searchInput', q); await p4.evaluate(() => onFilter()); await p4.waitForTimeout(120); return p4.evaluate(() => { const ev = document.getElementById('everydayNote'); return ev.hidden ? '' : ev.textContent; }); };
    const several = await line('אישה'), single = await line('גינה');
    check('hebrew: the line in the Hebrew interface, several words and one', /3 המילים הראשונות מתאימות/.test(several) && several.includes('אישה') && /המילה הראשונה מתאימה/.test(single) && !/\{|dictionary\./.test(several + single) && e4.length === 0, { several, single, errs: e4 });
    const alsoOne = await line('אדום'), alsoThree = await line('אומן');
    check('hebrew: the line of the words set in, in the Hebrew interface, one word and several', /^מוצגת גם מילה שמתאימה ל/.test(alsoOne) && alsoOne.includes('אדום') && /^מוצגות גם 3 מילים שמתאימות ל/.test(alsoThree) && alsoThree.includes('אומן') && !/\{|dictionary\./.test(alsoOne + alsoThree) && e4.length === 0, { alsoOne, alsoThree, errs: e4 });
    await c4.close(); }
}
check('0 page errors', errs.length === 0, errs);
{ // the must-have vowel menu on a phone
  const desk = await p.evaluate(() => getComputedStyle(document.getElementById('mustVowelSel')).fontSize);
  const sizes = [];
  for (const name of ['iPhone 13', 'Pixel 7']) {
    const c2 = await browser.newContext({ ...devices[name], serviceWorkers: 'block' });
    const p2 = await c2.newPage(); const e2 = [];
    p2.on('pageerror', (e) => e2.push(String(e)));
    await p2.route('**/*', (r) => (r.request().url().startsWith(BASE) || /^(data|blob):/.test(r.request().url())) ? r.continue() : r.abort());
    await p2.goto(`${BASE}/hebrew_dictionary.html`, { waitUntil: 'load' }); await p2.waitForTimeout(600);
    sizes.push(await p2.evaluate(() => ({ coarse: matchMedia('(pointer:coarse)').matches, px: parseFloat(getComputedStyle(document.getElementById('mustVowelSel')).fontSize) })));
    if (e2.length) sizes.push({ errs: e2 });
    await c2.close();
  }
  check('phone: the must-have vowel menu is 16px under a coarse pointer, 12px with a mouse', sizes.length === 2 && sizes.every((x) => x.coarse && x.px >= 16) && desk === '12px', { sizes, desk });
}
{ // a chosen letter tile, by its picture
  const diff = (page, x, y) => page.evaluate(async ([x, y]) => {
    const load = (v) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = 'data:image/png;base64,' + v; });
    const [A, B] = await Promise.all([load(x), load(y)]); const c = document.createElement('canvas'); c.width = A.width; c.height = A.height; const g = c.getContext('2d');
    g.drawImage(A, 0, 0); const da = g.getImageData(0, 0, c.width, c.height).data; g.clearRect(0, 0, c.width, c.height); g.drawImage(B, 0, 0); const db = g.getImageData(0, 0, c.width, c.height).data;
    let t = 0; for (let i = 0; i < da.length; i += 4) t += Math.abs(da[i] - db[i]) + Math.abs(da[i + 1] - db[i + 1]) + Math.abs(da[i + 2] - db[i + 2]); return t / (da.length / 4) / 3;
  }, [x.toString('base64'), y.toString('base64')]);
  for (const [label, forced, scheme, dark, floor] of [['light theme (the control)', 'none', 'light', 0, 50], ['dark theme', 'none', 'dark', 1, 17], ['forced colours, light', 'active', 'light', 0, 50], ['forced colours, dark', 'active', 'dark', 1, 50]]) {
    const c3 = await browser.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block', colorScheme: scheme, forcedColors: forced });
    await c3.addInitScript((d) => { try { localStorage.setItem('hebrewBlender_lang', 'en'); localStorage.setItem('hebrewBlender_darkMode', d ? '1' : '0'); } catch (e) {} }, dark);
    const p3 = await c3.newPage(); const e3 = [];
    p3.on('pageerror', (e) => e3.push(String(e)));
    await p3.route('**/*', (r) => (r.request().url().startsWith(BASE) || /^(data|blob):/.test(r.request().url())) ? r.continue() : r.abort());
    await p3.goto(`${BASE}/hebrew_dictionary.html`, { waitUntil: 'load' });
    await p3.waitForFunction(() => document.querySelectorAll('#pgTaught .lpt').length > 0, null, { timeout: 30000 }); await p3.waitForTimeout(600);
    await p3.evaluate(() => { const sec = document.getElementById('pgTaught').closest('.pos-sec'); sec.querySelector('.pos-sec-hdr').click(); sec.scrollIntoView({ block: 'center' }); });
    await p3.waitForTimeout(300);
    const tile = p3.locator('#pgTaught .lpt').nth(5); const bb = await tile.boundingBox();
    const clip = { x: bb.x - 3, y: bb.y - 3, width: bb.width + 6, height: bb.height + 6 };
    await p3.mouse.move(2, 2); await p3.waitForTimeout(150); const before = await p3.screenshot({ clip });
    await tile.click(); await p3.mouse.move(2, 2); await p3.waitForTimeout(450); const after = await p3.screenshot({ clip });
    await tile.hover(); await p3.waitForTimeout(300); const hovered = await p3.screenshot({ clip });
    const d = await diff(p3, before, after), dh = await diff(p3, before, hovered), sel = await tile.evaluate((t) => t.classList.contains('selected') && t.getAttribute('aria-pressed') === 'true');
    check(`tile: a chosen letter tile reads as chosen — ${label}`, sel && d > floor && dh > floor && !e3.length, { changed: +d.toFixed(1), hovered: +dh.toFixed(1), floor, sel, errs: e3 });
    await c3.close();
  }
}
await browser.close(); server.close();
console.log(`${n - fail} / ${n}`);
process.exit(fail ? 1 : 0);
