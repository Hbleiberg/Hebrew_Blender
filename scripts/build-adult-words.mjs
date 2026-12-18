#!/usr/bin/env node
/**
 * build-adult-words.mjs — keep the dictionary's adult words out of the word list every tool reads: the ones its
 * "Hide adult words" switch hides, and the ones it shows but no worksheet or deck may draw.
 *
 * source-data/adult-words.json is the only hand-edited copy of the choice: which entries are hidden, which are shown
 * by the dictionary alone, and the everyday meaning of each ordinary word whose one stored meaning was a rude or adult
 * sense. This script makes the four data files agree with it:
 *
 *   data/hebrew_words.json         the list every tool fetches (the dictionary, the generator's Real Words, the
 *                                  Flash Cards). It never holds a hidden or a dictionary-only entry, and an ordinary
 *                                  word shows its everyday meaning — so a worksheet or a deck can never draw one,
 *                                  whatever a page does.
 *   data/hebrew_words_dictionary_only.json
 *                                  fetched by the dictionary alone, at every load:
 *                                    { v, words:  { "<letters>": [ { at, …the entry } ] } }
 *                                  `at` is the entry's place in the list the dictionary shows with the switch on
 *                                  (the word list plus these entries; the hidden ones are not counted).
 *   data/hebrew_words_adult.json   fetched by the dictionary alone, and only when the switch is turned off:
 *                                    { v, words:  { "<letters>": [ { at, …the entry } ] },
 *                                         plain:  { "<word>": { was, shown[, wasPos] } },
 *                                         emojis: [ { at, …the emoji entry } ] }
 *                                  `at` is the entry's place in its full list; `was` the meaning the list held before,
 *                                  `shown` what the dictionary shows for that word while adult words are shown.
 *   data/hebrew_emojis.json        the emoji list (the dictionary's and the Flash Cards' emoji modes, the generator's
 *                                  Matching). It never holds a hidden picture.
 *
 * Each run first puts the full lists back together (every dictionary-only entry, then every hidden entry, at the place
 * its `at` records; every plain word's earlier meaning restored) and then splits them again by the list. So it can be
 * run any number of times, the result never depends on what the files held before, and an entry taken off the list
 * returns to exactly where it was.
 *
 *   node scripts/build-adult-words.mjs           rewrite the data files that differ
 *   node scripts/build-adult-words.mjs --check   write nothing; exit 1 if a file differs from what the list builds
 *
 * After a run that wrote a file: bump that file's ?v= on every page that fetches it (the same value everywhere — the
 * /data/ cache is keyed by the exact address), run node scripts/build-kern-pairs.mjs --check if the word list changed,
 * and bump VERSION in sw.js. No dependencies; paths come from this file's own location.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LIST = path.join(ROOT, 'source-data', 'adult-words.json');
const MAIN = path.join(ROOT, 'data', 'hebrew_words.json');
const ONLY = path.join(ROOT, 'data', 'hebrew_words_dictionary_only.json');
const ADULT = path.join(ROOT, 'data', 'hebrew_words_adult.json');
const EMOJI = path.join(ROOT, 'data', 'hebrew_emojis.json');
const rel = (p) => path.relative(ROOT, p);

const die = (msg) => { console.error('build-adult-words: ' + msg); process.exit(1); };

const args = process.argv.slice(2);
for (const a of args) if (a !== '--check') die(`unknown argument ${a} (use --check, or nothing)`);
const CHECK = args.includes('--check');

function readJson(p, optional) {
  let raw;
  try { raw = fs.readFileSync(p, 'utf8'); } catch (e) { if (optional && e.code === 'ENOENT') return { raw: null, data: null }; die(`cannot read ${rel(p)}: ${e.message}`); }
  try { return { raw, data: JSON.parse(raw) }; } catch (e) { die(`${rel(p)} is not valid JSON: ${e.message}`); }
}
const isObj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);

/* The word list is compact JSON whose letter-count keys are NOT in number order, and a parsed object hands number-like
   keys back sorted. The order is read off the text, and the file is written key by key, so a run changes only the
   entries it must. */
function mainKeyOrder(raw, data) {
  const order = [...raw.matchAll(/(?:^\{|\],)"(\d+)":\[/g)].map((m) => m[1]);
  const keys = Object.keys(data);
  if (order.length !== keys.length || new Set(order).size !== order.length || keys.some((k) => !order.includes(k))) die(`${rel(MAIN)}: cannot read the order of its letter-count keys`);
  return order;
}
const writeMain = (data, order) => '{' + order.map((k) => JSON.stringify(k) + ':' + JSON.stringify(data[k])).join(',') + '}';
const writeEmoji = (data) => JSON.stringify(data, null, 2);
const writeAdult = (data) => JSON.stringify(data) + '\n';
const writeOnly = (data) => JSON.stringify(data) + '\n';

// ── read ─────────────────────────────────────────────────────────────────────────────────────────────────────────
const list = readJson(LIST).data;
const main = readJson(MAIN);
const only = readJson(ONLY, true);
const adult = readJson(ADULT, true);
const emoji = readJson(EMOJI);

if (!isObj(main.data) || Object.values(main.data).some((v) => !Array.isArray(v))) die(`${rel(MAIN)}: expected an object of arrays`);
const order = mainKeyOrder(main.raw, main.data);
if (writeMain(main.data, order) !== main.raw) die(`${rel(MAIN)}: is not in the compact form this script writes — a run would rewrite the whole file`);
if (!isObj(emoji.data) || !Array.isArray(emoji.data.emojis)) die(`${rel(EMOJI)}: expected { categories, emojis: [] }`);
if (writeEmoji(emoji.data) !== emoji.raw) die(`${rel(EMOJI)}: is not in the two-space form this script writes — a run would rewrite the whole file`);
if (adult.data && (!isObj(adult.data) || !isObj(adult.data.words) || !isObj(adult.data.plain) || !Array.isArray(adult.data.emojis))) die(`${rel(ADULT)}: expected { v, words: {}, plain: {}, emojis: [] }`);
if (only.data && (!isObj(only.data) || !isObj(only.data.words))) die(`${rel(ONLY)}: expected { v, words: {} }`);

// ── the list ─────────────────────────────────────────────────────────────────────────────────────────────────────
if (!isObj(list) || !isObj(list.hide) || !isObj(list.dictionaryOnly) || !isObj(list.plain) || !Array.isArray(list.emojis)) die(`${rel(LIST)}: expected { hide: { <heading>: [] }, dictionaryOnly: { <heading>: [] }, plain: {}, emojis: [] }`);
// The words a section names, under whatever headings it keeps them.
function namesOf(section) {
  const out = [];
  for (const [heading, words] of Object.entries(list[section])) {
    if (!Array.isArray(words) || words.some((w) => typeof w !== 'string' || !w)) die(`${rel(LIST)}: ${section}.${heading} must be a list of words`);
    out.push(...words);
  }
  if (new Set(out).size !== out.length) die(`${rel(LIST)}: listed twice under ${section}: ${out.filter((w, i) => out.indexOf(w) !== i).join(', ')}`);
  return out;
}
const hide = namesOf('hide'), dictOnly = namesOf('dictionaryOnly');
const hideSet = new Set(hide), onlySet = new Set(dictOnly);
for (const w of dictOnly) if (hideSet.has(w)) die(`${rel(LIST)}: "${w}" is under both hide and dictionaryOnly`);
for (const [w, p] of Object.entries(list.plain)) {
  if (!isObj(p) || typeof p.plain !== 'string' || !p.plain.trim()) die(`${rel(LIST)}: plain["${w}"] needs a "plain" meaning`);
  if ('pos' in p && (typeof p.pos !== 'string' || !p.pos)) die(`${rel(LIST)}: plain["${w}"].pos must be a part of speech`);
  if ('shown' in p && (typeof p.shown !== 'string' || !p.shown.trim())) die(`${rel(LIST)}: plain["${w}"].shown must be text`);
  if (hideSet.has(w)) die(`${rel(LIST)}: "${w}" is under both hide and plain`);
  if (onlySet.has(w)) die(`${rel(LIST)}: "${w}" is under both dictionaryOnly and plain`);
}
if (list.emojis.some((e) => typeof e !== 'string' || !e) || new Set(list.emojis).size !== list.emojis.length) die(`${rel(LIST)}: emojis must be a list of different emoji`);

// ── 1. the full lists, as they were before any split ─────────────────────────────────────────────────────────────
const full = {};
for (const k of order) full[k] = main.data[k].slice();
{
  // A word list rebuilt whole (from its CSV, say) holds the moved entries again; putting a side file's copies back
  // beside them would double each one. Say so, with the way out, rather than fail later on "names 2 entries".
  const inMain = new Set();
  for (const k of order) for (const e of main.data[k]) if (isObj(e) && typeof e.word === 'string') inMain.add(e.word);
  for (const [file, data, reset] of [[ONLY, only.data, 'set "words" in it to {}'], [ADULT, adult.data, 'set "words" and "plain" in it to {} (keep "emojis")']]) {
    if (!data) continue;
    const both = Object.values(data.words).flat().filter((e) => isObj(e) && inMain.has(e.word)).map((e) => e.word);
    if (both.length) die(`${both.length === 1 ? 'an entry is' : both.length + ' entries are'} in both ${rel(MAIN)} and ${rel(file)} (${both.slice(0, 4).join(', ')}${both.length > 4 ? ', …' : ''}).\nIf the word list was rebuilt whole, ${reset} and run again; if one entry was put back by hand, take it out of the word list.`);
  }
}
// A side file's entries, back where they were: `at` is each one's place in the list that file was split from, so its
// entries go in from the lowest `at` up.
function putBack(file, words) {
  for (const [k, entries] of Object.entries(words)) {
    if (!Array.isArray(entries)) die(`${rel(file)}: words["${k}"] must be a list`);
    if (!full[k]) die(`${rel(file)}: words["${k}"] has no list of that length in ${rel(MAIN)}`);
    for (const e of entries.slice().sort((a, b) => (isObj(a) && isObj(b) ? a.at - b.at : 0))) {
      if (!isObj(e) || !Number.isInteger(e.at) || e.at < 0 || e.at > full[k].length) die(`${rel(file)}: an entry under "${k}" has no usable "at"`);
      const { at, ...entry } = e;
      full[k].splice(at, 0, entry);
    }
  }
}
// The dictionary-only entries first: their `at` counts the list the dictionary shows with the switch on, which the
// hidden entries (whose `at` counts the full list) are then put back into.
if (only.data) putBack(ONLY, only.data.words);
if (adult.data) putBack(ADULT, adult.data.words);
const byWord = new Map();
for (const k of order) for (let i = 0; i < full[k].length; i++) {
  const e = full[k][i];
  if (!isObj(e) || typeof e.word !== 'string') die(`${rel(MAIN)}: an entry under "${k}" has no "word"`);
  (byWord.get(e.word) || byWord.set(e.word, []).get(e.word)).push({ k, i });
}
if (adult.data) {
  for (const [w, p] of Object.entries(adult.data.plain)) {
    const at = byWord.get(w);
    if (!at || at.length !== 1 || !isObj(p) || typeof p.was !== 'string') die(`${rel(ADULT)}: plain["${w}"] does not name one entry with its earlier meaning`);
    const e = full[at[0].k][at[0].i];
    full[at[0].k][at[0].i] = { ...e, translation: p.was, ...(typeof p.wasPos === 'string' ? { pos: p.wasPos } : {}) };
  }
}
const fullEmojis = emoji.data.emojis.slice();
if (adult.data) {
  for (const e of adult.data.emojis.slice().sort((a, b) => a.at - b.at)) {
    if (!isObj(e) || !Number.isInteger(e.at) || e.at < 0 || e.at > fullEmojis.length) die(`${rel(ADULT)}: an emoji has no usable "at"`);
    const { at, ...entry } = e;
    fullEmojis.splice(at, 0, entry);
  }
}

// ── 2. every listed word names exactly one entry ─────────────────────────────────────────────────────────────────
for (const w of [...hide, ...dictOnly, ...Object.keys(list.plain)]) {
  const at = byWord.get(w);
  if (!at) die(`${rel(LIST)}: "${w}" is not in the word list (the spelling must match the list's, vowels included)`);
  if (at.length !== 1) die(`${rel(LIST)}: "${w}" names ${at.length} entries of the word list — this script needs one`);
}
for (const em of list.emojis) {
  const n = fullEmojis.filter((e) => e && e.emoji === em).length;
  if (n !== 1) die(`${rel(LIST)}: emoji ${em} names ${n} entries of the emoji list — this script needs one`);
}

// ── 3. split ─────────────────────────────────────────────────────────────────────────────────────────────────────
const shownFor = (p, was) => p.shown || (was.toLowerCase().includes(p.plain.toLowerCase()) ? was : p.plain + ' / ' + was);
const outMain = {}, outOnly = {}, outWords = {}, outPlain = {};
let nHidden = 0, nOnly = 0;
for (const k of order) {
  outMain[k] = [];
  let shown = 0;   // the entry's place in the list the dictionary shows with the switch on: hidden entries are not counted
  full[k].forEach((e, i) => {
    if (hideSet.has(e.word)) { (outWords[k] || (outWords[k] = [])).push({ at: i, ...e }); nHidden++; return; }
    const at = shown++;
    if (onlySet.has(e.word)) { (outOnly[k] || (outOnly[k] = [])).push({ at, ...e }); nOnly++; return; }
    const p = list.plain[e.word];
    if (!p) { outMain[k].push(e); return; }
    const posChanged = typeof p.pos === 'string' && p.pos !== e.pos;
    outPlain[e.word] = { was: e.translation, shown: shownFor(p, e.translation), ...(posChanged ? { wasPos: e.pos } : {}) };
    outMain[k].push({ ...e, translation: p.plain, ...(posChanged ? { pos: p.pos } : {}) });
  });
}
const emojiSet = new Set(list.emojis);
const outEmojis = [], outAdultEmojis = [];
fullEmojis.forEach((e, i) => { if (e && emojiSet.has(e.emoji)) outAdultEmojis.push({ at: i, ...e }); else outEmojis.push(e); });

const files = [
  [MAIN, writeMain(outMain, order), main.raw],
  [ONLY, writeOnly({ v: 1, words: outOnly }), only.raw],
  [ADULT, writeAdult({ v: 1, words: outWords, plain: outPlain, emojis: outAdultEmojis }), adult.raw],
  [EMOJI, writeEmoji({ ...emoji.data, emojis: outEmojis }), emoji.raw],
];
const stale = files.filter(([, now, was]) => now !== was);
const nMain = order.reduce((n, k) => n + outMain[k].length, 0);
const summary = `${nMain.toLocaleString('en-US')} words in the list every tool reads; ${nOnly} more shown by the dictionary alone; ${nHidden} hidden, ${Object.keys(outPlain).length} shown with an everyday meaning, ${outAdultEmojis.length} emoji hidden`;

if (CHECK) {
  if (stale.length) die('--check: out of date with source-data/adult-words.json: ' + stale.map(([p]) => rel(p)).join(', ') + '.\nRun node scripts/build-adult-words.mjs, then bump each changed file\'s ?v= on every page that fetches it, and VERSION in sw.js.');
  console.log('build-adult-words: up to date — ' + summary + '.');
} else {
  for (const [p, now] of stale) fs.writeFileSync(p, now);
  console.log('build-adult-words: ' + (stale.length ? 'wrote ' + stale.map(([p]) => rel(p)).join(', ') : 'nothing to write') + ' — ' + summary + '.');
  if (stale.length) console.log('  Next: bump each changed file\'s ?v= on every page that fetches it (the same value everywhere), run\n  node scripts/build-kern-pairs.mjs --check if the word list changed, and bump VERSION in sw.js.');
}
