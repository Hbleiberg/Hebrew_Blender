#!/usr/bin/env node
// S833 — the dictionary-only words: the adult words the dictionary shows (its "Hide adult words" switch does not hide
// them) but no worksheet or deck may draw, and that the dictionary's two bulk picks leave out.
//   build    — node scripts/build-adult-words.mjs --check passes.
//   list     — source-data/adult-words.json's `dictionaryOnly` names words that are in neither the word list nor the
//              adult file, data/hebrew_words_dictionary_only.json holds exactly them, and no word is under two sections.
//   fetchers — only the dictionary names that file; the generator and the Flash Cards do not, and sw.js precaches none.
//   shown    — the dictionary at load (box ticked): the word list plus every such word, each marked, in the order the
//              builder's `at` gives, the file asked for once; each is found by its own spelling.
//   missing  — the file refused (no answer, or a 404): the dictionary loads the word list alone, without an error.
//   slow     — the file a little late: the dictionary waits for it; later than the wait: it goes on without it, and
//              the late answer changes nothing.
//   retry    — the word list refused once: Try again loads both files.
//   adult    — the switch still works on top: unticked, the hidden entries join; ticked again, they leave and the
//              dictionary-only words stay.
//   bulk     — Select all matching and Select page leave such words out and say how many (the note, the live region);
//              a card's own box still picks one and retires the note; a second press keeps that pick; Clear and
//              leaving Bulk Copy retire the note; a result without such words has no note. The note stays while the
//              same results show (more of them loaded, a language switch) and goes when other results do — another
//              search, a word list loaded as the view, another root's family — with the picks kept.
//   save     — what a word list or an export made from the picks would hold: none of them, or the one picked by hand.
//   shoresh  — in the Shoresh view both buttons act on the root's family alone (Select page used to pick the hidden
//              Words page's hundred cards too) and leave its dictionary-only words out.
//   hebrew   — the note in the Hebrew interface (one, and many), and after a live language switch.
//   tools    — the Blend Generator's Real Words pool (every length, era and part of speech) and the Flash Cards'
//              whole-dictionary pool (every length) hold none of them, and neither page asks for the file.
//
//   node scripts/loop/probes/S833-dictionary-only-words-stay-off-worksheets.mjs   exit 1 on a failing cell or a page error
//   ROOT=<a git archive of the tree> runs another copy.
import pkg from '/opt/node22/lib/node_modules/playwright/index.js';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
const { chromium } = pkg;
const ROOT = process.env.ROOT || path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..', '..');
let fail = 0, n = 0;
const check = (name, ok, detail) => { n++; if (!ok) fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${ok ? '' : ' — ' + JSON.stringify(detail)}`); };
const read = (rel) => { try { return fs.readFileSync(path.join(ROOT, rel), 'utf8'); } catch (e) { return null; } };
const json = (rel) => { const t = read(rel); try { return t === null ? null : JSON.parse(t); } catch (e) { return null; } };

// ── static ─────────────────────────────────────────────────────────────────────────────────
const ONLY_FILE = 'data/hebrew_words_dictionary_only.json';
const list = json('source-data/adult-words.json') || {};
const mainData = json('data/hebrew_words.json') || {};
const onlyData = json(ONLY_FILE) || { words: {} };
const adultData = json('data/hebrew_words_adult.json') || { words: {} };
const MAIN = Object.values(mainData).flat();
const ONLY = Object.values(onlyData.words || {}).flat();
const HIDDEN = Object.values(adultData.words || {}).flat();
const named = Object.values(list.dictionaryOnly || {}).flat();
const hide = Object.values(list.hide || {}).flat();
const namedSet = new Set(named), onlyWords = new Set(ONLY.map((e) => e.word));
const N_MAIN = MAIN.length, N_ONLY = ONLY.length, N_HIDDEN = HIDDEN.length, N_SHOWN = N_MAIN + N_ONLY;
const key = (e) => e.word + '\u0000' + (e.translation || '');
// The list the dictionary shows with the box ticked, in the order the builder defines: each letter-count list with its
// dictionary-only entries put back at `at`, lowest first; the lists in the order a parsed object gives them.
const SHOWN = Object.entries(mainData).flatMap(([k, words]) => {
  const out = words.slice();
  for (const e of ((onlyData.words || {})[k] || []).slice().sort((a, b) => a.at - b.at)) out.splice(e.at, 0, e);
  return out;
});

{ const r = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'build-adult-words.mjs'), '--check'], { encoding: 'utf8' });
  check('build: build-adult-words --check passes', r.status === 0, { status: r.status, out: (r.stdout + r.stderr).trim().slice(0, 200) }); }
{ const inMain = MAIN.filter((e) => namedSet.has(e.word)).map((e) => e.word);
  const inAdult = HIDDEN.filter((e) => namedSet.has(e.word)).map((e) => e.word);
  const exact = named.length > 30 && named.length === N_ONLY && named.every((w) => onlyWords.has(w)) && new Set(named).size === named.length;
  const two = named.filter((w) => hide.includes(w) || Object.prototype.hasOwnProperty.call(list.plain || {}, w));
  const ats = Object.entries(onlyData.words || {}).every(([k, es]) => Array.isArray(mainData[k]) && es.every((e) => Number.isInteger(e.at) && e.at >= 0 && e.at <= mainData[k].length + es.length));
  check('list: the word list and the adult file hold no dictionary-only word; its file holds exactly them', inMain.length === 0 && inAdult.length === 0 && exact && ats, { inMain: inMain.slice(0, 5), inAdult: inAdult.slice(0, 5), named: named.length, held: N_ONLY, ats });
  check('list: no word is under two sections', named.length > 0 && two.length === 0, two); }
{ const pages = ['hebrew_dictionary.html', 'hebrew_blend_generator.html', 'flash_cards.html'].map((f) => read(f) || '');
  const names = pages.map((t) => /hebrew_words_dictionary_only\.json\?v=\d+/.test(t));
  const others = fs.readdirSync(ROOT).filter((f) => f.endsWith('.html') && f !== 'hebrew_dictionary.html').filter((f) => /hebrew_words_dictionary_only/.test(read(f) || ''));
  const sw = read('sw.js') || '';
  check('fetchers: only the dictionary names the dictionary-only file, and sw.js precaches no word file', names[0] && !names[1] && !names[2] && others.length === 0 && !/hebrew_words/.test(sw), { names, others }); }

// ── rendered ────────────────────────────────────────────────────────────────────────────────�
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.css': 'text/css; charset=utf-8' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch();
const errs = [];
const HE = json('locales/he.json') || {}, EN = json('locales/en.json') || {};
const fill = (s, count) => String(s || '').replace('{count}', String(count));

// One page: `lang`, and `hold(url)` → ms to wait, 'abort' or '404', for an own-origin request.
async function open(file, { lang = 'en', hold = null, width = 1280, wait = true } = {}) {
  const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width, height: 900 } });
  await ctx.addInitScript((l) => { try { localStorage.setItem('hebrewBlender_lang', l); } catch (e) {} }, lang);
  const p = await ctx.newPage(); const seen = [];
  p.on('pageerror', (e) => errs.push(`${file}: ${e}`));
  await p.route('**/*', async (r) => {
    const u = r.request().url();
    if (!(u.startsWith(BASE) || /^(data|blob):/.test(u))) return r.abort();
    seen.push(u.slice(BASE.length));
    const h = hold ? hold(u) : 0;
    if (h === 'abort') return r.abort();
    if (h === '404') return r.fulfill({ status: 404, contentType: 'text/plain', body: 'not found' });
    if (h) await new Promise((res) => setTimeout(res, h));
    return r.continue().catch(() => {});
  });
  await p.goto(`${BASE}/${file}`, { waitUntil: 'load' });
  if (wait) await ready(p);
  return { p, ctx, seen, asked: (re) => seen.filter((u) => re.test(u)).length };
}
const ready = async (p, timeout = 30000) => {
  await p.waitForFunction(() => typeof ALL_WORDS !== 'undefined' && typeof _wordsReady !== 'undefined' && _wordsReady && ALL_WORDS.length > 10000, null, { timeout });
  await p.evaluate(() => document.querySelectorAll('.overlay.open').forEach((o) => o.classList.remove('open')));
};
const isOnlyFile = (u) => u.includes('hebrew_words_dictionary_only');
const isWordList = (u) => /hebrew_words\.json/.test(u);
const has = (p) => p.evaluate(() => typeof fetchDictOnlyWords === 'function' && !!document.getElementById('bulkSkipNote'));
const totals = (p) => p.evaluate(() => ({ total: ALL_WORDS.length, only: ALL_WORDS.filter((w) => w.dictOnly).length, adult: ALL_WORDS.filter((w) => w.adult).length, failed: typeof _wordsFailed !== 'undefined' && _wordsFailed }));
const search = async (p, q) => { await p.fill('#searchInput', q); await p.evaluate(() => onFilter()); await p.waitForTimeout(60); };
const bulkOn = (p, on = true) => p.evaluate((on) => { const cb = document.getElementById('bulkModeCb'); cb.checked = on; toggleBulkMode(on); }, on);
const picks = (p) => p.evaluate(() => {
  const note = document.getElementById('bulkSkipNote');
  return { size: bulkSelected.size, only: [...bulkSelected.values()].filter((en) => en.w && en.w.dictOnly).map((en) => en.w.word), note: note.hidden ? '' : note.textContent, said: document.getElementById('a11yStatus').textContent,
    count: document.getElementById('bulkCount').textContent, lines: document.getElementById('bulkTextarea').value.split('\n').filter(Boolean).length,
    // every showing card: is its box ticked exactly when its word is picked?
    cardsAgree: [...document.querySelectorAll('.word-card')].filter((c) => c.getClientRects().length).every((c) => { const on = bulkSelected.has(c.dataset.shword); return c.querySelector('.wc-bulk-cb').checked === on && c.classList.contains('bulk-selected') === on; }),
    showing: [...document.querySelectorAll('.word-card')].filter((c) => c.getClientRects().length).length };
});
const shownNow = (p) => p.evaluate(() => ({ n: filtered.length, only: filtered.filter((w) => w.dictOnly).map((w) => w.word) }));

const d = await open('hebrew_dictionary.html');
if (!(await has(d.p))) {
  check('shown: the dictionary reads the dictionary-only file', false, 'no fetchDictOnlyWords / #bulkSkipNote on this tree');
} else {
  const p = d.p;
  // shown
  const t0 = await totals(p);
  const seq = await p.evaluate(() => ALL_WORDS.map((w) => [w.word, w.translation, !!w.dictOnly]));
  const want = SHOWN.map((e) => [e.word, e.translation || '', onlyWords.has(e.word)]);
  const firstDiff = seq.findIndex((x, i) => !want[i] || x[0] !== want[i][0] || x[1] !== want[i][1] || x[2] !== want[i][2]);
  const countLine = await p.evaluate(() => document.getElementById('resultCount').textContent);
  check('shown: at load the dictionary holds the word list plus every dictionary-only word, each marked, the file asked for once', N_ONLY > 30 && t0.total === N_SHOWN && t0.only === N_ONLY && t0.adult === 0 && d.asked(/hebrew_words_dictionary_only/) === 1 && d.asked(/hebrew_words_adult/) === 0 && countLine.replace(/\D/g, '') === String(N_SHOWN), { t0, N_SHOWN, N_ONLY, asked: d.asked(/hebrew_words_dictionary_only/), countLine });
  check('shown: in the order the builder gives (every entry at its `at`)', seq.length === want.length && firstDiff === -1, { got: seq.length, want: want.length, firstDiff, at: firstDiff >= 0 ? [seq[firstDiff], want[firstDiff]] : null });
  const lost = await p.evaluate(() => { const si = document.getElementById('searchInput'); const out = [];
    for (const w of ALL_WORDS.filter((x) => x.dictOnly)) { si.value = w.word; onFilter(); if (!filtered.includes(w)) out.push(w.word); }
    si.value = ''; onFilter(); return out; });
  check('shown: each is found by its own spelling', lost.length === 0, lost.slice(0, 6));

  // adult: the switch on top
  await p.evaluate(() => setHideAdult(false)); await p.waitForFunction(() => !hideAdult, null, { timeout: 15000 });
  const t1 = await totals(p);
  await p.evaluate(() => setHideAdult(true));
  const t2 = await totals(p);
  check('adult: unticked, the hidden entries join; ticked again, they leave and the dictionary-only words stay', t1.total === N_SHOWN + N_HIDDEN && t1.adult === N_HIDDEN && t1.only === N_ONLY && t2.total === N_SHOWN && t2.adult === 0 && t2.only === N_ONLY, { t1, t2 });

  // bulk — a result that mixes ordinary and dictionary-only words
  let mixed = null;
  for (const q of ['drug', 'זרע', 'semen', 'sex', 'מין']) { await search(p, q); const s = await shownNow(p); if (s.only.length >= 2 && s.n - s.only.length >= 2 && s.n <= 100) { mixed = { q, ...s }; break; } }
  if (!mixed) check('bulk: a search that lists ordinary and dictionary-only words together', false, 'none of the probe\'s queries does');
  else {
    const K = mixed.only.length, M = mixed.n - K;
    await bulkOn(p);
    await p.evaluate(() => selectAllMatching());
    const a = await picks(p);
    const noteK = fill(EN['dictionary.copy.bulk_skipped.other'], K), countM = fill(EN['dictionary.copy.bulk_count'], M);
    check('bulk: Select all matching picks the ordinary words and leaves the dictionary-only ones out', a.size === M && a.only.length === 0 && a.lines === M && a.cardsAgree && a.showing === mixed.n, { mixed: { q: mixed.q, n: mixed.n, K }, a });
    check('bulk: …the note says how many, and the live region speaks the count and then the note', a.note === noteK && /\d/.test(noteK) && a.said === countM + ' ' + noteK && a.count === countM, { note: a.note, noteK, said: a.said });
    // a card's own box
    const w0 = mixed.only[0];
    await p.evaluate((w) => [...document.querySelectorAll('.word-card')].find((c) => c.dataset.shword === w).querySelector('.wc-bulk-cb').click(), w0);
    const b1 = await picks(p);
    check('bulk: a card\'s own box still picks such a word, and retires the note', b1.size === M + 1 && b1.only.join() === w0 && b1.note === '' && b1.cardsAgree, b1);
    const save1 = await p.evaluate(() => ({ list: wlSelectedWords().map((x) => x.word), exp: exportSelectedWords().map((x) => x.word) }));
    await p.evaluate(() => selectAllMatching());
    const b2 = await picks(p);
    const noteRest = K - 1 === 1 ? EN['dictionary.copy.bulk_skipped.one'] : fill(EN['dictionary.copy.bulk_skipped.other'], K - 1);
    check('bulk: a second press keeps that pick and leaves the rest out', b2.size === M + 1 && b2.only.join() === w0 && b2.note === fill(noteRest, K - 1) && b2.cardsAgree, { b2, noteRest });
    await p.evaluate(() => clearBulkSelection());
    const c = await picks(p);
    await p.evaluate(() => selectAllOnPage());
    const pg = await picks(p);
    const save0 = await p.evaluate(() => ({ list: wlSelectedWords().map((x) => x.word), exp: exportSelectedWords().map((x) => x.word) }));
    check('bulk: Clear retires the note; Select page leaves them out the same way', c.size === 0 && c.note === '' && c.said === fill(EN['dictionary.copy.bulk_count'], 0) && pg.size === M && pg.only.length === 0 && pg.note === noteK && pg.said === countM + ' ' + noteK && pg.cardsAgree, { c, pg });
    check('save: a word list or an export made from a bulk pick holds none of them; with one picked by hand, that one', save0.list.length === M && !save0.list.some((w) => onlyWords.has(w)) && !save0.exp.some((w) => onlyWords.has(w)) && save1.list.filter((w) => onlyWords.has(w)).join() === w0 && save1.exp.filter((w) => onlyWords.has(w)).join() === w0, { save0: save0.list.length, save1: save1.list.filter((w) => onlyWords.has(w)) });
    await bulkOn(p, false); await bulkOn(p, true);
    const off = await picks(p);
    await search(p, 'bread');
    const plainSet = await shownNow(p);
    await p.evaluate(() => selectAllMatching());
    const pl = await picks(p);
    check('bulk: leaving Bulk Copy retires the note; a result without such words has none', off.size === 0 && off.note === '' && plainSet.n > 0 && plainSet.only.length === 0 && pl.size === plainSet.n && pl.note === '' && pl.said === fill(EN['dictionary.copy.bulk_count'], plainSet.n), { off, plainSet, pl });
    // the one-word form, and a live language switch
    await p.evaluate(() => clearBulkSelection());
    await search(p, ONLY.find((e) => !/\s/.test(e.word)).word);
    const one = await shownNow(p);
    await p.evaluate(() => selectAllMatching());
    const o1 = await picks(p);
    await p.evaluate(() => I18n.setLang('he'));
    await p.waitForFunction(() => document.documentElement.lang === 'he', null, { timeout: 10000 }).catch(() => {});
    await p.waitForTimeout(200);
    const o2 = await picks(p);
    check('hebrew: one word left out has its own sentence, and a live language switch re-words the note', one.only.length === 1 && o1.note === EN['dictionary.copy.bulk_skipped.one'] && o2.note === HE['dictionary.copy.bulk_skipped.one'] && /[א-ת]/.test(o2.note) && o2.count === fill(HE['dictionary.copy.bulk_count'], o1.size), { one, o1: o1.note, o2: o2.note });
    await p.evaluate(() => I18n.setLang('en'));
    await p.waitForFunction(() => document.documentElement.lang === 'en', null, { timeout: 10000 }).catch(() => {});
    await p.evaluate(() => clearBulkSelection());
    // other results: the note is about the results its press acted on
    await search(p, mixed.q);
    await p.evaluate(() => selectAllMatching());
    const st0 = await picks(p);
    await p.evaluate(() => { onFilter(); });                       // the same results, rendered again
    const st1 = await picks(p);
    await search(p, 'bread');                                      // other results; the picks are kept
    const st2 = await picks(p);
    await search(p, mixed.q);
    await p.evaluate(() => selectAllMatching());
    const st3 = await picks(p);
    const listId = await p.evaluate(() => { const r = wlAddList('probe list', [{ word: 'לֶחֶם', translit: 'lechem', translation: 'bread' }]); return r.ok ? r.id : null; });
    await p.evaluate((id) => wlLoadListAsFilter(id), listId);     // a word list as the view: never reaches dictAfterFilter
    const st4 = await picks(p);
    check('bulk: the note stays while the same results show and goes when other results do, the picks kept', st0.note === noteK && st0.size === M && st1.note === noteK && st2.note === '' && st2.size === M && st3.note === noteK && !!listId && st4.note === '' && st4.size >= M,
      { st0: st0.note, st1: st1.note, st2: st2.note, st3: st3.note, st4: st4.note, sizes: [st0.size, st2.size, st4.size], listId: !!listId });
    await p.evaluate(() => { if (typeof wlExitActiveFilter === 'function') wlExitActiveFilter(); clearBulkSelection(); });
  }

  // shoresh — a root whose family holds dictionary-only words, and an ordinary one
  {
    const SOFIT = { 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' };
    const root = ONLY.filter((e) => e.pos === 'root').map((e) => [...(e.bare || '').replace(/[^א-ת]/g, '')].map((c) => SOFIT[c] || c).join(''))[0] || 'אשכ';
    await search(p, '');
    await bulkOn(p, false);
    await p.evaluate(() => setDictMode('shoresh')); await p.waitForTimeout(300);
    const fam = async (r) => { await p.evaluate((r) => runShoreshLookup(r), r); await p.waitForTimeout(250); return p.evaluate(() => ({ n: shoreshFam.length, only: shoreshFam.filter((w) => w.dictOnly).length, hiddenCards: document.querySelectorAll('#resultsGrid .word-card').length })); };
    const f1 = await fam('כתב');
    await bulkOn(p);
    await p.evaluate(() => selectAllOnPage());
    const s1 = await picks(p); const inFam1 = await p.evaluate(() => { const f = new Set(shoreshFam.map((w) => w.word)); return [...bulkSelected.keys()].every((k) => f.has(k)); });
    await p.evaluate(() => clearBulkSelection());
    await p.evaluate(() => selectAllMatching());
    const s2 = await picks(p); const hiddenTicked = await p.evaluate(() => [...document.querySelectorAll('#resultsGrid .wc-bulk-cb')].filter((c) => c.checked).length);
    check('shoresh: Select page and Select all matching pick the root\'s family alone, not the hidden Words page', f1.n > 5 && f1.only === 0 && f1.hiddenCards > 50 && s1.size === f1.n && inFam1 && s1.note === '' && s2.size === f1.n && hiddenTicked === 0 && s2.cardsAgree, { f1, s1: { size: s1.size, note: s1.note }, inFam1, s2: s2.size, hiddenTicked });
    await p.evaluate(() => clearBulkSelection());
    const f2 = await fam(root);
    await p.evaluate(() => selectAllMatching());
    const s3 = await picks(p);
    await p.evaluate(() => clearBulkSelection());
    await p.evaluate(() => selectAllOnPage());
    const s4 = await picks(p);
    const noteF = f2.only === 1 ? EN['dictionary.copy.bulk_skipped.one'] : fill(EN['dictionary.copy.bulk_skipped.other'], f2.only);
    check('shoresh: a family\'s dictionary-only words are left out by both buttons', f2.only >= 1 && s3.size === f2.n - f2.only && s3.only.length === 0 && s3.note === noteF && s4.size === f2.n - f2.only && s4.only.length === 0 && s4.note === noteF && s4.cardsAgree, { root, f2, s3: { size: s3.size, note: s3.note }, s4: { size: s4.size, note: s4.note } });
    await fam('כתב');
    const s5 = await picks(p);
    check('shoresh: another root\'s family showing, the note is gone and the picks are kept', s4.note === noteF && s5.note === '' && s5.size === s4.size, { s4: s4.note, s5: { size: s5.size, note: s5.note } });
    await p.evaluate(() => { clearBulkSelection(); setDictMode('words'); });
  }
}
await d.ctx.close();

{ // missing: no answer, and a 404
  for (const how of ['abort', '404']) {
    const m = await open('hebrew_dictionary.html', { hold: (u) => (isOnlyFile(u) ? how : 0) });
    const t = await totals(m.p);
    const ui = await m.p.evaluate(() => ({ grid: getComputedStyle(document.getElementById('resultsGrid')).display, loading: getComputedStyle(document.getElementById('loadingMsg')).display, retry: !!document.getElementById('dictRetryBtn'), count: document.getElementById('resultCount').textContent }));
    check(`missing: the file refused (${how === 'abort' ? 'no answer' : 'a 404'}), the dictionary loads the word list alone, without an error`, t.total === N_MAIN && t.only === 0 && !t.failed && ui.grid !== 'none' && ui.loading === 'none' && !ui.retry && ui.count.replace(/\D/g, '') === String(N_MAIN), { t, ui });
    await m.ctx.close();
  }
}
{ // slow: a little late is waited for; later than the wait is not
  const s = await open('hebrew_dictionary.html', { hold: (u) => (isOnlyFile(u) ? 1200 : 0) });
  if (await has(s.p)) { const t = await totals(s.p); check('slow: the file a little late, the dictionary waits for it', t.total === N_SHOWN && t.only === N_ONLY, t); }
  else check('slow: the dictionary reads the dictionary-only file', false, 'not on this tree');
  await s.ctx.close();
  let listAt = 0;
  const l = await open('hebrew_dictionary.html', { hold: (u) => { if (isWordList(u)) listAt = Date.now(); return isOnlyFile(u) ? 7000 : 0; }, wait: false });
  if (await has(l.p)) {
    await ready(l.p, 20000).catch(() => {});
    const waited = Date.now() - listAt; const t = await totals(l.p);
    await l.p.waitForTimeout(Math.max(0, 7600 - waited));   // until the held answer has arrived
    const late = await totals(l.p);
    check('slow: later than the wait, the dictionary goes on without it, and the late answer changes nothing', t.total === N_MAIN && t.only === 0 && waited > 3000 && waited < 6900 && late.total === N_MAIN && late.only === 0, { t, waited, late });
  } else check('slow: the dictionary reads the dictionary-only file', false, 'not on this tree');
  await l.ctx.close();
}
{ // retry: the word list refused once
  let block = true;
  const r = await open('hebrew_dictionary.html', { hold: (u) => (isWordList(u) && block ? 'abort' : 0), wait: false });
  if (await has(r.p)) {
    await r.p.waitForSelector('#dictRetryBtn', { timeout: 15000 }).catch(() => {});
    const before = await r.p.evaluate(() => ({ failed: _wordsFailed, ready: _wordsReady }));
    block = false;
    await r.p.click('#dictRetryBtn').catch(() => {});
    await ready(r.p).catch(() => {});
    const t = await totals(r.p);
    check('retry: the word list refused once, Try again loads both files', before.failed && !before.ready && t.total === N_SHOWN && t.only === N_ONLY && r.asked(/hebrew_words_dictionary_only/) === 2, { before, t, asked: r.asked(/hebrew_words_dictionary_only/) });
  } else check('retry: the dictionary reads the dictionary-only file', false, 'not on this tree');
  await r.ctx.close();
}
{ // hebrew: the page opened in Hebrew, a narrower window
  const h = await open('hebrew_dictionary.html', { lang: 'he', width: 800 });
  if (await has(h.p)) {
    await h.p.waitForFunction(() => document.documentElement.lang === 'he', null, { timeout: 10000 }).catch(() => {});
    await search(h.p, 'testicle');
    const s = await shownNow(h.p);
    await bulkOn(h.p);
    await h.p.evaluate(() => selectAllMatching());
    const a = await picks(h.p);
    const want = fill(HE['dictionary.copy.bulk_skipped.other'], s.only.length);
    check('hebrew: the note is the Hebrew sentence, with its count', s.only.length >= 2 && a.note === want && /[א-ת]/.test(a.note) && !/[A-Za-z]{3}/.test(a.note) && a.said === fill(HE['dictionary.copy.bulk_count'], a.size) + ' ' + want, { s, note: a.note, want, said: a.said });
  } else check('hebrew: the dictionary reads the dictionary-only file', false, 'not on this tree');
  await h.ctx.close();
}
{ // the other tools: their pools, wide open
  const g = await open('hebrew_blend_generator.html', { wait: false });
  const gen = await g.p.evaluate(async () => {
    await ensureRealWords();
    ['rwLen1', 'rwLen2', 'rwLen3', 'rwLen4', 'rwLen5', 'rwLen6', 'rwLen7', 'rwLen8plus', 'rwEraBiblical', 'rwEraModern'].forEach((id) => { document.getElementById(id).checked = true; });
    document.querySelectorAll('.rw-pos').forEach((cb) => { cb.checked = true; });
    rwLetterFilter.clear(); rwSource = 'all'; rwInlinePool = null;
    const pool = getRwPool();
    return { all: REAL_WORDS.length, pool: pool.length, words: pool.map((w) => w.heb), meanings: pool.map((w) => w.heb + '\u0000' + w.translation) };
  });
  const genHit = gen.words.filter((w) => onlyWords.has(w)), genHit2 = gen.meanings.filter((m) => ONLY.some((e) => key(e) === m));
  check('tools: the generator\'s Real Words pool, wide open, is the whole word list and holds no dictionary-only word', N_ONLY > 30 && gen.all === N_MAIN && gen.pool === N_MAIN && genHit.length === 0 && genHit2.length === 0 && g.asked(/hebrew_words_dictionary_only|hebrew_words_adult/) === 0, { all: gen.all, pool: gen.pool, N_MAIN, genHit: genHit.slice(0, 4), asked: g.asked(/hebrew_words_dictionary_only|hebrew_words_adult/) });
  await g.ctx.close();
  const c = await open('flash_cards.html', { wait: false });
  const fc = await c.p.evaluate(async () => {
    await fetchAllWordsData();
    wordsSource = 'alldict'; wordsInlinePool = null; wordsMinLen = 1; wordsMaxLen = 20;
    const pool = resolveWordsPool();
    return { all: Object.values(ALL_WORDS_DATA).flat().map((w) => w.word), pool: pool.map((w) => w.word) };
  });
  const fcHit = fc.all.concat(fc.pool).filter((w) => onlyWords.has(w));
  check('tools: the Flash Cards\' whole-dictionary pool, every length, holds no dictionary-only word', N_ONLY > 30 && fc.all.length === N_MAIN && fc.pool.length > 10000 && fcHit.length === 0 && c.asked(/hebrew_words_dictionary_only|hebrew_words_adult/) === 0, { all: fc.all.length, pool: fc.pool.length, N_MAIN, fcHit: fcHit.slice(0, 4), asked: c.asked(/hebrew_words_dictionary_only|hebrew_words_adult/) });
  await c.ctx.close();
}
check('no page errors', errs.length === 0, errs.slice(0, 4));
await browser.close(); server.close();
console.log(`\n${n - fail}/${n} cells pass`);
process.exit(fail ? 1 : 0);
