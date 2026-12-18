#!/usr/bin/env node
/* Standing arm R — re-run the fix probes (docs/reference/loop-passes.md → Standing arm R).
 *
 * A fix whose check no smoke scenario or pattern covers commits its probe as scripts/loop/probes/S<N>-<slug>.mjs.
 * Nothing re-ran them, and a probe rots two ways: the page regresses, or the page moves on and the probe's handle
 * goes with it. Two had failed on main unnoticed when one was run by accident. This runs the probes of the last
 * sessions on the working tree and says which fail.
 *
 *   node scripts/loop/regress.mjs                 the two most recent sessions that committed a probe (--last 2)
 *   node scripts/loop/regress.mjs --last 4
 *   node scripts/loop/regress.mjs --only tefillah probes whose file name holds the text (every session)
 *   node scripts/loop/regress.mjs --all           every probe (hours: background it)
 *   --jobs 2        probes at once; each starts its own server and browser (1 = one after another)
 *   --timeout 900   seconds a probe may run (the longest takes about eight minutes alone)
 *   --json          the records
 *   ROOT=<a tree>   is passed through: every selected probe runs on that tree (a probe's own control)
 *
 * A probe that fails beside others is run once more alone: a pass then is reported as flaky under load, a second
 * failure is a FAIL. A probe that prints SKIP and stops (it needs the --sdk build, web fonts or poppler) is listed as
 * skipped; one that skips an arm and still reaches its verdict passed, and its SKIP line is shown beside it.
 * Exit 1 when a probe fails — a P2 ahead of the rotation pass; for each, the commit that added the probe and the
 * control to run (the probe on the tree before that commit, where it should fail) are printed. Read-only: no file is
 * written or removed.
 */
import { readdirSync } from 'node:fs';
import { spawn, execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const dir = join(root, 'scripts', 'loop', 'probes');
const argv = process.argv.slice(2);
const flag = (n) => argv.includes(n);
const val = (n, d) => { const i = argv.indexOf(n); return i >= 0 && argv[i + 1] !== undefined ? argv[i + 1] : d; };
const num = (n, d) => { const v = Number(val(n, d)); return Number.isFinite(v) && v > 0 ? v : d; };
const LAST = num('--last', 2), JOBS = Math.floor(num('--jobs', 2)), TIMEOUT = num('--timeout', 900) * 1000;
const ONLY = val('--only', ''), ALL = flag('--all'), JSON_OUT = flag('--json');

const all = readdirSync(dir).filter((f) => /^S\d+-.+\.mjs$/.test(f))
  .map((f) => ({ file: f, session: Number(/^S(\d+)-/.exec(f)[1]) }))
  .sort((a, b) => b.session - a.session || a.file.localeCompare(b.file));
const sessions = [...new Set(all.map((p) => p.session))];
let picked = all;
if (ONLY) picked = all.filter((p) => p.file.includes(ONLY));
else if (!ALL) { const keep = new Set(sessions.slice(0, LAST)); picked = all.filter((p) => keep.has(p.session)); }
if (!picked.length) { console.log(`regress: no probe matches (${all.length} in scripts/loop/probes)`); process.exit(0); }

function run(p) {
  return new Promise((resolve) => {
    const t0 = Date.now(); let out = '', done = false;
    const child = spawn(process.execPath, [join(dir, p.file)], { cwd: root, env: process.env });
    const grab = (d) => { out += d; if (out.length > 60000) out = out.slice(-40000); };
    child.stdout.on('data', grab); child.stderr.on('data', grab);
    const timer = setTimeout(() => { if (!done) { done = true; child.kill('SIGKILL'); resolve({ code: null, timeout: true, out, ms: Date.now() - t0 }); } }, TIMEOUT);
    const end = (code) => { if (done) return; done = true; clearTimeout(timer); resolve({ code, timeout: false, out, ms: Date.now() - t0 }); };
    child.on('error', (e) => { out += String(e); end(1); });
    child.on('close', end);
  });
}
const lastLines = (out, n) => out.replace(/\u001b\[[0-9;]*m/g, '').split('\n').map((l) => l.trimEnd()).filter(Boolean).slice(-n);
// A probe that could not run says SKIP and stops: that line is its last. One that skipped an arm (a library it could
// not fetch, one page of several) and went on to its verdict has passed.
const isSkip = (l) => /^\s*SKIP\b/.test(l);
const verdict = (r) => r.timeout ? 'timeout' : r.code !== 0 ? 'fail' : isSkip(lastLines(r.out, 1)[0] || '') ? 'skip' : 'pass';
const armSkipped = (r) => (lastLines(r.out, 400).find(isSkip) || '').trim();

const RETRY = JOBS > 1 && picked.length > 1;   // a failure beside other browsers may be load
const records = []; const queue = picked.slice();
async function worker() {
  for (let p; (p = queue.shift());) {
    const r = await run(p); const v = verdict(r);
    const rec = { probe: p.file, session: p.session, verdict: v, seconds: Math.round(r.ms / 1000), tail: lastLines(r.out, v === 'pass' ? 1 : 12), first: r };
    if (v === 'pass') { const arm = armSkipped(r); if (arm) rec.arm = arm; }
    records.push(rec);
    if (!JSON_OUT) console.log(`${v === 'pass' ? 'pass' : v === 'skip' ? 'SKIP' : '....'} ${p.file} (${rec.seconds}s)${v === 'pass' ? (rec.arm ? ' — an arm skipped: ' + rec.arm.slice(0, 160) : '') : v === 'skip' ? ' — ' + rec.tail.slice(-1)[0] : ' — failed' + (RETRY ? ' beside others; it runs again alone at the end' : '')}`);
  }
}
if (!JSON_OUT) console.log(`regress: ${picked.length} probe(s) of ${ONLY ? `"${ONLY}"` : ALL ? 'every session' : 'S' + [...new Set(picked.map((p) => p.session))].join(', S')}, ${Math.min(JOBS, picked.length)} at once${process.env.ROOT ? `, on ROOT=${process.env.ROOT}` : ''}`);
await Promise.all(Array.from({ length: Math.min(JOBS, picked.length) }, worker));

// A failure beside other browsers may be load: once more, alone.
for (const rec of records.filter((r) => r.verdict === 'fail' || r.verdict === 'timeout')) {
  if (RETRY) {
    const r2 = await run({ file: rec.probe }); const v2 = verdict(r2);
    rec.alone = v2; rec.secondsAlone = Math.round(r2.ms / 1000);
    if (v2 === 'pass') { rec.verdict = 'flaky'; rec.tail = lastLines(rec.first.out, 6); }
    else { rec.verdict = v2 === 'skip' ? 'fail' : v2; rec.tail = lastLines(r2.out, 12); }
    if (!JSON_OUT) console.log(`${v2 === 'pass' ? 'pass' : 'FAIL'} ${rec.probe} alone (${rec.secondsAlone}s)`);
  }
}
const git = (...a) => { try { return execFileSync('git', a, { cwd: root, encoding: 'utf8' }).trim(); } catch { return ''; } };
for (const rec of records) {
  delete rec.first;
  if (rec.verdict === 'fail' || rec.verdict === 'timeout') {
    const added = git('log', '--diff-filter=A', '--format=%h %s', '--', join('scripts', 'loop', 'probes', rec.probe)).split('\n').filter(Boolean).pop() || '';
    rec.added = added;
    rec.control = added ? `git archive ${added.split(' ')[0]}^ | tar -x -C <an empty folder>, then ROOT=<that folder> node scripts/loop/probes/${rec.probe}` : '';
  }
}
records.sort((a, b) => b.session - a.session || a.probe.localeCompare(b.probe));
const failed = records.filter((r) => r.verdict === 'fail' || r.verdict === 'timeout'), flaky = records.filter((r) => r.verdict === 'flaky'), skipped = records.filter((r) => r.verdict === 'skip');
if (JSON_OUT) console.log(JSON.stringify(records, null, 1));
else {
  for (const r of failed) {
    console.log(`\nFAIL ${r.probe}${r.verdict === 'timeout' ? ` (no answer in ${TIMEOUT / 1000}s)` : ''}`);
    for (const l of r.tail) console.log('     ' + l.slice(0, 300));
    if (r.added) console.log(`     added by ${r.added}\n     its control (should fail there): ${r.control}`);
  }
  for (const r of flaky) console.log(`\nflaky under load: ${r.probe} failed beside others and passed alone — not a regression; if it repeats, its waits are too short`);
  const arms = records.filter((r) => r.arm && r.verdict === 'pass').length;
  console.log(`\nregress: ${records.length - failed.length - flaky.length - skipped.length} passed${arms ? ` (${arms} with an arm skipped)` : ''}, ${failed.length} failed, ${flaky.length} flaky under load, ${skipped.length} skipped`
    + (failed.length ? ' — a failing probe is a P2 ahead of the rotation pass: the page regressed, or it moved on and the probe is stale (re-true it, never weaken it)' : ''));
}
process.exit(failed.length ? 1 : 0);
