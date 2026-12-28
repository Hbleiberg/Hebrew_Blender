#!/usr/bin/env node
/* Close-out runner — the improvement loop's mechanical definition-of-done in one command.
 *
 * Runs, in order: compact-ledger --apply, check-ledger --vs origin/main, check-i18n, check-inline-js,
 * update-llms-txt --check, update-sitemap --check (skipped with a note on a shallow clone),
 * coverage --check, build-adult-words --check, every committed detector (scripts/loop/detect-*.mjs, which must pass their
 * --plant control before a clean run counts), then the static checks that exist. What is not
 * mechanical stays on CLAUDE.md's checklist: sw.js VERSION (until check-sw-version lands), the
 * FONT_MAKER_VERSION bump + changelog, legal text, the backend smokes.
 *
 * The two ledger steps run first, alone; every later step only reads, so three run at once (most of the minutes are the
 * detectors' browsers). One that fails beside others runs once more alone, and that result counts. Printed in order.
 *
 * Usage:
 *   node scripts/loop/closeout.mjs            # the full close-out (writes the ledger via compaction)
 *   node scripts/loop/closeout.mjs --static   # no writes: compaction dry-run, every check (CI-safe)
 *   node scripts/loop/closeout.mjs --list     # print the plan and exit
 * Exit 1 if any required step fails.
 */
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const isStatic = process.argv.includes('--static');
const hasMain = spawnSync('git', ['rev-parse', '--verify', '-q', 'origin/main'], { cwd: root }).status === 0;
const node = process.execPath;

const steps = [
  { name: 'compact-ledger', cmd: [node, 'scripts/compact-ledger.mjs', ...(isStatic ? [] : ['--apply'])] },
  { name: 'check-ledger', cmd: [node, 'scripts/check-ledger.mjs', ...(hasMain ? ['--vs', 'origin/main'] : [])], note: hasMain ? '' : 'origin/main not fetched: conservation not checked' },
  { name: 'check-i18n', cmd: [node, 'scripts/check-i18n.js'] },
  { name: 'check-inline-js', cmd: [node, '--experimental-vm-modules', 'scripts/check-inline-js.mjs'] },
  { name: 'update-llms-txt --check', cmd: [node, 'scripts/update-llms-txt.mjs', '--check'] },
  { name: 'update-sitemap --check', cmd: [node, 'scripts/update-sitemap.mjs', '--check'], skipIf: /SHALLOW clone/ },
  { name: 'coverage --check', cmd: [node, 'scripts/loop/coverage.mjs', '--check'] },
  { name: 'build-adult-words --check', cmd: [node, 'scripts/build-adult-words.mjs', '--check'] },   // the word list every tool reads holds no hidden entry
  { name: 'check-api-shapes --plant', cmd: [node, 'scripts/loop/check-api-shapes.mjs', '--plant'] },
  { name: 'check-api-shapes', cmd: [node, 'scripts/loop/check-api-shapes.mjs'] },   // pass E's shape-drift arm, offline
];
const detectors = existsSync(join(root, 'scripts/loop')) ? readdirSync(join(root, 'scripts/loop')).filter(f => /^detect-.*\.mjs$/.test(f)).sort() : [];
for (const d of detectors) steps.push({ name: d + ' --plant', cmd: [node, `scripts/loop/${d}`, '--plant'] }, { name: d, cmd: [node, `scripts/loop/${d}`, '--json'] });
const statics = ['check-shared-blocks.mjs', 'check-sw-version.mjs', 'check-data-versions.mjs', 'check-csp.mjs', 'check-corpus.mjs'];
const missing = [];
for (const s of statics) (existsSync(join(root, 'scripts', s)) ? steps.push({ name: s.replace(/\.mjs$/, ''), cmd: [node, `scripts/${s}`] }) : missing.push(s));

if (process.argv.includes('--list')) {
  for (const s of steps) console.log(`  ${s.name}: ${s.cmd.slice(1).join(' ')}`);
  if (missing.length) console.log(`  not yet committed (run by hand per CLAUDE.md until they land): ${missing.join(', ')}`);
  process.exit(0);
}

let failed = 0;
const pad = s => s.padEnd(30);
const run = s => new Promise(done => {
  const c = spawn(s.cmd[0], s.cmd.slice(1), { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] });
  let stdout = '', stderr = '';
  c.stdout.on('data', d => { stdout += d; }); c.stderr.on('data', d => { stderr += d; });
  c.on('error', e => done({ status: 1, stdout, stderr: String(e) }));
  c.on('close', status => done({ status, stdout, stderr }));
});
const results = new Map(), ledger = steps.slice(0, 2), rest = steps.slice(2);
for (const s of ledger) results.set(s, await run(s));
const queue = [...rest];
await Promise.all(Array.from({ length: 3 }, async () => { for (let s; (s = queue.shift());) results.set(s, await run(s)); }));
for (const s of rest) if (results.get(s).status !== 0) results.set(s, await run(s));   // alone: the machine was busy, or it does fail
for (const s of steps) {
  const r = results.get(s);
  const out = (r.stdout || '') + (r.stderr || '');
  if (r.status === 0) { console.log(`✔ ${pad(s.name)} ${s.note || ''}`.trimEnd()); continue; }
  if (s.skipIf && s.skipIf.test(out)) { console.log(`– ${pad(s.name)} skipped: ${out.split('\n')[0].trim()}`); continue; }
  failed++;
  console.log(`✘ ${pad(s.name)} exit ${r.status}\n` + out.trim().split('\n').slice(0, 12).map(l => '    ' + l).join('\n'));
}
if (missing.length) console.log(`– ${pad('not yet committed')} ${missing.join(', ')} — those items stay on CLAUDE.md's checklist by hand.`);
console.log(failed ? `closeout: ${failed} step(s) failed.` : 'closeout: clean.');
process.exit(failed ? 1 : 0);
