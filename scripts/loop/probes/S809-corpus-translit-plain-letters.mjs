#!/usr/bin/env node
// S809 — the word corpus's transliterations use the suite's plain letters. 352 of data/hebrew_words.json's 13,081
// entries carried academic or IPA spellings that the dictionary's cards, Flash Cards and the generator print as they
// stand: "šévet" for שֶׁבֶת, "ʔɔrɔḏ" for אָרָד, "gēṭ" for גֵּט, "ẖošen" for חֹשֶׁן, and 122 roots spelt "ʾ-b-d" or "b-ṭ-l"
// beside 150 plain ones ("d-sh-'"). Folded to the corpus's own convention: sh, kh, ts, t, v, an apostrophe for a vocal
// shva and for alef / ayin inside a word (none at a word's start), k for qof in words (roots keep q, as the plain ones
// do), stress acutes kept on vowels.
//
//   node scripts/loop/probes/S809-corpus-translit-plain-letters.mjs     exit 1 on a failure
//   ROOT=<a git archive of the tree> runs it on another copy (the control: the tree before S809 fails).
//
// Static: no transliteration holds a character outside ASCII once NFD and the acute are set aside, but for the
// punctuation in ALLOW (’ ״ –, four entries). The three pages that fetch the corpus use one ?v= value. In the page: the
// dictionary searched for "Dill" shows the card's transliteration "shévet".
import pkg from '/opt/node22/lib/node_modules/playwright/index.js';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const { chromium } = pkg;
const ROOT = process.env.ROOT || path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..', '..');
const notes = [];
const ALLOW = /[’״–]/g;
const d = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/hebrew_words.json'), 'utf8'));
// …and the entries the dictionary alone fetches (S833: the dictionary-only words and the hidden adult words, each in a
// file of its own beside the word list); a tree without those files reads the word list alone.
const side = f => { try { return Object.values(JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8')).words || {}).flat(); } catch (e) { return []; } };
const all = Object.values(d).flat().concat(side('data/hebrew_words_dictionary_only.json'), side('data/hebrew_words_adult.json'));
const bad = all.filter(w => typeof w.translit === 'string' && /[^\x00-\x7F]/.test(w.translit.normalize('NFD').replace(/́/g, '').replace(ALLOW, '')));
if (all.length < 12000) notes.push(`corpus read ${all.length} entries — expected about 13,000`);
if (bad.length) notes.push(`${bad.length} transliterations hold letters outside the plain set, e.g. ${bad.slice(0, 6).map(w => w.translit).join(' | ')}`);
const vs = ['flash_cards.html', 'hebrew_blend_generator.html', 'hebrew_dictionary.html'].map(f => (fs.readFileSync(path.join(ROOT, f), 'utf8').match(/hebrew_words\.json\?v=(\d+)/) || [])[1]);
if (vs.includes(undefined) || new Set(vs).size !== 1) notes.push(`the fetchers disagree on ?v=: ${vs.join(', ')}`);
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.css': 'text/css' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch();
const ctx = await browser.newContext({ serviceWorkers: 'block' });
await ctx.addInitScript(() => { try { localStorage.setItem('hebrewBlender_lang', 'en'); } catch (e) {} });
const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(e.message));
await page.route('**/*', r => { const u = r.request().url(); return (u.startsWith(BASE) || u.startsWith('data:') || u.startsWith('blob:')) ? r.continue() : r.abort(); });
try {
  await page.goto(`${BASE}/hebrew_dictionary.html`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.querySelectorAll('.word-card').length > 0, null, { timeout: 30000 });
  await page.fill('#searchInput', 'Dill');
  await page.waitForFunction(() => [...document.querySelectorAll('.word-card')].some(c => c.textContent.includes('שֶׁבֶת')), null, { timeout: 10000 });
  const t = await page.evaluate(() => [...document.querySelectorAll('.word-card')].find(c => c.textContent.includes('שֶׁבֶת')).innerText);
  if (!/\bshévet\b/.test(t)) notes.push(`the dictionary's dill card reads "${t.replace(/\s+/g, ' ').slice(0, 60)}", not "shévet"`);
} catch (e) { notes.push('page: ' + e.message.split('\n')[0]); }
if (errors.length) notes.push(`page errors: ${errors.join(' | ')}`);
await browser.close(); server.close();
console.log(notes.length ? 'FAIL\n  - ' + notes.join('\n  - ') : `ok — ${all.length} entries plain, one ?v=${vs[0]}, the dill card reads shévet`);
process.exit(notes.length ? 1 : 0);
