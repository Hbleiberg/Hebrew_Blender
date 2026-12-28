#!/usr/bin/env node
// Pass E's shape-drift arm: an API that still answers, with another shape, fails no request and shows no error.
// scripts/loop/fixtures/api-shapes.json holds, per endpoint, a trimmed answer and every field a page's parser reads.
//
//   node scripts/loop/check-api-shapes.mjs           offline: every reader still calls its endpoint and still holds the
//                                                    code named in `read`, no page calls an endpoint of these hosts that
//                                                    the file does not list, and the trimmed answers satisfy the fields
//   node scripts/loop/check-api-shapes.mjs --plant   the control: each field dropped from its answer must be reported
//   node scripts/loop/check-api-shapes.mjs --live    one GET per endpoint (public test values, no user data), checked the
//                                                    same way; an endpoint that does not answer 200 is SKIP, never a pass
// A path is dotted keys, `[]` every member, `[key=value]` the members that match; an empty selection is a miss.
// Exit 1 on a miss. When a parser starts or stops reading a field, edit the fixture in the same commit.
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const { endpoints } = JSON.parse(readFileSync(join(root, 'scripts/loop/fixtures/api-shapes.json'), 'utf8'));
const mode = process.argv.includes('--live') ? 'live' : process.argv.includes('--plant') ? 'plant' : 'static';

const TYPE = {
  day: (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}/.test(v),
  instant: (v) => typeof v === 'string' && /T\d{2}:\d{2}/.test(v) && !isNaN(new Date(v)),
  object: (v) => !!v && typeof v === 'object',
};
const isType = (v, t) => t.split('|').some((x) => (TYPE[x] ? TYPE[x](v) : typeof v === x));
const steps = (path) => path.match(/\[[^\]]*\]|[^.[\]]+/g);
const dig = (o, dotted) => dotted.split('.').reduce((x, k) => (x == null ? undefined : x[k]), o);
function select(data, path) {
  let at = [data];
  for (const s of steps(path)) {
    if (s[0] !== '[') { at = at.map((o) => (o == null ? undefined : o[s])); continue; }
    const [k, want] = s.slice(1, -1).split('=');
    at = at.flatMap((a) => (Array.isArray(a) ? a : [])).filter((o) => want === undefined || dig(o, k) === want);
  }
  return at;
}
function misses(ep, data) {
  const seen = new Set(), out = [];
  for (const f of ep.readers.flatMap((r) => r.fields)) {
    if (seen.has(f.path)) continue; seen.add(f.path);
    const got = select(data, f.path);
    if (!got.length || !got.every((v) => isType(v, f.type))) out.push(`${ep.id}: ${f.path} is not ${f.type}`);
  }
  return out;
}
let bad = [], n = 0;
if (mode === 'static') {
  const src = {}; const page = (f) => (src[f] ??= readFileSync(join(root, f), 'utf8'));
  for (const ep of endpoints) {
    n += ep.readers.flatMap((r) => r.fields).length;
    bad.push(...misses(ep, ep.sample));
    for (const r of ep.readers) {
      if (!page(r.file).includes(r.call)) bad.push(`${ep.id}: ${r.file} no longer calls ${r.call}`);
      for (const f of r.fields) if (!page(r.file).includes(f.read)) bad.push(`${ep.id}: ${r.file} no longer holds "${f.read}" (${f.path})`);
    }
  }
  const CALL = /https:\/\/(?:geocoding-api\.open-meteo|api\.open-meteo|nominatim\.openstreetmap|www\.hebcal|api\.web3forms)\.(?:com|org)\/(?:v1\/\w+|reverse|hebcal|shabbat|submit)\?*|\$\{SEFARIA_API\}\/[\w/]+/g;
  const files = [...readdirSync(root).filter((f) => f.endsWith('.html')), ...readdirSync(join(root, 'js')).filter((f) => f.endsWith('.js')).map((f) => 'js/' + f)];
  for (const f of files) for (const m of new Set(page(f).match(CALL) || []))
    if (!endpoints.some((ep) => ep.readers.some((r) => r.file === f && (r.call.startsWith(m) || m.startsWith(r.call))))) bad.push(`${f} calls ${m}, which the fixture does not list`);
} else if (mode === 'plant') {
  for (const ep of endpoints) for (const path of new Set(ep.readers.flatMap((r) => r.fields.map((f) => f.path)))) {
    n++;
    const copy = structuredClone(ep.sample), st = steps(path);
    let cut = st.length - 1; while (st[cut][0] === '[') cut--;             // the last named key: dropping it drops the field
    const parents = cut ? select(copy, st.slice(0, cut).map((s) => (s[0] === '[' ? s : '.' + s)).join('').replace(/^\./, '')) : [copy];
    parents.forEach((o) => { delete o[st[cut]]; });
    if (!misses(ep, copy).some((m) => m.includes(`: ${path} is not`))) bad.push(`${ep.id}: ${path} dropped and not reported`);
  }
} else {
  await Promise.all(endpoints.map(async (ep) => {
    if (!ep.url) return console.log(`SKIP ${ep.id}: a form post, never sent from here`);
    try {
      const r = await fetch(ep.url, { signal: AbortSignal.timeout(25000), headers: { 'user-agent': 'api-shape-check' } });
      if (!r.ok) return console.log(`SKIP ${ep.id}: HTTP ${r.status}`);
      const m = misses(ep, await r.json()); n++; bad.push(...m); console.log(`${m.length ? 'FAIL' : 'pass'} ${ep.id}`);
    } catch (e) { console.log(`SKIP ${ep.id}: ${e.cause?.code || e.name}`); }
  }));
}
bad.forEach((b) => console.log('MISS ' + b));
console.log(`check-api-shapes (${mode}): ${n} ${mode === 'live' ? 'endpoint(s) answered' : 'field(s)'}, ${bad.length} miss(es)`);
process.exit(bad.length || !n ? 1 : 0);
