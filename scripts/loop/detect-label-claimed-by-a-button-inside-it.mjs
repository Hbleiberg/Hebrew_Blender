#!/usr/bin/env node
// Detector for the loop pattern `label-claimed-by-a-button-inside-it` (docs/reference/loop-patterns.md).
//
// Shape: a <label> without `for` wraps its field, and a button (a "?" help button, a reset) sits inside the label before
// the field. A label names its first labelable descendant, and a button is labelable — so the label belongs to the
// button: the field has no accessible name (a screen reader says only "combo box"), and a click on the label's words
// presses the button instead of focusing the field. Fix shape: `for="<the field's id>"` on the label (an explicit `for`
// wins over the first descendant) and `aria-labelledby` on the field pointing at the label's own words, so the
// button's name stays out of the field's.
//
// Static: every root page and every js/ module is read as text (script-built markup counts), each <label>…</label>
// without `for` and without a nested label is taken, and its labelable children are read in order (button, input —
// never type=hidden — select, textarea, meter, output, progress). A hit: the first is a button and a field follows.
// Exit 1 on hits.
//   --json   { id, hits: [{ file, line, note }], measured, delta }
//   --plant  runs the same reading over a planted label and must report it (exit 1 if not)
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ID = 'label-claimed-by-a-button-inside-it';
const root = process.env.ROOT || join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const JSON_OUT = process.argv.includes('--json');
const PLANT = process.argv.includes('--plant');

const LABEL = /<label\b([^>]*)>((?:(?!<label\b)[\s\S]){0,1500}?)<\/label>/g;
const CHILD = /<(button|input|select|textarea|meter|output|progress)\b([^>]*)>/g;
function read(src) {
  const out = []; let labels = 0;
  for (const m of src.matchAll(LABEL)) {
    labels++;
    if (/\bfor\s*=/.test(m[1])) continue;
    const kids = [...m[2].matchAll(CHILD)].filter(k => !(k[1] === 'input' && /type\s*=\s*["']?hidden/.test(k[2])));
    if (kids.length < 2 || kids[0][1] !== 'button') continue;
    const field = kids.slice(1).find(k => k[1] !== 'button');
    if (!field) continue;
    const id = (field[2].match(/\bid\s*=\s*["']([^"']+)/) || [])[1];
    out.push({ line: src.slice(0, m.index).split('\n').length, note: `the label names its button, not <${field[1]}${id ? ' id="' + id + '"' : ''}>` });
  }
  return { hits: out, labels };
}

let hits = [], measured = 0;
if (PLANT) {
  const r = read('<div>\n<label class="fld"><span>License <button type="button" class="fld-help">?</button></span>\n<select id="planted"><option>a</option></select></label>\n</div>');
  const clean = read('<label class="fld" for="planted"><span>License <button type="button">?</button></span><select id="planted"></select></label><label><input type="checkbox"> On</label>');
  const ok = r.hits.length === 1 && r.hits[0].line === 2 && clean.hits.length === 0;
  if (JSON_OUT) console.log(JSON.stringify({ id: ID, plant: ok }));
  else console.log(`${ID} --plant: ${ok ? 'the planted label is reported, its fixed twin is not' : 'NOT reported — the detector is blind'}`);
  process.exit(ok ? 0 : 1);
}
const files = [...readdirSync(root).filter(f => f.endsWith('.html')), ...(existsSync(join(root, 'js')) ? readdirSync(join(root, 'js')).filter(f => f.endsWith('.js')).map(f => 'js/' + f) : [])].sort();
for (const file of files) {
  const r = read(readFileSync(join(root, file), 'utf8'));
  measured += r.labels;
  for (const h of r.hits) hits.push({ file, ...h });
}
if (JSON_OUT) console.log(JSON.stringify({ id: ID, hits, measured, delta: hits.length }));
else {
  for (const h of hits) console.log(`${h.file}:${h.line}  ${h.note}`);
  console.log(`${ID}: ${hits.length} hit${hits.length === 1 ? '' : 's'} over ${measured} labels in ${files.length} files.`);
}
process.exit(hits.length ? 1 : 0);
