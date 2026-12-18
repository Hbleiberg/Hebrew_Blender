#!/usr/bin/env node
// S833 — the dictionary's "Hide adult words" switch, and the word list every tool reads.
//   build    — node scripts/build-adult-words.mjs --check passes: the three data files are what the list builds.
//   list     — data/hebrew_words.json holds no entry of source-data/adult-words.json's `hide`, every `plain` word shows
//              its everyday meaning there, data/hebrew_words_adult.json holds exactly the hidden entries and each plain
//              word's earlier meaning, and data/hebrew_emojis.json holds no listed picture.
//   source   — no sense the source dictionary labels vulgar is left in the main list, and the dictionary-only file
//              keeps one for exactly the three entries the maintainer's choice ("only rude words": the 45 chosen)
//              leaves visible — פָאק, חְמָאר, שָׁגַל — so a word list rebuilt with a new vulgar entry fails here until
//              somebody decides about it.
//   fetchers — the three pages that fetch the word list name one ?v=, the same for the emoji list; only the dictionary
//              names the adult file, and sw.js precaches none of them.
//   default  — at load the box is ticked, the page holds the main list and the dictionary-only words (its second
//              file; S833-dictionary-only-words-stay-off-worksheets.mjs holds that one), no chip, no Reset, and the
//              adult file was never requested.
//   clean    — hidden, a search for each hidden entry's own spelling lists none of them, English searches for their
//              meanings find nothing, no meaning on the page names one of the rude terms (whole words), and
//              the ordinary words show their everyday meaning (כוס: כּוֹס first; חמור: donkey).
//   untick   — a real click shows them: every hidden entry joins, a chip says so, Reset appears, the ordinary words show
//              both meanings, and the file was fetched once.
//   retick   — ticking hides them at once and puts every meaning back; a second untick fetches nothing.
//   chip     — the chip's ✕ hides them and ticks the box; its body opens the Advanced panel.
//   reset    — "Reset all" and the toolbar's Reset filters hide them.
//   emojis   — the Emojis view lists the hidden picture only while they are shown, at its own place, and the category
//              count follows (also after Reset all).
//   shoresh  — the Shoresh view's root chips hold a hidden root only while they are shown (also after Reset all). The
//              list hides no root today, so the page is given the adult file plus one made-up root (ז־ס־ע).
//   state    — the switch is no part of the page's state: the same state object and share link ticked and unticked,
//              nothing written to localStorage but the remembered search (identical), a reload comes back ticked, and a
//              link copied while they were shown opens with them hidden.
//   bulk     — Bulk Copy picks: a hidden entry leaves them when the box is ticked again, the rest stay.
//   failure  — the adult file cannot be fetched: the box ticks itself again, the note says so (and the page's live region
//              speaks it, again on a second failure), nothing is shown and no chip appears; a later untick tries again
//              and works.
//   loading  — while the file is on its way the note says Loading…; ticked again before it arrives, nothing is shown.
//   early    — unticked before the word list has finished loading, the entries are there once it has.
//   hebrew   — the label, the hint, the chip and the failure note in the Hebrew interface.
//   tools    — the Blend Generator's Real Words and the Flash Cards' whole-dictionary source read the main list alone
//              (no hidden entry, no request for the adult file), and neither emoji source holds the hidden picture.
//
//   node scripts/loop/probes/S833-dictionary-hide-adult-words.mjs   exit 1 on a failing cell or a page error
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

// ── static ───────────────────────────────────────────────────────────────────────────────────────────────────────
const list = json('source-data/adult-words.json') || { hide: {}, plain: {}, emojis: [] };
const mainData = json('data/hebrew_words.json') || {};
const adultData = json('data/hebrew_words_adult.json') || { words: {}, plain: {}, emojis: [] };
const onlyData = json('data/hebrew_words_dictionary_only.json') || { words: {} };   // shown by the dictionary, drawn by no tool
const emojiData = json('data/hebrew_emojis.json') || { emojis: [] };
const MAIN = Object.values(mainData).flat();
const HIDDEN = Object.values(adultData.words || {}).flat();
const ONLY = Object.values(onlyData.words || {}).flat();
const hide = Object.values(list.hide || {}).flat();
const hideSet = new Set(hide), hiddenWords = new Set(HIDDEN.map((e) => e.word));
const N_MAIN = MAIN.length, N_HIDDEN = HIDDEN.length;
const N_SHOWN = N_MAIN + ONLY.length;   // what the dictionary holds with the box ticked
// Meanings the main list must not show (each a whole word or the start of one): the rude terms. Words for body parts,
// sex education, the standard names of drugs and words of Torah are in the main list by the maintainer's choice.
const RUDE_TERMS = ['\\bfuck', '\\bshit', '\\bcunt\\b', '\\basshole\\b', '\\barsehole\\b', '\\bbutthole\\b', '\\bdick\\b', '\\bcock\\b', '\\bpussy\\b', '\\bslut\\b', '\\bwhore\\b', '\\bbitch\\b',
  '\\btits\\b', '\\bboobs\\b', '\\bhorny\\b', '\\bmasturbat', '\\bdildo\\b', '\\bsex toy\\b', '\\boral sex\\b', '\\banal\\b', '\\bfellatio\\b', '\\bporn', '\\berotic', '\\bstripper\\b',
  '\\bbimbo\\b', '\\bhoochie\\b', '\\bdouchebag\\b', '\\bscumbag\\b', '\\bcrap\\b', '\\bcocaine\\b', '\\bheroin\\b', '\\bmethamphetamine\\b', '\\bdrug trip\\b'];
// The entries whose kept sense the source labels vulgar and which the maintainer's choice leaves visible: they are in
// the dictionary-only file, so the dictionary shows them and no worksheet or deck draws one.
const VULGAR_LEFT_VISIBLE = ['חְמָאר', 'פָאק', 'שָׁגַל'];

{ const r = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'build-adult-words.mjs'), '--check'], { encoding: 'utf8' });
  check('build: build-adult-words --check passes', r.status === 0, { status: r.status, out: (r.stdout + r.stderr).trim().slice(0, 200) }); }
{ const inMain = MAIN.filter((e) => hideSet.has(e.word)).map((e) => e.word);
  const plainBad = Object.entries(list.plain || {}).filter(([w, p]) => { const at = MAIN.filter((e) => e.word === w); return at.length !== 1 || at[0].translation !== p.plain || (p.pos && at[0].pos !== p.pos); }).map(([w]) => w);
  const adultPlain = adultData.plain || {};
  const plainKeys = Object.keys(list.plain || {}).sort().join('|') === Object.keys(adultPlain).sort().join('|') && Object.values(adultPlain).every((p) => p && typeof p.was === 'string' && typeof p.shown === 'string' && p.shown);
  const exact = hide.length > 40 && hide.length === N_HIDDEN && hide.every((w) => hiddenWords.has(w));
  const emo = (list.emojis || []).length > 0 && (list.emojis || []).every((x) => !emojiData.emojis.some((e) => e.emoji === x) && (adultData.emojis || []).some((e) => e.emoji === x));
  check('list: the main list holds no hidden entry; the adult file holds exactly them', inMain.length === 0 && exact, { inMain: inMain.slice(0, 5), listed: hide.length, hidden: N_HIDDEN });
  check('list: every ordinary word shows its everyday meaning in the main list, its earlier one in the adult file', Object.keys(list.plain || {}).length > 10 && plainBad.length === 0 && plainKeys, { plainBad, plainKeys });
  check('list: no listed picture in the emoji list', emo, { listed: list.emojis });
  const res = RUDE_TERMS.map((s) => new RegExp(s, 'i'));
  const named = MAIN.filter((e) => res.some((re) => re.test(e.translation || ''))).map((e) => e.word + ' = ' + (e.translation || '').slice(0, 50));
  check('list: no meaning of the main list names one of the rude terms', N_MAIN > 10000 && named.length === 0, named.slice(0, 6)); }
{ // the source dictionary's own "vulgar" label, against the sense each main entry kept
  const csv = read('source-data/hebrew_dictionary_4_19_2026.csv') || '';
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < csv.length; i++) { const c = csv[i];
    if (q) { if (c === '"') { if (csv[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"') q = true; else if (c === ',') { row.push(cell); cell = ''; } else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; } else if (c !== '\r') cell += c; }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const head = rows[0] || []; const col = (name) => head.indexOf(name);
  const W = col('Hebrew (Nikkud)'), T = col('Translation'), NOTES = col('Notes');
  const norm = (s) => String(s || '').trim().toLowerCase().replace(/\s+/g, ' ');
  const vulgar = new Set(rows.slice(1).filter((r) => /vulgar|offensive|derogatory|pejorative|obscene/i.test(r[NOTES] || '')).map((r) => (r[W] || '').trim() + '\u0000' + norm(r[T])));
  const keptMain = MAIN.filter((e) => vulgar.has(e.word + '\u0000' + norm(e.translation))).map((e) => e.word);
  const kept = ONLY.filter((e) => vulgar.has(e.word + '\u0000' + norm(e.translation))).map((e) => e.word);
  check('source: no sense the source labels vulgar is in the main list; the dictionary-only file keeps exactly the three left visible by choice', W >= 0 && T >= 0 && NOTES >= 0 && vulgar.size > 20 && keptMain.length === 0 && [...kept].sort().join('|') === [...VULGAR_LEFT_VISIBLE].sort().join('|'), { rows: rows.length, vulgar: vulgar.size, keptMain, kept }); }
{ const pages = ['hebrew_dictionary.html', 'hebrew_blend_generator.html', 'flash_cards.html'].map((f) => [f, read(f) || '']);
  const vs = (re) => pages.map(([, t]) => [...new Set([...t.matchAll(re)].map((m) => m[1]))].join(','));
  const words = vs(/data\/hebrew_words\.json\?v=(\d+)/g), emo = vs(/data\/hebrew_emojis\.json\?v=(\d+)/g);
  const adult = pages.map(([, t]) => /hebrew_words_adult\.json\?v=\d+/.test(t));
  const sw = read('sw.js') || '';
  check('fetchers: one ?v= for the word list and one for the emoji list on all three pages', new Set(words).size === 1 && /^\d+$/.test(words[0]) && new Set(emo).size === 1 && /^\d+$/.test(emo[0]), { words, emo });
  check('fetchers: only the dictionary names the adult file, and sw.js precaches no data file', adult[0] && !adult[1] && !adult[2] && !/hebrew_words/.test(sw) && !/hebrew_emojis/.test(sw), { adult }); }

// ── rendered ─────────────────────────────────────────────────────────────────────────────────────────────────────
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.css': 'text/css' };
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

// One page: `lang`, `hold(url)` → ms to wait (or 'abort') before an own-origin request is let through, and
// `adultExtra` → { "<letters>": [entries] } added to the adult file this page is served.
async function open(file, { lang = 'en', hold = null, width = 1280, wait = true, adultExtra = null } = {}) {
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
    if (h) await new Promise((res) => setTimeout(res, h));
    if (adultExtra && u.includes('hebrew_words_adult')) {
      const data = JSON.parse(read('data/hebrew_words_adult.json'));
      for (const [k, es] of Object.entries(adultExtra)) data.words[k] = (data.words[k] || []).concat(es);
      return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(data) });
    }
    return r.continue();
  });
  await p.goto(`${BASE}/${file}`, { waitUntil: 'load' });
  if (wait) await ready(p);
  return { p, ctx, seen, adultFetches: () => seen.filter((u) => u.includes('hebrew_words_adult')).length };
}
const ready = async (p) => {
  await p.waitForFunction(() => typeof ALL_WORDS !== 'undefined' && typeof _wordsReady !== 'undefined' && _wordsReady && ALL_WORDS.length > 10000, null, { timeout: 30000 });
  await p.evaluate(() => document.querySelectorAll('.overlay.open').forEach((o) => o.classList.remove('open')));
};
const hasSwitch = (p) => p.evaluate(() => !!document.getElementById('hideAdultCb') && typeof setHideAdult === 'function');
// The checkbox sits in the Advanced panel, which starts folded: open it as a teacher would, then click the box itself.
// `mayBounce`: the page may tick the box again by itself at once (the file's request is refused) — a plain click
// there, because uncheck() reads the box after its click and throws "did not change its state" when the page won.
const box = async (p, on, mayBounce = false) => {
  await p.evaluate(() => { const cb = document.getElementById('hideAdultCb'); const panel = cb.closest('.panel'); if (panel && panel.classList.contains('collapsed')) panel.querySelector('.panel-title, .panel-header, h3, h2').click(); });
  await p.evaluate(() => { const cb = document.getElementById('hideAdultCb'); const panel = cb.closest('.panel'); if (panel) panel.classList.remove('collapsed'); });
  if (mayBounce) await p.click('#hideAdultCb');
  else if (on) await p.check('#hideAdultCb'); else await p.uncheck('#hideAdultCb');
};
const shown = (p) => p.waitForFunction(() => !hideAdult, null, { timeout: 15000 });
const snap = (p) => p.evaluate(() => ({ ticked: document.getElementById('hideAdultCb').checked, hide: hideAdult, total: ALL_WORDS.length, adult: ALL_WORDS.filter((w) => w.adult).length,
  chip: [...document.querySelectorAll('#filterChips [data-chip="adult"]')].map((b) => b.textContent), reset: getComputedStyle(document.getElementById('dictResetBtn')).display !== 'none',
  note: (() => { const el = document.getElementById('adultNote'); return el.hidden ? '' : el.textContent; })() }));
const find = async (p, q) => { await p.fill('#searchInput', q); await p.evaluate(() => onFilter()); await p.waitForTimeout(60);
  return p.evaluate(() => filtered.map((w) => ({ word: w.word, t: w.translation, adult: !!w.adult }))); };

const d = await open('hebrew_dictionary.html');
if (!(await hasSwitch(d.p))) {
  check('default: the dictionary has the "Hide adult words" switch', false, 'no #hideAdultCb / setHideAdult on this tree');
} else {
  const p = d.p;
  const s0 = await snap(p);
  check('default: ticked, the main list alone, no chip, no Reset, the adult file not requested', s0.ticked && s0.hide && s0.total === N_SHOWN && s0.adult === 0 && s0.chip.length === 0 && !s0.reset && d.adultFetches() === 0, { s0, N_SHOWN, fetches: d.adultFetches() });
  // clean: each hidden entry's own spelling, searched while hidden
  const leaks = await p.evaluate((bares) => { const out = []; const si = document.getElementById('searchInput');
    for (const b of bares) { si.value = b; onFilter(); if (filtered.some((w) => w.adult)) out.push(b); }
    si.value = ''; onFilter(); return out; }, [...new Set(HIDDEN.map((e) => e.bare).filter(Boolean))]);
  check('clean: hidden, no search for a hidden entry\'s spelling lists one', leaks.length === 0, leaks.slice(0, 8));
  const en = {}; for (const q of ['fuck', 'dildo', 'masturbat', 'cocaine', 'pornograph', 'horny']) en[q] = (await find(p, q)).length;
  // …and no meaning on the page says a rude term at all (whole words: "cockerel" and "Dickens" would not be hits)
  const said = await p.evaluate((src) => { const res = src.map((s) => new RegExp(s, 'i')); return ALL_WORDS.filter((w) => res.some((re) => re.test(w.translation))).map((w) => w.word + ' = ' + w.translation.slice(0, 50)); }, RUDE_TERMS);
  check('clean: hidden, English searches for their meanings find nothing, and no meaning on the page names one', Object.values(en).every((v) => v === 0) && said.length === 0, { en, said: said.slice(0, 6) });
  const kos = await find(p, 'כוס'), hamor = await find(p, 'חמור'), eggs = await find(p, 'ביצים');
  const tOf = (r, w) => (r.find((x) => x.word === w) || {}).t;
  check('clean: כוס lists כּוֹס first; חמור is a donkey; ביצים are eggs', kos[0] && kos[0].word === 'כּוֹס' && kos.every((x) => !hiddenWords.has(x.word)) && tOf(hamor, 'חֲמוֹר') === 'donkey' && /^eggs/.test(tOf(eggs, 'בֵּיצִים') || ''), { kos: kos.slice(0, 4), hamor: tOf(hamor, 'חֲמוֹר'), eggs: tOf(eggs, 'בֵּיצִים') });

  // untick
  await find(p, '');
  await box(p, false); await shown(p);
  const s1 = await snap(p);
  const kos1 = await find(p, 'כוס'), hamor1 = await find(p, 'חמור');
  check('untick: every hidden entry joins, a chip says so, Reset appears, one fetch', !s1.ticked && !s1.hide && s1.total === N_SHOWN + N_HIDDEN && s1.adult === N_HIDDEN && s1.chip.length === 1 && s1.chip[0] === EN['dictionary.chips.showing_adult'] && s1.reset && s1.note === '' && d.adultFetches() === 1, { s1, fetches: d.adultFetches() });
  check('untick: כוס now lists the hidden entries too; חמור shows both meanings', kos1.some((x) => x.adult && x.word === 'כּוּס') && kos1[0].word === 'כּוֹס' && tOf(hamor1, 'חֲמוֹר') === adultData.plain['חֲמוֹר'].shown && /^donkey \/ /.test(tOf(hamor1, 'חֲמוֹר')), { kos1: kos1.slice(0, 5), hamor: tOf(hamor1, 'חֲמוֹר') });
  const plainShown = await p.evaluate((plain) => ALL_WORDS.filter((w) => Object.prototype.hasOwnProperty.call(plain, w.word)).filter((w) => w.translation !== plain[w.word].shown || w.translationLower !== plain[w.word].shown.toLowerCase()).map((w) => w.word), adultData.plain);
  check('untick: every ordinary word shows the text the file gives it', plainShown.length === 0, plainShown);

  // retick
  await box(p, true);
  const s2 = await snap(p); const hamor2 = await find(p, 'חמור');
  const plainBack = await p.evaluate((plain) => ALL_WORDS.filter((w) => Object.prototype.hasOwnProperty.call(plain, w.word)).filter((w) => w.translation !== plain[w.word].plain).map((w) => w.word), list.plain);
  check('retick: hidden at once, every meaning back, chip and Reset gone', s2.ticked && s2.hide && s2.total === N_SHOWN && s2.adult === 0 && s2.chip.length === 0 && tOf(hamor2, 'חֲמוֹר') === 'donkey' && plainBack.length === 0, { s2, plainBack });
  await find(p, '');
  const s2b = await snap(p);
  await box(p, false); await shown(p);
  check('retick: the search cleared, Reset is hidden again; a second untick fetches nothing', !s2b.reset && d.adultFetches() === 1 && (await snap(p)).total === N_SHOWN + N_HIDDEN, { reset: s2b.reset, fetches: d.adultFetches() });

  // chip
  await p.evaluate(() => { const cb = document.getElementById('hideAdultCb'); cb.closest('.panel').classList.add('collapsed'); });
  await p.click('#filterChips [data-chip="adult"]');
  const opened = await p.evaluate(() => !document.getElementById('hideAdultCb').closest('.panel').classList.contains('collapsed'));
  await p.click('#filterChips .fchip-x[data-reset="adult"]');
  const s3 = await snap(p); const focus3 = await p.evaluate(() => document.activeElement && document.activeElement !== document.body);
  check('chip: its body opens the Advanced panel; its ✕ hides them, ticks the box and leaves the focus somewhere', opened && s3.ticked && s3.hide && s3.total === N_SHOWN && s3.chip.length === 0 && focus3, { opened, s3, focus3 });

  // reset
  await box(p, false); await shown(p);
  await p.click('#filterChips .fchip-reset');
  const s4 = await snap(p);
  await box(p, false); await shown(p);
  await p.click('#dictResetBtn');
  const s5 = await snap(p);
  check('reset: "Reset all" hides them; so does the toolbar\'s Reset filters', s4.ticked && s4.hide && s4.total === N_SHOWN && s4.chip.length === 0 && s5.ticked && s5.hide && s5.total === N_SHOWN && !s5.reset, { s4, s5 });

  // emojis
  const emojiOf = () => p.evaluate((listed) => ({ n: EMOJI_DATA.emojis.length, at: EMOJI_DATA.emojis.findIndex((e) => listed.includes(e.emoji)), adult: EMOJI_DATA.emojis.filter((e) => e.adult).length,
    shownN: emojiFiltered.length, tree: [...document.querySelectorAll('#emojiCatTree .emoji-cat-row.is-cat')].map((r) => r.textContent.replace(/\s+/g, ' ').trim()).join(' | ') }), list.emojis);
  await p.evaluate(() => { const cb = document.getElementById('emojiModeCb') || document.querySelector('input[onchange*="toggleEmojiMode"]'); if (cb) { cb.checked = true; cb.dispatchEvent(new Event('change', { bubbles: true })); } else toggleEmojiMode(true); });
  await p.waitForFunction(() => typeof EMOJI_DATA !== 'undefined' && EMOJI_DATA && emojiMode && typeof emojiFiltered !== 'undefined' && emojiFiltered.length > 100, null, { timeout: 20000 });
  const e0 = await emojiOf();
  await box(p, false); await shown(p);
  const e1 = await emojiOf(); const chipE = (await snap(p)).chip;
  await p.click('#filterChips .fchip-reset');
  const e2 = await emojiOf();
  const N_E = emojiData.emojis.length, AT = (adultData.emojis[0] || {}).at;
  check('emojis: the hidden picture is listed only while they are shown, at its own place', e0.n === N_E && e0.at === -1 && e0.adult === 0 && e1.n === N_E + adultData.emojis.length && e1.at === AT && e1.shownN === e0.shownN + adultData.emojis.length && chipE.length === 1, { e0: { n: e0.n, at: e0.at }, e1: { n: e1.n, at: e1.at, shownN: e1.shownN }, AT, chipE });
  check('emojis: the category count follows, and Reset all takes it back', e0.tree !== e1.tree && e2.tree === e0.tree && e2.n === N_E && e2.at === -1 && e2.shownN === e0.shownN, { was: e0.tree.slice(0, 160), shownTree: e1.tree.slice(0, 160), after: e2.tree.slice(0, 160) });
  await p.evaluate(() => { const cb = document.getElementById('emojiModeCb') || document.querySelector('input[onchange*="toggleEmojiMode"]'); if (cb) { cb.checked = false; cb.dispatchEvent(new Event('change', { bubbles: true })); } else toggleEmojiMode(false); });

  // shoresh — on a page of its own, served the adult file plus one made-up root (the list hides no root today)
  {
    const SOFIT = { 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' };   // the page spells a root's last letter in its plain form
    const rootOf = (e) => [...(e.bare || '').replace(/[^א-ת]/g, '')].map((c) => SOFIT[c] || c).join('');
    const FIX = { word: 'ז־ס־ע', bare: 'זסע', letters: ['ז', 'ס', 'ע'], uniqueLetters: ['ז', 'ס', 'ע'], translation: 'A root made up by this probe.', pos: 'root', translit: "z-s-'", era: 'Both' };
    const hiddenRoots = [...HIDDEN, FIX].filter((e) => e.pos === 'root').map(rootOf).filter((r) => r.length === 3 && !MAIN.some((m) => m.pos === 'root' && rootOf(m) === r));
    const sh = await open('hebrew_dictionary.html', { adultExtra: { 3: [{ at: 0, ...FIX }] } });
    const q = sh.p;
    const rootChips = () => q.evaluate(() => [...document.querySelectorAll('#shoreshChips .shoresh-chip')].map((b) => b.textContent.replace(/[^א-ת]/g, '')));
    await q.evaluate(() => setDictMode('shoresh')); await q.waitForTimeout(300);
    const r0 = await rootChips();
    await box(q, false); await shown(q); await q.waitForTimeout(100);
    const r1 = await rootChips(); const total1 = (await snap(q)).total;
    await q.evaluate(() => resetDictFilters()); await q.waitForTimeout(300);
    const r2 = await rootChips(); const s6 = await snap(q);
    check('shoresh: a hidden root is among the root chips only while they are shown', hiddenRoots.includes('זסע') && total1 === N_SHOWN + N_HIDDEN + 1 && r0.length > 500 && hiddenRoots.every((r) => !r0.includes(r)) && hiddenRoots.every((r) => r1.includes(r)) && r1.length === r0.length + hiddenRoots.length && s6.hide && hiddenRoots.every((r) => !r2.includes(r)) && r2.length === r0.length, { hiddenRoots, total1, r0: r0.length, r1: r1.length, r2: r2.length, hide: s6.hide });
    await sh.ctx.close();
  }

  // state
  await find(p, '');
  await p.waitForTimeout(1300);   // the remembered search's 1 s debounce
  const before = await p.evaluate(() => ({ state: JSON.stringify(getDictState()), link: serializeDictState(), ls: JSON.stringify(Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)])), url: location.href }));
  await box(p, false); await shown(p);
  await p.waitForTimeout(1300);
  const during = await p.evaluate(() => ({ state: JSON.stringify(getDictState()), link: serializeDictState(), ls: JSON.stringify(Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)])), url: location.href }));
  check('state: the same state, share link, address and localStorage ticked and unticked', before.state === during.state && before.link === during.link && before.ls === during.ls && before.url === during.url && !/adult/i.test(during.state), { state: before.state === during.state, link: before.link === during.link, ls: before.ls === during.ls, url: before.url === during.url });
  await p.fill('#searchInput', 'כוס'); await p.evaluate(() => onFilter()); await p.waitForTimeout(1300);
  const link = await p.evaluate(() => serializeDictState());
  await p.reload({ waitUntil: 'load' }); await ready(p);
  const s7 = await snap(p);
  await p.goto(link, { waitUntil: 'load' }); await ready(p);
  const s8 = await snap(p); const linked = await p.evaluate(() => ({ q: document.getElementById('searchInput').value, any: filtered.some((w) => w.adult), n: filtered.length }));
  check('state: a reload comes back ticked; a link copied while they were shown opens with them hidden', s7.ticked && s7.hide && s7.total === N_SHOWN && s7.chip.length === 0 && /\?s=/.test(link) && s8.ticked && s8.hide && s8.total === N_SHOWN && linked.q === 'כוס' && !linked.any && linked.n > 0, { s7, link: link.slice(-40), s8, linked });

  // bulk
  await find(p, 'כוס');
  await box(p, false); await shown(p);
  const b1 = await p.evaluate(() => { onFilter(); selectAllMatching(); return { size: bulkSelected.size, adult: [...bulkSelected.values()].filter((en) => en.w && en.w.adult).length, lines: document.getElementById('bulkTextarea').value.split('\n').filter(Boolean).length }; });
  await box(p, true);
  const b2 = await p.evaluate(() => ({ size: bulkSelected.size, adult: [...bulkSelected.values()].filter((en) => en.w && en.w.adult).length, lines: document.getElementById('bulkTextarea').value.split('\n').filter(Boolean).length }));
  check('bulk: a hidden entry leaves the Bulk Copy picks when the box is ticked again; the rest stay', b1.adult > 0 && b1.lines === b1.size && b2.adult === 0 && b2.size === b1.size - b1.adult && b2.lines === b2.size && b2.size > 0, { b1, b2 });
}
await d.ctx.close();

{ // failure, then a retry that works
  let block = true;
  const f = await open('hebrew_dictionary.html', { hold: (u) => (u.includes('hebrew_words_adult') && block ? 'abort' : 0) });
  if (await hasSwitch(f.p)) {
    await box(f.p, false, true);
    await f.p.waitForFunction(() => document.getElementById('hideAdultCb').checked && !document.getElementById('adultNote').hidden && document.getElementById('adultNote').getAttribute('data-i18n') === 'dictionary.adult.load_failed', null, { timeout: 15000 }).catch(() => {});
    await f.p.waitForTimeout(200);
    const s = await snap(f.p); const role = await f.p.evaluate(() => ({ visible: document.getElementById('adultNote').getClientRects().length > 0, said: document.getElementById('a11yStatus').textContent, focus: document.activeElement && document.activeElement.id }));
    check('failure: the box ticks itself again and the note says why, aloud too; nothing is shown', s.ticked && s.hide && s.total === N_SHOWN && s.adult === 0 && s.chip.length === 0 && s.note === EN['dictionary.adult.load_failed'] && role.visible && role.said === EN['dictionary.adult.load_failed'] && role.focus === 'hideAdultCb', { s, role });
    // a second failure is spoken again: the live region is emptied first
    const spoken = []; await f.p.exposeFunction('__said', (t) => spoken.push(t));
    await f.p.evaluate(() => new MutationObserver(() => window.__said(document.getElementById('a11yStatus').textContent)).observe(document.getElementById('a11yStatus'), { childList: true, characterData: true, subtree: true }));
    await box(f.p, false, true); await f.p.waitForTimeout(600);
    check('failure: a second failed try is spoken again', spoken.filter((t) => t === EN['dictionary.adult.load_failed']).length === 1 && spoken.includes('') && (await snap(f.p)).ticked, spoken);
    block = false;
    await box(f.p, false); await shown(f.p).catch(() => {});
    const t = await snap(f.p);
    check('failure: a later untick tries again and shows them, the note gone', !t.ticked && !t.hide && t.total === N_SHOWN + N_HIDDEN && t.note === '' && t.chip.length === 1, t);
  } else check('failure: the switch exists', false, 'no switch');
  await f.ctx.close();
}
{ // loading
  const l = await open('hebrew_dictionary.html', { hold: (u) => (u.includes('hebrew_words_adult') ? 900 : 0) });
  if (await hasSwitch(l.p)) {
    await box(l.p, false);
    const mid = await snap(l.p);
    await box(l.p, true);
    await l.p.waitForTimeout(1500);
    const end = await snap(l.p);
    check('loading: the note says Loading… while the file is on its way; ticked again first, nothing is shown', mid.note === EN['dictionary.toolbar.loading'] && mid.hide && !mid.ticked && end.ticked && end.hide && end.total === N_SHOWN && end.note === '' && end.chip.length === 0 && l.adultFetches() === 1, { mid, end });
  } else check('loading: the switch exists', false, 'no switch');
  await l.ctx.close();
}
{ // early: unticked before the word list has arrived
  const e = await open('hebrew_dictionary.html', { hold: (u) => (/hebrew_words\.json/.test(u) ? 1500 : 0), wait: false });
  if (await hasSwitch(e.p)) {
    const early = await e.p.evaluate(() => ({ ready: _wordsReady, n: ALL_WORDS.length }));
    await e.p.evaluate(() => document.querySelectorAll('.overlay.open').forEach((o) => o.classList.remove('open')));
    await box(e.p, false);
    await ready(e.p); await shown(e.p).catch(() => {});
    await e.p.waitForTimeout(200);
    const s = await snap(e.p);
    check('early: unticked before the word list arrived, the entries are there once it has', !early.ready && !s.ticked && !s.hide && s.total === N_SHOWN + N_HIDDEN && s.adult === N_HIDDEN && s.chip.length === 1, { early, s });
  } else check('early: the switch exists', false, 'no switch');
  await e.ctx.close();
}
{ // hebrew
  let block = true;
  const h = await open('hebrew_dictionary.html', { lang: 'he', width: 800, hold: (u) => (u.includes('hebrew_words_adult') && block ? 'abort' : 0) });
  if (await hasSwitch(h.p)) {
    await h.p.waitForFunction(() => document.documentElement.lang === 'he', null, { timeout: 10000 }).catch(() => {});
    await h.p.evaluate(() => { const sb = document.getElementById('sidebar'); if (sb && typeof openSidebar === 'function' && !sb.classList.contains('open')) openSidebar(); });
    const text = await h.p.evaluate(() => ({ label: document.querySelector('.adult-row [data-i18n="dictionary.adult.hide"]').textContent, hint: document.getElementById('hideAdultHint').textContent }));
    await h.p.evaluate(() => setHideAdult(false));
    await h.p.waitForFunction(() => !document.getElementById('adultNote').hidden && document.getElementById('adultNote').getAttribute('data-i18n') === 'dictionary.adult.load_failed', null, { timeout: 15000 }).catch(() => {});
    const failed = (await snap(h.p)).note;
    block = false;
    await h.p.evaluate(() => setHideAdult(false)); await shown(h.p).catch(() => {});
    const chip = (await snap(h.p)).chip;
    const heb = (s) => /[א-ת]/.test(s || '') && !/[A-Za-z]{3}/.test(s || '');
    check('hebrew: the label, the hint, the failure note and the chip are the Hebrew strings', text.label === HE['dictionary.adult.hide'] && text.hint === HE['dictionary.adult.hint'] && failed === HE['dictionary.adult.load_failed'] && chip[0] === HE['dictionary.chips.showing_adult'] && [text.label, text.hint, failed, chip[0]].every(heb), { text, failed, chip });
  } else check('hebrew: the switch exists', false, 'no switch');
  await h.ctx.close();
}
{ // the other tools read the main list alone
  const g = await open('hebrew_blend_generator.html', { wait: false });
  const gen = await g.p.evaluate(async (listed) => { await ensureRealWords(); const m = await loadEmojiMap(); return { n: REAL_WORDS.length, words: REAL_WORDS.map((w) => w.heb), emoji: [...m.values()].some((x) => listed.includes(x)) }; }, list.emojis || []);
  check('tools: the generator\'s Real Words is the main list: no hidden entry, no request for the adult file', hideSet.size > 40 && gen.n === N_MAIN && !gen.words.some((w) => hiddenWords.has(w) || hideSet.has(w)) && g.adultFetches() === 0 && !gen.emoji, { n: gen.n, N_MAIN, hit: gen.words.filter((w) => hiddenWords.has(w) || hideSet.has(w)).slice(0, 5), fetches: g.adultFetches(), emoji: gen.emoji });
  await g.ctx.close();
  const c = await open('flash_cards.html', { wait: false });
  const fc = await c.p.evaluate(async (listed) => { await fetchAllWordsData(); await fetchEmojiData(); const all = Object.values(ALL_WORDS_DATA).flat(); return { n: all.length, words: all.map((w) => w.word), emoji: EMOJI_DATA.emojis.some((e) => listed.includes(e.emoji)) }; }, list.emojis || []);
  check('tools: the Flash Cards\' dictionary source is the main list: no hidden entry, no request for the adult file', hideSet.size > 40 && fc.n === N_MAIN && !fc.words.some((w) => hiddenWords.has(w) || hideSet.has(w)) && c.adultFetches() === 0 && !fc.emoji, { n: fc.n, N_MAIN, hit: fc.words.filter((w) => hiddenWords.has(w) || hideSet.has(w)).slice(0, 5), fetches: c.adultFetches(), emoji: fc.emoji });
  await c.ctx.close();
}
check('no page errors', errs.length === 0, errs.slice(0, 4));
await browser.close(); server.close();
console.log(`\n${n - fail}/${n} cells pass`);
process.exit(fail ? 1 : 0);
