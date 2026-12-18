#!/usr/bin/env node
/*
 * smoke-sync.mjs — headless end-to-end test of the signed-in saves model ("signed in, the account is where
 * saves live", js/ivrit-saves.js) against a FAKE cloud. Playwright serves the pinned SDK from a local file,
 * seeds a remembered session, and answers every request to the project's /rest/v1/saves endpoint from an
 * in-memory table (PostgREST's eq. / in.(…) filters, multi-key order, offset/limit or Range, select, the
 * Prefer / Accept headers, the 23505 duplicate, the conditional PATCH and DELETE), plus /auth/v1/user (200, or a
 * 401 / 500 on demand), /auth/v1/logout and /rest/v1/profiles (a 404 unless the scenario gives the fake a profile
 * row). A scenario can hold a request back (delayFor) to act while a hydration waits on it. No real network is used.
 *
 * Scenarios (one fresh fake cloud and browser context each, so a failure stays local):
 *   0. Capture the dashboard's own settings blob (the story's account row is that blob minus the per-device
 *      fields, so the "synced" readings test the round trip, not a hand-written subset).
 *   1. Hydrate at load: a fresh device opens the generator; without a click the account's presets, its
 *      folder tree AND the Dictionary word lists (alsoPull) land in localStorage, the page renders them, the
 *      status line reads "Saved in your account", no card (the device holds nothing extra); the listing is
 *      one GET with tool=in.(…) and select=tool,…, only rows whose hash differs are fetched, and a reload
 *      fetches nothing.
 *  1b. A device with its own preferences opens the generator first, the account holding its preferences and the
 *      generator's remembered setup (whose re-apply writes two preference keys): the account's preferences land
 *      on that load (the device's own kept for download first), the setup too, "Saved in your account", no insert.
 *  1c. A fresh device whose only preference is the Automatic backup mode its page wrote: the account's preferences land
 *      and nothing is kept as a "replaced" copy (the account's copy changes none of the device's fields).
 *   2. A tool opened later on a hydrated device (memory for the generator, none for the dashboard): the
 *      account's dashboard settings win over the page's freshly written defaults, the weekly grid arrives,
 *      the row reads synced in lastPlan, the live page shows Schedule Sync on, the picker adopts the class
 *      from the account; only the page's own normalization (a class colour for its seeded preset) goes up. Plus:
 *      DASHBOARD_DEFAULT_PRESET_CANON equals canonJson of the page's own DEFAULT_PRESET.Default.
 *   3. Write-through on the dashboard: a preset saved through the page's own function → one POST with the
 *      right tool/kind/name/data_hash within 4 s; an edit → one conditional PATCH (updated_at=eq.<stamp>);
 *      a delete → one conditional DELETE; an unchanged re-save → no request; a PATCH the fake refuses (the
 *      row moved behind the page's back) → the page re-hydrates and keeps both versions, no dialog.
 *   4. Two tabs of the dashboard: tab A's page-write stamp does not overwrite tab B's live setup (B re-reads
 *      only on its next hydrate); B's stale whole-blob write of the settings deletes nothing in the account.
 *   5. Replace hidden: with a stored session the .ivrit restore dialog (ivritAskMode) offers Merge only and
 *      shows the signed-in note — on the dashboard and on the hub.
 *   6. Deletes propagate: a preset deleted on device A (DELETE) is gone on device B at its next hydrate; a
 *      row B changed since (hash differs from its memory) is re-inserted (POST), never removed.
 *   7. Trees converge: an item filed in the account's tree beats the same item unfiled here (one PATCH); a
 *      folder move made here goes up by itself within 4 s; a device that synced the earlier layout takes the
 *      moved one and pushes nothing back.
 *   8. Fonts: a font in the account lands in IndexedDB on a device with none (ivritsuite:fonts fires, the
 *      picker lists it); deleteMyFontFile on the hub sends a DELETE for its row; a device holding ten fonts
 *      gets the eleventh refused quietly (no card, the hub's status line names it, the account keeps the row);
 *      a font evicted by the cap is not deleted from the account, not by the upload nor by a later hydrate.
 *   9. The device-extras card: a device holding extras (a preset, a class list, a student profile, a font, a
 *      non-default Trope progress) signs in for the first time → the card lists them per tool and kind;
 *      Add → one POST each, the card closes, hydrated[uid] is set; Download → an .ivrit holding exactly
 *      those extras; Remove (confirmed) → the items leave the device, the dashboard settings blob is not
 *      uploaded until the page changes it, and a later page write goes up.
 *  10. Sign-out. S1: memory-confirmed rows leave the device, the settings blob keeps only per-device fields
 *      and no class from the account, preferences and My Fonts stay, POST /auth/v1/logout, the page reloads
 *      anonymous with no sb-* key. S2: an edit 500 ms before Sign out reaches the account (PATCH) before the
 *      logout. S3: a too-big preset and a class list the account refused survive. S4: /logout answers 500 →
 *      still anonymous after the reload, no key re-created. S5: a second tab reloads anonymous, its class typed
 *      in the meantime kept as device data (the server already refuses the token). S6: the account deleted
 *      elsewhere (empty tables, 401 on /auth/v1/user) → the next hydrate removes nothing. S7: a v1
 *      ivritSuite_syncMeta written beside → the v2 memory survives. S8: a v1 memory with a newer local
 *      settings edit → a PATCH, not a revert. A check whose detail carries an "[account] onSignOut hook
 *      failed" warning is reporting the module, not the harness.
 *  11. Erase All on the hub while signed in: no DELETE and the page ends anonymous; a cancelled Erase leaves
 *      write-through on (a later page write still POSTs).
 *   D. Data-safety regressions (one fresh fake cloud and context each):
 *  D1. Two dashboard tabs: tab A changes the location and adds a student to an account class (its write-through
 *      lands); tab B, which never re-read, saves another field from its stale in-memory copy → the account's
 *      settings row holds A's location and B's field, the class row A's student, no DELETE.
 *  D2. Two devices, both hydrated (memory + base): B changes the location (PATCH); A, never re-hydrated, changes a
 *      size → its PATCH is refused (0 rows), it re-hydrates and merges field by field: the account and A's page
 *      hold both.
 *  D3. A v1 hint for the settings row, a local edit since, and the account's row moved on another field → the
 *      device's edited field reaches the account (never reverted).
 *  D4. A session that ended by itself: a load with no stored session drops hydrated[uid] and keeps the memory; an
 *      edit made signed out is PATCHed at the next sign-in, not replaced by the account's copy.
 *  D5. The dashboard's .ivrit Merge with a liveState whose class map lacks an account class and adds another →
 *      no DELETE, the account's class stays here and in the account, the new one is inserted.
 *  D6. Sign-out on the Torah Trainer keeps the settings row's per-device fields (lastPos, loopVerse, *Collapsed)
 *      in the stored blob; every travelling field leaves.
 *  D7. Tab B changes a setting and tab A signs out inside B's 2 s debounce → A's sign-out flush sends the change
 *      B saved (A writes no older copy of its own over it), nothing is sent after the logout, the device copy goes
 *      with the rest of what the account holds (B keeps no record for the row A stripped), and the next sign-in
 *      downloads the row and brings the change back.
 *  D8. The Torah Trainer's "Reset all settings" (confirmed) → a PATCH of the settings row carrying the defaults,
 *      no DELETE.
 *  D9. A first sign-in whose account settings replace the device's own: ivritSuite_replaced keeps the device's
 *      copy, the status line names it, Download gives an .ivrit holding it, Dismiss clears the key and the note.
 *  D10. An empty listing for a live account (getUser 200, profiles 200) whose rows the memory names → nothing
 *      removed, the status line is an error, no DELETE.
 *  D11. A preset deleted while the page's first hydration waits on its (delayed) listing → a DELETE is sent and
 *      the preset does not come back.
 *  D12. The card's "Remove from this device", then a reload → the settings blob is still held back; a later
 *      change → it is inserted.
 *  D13. Sign out, sign in again within two minutes on a new page, then visibilitychange / pageshow → the old
 *      broadcast is ignored: no removal, no reload, the rows intact.
 *  D14. A button sign-out while /auth/v1/user answers 401 (the account was deleted elsewhere) → nothing removed;
 *      with 500 (trouble, not an answer) → the normal removal.
 *  D15. The hub's restores (the .ivrit apply and the pasted export) of an older Trope progress backup against a
 *      newer reset watermark → the old mastery does not come back, here or in the account.
 *  D16. Flash Cards: an unknown field in the stored settings survives a settings change made through the page,
 *      locally and in the account.
 *  D17. A stale second tab at the sign-out: tab A's newer location stays in the account after the next sign-in,
 *      and tab B's own unsaved board text still goes up.
 *  D18. A session that ended by itself, then an older copy of a preset restored signed out: the next sign-in
 *      keeps both copies, in the account and on the device (the account's newer copy is never overwritten); a class
 *      list restored one student short merges.
 *  D19. Two devices change the same setting: the account's value stays, and the merging device's own version is kept on
 *      that device, named on its status line and downloadable (no clocks decide it).
 *  D20. A hidden background tab another tab has written since does not replay its older copy when it hydrates in
 *      the background: the other tab's new location reaches the account, and the hidden tab's page re-reads it.
 *  D21. A row deleted elsewhere between two listing pages (server capped at 3 rows a page): the short listing is
 *      refused and nothing leaves the device; the next complete listing applies the deletion.
 *  D22. The Dictionary's "use in generator" link (?wl=) opens Real Words from that list and leaves the remembered
 *      setup alone, on the device and in the account.
 *  D23. A board being typed in a window without the focus survives another tab's download of a change made on
 *      another device; when the edit ends both the board text and that change reach the account.
 *  D24. A stale projector tab hidden while the network is gone writes nothing while it changed nothing; with a change
 *      of its own it writes its older class list and board text into the store as it closes, and the next fresh tab
 *      keeps the account's newer copy instead of sending the older one up.
 *  D25. A fresh device whose listing takes 13 s: the Dashboard's starter card opens on its 10 s guess and closes
 *      unapplied when the account's settings land; the account's board text is untouched.
 *  D26. A preset that disappears from the account (no one deleted it here) leaves the device only into the recovery
 *      bin: the status line names it, its Download holds it, Dismiss clears it.
 *  D27. Restoring the account's own backup (a partial .ivrit) on the hub and on the generator adds the preset only the
 *      backup has and leaves the newer same-named preset alone, here and in the account.
 *  D28. An old-module tab's Delete from cloud (the copy on this device stays): the next new-module load keeps the
 *      copy, does not send it up again, and does not put it in the recovery bin.
 *  D29. The account deleted on this device: the copies kept for it (earlier settings, the recovery bin) become this
 *      device's own and are shown on the status line signed out, with their Download.
 *  D30. A setting changed while signed out after a button sign-out is kept for download when the account's settings
 *      land at the next sign-in; once dismissed, sign-ins with nothing changed keep no new copy.
 *  D31. Trope practice done signed out after a button sign-out merges with the account's at the next sign-in, under
 *      an old reset watermark.
 *  D32. A nearly full storage: with no merge base to drop, an edit stays here (not reverted), nothing loops and the
 *      status line says why; with one, the base is dropped and the edit goes up; a page's own save refused for lack of
 *      room stops syncing on that page (nothing lands over the unsaved edit) and says why.
 *  D33. A preset too big for the account, saved after the hydration, is counted by pendingSignOut.
 *  D34. A first sign-in whose suite-wide preferences differ keeps this device's (nikud colours, keyboard) for download.
 *  D35. A preset edited while a hydration that would remove it (deleted elsewhere) runs stays with the edit, out of
 *      the bin, and goes up again.
 *  D36. A font deleted while the DELETE could not be sent, then saved again with the same bytes: no DELETE is sent later.
 *  D37. Two Torah Trainer tabs: B, on screen while A changed the Hebrew size, is hidden and shown again, then changes
 *      a setting of its own: both changes reach the account and B shows A's size (its page re-read the newer copy
 *      when its hidden-tab flush found the store already holding it).
 *  D38. A first sign-in on a device that has only opened the Trope Tutor (its first render marked one family seen): no
 *      card asks about that progress and nothing of it is sent; the first answer sends it.
 *  D39. Bulk preset edit opened while the load's download of another device's newer preset is on its way: the
 *      teacher changes another preset and saves — only that one goes up, and the downloaded one stays as it landed.
 *  D40. A Torah Trainer deep link on a device whose account another device has moved since its last sync: the page
 *      ends on the link's reading (?parsha=&scope=, ?ref=) and the account takes it; with no link the account's reading
 *      lands; a reading the teacher picks while the load's sync is still on its way is not forced back to the link's.
 *  D41. A Flash Cards ?wl= link whose list is only in the account, opened while another device's newer settings land
 *      in the same load (either download first): the list opens once that sync has ended, the account takes the
 *      account's lesson with the link's list, and a second sync in the tab keeps it (it used to stay here unsent,
 *      and that sync took the account's copy back over it).
 *  D42. The generator's Start fresh signed in holds: the account keeps the pristine marker through the reload it starts
 *      and the next visit (no "setup is back" bar), and a device still holding the older setup, opened after it, shows
 *      the defaults and leaves the marker alone (the next load's flush wrote the defaults over it, and the other
 *      device sent its old setup back).
 *  D43. A Torah Trainer practice link's look (?s=) on a device whose account another device has moved: the look stays
 *      on screen over the downloaded settings, unsaved, with its banner and ?s= (it used to vanish with them a moment
 *      after it showed); with no move it stays as well (control); Keep then sends it, and Use my settings shows the
 *      account's own and sends nothing of it.
 *  D44. The generator's Real Words display choices travel: the account's remembered setup hides the transliteration
 *      and puts the translation on the worksheet; a device opening the page shows those choices, and two loads and a
 *      page leave send nothing over them (the restore put the drill's defaults back, and the leave's flush sent
 *      them up, so the choice was lost on every device).
 *

 * Every scenario asserts 0 pageerrors. Run from the repo root:
 *   node scripts/smoke-sync.mjs --sdk path/to/supabase.js [--port 8081]
 * The script starts python3 -m http.server itself (port 8081 by default, so it can run beside the others).
 * SMOKE_DEBUG=1 echoes the pages' console; SMOKE_ONLY=3,6,D2 runs only those scenarios (0 always runs).
 *  D45. A Dashboard tab and a Name Tags tab open together on an account two old pages left a roster, a same-named
 *      list and another list in: both show the same three classes (the pair as one), the account holds one row a
 *      class; a student added on one tab shows on the other with no old key written; a class deleted on the
 *      Dashboard leaves both tabs and the account (its row, the old roster, the old list) and stays gone on reload.
 *  D46. The Tefillah Trainer's prayer stays with its tab: the settings are one row, so a merge with another tab's or
 *      device's write brings that side's prayer along. Two tabs on two prayers: a prayer picked in the second stays
 *      there and reaches the account (it went back to the first tab's two seconds later), and a change of size alone
 *      leaves the first tab on its own prayer (it moved to the other tab's) while the size still reaches the account;
 *      a page left open while another device chose a prayer keeps the one picked on it; a fresh load still opens
 *      the prayer the account holds.
 *  D47. The same on the Torah Trainer, whose reading is the parasha with its portion, custom range and holiday.
 *  D48. A button sign-out, then a sign-in on the same device (a reload, the emailed code with no reload, a period on
 *       the board, the starter card a signed-out visit opens skipped or used before or after): the board gets Schedule
 *       Sync and its colour coding back and the account keeps them. Then the board open in one tab while the hub signs
 *       out and in again: the board tab, which only follows (its copy already stripped by the hub), keeps no memory for
 *       its settings — once it wrote one back, stored its signed-out defaults and the next sign-in sent them up over the
 *       account — and it reloads signed in when the hub signs in.
 */
import pkg from '/opt/node22/lib/node_modules/playwright/index.js';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
const { chromium } = pkg;

const ROOT = path.resolve(new URL('..', import.meta.url).pathname);
const arg = (name) => { const i = process.argv.indexOf(name); return i > -1 ? process.argv[i + 1] : null; };
const PORT = Number(arg('--port') || 8081);
const BASE = 'http://localhost:' + PORT;
const cfgSandbox = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'js/supabase-config.js'), 'utf8'), cfgSandbox);
const CFG = cfgSandbox.window.IVRIT_SUPABASE;
const AUTH_KEY = 'sb-' + new URL(CFG.url).hostname.split('.')[0] + '-auth-token';
const SDK_FILE = arg('--sdk');
const SDK_BYTES = SDK_FILE && fs.existsSync(SDK_FILE) ? fs.readFileSync(SDK_FILE) : null;
if (!SDK_BYTES) { console.error('smoke-sync: pass --sdk <path to the pinned supabase.js UMD build>'); process.exit(2); }
const SHOTS = process.env.SMOKE_SHOTS || path.join(process.env.TMPDIR || '/tmp', 'smoke-sync');
fs.mkdirSync(SHOTS, { recursive: true });
const ONLY = process.env.SMOKE_ONLY ? process.env.SMOKE_ONLY.split(',').map(s => s.trim().toUpperCase()) : null;
const want = (...ns) => !ONLY || ns.some(n => ONLY.includes(String(n).toUpperCase()));
const UID = '11111111-1111-4111-8111-111111111111';
const EMAIL = 'teacher@example.org';
// user_metadata.full_name: the account has a name, so the required-name step never opens (it would sit above the card).
const SESSION = { access_token: 'x', refresh_token: 'y', expires_at: 4102444800, token_type: 'bearer', user: { id: UID, email: EMAIL, user_metadata: { full_name: 'Test Teacher' }, app_metadata: { provider: 'email' } } };
const HYDRATE_MS = 30000;   // a page load + hydration
const WRITE_MS = 4000;      // the 2 s write-through debounce plus one request
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

/* ---------- the module's canonical hash, in Node (seeds carry memory records and the fake's rows carry data_hash) ---------- */
function canonJson(v) {
  if (v === undefined) return 'null';
  if (v === null || typeof v === 'number' || typeof v === 'boolean' || typeof v === 'string') return JSON.stringify(v);
  if (typeof v !== 'object') return 'null';
  if (typeof v.toJSON === 'function') return canonJson(v.toJSON());
  if (Array.isArray(v)) return '[' + v.map(canonJson).join(',') + ']';
  const keys = Object.keys(v).filter(k => v[k] !== undefined && typeof v[k] !== 'function').sort();
  return '{' + keys.map(k => JSON.stringify(k) + ':' + canonJson(v[k])).join(',') + '}';
}
const hashOf = (v) => '1.' + crypto.createHash('sha256').update(canonJson(v), 'utf8').digest('base64url');

/* ---------- the fake cloud ---------- */
// The account's rows, answered the way PostgREST would for the queries the module makes. Every call is logged
// as { m, table, search, body, status, rows }. Flags: failUser (true or 401: the auth server no longer knows the
// session; another number: that status, e.g. 500), failLogout (500 on /auth/v1/logout), revoked (401 on every
// /rest call: the token is dead server-side), refuse(m, body) → a { status, body } to answer instead,
// abortWhen(url, m) → the connection dies, profiles (an array of { id }: /rest/v1/profiles answers them instead
// of a 404), delayFor(url, m) → milliseconds to hold that request back (`delayed` counts the held ones).
class FakeCloud {
  constructor(rows) { this.n = 0; this.log = []; this.rows = (rows || []).map(r => this.fresh(r)); this.failUser = false; this.failLogout = false; this.revoked = false; this.refuse = null; this.abortWhen = null; this.profiles = null; this.delayFor = null; this.delayed = 0; this.user = JSON.parse(JSON.stringify(SESSION.user)); }
  stamp() { return new Date(Date.UTC(2026, 8, 14, 20, 0, 0) + (++this.n) * 1000).toISOString(); }
  fresh(r) {
    const at = this.stamp();
    return Object.assign({ id: crypto.randomUUID(), user_id: UID, created_at: at, updated_at: at, client_updated_at: null, data_hash: hashOf(r.data), bytes: Buffer.byteLength(canonJson(r.data)) }, r);
  }
  add(r) { const row = this.fresh(r); this.rows.push(row); return row; }
  find(kind, name, tool) { return this.rows.find(r => r.kind === kind && r.name === name && (!tool || r.tool === tool)); }
  pick(row, select) { if (!select) return row; const out = {}; select.split(',').forEach(k => { k = k.trim(); if (k) out[k] = row[k]; }); return out; }
  // eq.X and in.(a,b,"c d") filters on any column; select / order / offset / limit are not filters.
  filtersOf(q) {
    return [...q.entries()].filter(([k, v]) => !['select', 'order', 'offset', 'limit'].includes(k) && /^(eq|in)\./.test(v))
      .map(([k, v]) => v.startsWith('in.') ? [k, v.slice(4, -1).split(',').map(x => x.trim().replace(/^"(.*)"$/, '$1'))] : [k, v.slice(3)]);
  }
  handle(route) {
    const d = this.delayFor ? this.delayFor(new URL(route.request().url()), route.request().method()) : 0;
    if (d > 0) { this.delayed++; return sleep(d).then(() => this.answer(route)); }
    return this.answer(route);
  }
  answer(route) {
    const req = route.request(), url = new URL(req.url()), m = req.method(), headers = req.headers();
    const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'GET,POST,PATCH,PUT,DELETE,OPTIONS', 'access-control-expose-headers': '*' };
    const json = (status, body, extra) => route.fulfill({ status, headers: Object.assign({ 'content-type': 'application/json; charset=utf-8' }, cors, extra || {}), body: body === undefined ? '' : JSON.stringify(body) });
    if (m === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    if (this.abortWhen && this.abortWhen(url, m)) { this.log.push({ m, path: url.pathname, search: url.search, aborted: true }); return route.abort('failed'); }
    // ---- Auth ----
    if (url.pathname.endsWith('/auth/v1/user')) {
      const userStatus = this.failUser === true ? 401 : (typeof this.failUser === 'number' ? this.failUser : 200);
      const entry = { m, kind: 'user', body: req.postData() ? JSON.parse(req.postData()) : null, status: userStatus };
      this.log.push(entry);
      if (userStatus === 401) return json(401, { code: 401, error_code: 'session_not_found', msg: 'Session from session_id claim in JWT does not exist' });
      if (userStatus !== 200) return json(userStatus, { code: userStatus, error_code: 'unexpected_failure', msg: 'auth trouble (smoke)' });
      if (m === 'PUT' && entry.body && entry.body.data) this.user.user_metadata = Object.assign({}, this.user.user_metadata, entry.body.data);
      return json(200, this.user);
    }
    if (url.pathname.endsWith('/auth/v1/otp')) { this.log.push({ m, kind: 'otp' }); return json(200, {}); }
    if (url.pathname.endsWith('/auth/v1/verify')) { this.log.push({ m, kind: 'verify' }); return json(200, Object.assign({ expires_in: 3600 }, SESSION, { user: this.user })); }
    if (url.pathname.endsWith('/auth/v1/token')) return json(200, Object.assign({ expires_in: 3600 }, SESSION, { user: this.user }));
    if (url.pathname.endsWith('/auth/v1/logout')) {
      this.log.push({ m, kind: 'logout', status: this.failLogout ? 500 : 204 });
      if (this.failLogout) return json(500, { code: 500, error_code: 'unexpected_failure', msg: 'auth unreachable (smoke)' });
      return route.fulfill({ status: 204, headers: cors });
    }
    // ---- PostgREST ----
    const tm = /\/rest\/v1\/([A-Za-z_]+)$/.exec(url.pathname);
    if (!tm) { this.log.push({ m, path: url.pathname, unexpected: true }); return json(404, { message: 'not found' }); }
    const table = tm[1], q = url.searchParams;
    if (this.revoked) { this.log.push({ m, table, search: url.search, status: 401, revoked: true }); return json(401, { code: 'PGRST301', details: null, hint: null, message: 'JWT expired' }); }
    if (table === 'profiles' && Array.isArray(this.profiles) && m === 'GET') {
      const pf = this.filtersOf(q), hits = this.profiles.filter(r => pf.every(([k, v]) => Array.isArray(v) ? v.includes(String(r[k])) : String(r[k]) === v)).map(r => this.pick(r, q.get('select')));
      this.log.push({ m, table, search: url.search, status: 200, rows: hits.length });
      if (/vnd\.pgrst\.object/.test(headers.accept || '')) return hits.length === 1 ? json(200, hits[0]) : json(406, { code: 'PGRST116', details: 'The result contains ' + hits.length + ' rows', hint: null, message: 'JSON object requested, multiple (or no) rows returned' });
      return json(200, hits);
    }
    if (table !== 'saves') { this.log.push({ m, table, search: url.search, status: 404 }); return json(404, { code: 'PGRST205', details: null, hint: null, message: "Could not find the table 'public." + table + "' in the schema cache" }); }
    const filters = this.filtersOf(q);
    const match = r => filters.every(([k, v]) => Array.isArray(v) ? v.includes(String(r[k])) : String(r[k]) === v);
    const single = /vnd\.pgrst\.object/.test(headers.accept || '');
    const represent = /return=representation/.test(headers.prefer || '') || q.has('select');
    const entry = { m, table, search: url.search, body: req.postData() ? JSON.parse(req.postData()) : null, status: 200, rows: 0 };
    this.log.push(entry);
    if (this.refuse) { const r = this.refuse(m, entry.body, url); if (r) { entry.status = r.status; entry.refused = true; return json(r.status, r.body); } }
    let rows = this.rows.filter(match);
    if (m !== 'POST') entry.hit = rows.map(r => r.kind + ':' + r.name);
    if (m === 'GET') {
      const order = (q.get('order') || '').split(',').filter(Boolean).map(s => { const p = s.split('.'); return [p[0], p[1] === 'desc' ? -1 : 1]; });
      if (order.length) rows = rows.slice().sort((a, b) => { for (const [k, d] of order) { if (a[k] < b[k]) return -d; if (a[k] > b[k]) return d; } return 0; });
      let from = 0, to = Infinity;
      const range = /^(\d+)-(\d+)$/.exec(headers.range || '');
      if (range) { from = Number(range[1]); to = Number(range[2]) + 1; }
      if (q.has('offset')) from = Number(q.get('offset'));
      if (q.has('limit')) to = from + Number(q.get('limit'));
      if (this.maxRows) to = Math.min(to, from + this.maxRows);   // PostgREST's max-rows cap
      entry.from = from; entry.total = rows.length;
      rows = rows.slice(from, to);
    } else if (m === 'POST') {
      const bodies = Array.isArray(entry.body) ? entry.body : [entry.body];
      const dup = bodies.find(b => this.rows.some(r => r.tool === b.tool && r.kind === b.kind && r.name === b.name));
      if (dup) { entry.status = 409; return json(409, { code: '23505', details: 'Key (user_id, tool, kind, name)=(' + [UID, dup.tool, dup.kind, dup.name].join(', ') + ') already exists.', hint: null, message: 'duplicate key value violates unique constraint "saves_user_id_tool_kind_name_key"' }); }
      rows = bodies.map(b => { const row = this.fresh(b); this.rows.push(row); return row; });
      entry.status = 201;
    } else if (m === 'PATCH') {
      rows.forEach(r => { Object.assign(r, entry.body); r.updated_at = this.stamp(); r.bytes = Buffer.byteLength(canonJson(r.data)); });
    } else if (m === 'DELETE') {
      this.rows = this.rows.filter(r => !match(r));
    } else {
      entry.status = 405;
      return json(405, { message: 'not expected here' });
    }
    entry.rows = rows.length;
    if (!represent && m !== 'GET') { entry.status = 204; return route.fulfill({ status: 204, headers: cors }); }
    const out = rows.map(r => this.pick(r, q.get('select')));
    if (single) {
      if (out.length !== 1) { entry.status = 406; return json(406, { code: 'PGRST116', details: 'The result contains ' + out.length + ' rows', hint: null, message: 'JSON object requested, multiple (or no) rows returned' }); }
      return json(entry.status, out[0]);
    }
    const counted = m === 'GET' && /count=exact/.test(headers.prefer || '');
    const res = json(entry.status, out, m === 'GET' ? { 'content-range': (out.length ? entry.from + '-' + (entry.from + out.length - 1) : '*') + '/' + (counted ? entry.total : '*') } : null);
    if (m === 'GET' && this.afterPage) this.afterPage(entry, q);
    return res;
  }
}

/* ---------- the story's data ---------- */
// The settings blobs are what the dashboard page itself writes (every key, normalized values), captured
// from one plain anonymous load: a second device holds exactly such a blob, and the laptop's row is that
// blob minus the registry's per-device fields.
const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const WEEK = { v: 1, periods: [{ start: '08:00', end: '08:45' }, { start: '08:45', end: '09:30' }], weekend: false, cells: {} };
DAYS.forEach(d => { WEEK.cells[d] = d === 'mon' ? ['Morning', 'Morning'] : d === 'tue' ? ['Morning', null] : [null, null]; });
// Schedule Sync applies the grid on the browser's clock: a run whose local time fell in a busy cell (Mon 08:00–09:30,
// Tue 08:00–08:45) ran the Morning preset (headerLang 'en'), the page synced it as designed, and scenario 2's "nothing
// else pushed" failed. So every context runs in a zone whose local time stays out of the grid's busy cells for the next
// two hours: the machine's own zone when it already does (the usual case), else one 6 or 12 hours away.
function scheduleIdleZone(week, now = Date.now(), spanMs = 2 * 3600e3) {
  const mins = (hm) => { const [h, m] = hm.split(':').map(Number); return h * 60 + m; };
  const busy = (zone, t) => {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: zone, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(new Date(t)).map(x => [x.type, x.value]));
    const day = p.weekday.toLowerCase().slice(0, 3), m = Number(p.hour) * 60 + Number(p.minute);
    return (week.cells[day] || []).some((c, i) => c && m >= mins(week.periods[i].start) && m < mins(week.periods[i].end));
  };
  for (const zone of [undefined, 'Etc/GMT-6', 'Etc/GMT+6', 'Etc/GMT-12']) {
    let idle = true;
    for (let t = now; t <= now + spanMs && idle; t += 60e3) idle = !busy(zone, t);
    if (idle) return zone;
  }
  throw new Error('smoke-sync: no time zone keeps the fixture schedule idle for the run');
}
const IDLE_ZONE = scheduleIdleZone(WEEK);
const ZONE = IDLE_ZONE ? { timezoneId: IDLE_ZONE } : {};
if (IDLE_ZONE) console.log(`smoke-sync: the browser runs in ${IDLE_ZONE} (local time here is inside the fixture schedule's busy cells)`);
let DEVICE_SETTINGS = null, ACCOUNT_SETTINGS = null, OMIT = [];
const omitted = (field, omit) => omit.some(p => p === field || (p.startsWith('*') && field.endsWith(p.slice(1))) || (p.endsWith('*') && field.startsWith(p.slice(0, -1))));
const projectSettings = (blob) => Object.fromEntries(Object.entries(blob).filter(([k]) => !omitted(k, OMIT)));
async function captureDashboardBlob(browser) {
  const ctx = await browser.newContext({ serviceWorkers: 'block', ...ZONE });
  await ctx.route('**/*', route => (route.request().url().startsWith(BASE) ? route.continue() : route.abort()));
  const page = await ctx.newPage();
  await page.goto(BASE + '/classroom_dashboard.html', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.IvritSaves && document.readyState !== 'loading', null, { timeout: HYDRATE_MS });
  await page.waitForTimeout(1500);
  const out = await page.evaluate(() => {
    saveSettingsToStorage();
    const entry = window.IvritSaves.registry().find(e => e.tool === 'Dashboard' && e.kind === 'settings') || {};
    return { blob: JSON.parse(localStorage.getItem('hebrewDashboard_settings')), omit: entry.omit || [] };
  });
  await ctx.close();
  const base = out.blob;
  OMIT = out.omit;
  DEVICE_SETTINGS = Object.assign({}, base, { location: 'Boston, MA', dashTextHTML: '<div>hi</div>', rosters: { dev1_0: { name: 'My class', names: [] } }, activeRosterId: 'dev1_0', pickerSessions: {}, zoomLevel: 110 });
  const laptop = Object.assign({}, base, { location: 'Atlanta, GA', engDateFmt: 'LONG', dashTextHTML: '<div>Boker tov!</div>', scheduleEnabled: true, scheduleShowCountdown: true, scheduleShowPeriods: true, countdownShowPresetName: true, scheduleWeek: WEEK, presetColors: { Morning: '#aabbcc' } });
  ACCOUNT_SETTINGS = projectSettings(laptop);   // what the laptop's upload projected
  return { keys: Object.keys(base).length, omit: out.omit };
}
const CLOUD_ROWS = () => [
  { tool: 'Dashboard', kind: 'preset', name: 'Morning', data: { headerLang: 'en', showTimer: true } },
  { tool: 'Dashboard', kind: 'presetFolders', name: 'default', data: { v: 1, root: [{ t: 'item', name: 'Morning' }] } },
  { tool: 'Dashboard', kind: 'schedule', name: '2026-2027', data: { v: 2, week: WEEK } },
  { tool: 'Dashboard', kind: 'scheduleFolders', name: 'default', data: { v: 1, root: [{ t: 'item', name: '2026-2027' }] } },
  { tool: 'Dashboard', kind: 'roster', name: 'lap_0', data: { name: 'Kitah Alef', names: ['Noa', 'Eitan'] } },
  { tool: 'Dashboard', kind: 'settings', name: 'default', data: ACCOUNT_SETTINGS }
];
const WORKSHEET_ROWS = () => [
  { tool: 'Worksheet', kind: 'preset', name: 'Week 1', data: { selectedLetters: ['א', 'ב'], selectedVowels: ['kamatz'], pageSize: 'letter' } },
  { tool: 'Worksheet', kind: 'preset', name: 'Review', data: { selectedLetters: ['ג'], selectedVowels: ['patach'] } },
  { tool: 'Worksheet', kind: 'presetFolders', name: 'default', data: { v: 1, root: [{ t: 'folder', id: 'f1', name: 'Fall', collapsed: false, children: [{ t: 'item', name: 'Week 1' }] }, { t: 'item', name: 'Review' }] } }
];
const DICT_ROWS = () => [
  { tool: 'Dictionary', kind: 'wordList', name: 'm1abc_x1y2z', data: { name: 'Week 3 words', created: 1700000000000, updated: 1700000100000, words: [{ word: 'שָׁלוֹם', translation: 'peace', translit: 'shalom', pos: 'noun', era: 'bib' }] } },
  { tool: 'Dictionary', kind: 'wordList', name: 'm1abd_q9w8e', data: { name: 'Colors', created: 1700000200000, updated: 1700000300000, words: [{ word: 'אָדֹם', translation: 'red', translit: 'adom', pos: 'adj', era: 'mod' }] } }
];
const B64 = 'AAEAAAALAIAAAwAwT1MvMg==';   // not a real face: the module only decodes it, nothing loads it here
const FONT_ROW = (name) => ({ tool: 'Suite', kind: 'font', name: name || 'Morah Handwriting', data: { name: name || 'Morah Handwriting', b64: B64, family: name || 'Morah Handwriting' } });
const PROFILES = { activeProfile: 'Sarah', profiles: { Sarah: { created: 1700000000000, order: 1700000000000, results: [{ savedAt: '2026-09-01T10:00:00.000Z', pct: 90, correct: 9, total: 10, timeSec: 40, timerMode: 'off', settings: {}, cards: [] }], ladder: { levels: { l1: { bestPct: 90, passedAt: '2026-09-01T10:00:00.000Z' } } } } } };
const TROPE_PROGRESS = { v: 1, tropes: { etnachta: { r: 3, w: 1 }, sofpasuk: { r: 5, w: 0 } }, families: { disjunctive: true }, pbStreak: 4 };
// A memory record the module would have written for a fake row, as the seed's sync memory carries it.
const memOf = (row) => ({ h: row.data_hash, id: row.id, u: row.updated_at, at: '2026-09-14T00:00:00.000Z' });
// The seed: a remembered session, the chip's name cache, and (unless meta2:false — a fresh device) the v2 sync
// memory with hydrated[uid] set (not the first hydration: no card) and `memory` = users[uid]. device: the
// dashboard's own blob. The dashboard's first-run card is marked seen (a device that has been set up).
const SEED = (opts = {}) => {
  const s = {};
  s[AUTH_KEY] = JSON.stringify(SESSION);
  s.ivritSuite_accountCache = JSON.stringify({ email: EMAIL, name: 'Test Teacher' });
  if (opts.meta2 !== false) {
    const m = { v: 2, users: {}, legacy: {}, hydrated: {} };
    if (opts.hydrated !== false) m.hydrated[UID] = '2026-09-14T00:00:00.000Z';
    if (opts.memory) m.users[UID] = opts.memory;
    s.ivritSuite_syncMeta2 = JSON.stringify(m);
  }
  if (opts.device) s.hebrewDashboard_settings = JSON.stringify(opts.device === true ? DEVICE_SETTINGS : opts.device);
  if (!opts.firstRun) s.hebrewDashboard_setupSeen = '1';
  Object.assign(s, opts.extra || {});
  return s;
};

/* ---------- harness ---------- */
const results = [];
function check(name, ok, detail) { results.push({ name, ok: !!ok }); console.log((ok ? 'PASS ' : 'FAIL ') + name + (ok || !detail ? '' : ' — ' + detail)); }
async function startServer() {
  const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: ROOT, stdio: 'ignore' });
  for (let i = 0; i < 50; i++) {
    try { const r = await fetch(BASE + '/index.html', { method: 'HEAD' }); if (r.ok) return srv; } catch (e) {}
    await sleep(200);
  }
  throw new Error('http.server did not start');
}
// One context per scenario: localStorage seeded once (a second page in the same context keeps what the first
// one synced), the SDK served from the file, the project's origin answered by the fake cloud. Every load
// snapshots localStorage into window.__lsAtLoad before the page's scripts run (what a sign-out or an erase left)
// and records the module's window events.
async function openContext(browser, cloud, seed) {
  const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 1280, height: 900 }, acceptDownloads: true, ...ZONE });
  await ctx.addInitScript((seed) => {
    if (!localStorage.getItem('__smoke_seeded')) { for (const k of Object.keys(seed)) localStorage.setItem(k, seed[k]); localStorage.setItem('__smoke_seeded', '1'); }
    try { window.__lsAtLoad = JSON.stringify(Object.assign({}, localStorage)); } catch (e) {}
    window.__ev = { fonts: [], hydrated: [], prefs: [] };
    window.addEventListener('ivritsuite:fonts', e => window.__ev.fonts.push(e.detail && e.detail.name));
    window.addEventListener('ivritsuite:hydrated', e => window.__ev.hydrated.push(e.detail));
    window.addEventListener('ivritsuite:prefs', e => window.__ev.prefs.push(e.detail));
  }, seed);
  await ctx.route('**/*', route => {
    const u = route.request().url();
    if (u.startsWith(BASE) || u.startsWith('data:') || u.startsWith('blob:')) return route.continue();
    if (u === CFG.sdk) return route.fulfill({ status: 200, body: SDK_BYTES, headers: { 'content-type': 'application/javascript; charset=utf-8', 'access-control-allow-origin': '*' } });
    if (cloud && u.startsWith(CFG.url)) return cloud.handle(route);
    return route.abort();
  });
  return ctx;
}
const DASH_TOOLS = ['Dashboard', 'Suite'], GEN_TOOLS = ['Worksheet', 'Suite', 'Dictionary'];
// Opens a page and waits for the signed-in state and a settled hydration of `tools`. Native dialogs are
// answered by `dialogs.mode` ('accept' | 'dismiss', flip it per step) and recorded in `dialogs.seen`.
async function openPage(ctx, file, { tools = DASH_TOOLS, signedIn = true, settle = true } = {}) {
  const page = await ctx.newPage();
  const errors = [], dialogs = { mode: 'accept', seen: [] }, warnings = [];
  page.on('pageerror', e => errors.push(String(e && e.message || e)));
  page.on('console', m => { if ((m.type() === 'warning' || m.type() === 'error') && /\[(saves|account)\]/.test(m.text())) warnings.push(m.text().slice(0, 240)); });
  page.on('dialog', d => { dialogs.seen.push({ type: d.type(), message: d.message() }); if (dialogs.mode === 'dismiss') d.dismiss().catch(() => {}); else d.accept().catch(() => {}); });
  if (process.env.SMOKE_DEBUG) page.on('console', m => console.log('    [page]', m.type(), m.text().slice(0, 300)));
  await page.goto(BASE + '/' + file, { waitUntil: 'domcontentloaded' });
  if (signedIn) {
    await page.waitForFunction(() => window.IvritAccount && window.IvritSaves && IvritAccount.status() === 'signed-in', null, { timeout: HYDRATE_MS });
    if (settle) await settled(page, tools, HYDRATE_MS);
  } else {
    await page.waitForFunction(() => window.I18n && document.readyState !== 'loading', null, { timeout: HYDRATE_MS }).catch(() => {});
    await page.waitForTimeout(800);
  }
  return { page, errors, dialogs, warnings };
}
// True once the module reports settled(tools) within ms; false on a timeout (the check then prints the state).
async function settled(page, tools, ms) {
  return page.waitForFunction((tools) => window.IvritSaves && IvritSaves._test.settled(tools), tools, { timeout: ms || WRITE_MS }).then(() => true, () => false);
}
// Waits until fn(cloud.log) is truthy, polling; false on a timeout.
async function waitLog(fn, ms) {
  const t = Date.now();
  while (Date.now() - t < (ms || WRITE_MS)) { if (fn()) return true; await sleep(50); }
  return !!fn();
}
// After a click that reloads the page: resolves once a NEW document is signed out and past loading.
async function afterReload(page, ms) {
  const t = Date.now();
  while (Date.now() - t < (ms || HYDRATE_MS)) {
    try { if (await page.evaluate(() => !window.__before && !!window.IvritAccount && IvritAccount.status() !== 'loading' && document.readyState !== 'loading')) return true; } catch (e) {}
    await sleep(100);
  }
  return false;
}
async function clickSignOut(page) {
  await page.evaluate(() => { window.__before = true; IvritAccount.openMenu(); });
  await page.locator('[data-ivk="signout"]').click();
  return afterReload(page);
}
const ls = (page, key) => page.evaluate((k) => localStorage.getItem(k), key);
const lsJSON = async (page, key) => { const v = await ls(page, key); return v === null ? null : JSON.parse(v); };
const lsAtLoad = (page) => page.evaluate(() => JSON.parse(window.__lsAtLoad || '{}'));
const statusText = (page, host) => page.evaluate((h) => { const n = document.querySelector(h + ' .ivsav-status'); return n ? n.textContent : null; }, host);
const overlays = (page) => page.evaluate(() => document.querySelectorAll('.ivsav-overlay, .ivacct-modal').length);
const meta2 = (page) => lsJSON(page, 'ivritSuite_syncMeta2');
const memoryOf = async (page, tool, kind) => { const m = (await meta2(page)) || {}; return Object.keys((((m.users || {})[UID] || {})[tool] || {})[kind] || {}).sort(); };
const fontsIn = (page) => page.evaluate(() => listUserFonts().then(l => l.map(f => f.name).sort()));
const fontBytes = (page, b64) => page.evaluate((b64) => { const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; }, b64);
// A row's state from the last classification; an untouched empty default class (a seed) reads 'seed'.
const planStates = (page, tool) => page.evaluate((tool) => { const p = window.IvritSaves.lastPlan(tool); return p ? Object.fromEntries(p.rows.map(r => [r.kind + ':' + r.name, r.seed && r.state === 'local-only' ? 'seed' : r.state])) : null; }, tool || 'Dashboard');
const allSame = (states) => !!states && Object.values(states).every(v => v === 'synced' || v === 'seed');
const dashState = (page) => page.evaluate((UID) => {
  const s = JSON.parse(localStorage.getItem('hebrewDashboard_settings') || 'null');
  const meta = JSON.parse(localStorage.getItem('ivritSuite_syncMeta2') || '{}');
  const mem = (((meta.users || {})[UID] || {}).Dashboard || {}).settings;
  return {
    enabled: s && s.scheduleEnabled, periods: s && s.scheduleWeek ? s.scheduleWeek.periods.length : 0, mon: s && s.scheduleWeek ? s.scheduleWeek.cells.mon[0] : null,
    color: s && s.presetColors && s.presetColors.Morning, location: s && s.location, rosters: s ? Object.keys(s.rosters || {}).sort() : [], active: s && s.activeRosterId, zoom: s && s.zoomLevel,
    presets: Object.keys(JSON.parse(localStorage.getItem('hebrewDashboard_presets') || '{}')), schedules: Object.keys(JSON.parse(localStorage.getItem('hebrewDashboard_schedules') || '{}')),
    memory: !!(mem && mem.default && typeof mem.default.h === 'string' && mem.default.h.indexOf('1.') === 0)
  };
}, UID);
const liveDash = (page) => page.evaluate(() => ({
  checked: document.getElementById('scheduleEnabled').checked,
  bodyShown: document.getElementById('scheduleSyncBody').style.display !== 'none',
  schedules: (document.getElementById('savedScheduleList') || {}).textContent || '',
  presets: (document.getElementById('presetList') || {}).textContent || ''
}));
const pickerState = (page) => page.evaluate(() => {
  const sel = document.getElementById('pickerClassSel'), note = document.getElementById('pickerClassNote');
  return { value: sel ? sel.value : null, options: sel ? [...sel.options].map(o => o.textContent) : [], chips: (document.getElementById('pickerChips') || {}).textContent || '', note: note && note.style.display !== 'none' ? note.textContent : '', toast: (document.getElementById('appToast') || {}).textContent || '' };
});
const treeOf = (t) => { const out = []; (function walk(arr, p) { (arr || []).forEach(n => { if (n.t === 'item') out.push(p + n.name); else { out.push(p + n.name + '/'); walk(n.children || [], p + n.name + '/'); } }); })(t.root, ''); return out; };
const param = (e, k) => new URLSearchParams(e.search || '').get(k);
const reqs = (cloud, from, m, kind) => cloud.log.slice(from).filter(e => e.table === 'saves' && (!m || e.m === m) && (!kind || (e.body && e.body.kind === kind)));
const patchesOn = (cloud, id) => cloud.log.filter(e => e.m === 'PATCH' && param(e, 'id') === 'eq.' + id).length;
const methods = (cloud, from) => cloud.log.slice(from).map(e => e.m + (e.table ? ' ' + e.table : e.kind ? ' ' + e.kind : '') + (e.body && e.body.kind ? ' ' + e.body.kind + ':' + e.body.name : e.hit && e.m !== 'GET' ? ' ' + e.hit.join(',') : e.hit && e.hit.length === 1 ? ' ' + e.hit[0] : '') + (e.status && e.status !== 200 && e.status !== 201 ? ' ' + e.status : '') + (e.rows === 0 && e.m !== 'GET' ? ' (0 rows)' : '')).join(' | ');

// The D scenarios' helpers.
const TORAH_TOOLS = ['TorahTrainer', 'Suite'], FC_TOOLS = ['FlashCards', 'Suite', 'Dictionary'];
const setSession = (page) => page.evaluate(([k, v]) => localStorage.setItem(k, v), [AUTH_KEY, JSON.stringify(SESSION)]);
const waitSignedIn = (page) => page.waitForFunction(() => window.IvritAccount && window.IvritSaves && IvritAccount.status() === 'signed-in', null, { timeout: HYDRATE_MS });
const patchesSince = (cloud, from, id) => reqs(cloud, from, 'PATCH').filter(e => param(e, 'id') === 'eq.' + id);
const statusLine = (page, host) => page.evaluate((h) => { const n = document.querySelector(h + ' .ivsav-status'); return n ? { text: n.textContent, error: n.classList.contains('is-error') } : null; }, host);

const browser = await chromium.launch();
const srv = await startServer();
try {
  const cap = await captureDashboardBlob(browser);
  check('0: captured the dashboard\'s own settings blob and the registry\'s per-device fields', cap.keys > 40 && cap.omit.includes('rosters') && cap.omit.includes('zoomLevel') && !('rosters' in ACCOUNT_SETTINGS) && ACCOUNT_SETTINGS.scheduleEnabled === true, JSON.stringify(cap));

  // ---- 1. hydrate at load: a fresh device on the generator takes the account's rows without a click ----
  if (want(1)) {
    const cloud = new FakeCloud(WORKSHEET_ROWS().concat(DICT_ROWS()));
    const initialIds = cloud.rows.map(r => r.id).sort();
    const ctx = await openContext(browser, cloud, SEED({ meta2: false }));
    const { page, errors } = await openPage(ctx, 'hebrew_blend_generator.html', { tools: GEN_TOOLS });
    const r = await page.evaluate((UID) => ({
      presets: Object.keys(JSON.parse(localStorage.getItem('hebrewBlender_presets') || '{}')).sort(),
      tree: JSON.parse(localStorage.getItem('hebrewBlender_presetsFolders') || 'null'),
      lists: Object.keys((JSON.parse(localStorage.getItem('ivritSuite_wordLists') || '{}').lists) || {}).sort(),
      rendered: (document.getElementById('presetList') || {}).textContent || '',
      status: (document.querySelector('#cloudSavesPanel .ivsav-status') || {}).textContent || '',
      overlays: document.querySelectorAll('.ivsav-overlay, .ivacct-modal').length,
      hydrated: !!((JSON.parse(localStorage.getItem('ivritSuite_syncMeta2') || '{}').hydrated || {})[UID]),
      events: window.__ev.hydrated.map(d => ({ tools: d.tools, ok: d.ok, first: d.first }))
    }), UID);
    check('1: the presets and their folder tree landed and the page rendered them', JSON.stringify(r.presets) === '["Review","Week 1"]' && r.tree && JSON.stringify(treeOf(r.tree)) === '["Fall/","Fall/Week 1","Review"]' && /Week 1/.test(r.rendered) && /Review/.test(r.rendered), JSON.stringify({ presets: r.presets, tree: r.tree && treeOf(r.tree), rendered: r.rendered.slice(0, 80) }));
    check('1: the Dictionary word lists landed too (alsoPull)', JSON.stringify(r.lists) === '["m1abc_x1y2z","m1abd_q9w8e"]', JSON.stringify(r.lists));
    check('1: the status line reads "Saved in your account", no card, the first hydration is marked', /^Saved in your account · /.test(r.status) && r.overlays === 0 && r.hydrated && r.events.some(e => e.first && e.ok), JSON.stringify({ status: r.status, overlays: r.overlays, hydrated: r.hydrated, events: r.events }));
    const gets = cloud.log.filter(e => e.m === 'GET' && e.table === 'saves');
    const listings = gets.filter(e => /^in\./.test(param(e, 'tool') || '')), loads = gets.filter(e => /^eq\./.test(param(e, 'id') || ''));
    const firstTools = listings.length ? (param(listings[0], 'tool') || '').slice(4, -1).split(',') : [];
    check('1: the listing is one GET with tool=in.(…) over every tool and select=tool,… (a first hydration is device-wide)', listings.length >= 1 && /^tool,/.test(param(listings[0], 'select') || '') && ['Suite', 'Worksheet', 'FlashCards', 'Dictionary', 'TorahTrainer', 'TropeTutor', 'Dashboard'].every(t => firstTools.includes(t)) && /^tool\.asc,kind\.asc,name\.asc,id\.asc/.test(param(listings[0], 'order') || ''), JSON.stringify({ listings: listings.map(e => e.search) }));
    // Every fetched row is one that landed (2 presets, the tree, 2 word lists), each read once: a word list with no local copy
    // is read while the plan is made, for its label (the row name is an id; the listing carries no data), and its download
    // takes that same read — so 5 rows cost 5 loads.
    const landedIds = initialIds, loadedIds = [...new Set(loads.map(e => (param(e, 'id') || '').slice(3)))].sort();
    check('1: only the rows that landed were fetched, each once (2 presets, 1 tree, 2 word lists — a list\'s label read is its download)', JSON.stringify(loadedIds) === JSON.stringify(landedIds) && loads.length === 5, JSON.stringify({ loads: loads.length, landed: landedIds.length, loaded: loadedIds.length, gets: gets.map(e => e.search) }));
    const before = cloud.log.length;
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.IvritAccount && window.IvritSaves && IvritAccount.status() === 'signed-in', null, { timeout: HYDRATE_MS });
    const ok2 = await settled(page, GEN_TOOLS, HYDRATE_MS);
    const gets2 = cloud.log.slice(before).filter(e => e.m === 'GET' && e.table === 'saves');
    const loads2 = gets2.filter(e => /^eq\./.test(param(e, 'id') || '')), listings2 = gets2.filter(e => /^in\./.test(param(e, 'tool') || ''));
    const secondTools = listings2.length ? (param(listings2[0], 'tool') || '').slice(4, -1).split(',').sort() : [];
    check('1: a reload lists only this page\'s tools, once, and fetches no row (every hash matches the memory)', ok2 && loads2.length === 0 && listings2.length === 1 && JSON.stringify(secondTools) === '["Classes","Dictionary","Suite","Worksheet"]' && /^Saved in your account/.test(await statusText(page, '#cloudSavesPanel') || ''), JSON.stringify({ ok2, loads: loads2.length, tools: secondTools, calls: methods(cloud, before) }));
    await page.screenshot({ path: path.join(SHOTS, '1-generator-hydrated.png') });
    check('1: 0 pageerrors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }

  // ---- 1b. a device with its own preferences opens the generator first: the account's preferences land on this load ----
  // The account also holds the generator's remembered setup, whose re-apply writes two preference keys (the Hebrew
  // size and live preview); the preferences' useCloud runs with the downloads, so that write cannot leave the row
  // "changed meanwhile" (it did until S457: the status line's error, the device's own preferences until a reload).
  if (want('1B')) {
    const cloud = new FakeCloud([
      { tool: 'Suite', kind: 'prefs', name: 'default', data: { lang: 'en', darkMode: '1', kbdLayout: 'qwerty', inputMode: 'auto' } },
      { tool: 'Worksheet', kind: 'lastState', name: 'default', data: { selectedLetters: ['א', 'ב'], selectedVowels: ['kamatz'], wsTitle: 'Week 2', hebFontSize: 60, livePreview: false } }
    ]);
    const ctx = await openContext(browser, cloud, SEED({ meta2: false, extra: { hebrewBlender_darkMode: '0', hebrewBlender_kbdLayout: 'abc' } }));
    const { page, errors } = await openPage(ctx, 'hebrew_blend_generator.html', { tools: GEN_TOOLS });
    const r = await page.evaluate((UID) => {
      const m2 = JSON.parse(localStorage.getItem('ivritSuite_syncMeta2') || '{}'), u = (m2.users || {})[UID] || {};
      return { dark: localStorage.getItem('hebrewBlender_darkMode'), kbd: localStorage.getItem('hebrewBlender_kbdLayout'), bodyDark: document.body.classList.contains('dark'),
        remembered: !!(u.Suite && u.Suite.prefs && u.Suite.prefs.default), kept: /Suite\/prefs\/default#/.test(localStorage.getItem('ivritSuite_replaced') || ''),
        title: (document.getElementById('wsTitle') || {}).value, status: (document.querySelector('#cloudSavesPanel .ivsav-status') || {}).textContent || '' };
    }, UID);
    check('1b: the account\'s preferences landed on the first load (dark on, qwerty, the page dark) and the row is remembered', r.dark === '1' && r.kbd === 'qwerty' && r.bodyDark && r.remembered, JSON.stringify(r));
    check('1b: the device\'s own preferences were kept for download first', r.kept, JSON.stringify(r));
    check('1b: the remembered setup landed too, and the status line reads "Saved in your account"', r.title === 'Week 2' && /^Saved in your account · /.test(r.status), JSON.stringify({ title: r.title, status: r.status }));
    const prefsPosts = cloud.log.filter(e => e.m === 'POST' && e.table === 'saves' && e.body && e.body.kind === 'prefs');
    check('1b: the preferences were never inserted as a second row (no POST, no 409)', prefsPosts.length === 0, JSON.stringify(prefsPosts.map(e => e.status)));
    check('1b: 0 pageerrors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // ---- 1c. a fresh device whose only preference is the one its page wrote (the backup panel's Automatic mode) ----
  if (want('1C')) {
    const cloud = new FakeCloud([{ tool: 'Suite', kind: 'prefs', name: 'default', data: { lang: 'en', darkMode: '1', kbdLayout: 'qwerty', inputMode: 'auto' } }]);
    const ctx = await openContext(browser, cloud, SEED({ meta2: false }));
    const { page, errors } = await openPage(ctx, 'hebrew_blend_generator.html', { tools: GEN_TOOLS });
    const r = await page.evaluate(() => ({ dark: localStorage.getItem('hebrewBlender_darkMode'), mode: localStorage.getItem('hebrewBlender_inputMode'), kept: localStorage.getItem('ivritSuite_replaced'), unsynced: IvritSaves.pendingSignOut().unsynced }));
    check('1c: the account\'s preferences land and no "replaced" copy is kept, since they change none of the device\'s fields', r.dark === '1' && r.mode === 'auto' && !/Suite\/prefs\/default#/.test(r.kept || '') && r.unsynced === 0, JSON.stringify(r));
    check('1c: 0 pageerrors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // ---- 2. a tool opened later on a hydrated device: the account's settings win over the page's fresh defaults ----
  if (want(2)) {
    const cloud = new FakeCloud(CLOUD_ROWS().concat(WORKSHEET_ROWS()));
    const wk = cloud.find('preset', 'Week 1', 'Worksheet');
    const ctx = await openContext(browser, cloud, SEED({ memory: { Worksheet: { preset: { 'Week 1': memOf(wk) } } }, extra: { hebrewBlender_presets: JSON.stringify({ 'Week 1': wk.data }) } }));
    const settingsRow = cloud.find('settings', 'default'), stampBefore = settingsRow.updated_at;
    const { page, errors } = await openPage(ctx, 'classroom_dashboard.html');
    const d = await dashState(page), live = await liveDash(page), pk = await pickerState(page), states = await planStates(page);
    check("2: the account's settings landed over the page's freshly written defaults, this device's own fields kept", d.enabled === true && d.periods === 2 && d.mon === 'Morning' && d.color === '#aabbcc' && d.location === 'Atlanta, GA' && d.rosters.length === 1 && d.rosters.includes('lap_0') && d.active === 'lap_0', JSON.stringify(d));
    check('2: the preset, the schedule and the class list came with it; the row reads synced in lastPlan and every dashboard row is synced or a seed', d.presets.includes('Morning') && d.schedules.includes('2026-2027') && d.memory && states && states['settings:default'] === 'synced' && allSame(states), JSON.stringify({ d, states }));
    check('2: the live page shows Schedule Sync on with its body, the schedule and the preset — no reload', live.checked && live.bodyShown && /2026-2027/.test(live.schedules) && /Morning/.test(live.presets), JSON.stringify(live));
    // (the page no longer makes an empty "My class" for itself, so there is no default to move off and nothing to announce)
    check("2: the picker shows the account's class — the only one listed (no empty default is made any more)", pk.value === 'lap_0' && pk.options.length === 1 && /Kitah Alef \(2\)/.test(pk.options[0]) && /Noa/.test(pk.chips) && pk.note === '', JSON.stringify(pk));
    const pushed = cloud.log.filter(e => e.table === 'saves' && ((e.m === 'PATCH' && param(e, 'id') === 'eq.' + settingsRow.id) || (e.m === 'POST' && e.body && e.body.kind === 'settings')));
    const changedFields = Object.keys(Object.assign({}, settingsRow.data, ACCOUNT_SETTINGS)).filter(k => canonJson(settingsRow.data[k]) !== canonJson(ACCOUNT_SETTINGS[k])).map(k => k + ': ' + canonJson(ACCOUNT_SETTINGS[k]).slice(0, 60) + ' → ' + canonJson(settingsRow.data[k]).slice(0, 60));
    // The live page's re-apply gives its seeded Default preset a class colour once the weekly grid is in (presetColors):
    // the module pushes that normalized form up in one PATCH so both sides read the same; nothing else moves.
    check("2: at most one PATCH of the settings row, carrying only the page's own normalization (presetColors), nothing else pushed", pushed.length <= 1 && pushed.every(e => e.m === 'PATCH') && changedFields.every(f => /^presetColors: /.test(f)) && (pushed.length === 0 || settingsRow.updated_at !== stampBefore), JSON.stringify({ pushed: pushed.length, changedFields, calls: methods(cloud, 0) }));
    const canon = await page.evaluate(() => ({ same: IvritSaves._test.DASHBOARD_DEFAULT_PRESET_CANON === IvritSaves._test.canonJson(DEFAULT_PRESET.Default), module: IvritSaves._test.DASHBOARD_DEFAULT_PRESET_CANON.length, page: IvritSaves._test.canonJson(DEFAULT_PRESET.Default).length }));
    check("12: DASHBOARD_DEFAULT_PRESET_CANON equals canonJson of the page's own DEFAULT_PRESET.Default", canon.same, JSON.stringify(canon));
    await page.screenshot({ path: path.join(SHOTS, '2-dashboard-hydrated.png') });
    check('2: 0 pageerrors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // ---- 3. write-through: the page's own saves reach the account, conditionally ----
  if (want(3)) {
    const cloud = new FakeCloud(CLOUD_ROWS());
    const ctx = await openContext(browser, cloud, SEED({ device: true }));
    const { page, errors, dialogs } = await openPage(ctx, 'classroom_dashboard.html');
    let from = cloud.log.length;
    await page.evaluate(() => { document.getElementById('presetName').value = 'Evening'; savePreset(); });
    let ok = await settled(page, DASH_TOOLS);
    const local = await page.evaluate(() => JSON.parse(localStorage.getItem('hebrewDashboard_presets')).Evening);
    const posts = reqs(cloud, from, 'POST', 'preset');
    const row = cloud.find('preset', 'Evening');
    const others = reqs(cloud, from).filter(e => !(e.m === 'POST' && e.body.kind === 'preset') && !(e.m === 'PATCH' && (e.hit || []).join() === 'presetFolders:default'));
    check('3: a preset saved through the page → exactly one POST within 4 s, with tool/kind/name and the canonical hash of its data (plus the tree row the page filed it in)', ok && posts.length === 1 && posts[0].body.tool === 'Dashboard' && posts[0].body.name === 'Evening' && posts[0].body.data_hash === hashOf(local) && posts[0].body.data_hash === hashOf(posts[0].body.data) && !!row && others.length === 0, JSON.stringify({ ok, calls: methods(cloud, from), hash: posts[0] && posts[0].body.data_hash === hashOf(local) }));
    const stamp1 = row && row.updated_at;
    from = cloud.log.length;
    await page.evaluate(() => { settings.location = 'Haifa'; overwritePreset('Evening'); });
    ok = await settled(page, DASH_TOOLS);
    const patches = reqs(cloud, from, 'PATCH');
    check('3: an edit → one conditional PATCH carrying id=eq.<row> and updated_at=eq.<the fake\'s stamp>', ok && patches.length === 1 && param(patches[0], 'id') === 'eq.' + row.id && param(patches[0], 'updated_at') === 'eq.' + stamp1 && patches[0].rows === 1 && row.data.location === 'Haifa' && reqs(cloud, from).length === 1 && dialogs.seen.some(d => /Overwrite|overwrite|replace/i.test(d.message)), JSON.stringify({ ok, calls: methods(cloud, from), search: patches[0] && patches[0].search, stamp1 }));
    const stamp2 = row.updated_at;
    from = cloud.log.length;
    await page.evaluate(() => deletePreset('Evening'));
    ok = await settled(page, DASH_TOOLS);
    const dels = reqs(cloud, from, 'DELETE');
    check('3: a delete → one conditional DELETE (id=eq. and updated_at=eq.), the row gone, the confirm named the account', ok && dels.length === 1 && param(dels[0], 'id') === 'eq.' + row.id && param(dels[0], 'updated_at') === 'eq.' + stamp2 && dels[0].rows === 1 && !cloud.find('preset', 'Evening') && dialogs.seen.some(d => /removed from your account/.test(d.message)), JSON.stringify({ ok, calls: methods(cloud, from), search: dels[0] && dels[0].search }));
    from = cloud.log.length;
    await page.evaluate(() => savePresetsStorage());
    ok = await settled(page, DASH_TOOLS);
    check('3: an unchanged re-save → no request', ok && reqs(cloud, from).length === 0, JSON.stringify({ ok, calls: methods(cloud, from) }));
    // the refused PATCH: another device moved the row meanwhile (a newer stamp, other data)
    await page.evaluate(() => { document.getElementById('presetName').value = 'Night'; savePreset(); });
    ok = await settled(page, DASH_TOOLS);
    const night = cloud.find('preset', 'Night');
    const stale = night && night.updated_at;
    night.data = Object.assign({}, night.data, { headerLang: 'he', dowLang: 'en' }); night.updated_at = cloud.stamp(); night.data_hash = hashOf(night.data);
    from = cloud.log.length;
    await page.evaluate(() => { settings.location = 'Eilat'; overwritePreset('Night'); });
    ok = await settled(page, DASH_TOOLS, 8000);
    const refused = reqs(cloud, from, 'PATCH').filter(e => param(e, 'updated_at') === 'eq.' + stale);
    const presets = await page.evaluate(() => JSON.parse(localStorage.getItem('hebrewDashboard_presets')));
    const copy = cloud.find('preset', 'Night (from another device)');
    check('3: a PATCH the fake refuses (0 rows: the row moved behind the page\'s back) → the page re-hydrates and keeps both, no dialog', ok && refused.length === 1 && refused[0].rows === 0 && presets.Night && presets.Night.location === 'Eilat' && presets['Night (from another device)'] && presets['Night (from another device)'].headerLang === 'he' && !!copy && copy.data.headerLang === 'he' && night.data.location === 'Eilat' && (await overlays(page)) === 0, JSON.stringify({ ok, refused: refused.map(e => e.rows), local: Object.keys(presets), cloud: cloud.rows.filter(r => r.kind === 'preset').map(r => r.name), calls: methods(cloud, from) }));
    await page.screenshot({ path: path.join(SHOTS, '3-write-through.png') });
    check('3: 0 pageerrors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // ---- 4. two tabs: a page-write stamp marks the other tab stale, never rewrites its live setup; a stale blob deletes nothing ----
  if (want(4)) {
    const cloud = new FakeCloud(CLOUD_ROWS());
    const ctx = await openContext(browser, cloud, SEED({ device: true }));
    const A = await openPage(ctx, 'classroom_dashboard.html');
    const B = await openPage(ctx, 'classroom_dashboard.html');
    let from = cloud.log.length;
    // (an old roster, written the way an older tab of this page writes one: the page itself no longer adds to settings.rosters)
    const id = await A.page.evaluate(() => { const id = 'old' + Date.now().toString(36) + '_0'; settings.rosters[id] = { name: 'Kitah Bet', names: ['Ari', 'Dana'] }; saveSettingsToStorage(); return id; });
    const okA = await settled(A.page, DASH_TOOLS);
    const postedA = reqs(cloud, from, 'POST', 'roster');
    const bLive = await B.page.evaluate((id) => ({ inMemory: !!settings.rosters[id], inStore: !!(JSON.parse(localStorage.getItem('hebrewDashboard_settings')).rosters || {})[id], options: [...document.getElementById('pickerClassSel').options].map(o => o.textContent) }), id);
    check("4: tab A's old roster went up (one POST); tab B's copy of the old rosters followed the store (the page's own storage listener — this page never adds to them, so its whole-blob save cannot put a removed one back)", okA && postedA.length === 1 && postedA[0].body.name === id && bLive.inStore && bLive.inMemory, JSON.stringify({ okA, posted: postedA.length, bLive }));
    // B's stale whole-blob write, as an older tab of this page makes it (its in-memory settings lack the class A added)
    from = cloud.log.length;
    await B.page.evaluate((id) => { delete settings.rosters[id]; settings.location = 'Haifa'; saveSettingsToStorage(); }, id);
    const okB = await settled(B.page, DASH_TOOLS, 8000);
    const delsB = reqs(cloud, from, 'DELETE');
    const bAfter = await B.page.evaluate((id) => ({ inMemory: !!settings.rosters[id], inStore: !!(JSON.parse(localStorage.getItem('hebrewDashboard_settings')).rosters || {})[id] }), id);
    check("4: tab B's stale whole-blob write deletes nothing in the account", okB && delsB.length === 0 && !!cloud.find('roster', id), JSON.stringify({ okB, deletes: delsB.map(e => e.search), rowKept: !!cloud.find('roster', id), calls: methods(cloud, from) }));
    check('4: tab B re-read the class on its next hydrate (the flush after a stale mark hydrates instead of diffing)', bAfter.inStore && bAfter.inMemory, JSON.stringify(bAfter));
    check('4: 0 pageerrors in both tabs', A.errors.length === 0 && B.errors.length === 0, A.errors.concat(B.errors).join(' | '));
    await ctx.close();
  }
  // ---- 5. Replace hidden while a session is stored ----
  if (want(5)) {
    const cloud = new FakeCloud(CLOUD_ROWS());
    const ctx = await openContext(browser, cloud, SEED({ device: true }));
    const askMode = (page) => page.evaluate(() => {
      window.__ask = ivritAskMode();
      const btns = [...document.querySelectorAll('.ivrit-ask-btn')].map(b => b.dataset.act);
      const box = document.querySelector('[aria-labelledby="ivritAskTitle"]');
      const out = { buttons: btns, note: box ? box.textContent : '', stored: IvritAccount.hasStoredSession(), user: !!IvritAccount.user() };
      const c = document.querySelector('.ivrit-ask-btn[data-act="cancel"]'); if (c) c.click();
      return out;
    });
    const { page, errors } = await openPage(ctx, 'classroom_dashboard.html');
    const r = await askMode(page);
    check('5: the dashboard\'s restore dialog offers Merge only and shows the signed-in note', r.stored && JSON.stringify(r.buttons) === '["merge","cancel"]' && /Replace is not offered/.test(r.note), JSON.stringify(r));
    const hub = await openPage(ctx, 'index.html', { tools: [] });
    const r2 = await askMode(hub.page);
    check('5: the hub\'s AllTools restore dialog offers Merge only too', r2.stored && JSON.stringify(r2.buttons) === '["merge","cancel"]' && /Replace is not offered/.test(r2.note), JSON.stringify(r2));
    check('5: 0 pageerrors', errors.length === 0 && hub.errors.length === 0, errors.concat(hub.errors).join(' | '));
    await ctx.close();
  }
  // ---- 6. deletes propagate: gone here at the next hydrate, unless changed here since (then re-inserted) ----
  if (want(6)) {
    const rows = CLOUD_ROWS().filter(r => r.kind !== 'presetFolders').concat([
      { tool: 'Dashboard', kind: 'preset', name: 'Tefillah', data: { headerLang: 'he', showTimer: false } },
      { tool: 'Dashboard', kind: 'presetFolders', name: 'default', data: { v: 1, root: [{ t: 'item', name: 'Morning' }, { t: 'item', name: 'Tefillah' }] } }
    ]);
    const cloud = new FakeCloud(rows);
    const morning = Object.assign({}, cloud.find('preset', 'Morning')), tefillah = Object.assign({}, cloud.find('preset', 'Tefillah'));
    // device A took the account's presets, then deletes both through the page
    const ctxA = await openContext(browser, cloud, SEED({ device: true }));
    const A = await openPage(ctxA, 'classroom_dashboard.html');
    let from = cloud.log.length;
    await A.page.evaluate(() => { deletePreset('Morning'); deletePreset('Tefillah'); });
    const okA = await settled(A.page, DASH_TOOLS);
    const delsA = reqs(cloud, from, 'DELETE');
    check('6: device A deleted both presets → two conditional DELETEs, the rows gone', okA && delsA.length === 2 && delsA.every(e => /^eq\./.test(param(e, 'id') || '') && /^eq\./.test(param(e, 'updated_at') || '') && e.rows === 1) && !cloud.find('preset', 'Morning') && !cloud.find('preset', 'Tefillah'), JSON.stringify({ okA, calls: methods(cloud, from) }));
    check('6: 0 pageerrors on device A', A.errors.length === 0, A.errors.join(' | '));
    await ctxA.close();
    // device B synced both earlier (its memory holds them) and edited Tefillah since
    const seedB = SEED({ device: true, memory: { Dashboard: { preset: { Morning: memOf(morning), Tefillah: memOf(tefillah) } } },
      extra: { hebrewDashboard_presets: JSON.stringify({ Morning: morning.data, Tefillah: Object.assign({}, tefillah.data, { showTimer: true, note: 'edited here' }) }) } });
    const ctxB = await openContext(browser, cloud, seedB);
    from = cloud.log.length;
    const B = await openPage(ctxB, 'classroom_dashboard.html');
    const presetsB = await lsJSON(B.page, 'hebrewDashboard_presets');
    const postsB = reqs(cloud, from, 'POST', 'preset'), delsB = reqs(cloud, from, 'DELETE');
    const tefB = cloud.find('preset', 'Tefillah');
    check('6: on device B the deleted preset is gone at the next hydrate (its local copy matched the memory)', !presetsB.Morning && !cloud.find('preset', 'Morning') && (await memoryOf(B.page, 'Dashboard', 'preset')).indexOf('Morning') < 0, JSON.stringify({ presets: Object.keys(presetsB), memory: await memoryOf(B.page, 'Dashboard', 'preset') }));
    check('6: the preset B changed since is re-inserted (one POST), never removed; B deletes nothing; no card', presetsB.Tefillah && presetsB.Tefillah.note === 'edited here' && postsB.length === 1 && postsB[0].body.name === 'Tefillah' && !!tefB && tefB.data.note === 'edited here' && delsB.length === 0 && (await overlays(B.page)) === 0, JSON.stringify({ posts: postsB.map(e => e.body.name), deletes: delsB.length, calls: methods(cloud, from) }));
    check('6: 0 pageerrors on device B', B.errors.length === 0, B.errors.join(' | '));
    await ctxB.close();
  }
  // ---- 7. folder trees converge: filed beats unfiled, a move made here goes up by itself, a move made elsewhere comes down ----
  if (want(7)) {
    const rows = CLOUD_ROWS().map(r => r.kind === 'presetFolders' ? Object.assign({}, r, { data: { v: 1, root: [{ t: 'folder', id: 'f_w1', name: 'Week 1', collapsed: false, children: [{ t: 'item', name: 'Morning' }] }] } }) : r);
    const cloud = new FakeCloud(rows);
    const treeRow = () => cloud.find('presetFolders', 'default');
    const seed = SEED({ device: true, extra: {
      hebrewDashboard_presets: JSON.stringify({ Morning: { headerLang: 'en', showTimer: true } }),   // the account's preset, so its row reads synced
      hebrewDashboard_presetsFolders: JSON.stringify({ v: 1, root: [{ t: 'item', name: 'Morning' }, { t: 'folder', id: 'f_old', name: 'Old', collapsed: false, children: [] }] })
    } });
    const ctx = await openContext(browser, cloud, seed);
    const { page, errors } = await openPage(ctx, 'classroom_dashboard.html');
    const localTree = (pg) => lsJSON(pg, 'hebrewDashboard_presetsFolders');
    let tree = await localTree(page);
    check('7: after the hydration "Morning" is filed once, under Week 1, and the unrelated folder is kept', JSON.stringify(treeOf(tree)) === JSON.stringify(['Old/', 'Week 1/', 'Week 1/Morning']), JSON.stringify(treeOf(tree)));
    check('7: the account holds the same layout after one PATCH of the tree row', JSON.stringify(treeOf(treeRow().data)) === JSON.stringify(treeOf(tree)) && patchesOn(cloud, treeRow().id) === 1, JSON.stringify({ cloud: treeOf(treeRow().data), patches: patchesOn(cloud, treeRow().id) }));
    const synced = { tree: JSON.stringify(tree), presets: await ls(page, 'hebrewDashboard_presets'), mem: ((((await meta2(page)) || {}).users || {})[UID] || {}).Dashboard || {} };
    // the teacher moves "Morning" into a new folder here: the tree key is a registered key, so the write goes up by itself
    const from = cloud.log.length;
    await page.evaluate(() => {
      const t = JSON.parse(localStorage.getItem('hebrewDashboard_presetsFolders'));
      t.root.find(n => n.t === 'folder' && n.name === 'Week 1').children = [];
      t.root.push({ t: 'folder', id: 'f_w2', name: 'Week 2', collapsed: false, children: [{ t: 'item', name: 'Morning' }] });
      localStorage.setItem('hebrewDashboard_presetsFolders', JSON.stringify(t));
    });
    const ok = await settled(page, DASH_TOOLS);
    check('7: a folder move made here went up by itself within 4 s (one more PATCH of the tree row, nothing else)', ok && patchesOn(cloud, treeRow().id) === 2 && JSON.stringify(treeOf(treeRow().data)) === JSON.stringify(['Old/', 'Week 1/', 'Week 2/', 'Week 2/Morning']) && reqs(cloud, from).length === 1, JSON.stringify({ ok, cloud: treeOf(treeRow().data), calls: methods(cloud, from) }));
    check('7: 0 pageerrors', errors.length === 0, errors.join(' | '));
    await ctx.close();
    // the other device: it synced the earlier layout (its tree, and its memory of that sync) and has not touched it since
    const seedB = SEED({ device: true, memory: { Dashboard: { presetFolders: synced.mem.presetFolders, preset: synced.mem.preset } }, extra: { hebrewDashboard_presets: synced.presets, hebrewDashboard_presetsFolders: synced.tree } });
    const ctxB = await openContext(browser, cloud, seedB);
    const B = await openPage(ctxB, 'classroom_dashboard.html');
    const treeB = await localTree(B.page);
    check('7: the other device takes the moved layout — Morning under Week 2, Week 1 kept once and empty — and pushes nothing back', JSON.stringify(treeOf(treeB)) === JSON.stringify(['Old/', 'Week 1/', 'Week 2/', 'Week 2/Morning']) && patchesOn(cloud, treeRow().id) === 2, JSON.stringify({ tree: treeOf(treeB), patches: patchesOn(cloud, treeRow().id) }));
    check('7: 0 pageerrors on the other device', B.errors.length === 0, B.errors.join(' | '));
    await ctxB.close();
  }
  // ---- 8. fonts: they travel, a full My Fonts refuses the eleventh quietly, a deletion reaches the account, an eviction does not ----
  if (want(8)) {
    // (a) a device with no fonts takes the one in the account; the picker lists it; the hub's delete sends a DELETE
    {
      const cloud = new FakeCloud(WORKSHEET_ROWS().concat([FONT_ROW()]));
      const fontRow = cloud.find('font', 'Morah Handwriting');
      const ctx = await openContext(browser, cloud, SEED({}));
      const { page, errors } = await openPage(ctx, 'hebrew_blend_generator.html', { tools: GEN_TOOLS });
      await page.waitForFunction(() => MY_FONTS.some(f => f.name === 'Morah Handwriting'), null, { timeout: 10000 }).catch(() => {});
      const r = await page.evaluate(() => listUserFonts().then(l => ({ fonts: l.map(f => f.name), picker: MY_FONTS.map(f => f.name), events: window.__ev.fonts.slice(), memory: Object.keys(((((JSON.parse(localStorage.getItem('ivritSuite_syncMeta2') || '{}').users || {})['11111111-1111-4111-8111-111111111111'] || {}).Suite || {}).font) || {}) })));
      const bytes = await page.evaluate(() => getUserFont('Morah Handwriting').then(rec => rec && rec.bytes ? new Uint8Array(rec.bytes).length : 0));
      check('8a: the font landed in the shared store, ivritsuite:fonts fired, the picker re-listed it, the memory holds it', JSON.stringify(r.fonts) === '["Morah Handwriting"]' && r.events.includes('Morah Handwriting') && r.picker.includes('Morah Handwriting') && JSON.stringify(r.memory) === '["Morah Handwriting"]' && bytes === 16, JSON.stringify(Object.assign(r, { bytes })));
      check('8a: 0 pageerrors on the generator', errors.length === 0, errors.join(' | '));
      const hub = await openPage(ctx, 'index.html', { tools: [] });
      const from = cloud.log.length;
      await hub.page.evaluate(() => deleteMyFontFile('Morah Handwriting'));
      const okDel = await waitLog(() => reqs(cloud, from, 'DELETE').length > 0);
      const dels = reqs(cloud, from, 'DELETE');
      check('8a: deleteMyFontFile on the hub sends one conditional DELETE for the font row, the account and the store both drop it', okDel && dels.length === 1 && param(dels[0], 'id') === 'eq.' + fontRow.id && /^eq\./.test(param(dels[0], 'updated_at') || '') && !cloud.find('font', 'Morah Handwriting') && JSON.stringify(await fontsIn(hub.page)) === '[]' && hub.dialogs.seen.length === 1, JSON.stringify({ okDel, calls: methods(cloud, from), fonts: await fontsIn(hub.page) }));
      check('8a: 0 pageerrors on the hub', hub.errors.length === 0, hub.errors.join(' | '));
      await ctx.close();
    }
    // (b) the hub on a device that holds the ten fonts My Fonts allows (uploaded from here, so the account has their rows)
    {
      const cloud = new FakeCloud(WORKSHEET_ROWS());
      const ctx = await openContext(browser, cloud, SEED({}));
      const { page, errors } = await openPage(ctx, 'index.html', { tools: [] });
      let from = cloud.log.length;
      await page.evaluate(async (b64) => {
        const bin = atob(b64), u = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
        for (let i = 1; i <= 10; i++) { await saveUserFont('Mine ' + i, u, 'Mine ' + i); await new Promise(r => setTimeout(r, 15)); }
      }, B64);
      const okUp = await waitLog(() => reqs(cloud, from, 'POST', 'font').length >= 10, 20000);
      await settled(page, ['Suite'], 10000);
      check('8b: ten fonts uploaded from the hub → one POST each (the wrapped saveUserFont)', okUp && reqs(cloud, from, 'POST', 'font').length === 10 && cloud.rows.filter(r => r.kind === 'font').length === 10, JSON.stringify({ posts: reqs(cloud, from, 'POST', 'font').map(e => e.body.name) }));
      const eleventh = cloud.add(FONT_ROW());
      from = cloud.log.length;
      await page.evaluate(() => IvritSaves._test.hydrate(['Suite']));
      await settled(page, ['Suite'], 10000);
      const st = await statusText(page, '#cloudStatus');
      check('8b: the eleventh font is refused quietly — no card, the status line names it, none of the teacher\'s is dropped, the account keeps the row', /Morah Handwriting/.test(st || '') && /My Fonts is full/.test(st || '') && (await overlays(page)) === 0 && (await fontsIn(page)).length === 10 && !(await fontsIn(page)).includes('Morah Handwriting') && !!cloud.find('font', 'Morah Handwriting') && reqs(cloud, from, 'DELETE').length === 0, JSON.stringify({ status: st, fonts: await fontsIn(page), calls: methods(cloud, from) }));
      // an upload at the cap evicts the oldest font here — an eviction is not a deletion
      from = cloud.log.length;
      await page.evaluate(async (b64) => { const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); await saveUserFont('Mine 11', u, 'Mine 11'); }, B64);
      const okNew = await waitLog(() => reqs(cloud, from, 'POST', 'font').length >= 1, 10000);
      await settled(page, ['Suite'], 10000);
      const fonts = await fontsIn(page);
      check('8b: the font evicted by the cap is not deleted from the account (the new one went up, no DELETE, "Mine 1" still in the account)', okNew && !fonts.includes('Mine 1') && fonts.includes('Mine 11') && fonts.length === 10 && reqs(cloud, from, 'DELETE').length === 0 && !!cloud.find('font', 'Mine 1') && !!cloud.find('font', 'Mine 11'), JSON.stringify({ fonts, calls: methods(cloud, from) }));
      from = cloud.log.length;
      await page.evaluate(() => IvritSaves._test.hydrate(['Suite']));
      await settled(page, ['Suite'], 10000);
      check('8b: a later hydrate neither deletes the evicted font from the account nor re-downloads it (the device is full)', reqs(cloud, from, 'DELETE').length === 0 && !!cloud.find('font', 'Mine 1') && !!eleventh && (await fontsIn(page)).length === 10, JSON.stringify({ calls: methods(cloud, from) }));
      await page.screenshot({ path: path.join(SHOTS, '8-fonts-cap.png') });
      check('8b: 0 pageerrors', errors.length === 0, errors.join(' | '));
      await ctx.close();
    }
  }
  // ---- 9. the device-extras card: the first sign-in on a device that holds its own saves ----
  if (want(9)) {
    const deviceBlob = Object.assign({}, DEVICE_SETTINGS, { rosters: { dev_0: { name: 'Kitah Alef', names: ['Noa', 'Eitan'] } }, activeRosterId: 'dev_0' });
    const extras = {
      hebrewDashboard_presets: JSON.stringify({ Morning: { headerLang: 'en', showTimer: true } }),
      hebrewFlashCards_profiles: JSON.stringify(PROFILES),
      hebrewTropeTutor_progress: JSON.stringify(TROPE_PROGRESS)
    };
    const EXPECT_LINES = ['Hebrew Classroom Dashboard — Presets: 1', 'Hebrew Classroom Dashboard — Class lists: 1', 'Hebrew Flash Cards — Student profiles: 1', 'Trope Tutor — Mastery progress: 1', 'IvritSuite — My Fonts: 1'].sort();
    // The font sits in IndexedDB before the dashboard opens: put there from a page that carries the fonts block but
    // none of the account scripts (resources.html), so nothing hydrates or uploads while it is written.
    const withFont = async (ctx) => {
      const p = await ctx.newPage();
      await p.goto(BASE + '/resources.html', { waitUntil: 'domcontentloaded' });
      await p.waitForFunction(() => typeof saveUserFont === 'function', null, { timeout: 15000 });
      await p.evaluate(async (b64) => { const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); await saveUserFont('Teacher Font', u, 'Teacher Font'); }, B64);
      await p.close();
    };
    const openWithCard = async (cloud) => {
      const ctx = await openContext(browser, cloud, SEED({ meta2: false, device: deviceBlob, extra: extras }));
      await withFont(ctx);
      const { page, errors, dialogs } = await openPage(ctx, 'classroom_dashboard.html', { settle: false });
      await page.waitForFunction(() => !!document.querySelector('.ivsav-overlay .ivsav-card'), null, { timeout: HYDRATE_MS }).catch(() => {});
      const card = await page.evaluate(() => { const c = document.querySelector('.ivsav-overlay .ivsav-card'); return c ? { lines: [...c.querySelectorAll('li')].map(l => l.textContent).sort(), buttons: [...c.querySelectorAll('button')].map(b => b.dataset.act), nameStep: !!document.querySelector('.ivacct-modal') } : null; });
      return { ctx, page, errors, dialogs, card };
    };
    // C1. Add to my account
    {
      const cloud = new FakeCloud(WORKSHEET_ROWS());
      const { ctx, page, errors, card } = await openWithCard(cloud);
      check('9: the card opened on the first sign-in and lists the extras per tool and kind (the seeded Default preset and the untouched default class are not extras)', !!card && JSON.stringify(card.lines) === JSON.stringify(EXPECT_LINES) && JSON.stringify(card.buttons) === '["add","download","remove"]' && !card.nameStep, JSON.stringify(card));
      await page.screenshot({ path: path.join(SHOTS, '9-card.png') });
      const from = cloud.log.length;
      await page.click('.ivsav-overlay .ivsav-btn[data-act="add"]');
      const ok = await settled(page, DASH_TOOLS, HYDRATE_MS);
      const posts = reqs(cloud, from, 'POST');
      const kinds = posts.map(e => e.body.tool + '/' + e.body.kind + ':' + e.body.name).sort();
      check('9: Add → one POST for each extra, the card closed, hydrated[uid] set', ok && ['Dashboard/preset:Morning', 'Dashboard/roster:dev_0', 'FlashCards/profile:Sarah', 'Suite/font:Teacher Font', 'TropeTutor/progress:default'].every(k => kinds.includes(k)) && posts.filter(e => ['preset', 'roster', 'profile', 'font', 'progress'].includes(e.body.kind)).length === 5 && (await overlays(page)) === 0 && !!(((await meta2(page)) || {}).hydrated || {})[UID], JSON.stringify({ ok, kinds, calls: methods(cloud, from) }));
      check('9: 0 pageerrors (Add)', errors.length === 0, errors.join(' | '));
      await ctx.close();
    }
    // C2 + C3. Download a backup, then Remove from this device
    {
      const cloud = new FakeCloud(WORKSHEET_ROWS());
      const { ctx, page, errors, card } = await openWithCard(cloud);
      check('9: the card opened again on a fresh context with the same extras', !!card && JSON.stringify(card.lines) === JSON.stringify(EXPECT_LINES), JSON.stringify(card));
      const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 20000 }), page.click('.ivsav-overlay .ivsav-btn[data-act="download"]')]);
      const file = JSON.parse(fs.readFileSync(await dl.path(), 'utf8'));
      const keys = Object.keys(file.data || {}).sort();
      const cardStatus = await page.evaluate(() => (document.querySelector('.ivsav-overlay .ivsav-status') || {}).textContent || '');
      check('9: Download → an .ivrit whose JSON holds exactly those extras (an AllTools bundle, partial)', /\.ivrit$/.test(dl.suggestedFilename()) && file.tool === 'AllTools' && file.partial === true && JSON.stringify(keys) === '["dashboardPresets","dashboardRosters","flashCardProfiles","tropeTutorProgress","userFonts"]'
        && file.data.dashboardPresets.Morning.headerLang === 'en' && JSON.stringify(file.data.dashboardRosters.rosters.dev_0.names) === '["Noa","Eitan"]' && file.data.flashCardProfiles.profiles.Sarah && file.data.flashCardProfiles.activeProfile === null
        && file.data.userFonts['Teacher Font'].b64 === B64 && file.data.tropeTutorProgress.tropes.etnachta.r === 3 && /Downloaded a backup with 5 items/.test(cardStatus) && (await overlays(page)) === 1, JSON.stringify({ name: dl.suggestedFilename(), keys, cardStatus }));
      const from = cloud.log.length;
      await page.click('.ivsav-overlay .ivsav-btn[data-act="remove"]');
      const ok = await settled(page, DASH_TOOLS, HYDRATE_MS);
      await page.waitForTimeout(2500);   // past the 2 s debounce: a write-through the page might make on its own would have gone by now
      const after = await page.evaluate(() => {
        const s = JSON.parse(localStorage.getItem('hebrewDashboard_settings') || '{}');
        return { presets: Object.keys(JSON.parse(localStorage.getItem('hebrewDashboard_presets') || '{}')), rosters: Object.values(s.rosters || {}).map(r => r.name + ':' + (r.names || []).length), profiles: Object.keys((JSON.parse(localStorage.getItem('hebrewFlashCards_profiles') || '{}').profiles) || {}), progress: localStorage.getItem('hebrewTropeTutor_progress'), location: s.location };
      });
      const posted = (from) => reqs(cloud, from, 'POST').map(e => e.body.tool + '/' + e.body.kind + ':' + e.body.name);
      check('9: Remove (confirmed) → the extras left the device (the page re-seeded its Default preset; any class left is an untouched default), the font too', ok && !after.presets.includes('Morning') && after.rosters.every(r => r === 'My class:0') && !after.profiles.includes('Sarah') && after.progress === null && !(await fontsIn(page)).includes('Teacher Font') && (await overlays(page)) === 0, JSON.stringify(Object.assign(after, { fonts: await fontsIn(page) })));
      check('9: after Remove nothing of the removed kinds went up and the dashboard settings blob was NOT uploaded', !posted(from).some(k => /\/(preset|roster|profile|font|progress):/.test(k)) && !posted(from).includes('Dashboard/settings:default'), JSON.stringify({ posted: posted(from), calls: methods(cloud, from) }));
      const from2 = cloud.log.length;
      await page.evaluate(() => { settings.location = 'Haifa'; saveSettingsToStorage(); });
      const ok2 = await settled(page, DASH_TOOLS);
      const sRow = cloud.find('settings', 'default');
      check('9: a later page write → the settings blob goes up (one POST of Dashboard/settings carrying the change)', ok2 && posted(from2).includes('Dashboard/settings:default') && !!sRow && sRow.data.location === 'Haifa', JSON.stringify({ ok2, posted: posted(from2) }));
      check('9: 0 pageerrors (Download + Remove)', errors.length === 0, errors.join(' | '));
      await ctx.close();
    }
  }
  // ---- 10. sign-out ----
  if (want(10)) {
    const signOutSeed = (extra) => SEED({ device: true, extra: Object.assign({ hebrewBlender_lang: 'en', hebrewBlender_darkMode: '0', hebrewBlender_hebFont: 'David Libre' }, extra || {}) });
    // S1. the chip's Sign out on the dashboard: memory-confirmed rows leave, the rest stays, the page reloads anonymous
    {
      const cloud = new FakeCloud(CLOUD_ROWS().concat([FONT_ROW()]));
      const ctx = await openContext(browser, cloud, signOutSeed());
      const { page, errors, dialogs, warnings } = await openPage(ctx, 'classroom_dashboard.html');
      const before = await dashState(page);
      const reloaded = await clickSignOut(page);
      const snap = await lsAtLoad(page);
      const s = JSON.parse(snap.hebrewDashboard_settings || '{}'), presets = JSON.parse(snap.hebrewDashboard_presets || '{}'), schedules = JSON.parse(snap.hebrewDashboard_schedules || '{}');
      const rosters = Object.values(s.rosters || {});
      const m2 = JSON.parse(snap.ivritSuite_syncMeta2 || '{}');
      check('S1: the device had taken the account\'s rows before the sign-out', before.presets.includes('Morning') && before.schedules.includes('2026-2027') && before.rosters.includes('lap_0') && before.enabled === true, JSON.stringify(before));
      check('S1: the confirm named the sign-out and the page reloaded', reloaded && dialogs.seen.some(d => /^Sign out\?/.test(d.message)), JSON.stringify({ reloaded, dialogs: dialogs.seen }));
      check('S1: memory-confirmed rows left the device: the preset and the schedule gone (the seeded Default kept), the settings blob keeps only per-device fields and no class from the account', !presets.Morning && !!presets.Default && !schedules['2026-2027'] && !('location' in s) && !('scheduleWeek' in s) && !(s.rosters || {}).lap_0 && rosters.every(r => r.name === 'My class' && !(r.names || []).length) && 'zoomLevel' in s, JSON.stringify({ presets: Object.keys(presets), schedules: Object.keys(schedules), settingsKeys: Object.keys(s).slice(0, 12), rosters, warnings }));
      check('S1: the sync memory of the removed rows and the hydration mark are gone', !(m2.hydrated || {})[UID] && Object.keys((((m2.users || {})[UID] || {}).Dashboard || {}).preset || {}).length === 0, JSON.stringify({ hydrated: m2.hydrated, dashboardMemory: Object.keys((((m2.users || {})[UID] || {}).Dashboard || {})), warnings }));
      check('S1: suite-wide preferences kept, the session key gone', snap.hebrewBlender_lang === 'en' && snap.hebrewBlender_darkMode === '0' && snap.hebrewBlender_hebFont === 'David Libre' && !Object.keys(snap).some(k => k.startsWith('sb-')), JSON.stringify({ lang: snap.hebrewBlender_lang, dark: snap.hebrewBlender_darkMode, font: snap.hebrewBlender_hebFont, sb: Object.keys(snap).filter(k => k.startsWith('sb-')) }));
      const after = await page.evaluate(() => ({ status: IvritAccount.status(), sb: Object.keys(localStorage).filter(k => k.startsWith('sb-')), stored: IvritAccount.hasStoredSession() }));
      const fonts = await fontsIn(page);
      check('S1: POST /auth/v1/logout was sent, the page is anonymous with no sb-* key, My Fonts kept', cloud.log.some(e => e.kind === 'logout' && e.m === 'POST') && after.status === 'anonymous' && after.sb.length === 0 && !after.stored && JSON.stringify(fonts) === '["Morah Handwriting"]', JSON.stringify({ after, fonts, logout: cloud.log.filter(e => e.kind === 'logout') }));
      await page.screenshot({ path: path.join(SHOTS, '10-signed-out.png') });
      check('S1: 0 pageerrors', errors.length === 0, errors.join(' | '));
      await ctx.close();
    }
    // S2. an edit 500 ms before Sign out reaches the account before the logout
    {
      const cloud = new FakeCloud(CLOUD_ROWS());
      const ctx = await openContext(browser, cloud, signOutSeed());
      const { page, errors } = await openPage(ctx, 'classroom_dashboard.html');
      const row = cloud.find('settings', 'default');
      await page.evaluate(() => { settings.location = 'Haifa'; saveSettingsToStorage(); });
      await sleep(500);
      const reloaded = await clickSignOut(page);
      const iPatch = cloud.log.findIndex(e => e.m === 'PATCH' && param(e, 'id') === 'eq.' + row.id), iOut = cloud.log.findIndex(e => e.kind === 'logout');
      check('S2: the edit made 500 ms before Sign out reached the account (PATCH) before the logout', reloaded && iPatch >= 0 && iOut > iPatch && row.data.location === 'Haifa' && cloud.log[iPatch].rows === 1, JSON.stringify({ reloaded, iPatch, iOut, location: row.data.location, calls: methods(cloud, 0) }));
      check('S2: 0 pageerrors', errors.length === 0, errors.join(' | '));
      await ctx.close();
    }
    // S3. what the account never took stays: a preset too big to upload, a class list the account refused
    {
      const cloud = new FakeCloud(CLOUD_ROWS());
      cloud.refuse = (m, body) => (m === 'POST' && body && body.kind === 'roster') ? { status: 400, body: { code: '23514', details: null, hint: null, message: 'new row for relation "saves" violates check constraint "saves_per_user_limit"' } } : null;
      const blob = Object.assign({}, DEVICE_SETTINGS, { rosters: { dev_9: { name: 'Kitah Tet', names: ['Lior', 'Tamar'] } }, activeRosterId: 'dev_9' });
      const ctx = await openContext(browser, cloud, SEED({ device: blob, extra: { hebrewDashboard_presets: JSON.stringify({ Big: { big: 'x'.repeat(1900000) }, Default: {} }) } }));
      const { page, errors, dialogs, warnings } = await openPage(ctx, 'classroom_dashboard.html');
      const st = await statusText(page, '#cloudSavesPanel');
      const reloaded = await clickSignOut(page);
      const snap = await lsAtLoad(page);
      const presets = JSON.parse(snap.hebrewDashboard_presets || '{}'), s = JSON.parse(snap.hebrewDashboard_settings || '{}');
      check('S3: before the sign-out the status line named the refusal and the confirm counted the unsynced items', /Couldn't save/.test(st || '') && dialogs.seen.some(d => /not in your account yet/.test(d.message)), JSON.stringify({ st, dialogs: dialogs.seen.map(d => d.message.slice(0, 120)) }));
      check('S3: the too-big preset and the class list the account refused survive the sign-out (neither reached the account)', reloaded && presets.Big && presets.Big.big.length === 1900000 && (s.rosters || {}).dev_9 && s.rosters.dev_9.names.length === 2 && !cloud.find('preset', 'Big') && !cloud.find('roster', 'dev_9'), JSON.stringify({ reloaded, presets: Object.keys(presets), rosters: Object.keys(s.rosters || {}) }));
      check('S3: what the account held left the device at the sign-out (the preset, the class list, the settings fields)', !presets.Morning && !(s.rosters || {}).lap_0 && !('location' in s), JSON.stringify({ presets: Object.keys(presets), rosters: Object.keys(s.rosters || {}), settingsKeys: Object.keys(s).slice(0, 8), warnings }));
      check('S3: 0 pageerrors', errors.length === 0, errors.join(' | '));
      await ctx.close();
    }
    // S4. auth unreachable at sign-out: /logout answers 500 — the device is still signed out, no key re-created
    {
      const cloud = new FakeCloud(CLOUD_ROWS());
      cloud.failLogout = true;
      const ctx = await openContext(browser, cloud, signOutSeed());
      const { page, errors, warnings } = await openPage(ctx, 'classroom_dashboard.html');
      const reloaded = await clickSignOut(page);
      await page.waitForTimeout(1000);   // the SDK would re-persist a session it still held in memory right after the load
      const snap = await lsAtLoad(page);
      const after = await page.evaluate(() => ({ status: IvritAccount.status(), sb: Object.keys(localStorage).filter(k => k.startsWith('sb-')), presets: Object.keys(JSON.parse(localStorage.getItem('hebrewDashboard_presets') || '{}')) }));
      check('S4: with /logout answering 500 the page still reloads anonymous, no sb-* key before or after the load', reloaded && cloud.log.some(e => e.kind === 'logout' && e.status === 500) && after.status === 'anonymous' && after.sb.length === 0 && !Object.keys(snap).some(k => k.startsWith('sb-')), JSON.stringify({ reloaded, after, sbAtLoad: Object.keys(snap).filter(k => k.startsWith('sb-')), logout: cloud.log.filter(e => e.kind === 'logout') }));
      check('S4: the account\'s rows still left the device (the hooks ran before the failed logout)', !after.presets.includes('Morning'), JSON.stringify({ presets: after.presets, warnings }));
      check('S4: 0 pageerrors', errors.length === 0, errors.join(' | '));
      await ctx.close();
    }
    // S5. a second tab during the first tab's sign-out: it reloads anonymous and keeps what it typed in the meantime (the
    //     server already refuses the token by then, so the class cannot go up and stays as the device's own data)
    {
      const cloud = new FakeCloud(CLOUD_ROWS());
      const ctx = await openContext(browser, cloud, signOutSeed());
      const T1 = await openPage(ctx, 'classroom_dashboard.html');
      const T2 = await openPage(ctx, 'classroom_dashboard.html');
      cloud.revoked = true;
      await T2.page.evaluate(() => { window.__before = true; const id = 'old' + Date.now().toString(36) + '_0'; settings.rosters[id] = { name: 'Kitah Tet', names: ['Lior'] }; saveSettingsToStorage(); });
      const reloaded1 = await clickSignOut(T1.page);
      const reloaded2 = await afterReload(T2.page);
      const snap2 = await lsAtLoad(T2.page);
      const s2 = JSON.parse(snap2.hebrewDashboard_settings || '{}'), presets2 = JSON.parse(snap2.hebrewDashboard_presets || '{}');
      const after2 = await T2.page.evaluate(() => ({ status: IvritAccount.status(), sb: Object.keys(localStorage).filter(k => k.startsWith('sb-')), rosters: Object.values(JSON.parse(localStorage.getItem('hebrewDashboard_settings') || '{}').rosters || {}).map(r => r.name) }));
      check('S5: tab 1 reloaded anonymous; the class tab 2 typed never reached the account (the token was already refused)', reloaded1 && !cloud.rows.some(r => r.kind === 'roster' && r.data.name === 'Kitah Tet'), JSON.stringify({ reloaded1, calls: methods(cloud, 0) }));
      check("S5: tab 2 reloaded anonymous on tab 1's broadcast, the account's rows left it too, and the class it typed stayed as device data", reloaded2 && after2.status === 'anonymous' && after2.sb.length === 0 && !(s2.rosters || {}).lap_0 && !presets2.Morning && after2.rosters.includes('Kitah Tet') && Object.values(s2.rosters || {}).some(r => r.name === 'Kitah Tet'), JSON.stringify({ reloaded2, status: after2.status, sb: after2.sb, rostersAtLoad: Object.values(s2.rosters || {}).map(r => r.name), rostersNow: after2.rosters, presets: Object.keys(presets2), warnings: T1.warnings.concat(T2.warnings) }));
      check('S5: 0 pageerrors in both tabs', T1.errors.length === 0 && T2.errors.length === 0, T1.errors.concat(T2.errors).join(' | '));
      await ctx.close();
    }
    // S6. the account was deleted on another device: an empty listing plus 401 on /auth/v1/user → nothing is removed here
    {
      const cloud = new FakeCloud(CLOUD_ROWS());
      const mem = { Dashboard: { preset: { Morning: memOf(cloud.find('preset', 'Morning')) }, schedule: { '2026-2027': memOf(cloud.find('schedule', '2026-2027')) }, roster: { lap_0: memOf(cloud.find('roster', 'lap_0')) } } };
      const blob = Object.assign({}, DEVICE_SETTINGS, { rosters: { dev1_0: { name: 'My class', names: [] }, lap_0: { name: 'Kitah Alef', names: ['Noa', 'Eitan'] } }, activeRosterId: 'lap_0' });
      const ctx = await openContext(browser, cloud, SEED({ device: blob, memory: mem, extra: { hebrewDashboard_presets: JSON.stringify({ Morning: cloud.find('preset', 'Morning').data }), hebrewDashboard_schedules: JSON.stringify({ '2026-2027': cloud.find('schedule', '2026-2027').data }) } }));
      cloud.rows = []; cloud.failUser = true;
      const { page, errors } = await openPage(ctx, 'classroom_dashboard.html', { settle: false });
      await page.waitForFunction(() => IvritAccount.status() === 'anonymous', null, { timeout: HYDRATE_MS }).catch(() => {});
      await page.waitForTimeout(500);
      const r = await page.evaluate((UID) => ({ status: IvritAccount.status(), presets: Object.keys(JSON.parse(localStorage.getItem('hebrewDashboard_presets') || '{}')), schedules: Object.keys(JSON.parse(localStorage.getItem('hebrewDashboard_schedules') || '{}')), rosters: Object.keys(JSON.parse(localStorage.getItem('hebrewDashboard_settings') || '{}').rosters || {}).sort(), users: Object.keys(JSON.parse(localStorage.getItem('ivritSuite_syncMeta2') || '{}').users || {}), hydrated: !!((JSON.parse(localStorage.getItem('ivritSuite_syncMeta2') || '{}').hydrated || {})[UID]), sb: Object.keys(localStorage).filter(k => k.startsWith('sb-')) }), UID);
      check('S6: the next hydrate on device B removes nothing (getUser answered 401): every local copy stays, the memory stays but the account is no longer marked set up here, the device is signed out', r.status === 'anonymous' && r.presets.includes('Morning') && r.schedules.includes('2026-2027') && r.rosters.includes('lap_0') && r.users.includes(UID) && !r.hydrated && r.sb.length === 0 && cloud.log.some(e => e.kind === 'user' && e.status === 401) && cloud.log.filter(e => e.m === 'DELETE').length === 0, JSON.stringify({ r, calls: methods(cloud, 0) }));
      check('S6: 0 pageerrors', errors.length === 0, errors.join(' | '));
      await ctx.close();
    }
    // S7. an old-module tab wrote a v1 ivritSuite_syncMeta beside the v2 memory: the v2 memory survives
    {
      const cloud = new FakeCloud(CLOUD_ROWS());
      const v1 = { v: 1, users: { [UID]: { Worksheet: { preset: { 'Old preset': { h: '1.oldhash', id: crypto.randomUUID(), u: '2026-09-01T00:00:00.000Z', at: '2026-09-01T00:00:00.000Z' } } } } }, welcomed: { [UID]: '2026-09-01T00:00:00.000Z' }, written: { Worksheet: { preset: 1757000000000 } } };
      const mem = { Dashboard: { preset: { Morning: memOf(cloud.find('preset', 'Morning')) } } };
      const ctx = await openContext(browser, cloud, SEED({ device: true, memory: mem, extra: { ivritSuite_syncMeta: JSON.stringify(v1), hebrewDashboard_presets: JSON.stringify({ Morning: cloud.find('preset', 'Morning').data }) } }));
      const { page, errors } = await openPage(ctx, 'classroom_dashboard.html');
      await page.evaluate(() => { settings.location = 'Haifa'; saveSettingsToStorage(); });
      const ok = await settled(page, DASH_TOOLS);
      const m2 = await meta2(page), m1 = await lsJSON(page, 'ivritSuite_syncMeta');
      const morningMem = ((((m2 || {}).users || {})[UID] || {}).Dashboard || {}).preset || {};
      check('S7: the v2 memory survives beside a v1 key: its records kept and extended, the v1 users untouched, the stamps still written to the old key', ok && m2 && m2.v === 2 && morningMem.Morning && morningMem.Morning.h === mem.Dashboard.preset.Morning.h && (await memoryOf(page, 'Dashboard', 'settings')).includes('default') && m1 && m1.v === 1 && JSON.stringify(m1.users) === JSON.stringify(v1.users) && m1.written && m1.written.Dashboard, JSON.stringify({ ok, m2users: Object.keys(m2 && m2.users || {}), morning: !!morningMem.Morning, m1users: m1 && Object.keys(m1.users || {}), written: m1 && m1.written }));
      check('S7: 0 pageerrors', errors.length === 0, errors.join(' | '));
      await ctx.close();
    }
    // S8. only a v1 memory (the old module synced the settings row here) and a newer local edit: a PATCH, not a revert
    {
      const cloud = new FakeCloud(CLOUD_ROWS());
      const row = cloud.find('settings', 'default');
      const v1 = { v: 1, users: { [UID]: { Dashboard: { settings: { default: { h: row.data_hash, id: row.id, u: row.updated_at, at: '2026-09-01T00:00:00.000Z' } } } } }, welcomed: { [UID]: '2026-09-01T00:00:00.000Z' } };
      const blob = Object.assign({}, DEVICE_SETTINGS, ACCOUNT_SETTINGS, { location: 'Haifa' });   // the account's settings as the old module landed them, then edited here
      const ctx = await openContext(browser, cloud, SEED({ meta2: false, device: blob, extra: { ivritSuite_syncMeta: JSON.stringify(v1) } }));
      const { page, errors } = await openPage(ctx, 'classroom_dashboard.html');
      const d = await dashState(page), states = await planStates(page), m2 = await meta2(page);
      const legacyLeft = !!(((((m2 || {}).legacy || {})[UID] || {}).Dashboard || {}).settings || {}).default;
      check('S8: with a v1 memory and a newer local edit the row was PATCHed with this device\'s edit, not reverted; it reads synced and the v1 hint was consumed', patchesOn(cloud, row.id) === 1 && row.data.location === 'Haifa' && d.location === 'Haifa' && d.enabled === true && states && states['settings:default'] === 'synced' && d.memory && !legacyLeft && (await overlays(page)) === 0, JSON.stringify({ patches: patchesOn(cloud, row.id), cloudLocation: row.data.location, d, states, legacyLeft, calls: methods(cloud, 0) }));
      check('S8: 0 pageerrors', errors.length === 0, errors.join(' | '));
      await ctx.close();
    }
  }
  // ---- 11. Erase All on the hub while signed in ----
  if (want(11)) {
    const cloud = new FakeCloud(CLOUD_ROWS().concat(WORKSHEET_ROWS()));
    const ctx = await openContext(browser, cloud, SEED({ device: true }));
    const { page, errors, dialogs } = await openPage(ctx, 'index.html', { tools: [] });
    const runErase = async () => {
      await page.evaluate(() => { setTimeout(() => eraseAllSettings(), 0); });
      await page.locator('button[data-act="erase"]').click();
    };
    // a cancelled Erase (the final confirm dismissed) leaves write-through on
    dialogs.mode = 'dismiss';
    await runErase();
    await page.waitForTimeout(300);
    dialogs.mode = 'accept';
    let from = cloud.log.length;
    await page.evaluate(() => { const p = JSON.parse(localStorage.getItem('hebrewBlender_presets') || '{}'); p['Hub preset'] = { fontSize: 20 }; localStorage.setItem('hebrewBlender_presets', JSON.stringify(p)); });
    const ok = await settled(page, ['Worksheet']);
    check('11: a cancelled Erase (its final confirm dismissed) leaves write-through on: a later page write still POSTs', dialogs.seen.some(d => /Erase everything on this device\? You are signed in/.test(d.message)) && ok && reqs(cloud, from, 'POST', 'preset').some(e => e.body.name === 'Hub preset') && !!cloud.find('preset', 'Hub preset', 'Worksheet') && (await ls(page, 'hebrewDashboard_presets')) !== null, JSON.stringify({ ok, dialogs: dialogs.seen.map(d => d.message.slice(0, 80)), calls: methods(cloud, from) }));
    // the real Erase: confirms accepted, no DELETE, the page ends anonymous
    from = cloud.log.length;
    await page.evaluate(() => { window.__before = true; });
    await runErase();
    const reloaded = await afterReload(page);
    const snap = await lsAtLoad(page);
    const after = await page.evaluate(() => ({ status: IvritAccount.status(), sb: Object.keys(localStorage).filter(k => k.startsWith('sb-')), keys: Object.keys(localStorage).filter(k => /^hebrew|^ivritSuite|^sb-/.test(k)).sort() }));
    check('11: Erase All signed in sends no DELETE (nothing reaches the account) and the page ends anonymous with the keys gone', reloaded && cloud.log.slice(from).filter(e => e.m === 'DELETE').length === 0 && after.status === 'anonymous' && after.sb.length === 0 && !Object.keys(snap).some(k => /^hebrewDashboard_|^hebrewBlender_presets|^ivritSuite_syncMeta|^sb-/.test(k)) && dialogs.seen.some(d => /erased|Erased/i.test(d.message)) && cloud.rows.some(r => r.kind === 'preset' && r.name === 'Morning'), JSON.stringify({ reloaded, after, snapKeys: Object.keys(snap).filter(k => /^hebrew|^ivritSuite|^sb-/.test(k)), calls: methods(cloud, from) }));
    check('11: 0 pageerrors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  /* ---------- D. data-safety regressions (one fresh fake cloud and context each) ---------- */
  // ---- D1. two dashboard tabs: a stale tab's save merges with the other tab's write-through, never over it ----
  if (want('D1')) {
    const cloud = new FakeCloud(CLOUD_ROWS());
    const sRow = cloud.find('settings', 'default'), rRow = cloud.find('roster', 'lap_0');
    const ctx = await openContext(browser, cloud, SEED({ device: true }));
    const A = await openPage(ctx, 'classroom_dashboard.html');
    const B = await openPage(ctx, 'classroom_dashboard.html');
    const from = cloud.log.length;
    await A.page.evaluate(() => {
      document.getElementById('locationInput').value = 'Jerusalem'; updateLocation();
      settings.rosters.lap_0.names = (settings.rosters.lap_0.names || []).concat(['Yael']);   // the old roster, as an older tab writes it
      saveSettingsToStorage();
    });
    const okA = await settled(A.page, DASH_TOOLS);
    const bStale = await B.page.evaluate(() => ({ location: settings.location, names: (settings.rosters.lap_0 || {}).names || [] }));
    check("D1: tab A's location and new student reached the account; tab B's in-memory settings never re-read the location (only its old rosters follow the store)", okA && sRow.data.location === 'Jerusalem' && rRow.data.names.includes('Yael') && bStale.location !== 'Jerusalem' && bStale.names.includes('Yael'), JSON.stringify({ okA, location: sRow.data.location, names: rRow.data.names, bStale, calls: methods(cloud, from) }));
    const fromB = cloud.log.length;
    await B.page.evaluate(() => { setHebDateSize(3.3); saveSettingsToStorage(); });
    const okB = await settled(B.page, DASH_TOOLS, 10000);
    const bAfter = await B.page.evaluate(() => { const s = JSON.parse(localStorage.getItem('hebrewDashboard_settings')); return { location: s.location, size: s.hebDateSize, names: ((s.rosters || {}).lap_0 || {}).names || [], live: settings.location, liveSize: settings.hebDateSize, liveNames: (settings.rosters.lap_0 || {}).names || [] }; });
    check("D1: after tab B's stale save the account's settings row holds A's location AND B's size, the class row A's student; no DELETE", okB && sRow.data.location === 'Jerusalem' && sRow.data.hebDateSize === 3.3 && rRow.data.names.includes('Yael') && reqs(cloud, from, 'DELETE').length === 0 && !!cloud.find('roster', 'lap_0'), JSON.stringify({ okB, expected: { location: 'Jerusalem', size: 3.3 }, got: { location: sRow.data.location, size: sRow.data.hebDateSize }, names: rRow.data.names, calls: methods(cloud, fromB), warnings: B.warnings }));
    check('D1: tab B holds both too (its storage and its live page)', bAfter.location === 'Jerusalem' && bAfter.size === 3.3 && bAfter.names.includes('Yael') && bAfter.live === 'Jerusalem' && bAfter.liveSize === 3.3 && bAfter.liveNames.includes('Yael'), JSON.stringify(Object.assign({ expected: { location: 'Jerusalem', size: 3.3 } }, bAfter)));
    check('D1: 0 pageerrors in both tabs', A.errors.length === 0 && B.errors.length === 0, A.errors.concat(B.errors).join(' | '));
    await ctx.close();
  }
  // ---- D2. two devices: a refused PATCH re-hydrates and merges field by field against the base ----
  if (want('D2')) {
    const cloud = new FakeCloud(CLOUD_ROWS());
    const row = cloud.find('settings', 'default');
    const ctxA = await openContext(browser, cloud, SEED({ device: true }));
    const A = await openPage(ctxA, 'classroom_dashboard.html');
    const ctxB = await openContext(browser, cloud, SEED({ device: true }));
    const B = await openPage(ctxB, 'classroom_dashboard.html');
    const baseOf = (page) => page.evaluate((UID) => {
      const b = JSON.parse(localStorage.getItem('ivritSuite_syncBase') || 'null'), m = JSON.parse(localStorage.getItem('ivritSuite_syncMeta2') || '{}');
      const rec = (((b || {}).users || {})[UID] || {})['Dashboard/settings/default'], mem = ((((m.users || {})[UID] || {}).Dashboard || {}).settings || {}).default;
      return { base: !!rec, same: !!(rec && mem && rec.h === mem.h), u: mem ? mem.u : null };
    }, UID);
    const bA = await baseOf(A.page), bB = await baseOf(B.page);
    check('D2: both devices hydrated with a memory and a base for the settings row, at the same row version', bA.same && bB.same && bA.u === bB.u && bA.u === row.updated_at, JSON.stringify({ bA, bB, u: row.updated_at }));
    let from = cloud.log.length;
    await B.page.evaluate(() => { document.getElementById('locationInput').value = 'Haifa'; updateLocation(); });
    const okB = await settled(B.page, DASH_TOOLS);
    check('D2: device B changed the location → one PATCH of the settings row', okB && row.data.location === 'Haifa' && patchesSince(cloud, from, row.id).length === 1, JSON.stringify({ okB, location: row.data.location, calls: methods(cloud, from) }));
    from = cloud.log.length;
    await A.page.evaluate(() => { setHebDateSize(3.3); saveSettingsToStorage(); });
    const okA = await settled(A.page, DASH_TOOLS, 10000);
    const patches = patchesSince(cloud, from, row.id);
    const aView = await A.page.evaluate(() => ({ location: settings.location, size: settings.hebDateSize, input: document.getElementById('locationInput').value, slider: document.getElementById('hebDateSizeSlider').value, stored: JSON.parse(localStorage.getItem('hebrewDashboard_settings')).location }));
    check("D2: device A's stale PATCH was refused (0 rows), it re-hydrated and merged field by field: the account holds B's location and A's size", okA && patches.length >= 2 && patches[0].rows === 0 && patches[patches.length - 1].rows === 1 && row.data.location === 'Haifa' && row.data.hebDateSize === 3.3 && reqs(cloud, from, 'DELETE').length === 0, JSON.stringify({ okA, location: row.data.location, size: row.data.hebDateSize, calls: methods(cloud, from), warnings: A.warnings }));
    check("D2: device A's page shows both (its settings, the location box, the size slider, its storage)", aView.location === 'Haifa' && aView.size === 3.3 && aView.input === 'Haifa' && Number(aView.slider) === 3.3 && aView.stored === 'Haifa', JSON.stringify(aView));
    check('D2: 0 pageerrors on both devices', A.errors.length === 0 && B.errors.length === 0, A.errors.concat(B.errors).join(' | '));
    await ctxA.close(); await ctxB.close();
  }
  // ---- D3. the old module's hint, a local edit since, the account moved on another field: merged, not reverted ----
  if (want('D3')) {
    const cloud = new FakeCloud(CLOUD_ROWS());
    const row = cloud.find('settings', 'default');
    const v1 = { v: 1, users: { [UID]: { Dashboard: { settings: { default: { h: row.data_hash, id: row.id, u: row.updated_at, at: '2026-09-01T00:00:00.000Z' } } } } }, welcomed: { [UID]: '2026-09-01T00:00:00.000Z' } };
    // another device changed a different field since the old module synced the row here
    row.data = Object.assign({}, row.data, { engDateFmt: 'DMY' }); row.updated_at = cloud.stamp(); row.data_hash = hashOf(row.data); row.client_updated_at = row.updated_at;
    const blob = Object.assign({}, DEVICE_SETTINGS, ACCOUNT_SETTINGS, { location: 'Haifa' });   // the account's settings as the old module landed them, then edited here
    const ctx = await openContext(browser, cloud, SEED({ meta2: false, device: blob, extra: { ivritSuite_syncMeta: JSON.stringify(v1) } }));
    const { page, errors } = await openPage(ctx, 'classroom_dashboard.html');
    const d = await dashState(page), states = await planStates(page);
    check("D3: a v1 hint, a newer local edit and an account row moved on another field → the device's edited field is in the account (PATCH), not reverted here", patchesOn(cloud, row.id) >= 1 && row.data.location === 'Haifa' && d.location === 'Haifa' && states && states['settings:default'] === 'synced' && (await overlays(page)) === 0, JSON.stringify({ patches: patchesOn(cloud, row.id), cloudLocation: row.data.location, cloudEngDateFmt: row.data.engDateFmt, d, states, calls: methods(cloud, 0) }));
    check('D3: 0 pageerrors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // ---- D4. a session that ended by itself: the memory stays, an edit made signed out goes up at the next sign-in ----
  if (want('D4')) {
    const cloud = new FakeCloud(CLOUD_ROWS());
    const row = cloud.find('settings', 'default');
    const seed = SEED({ device: Object.assign({}, DEVICE_SETTINGS, ACCOUNT_SETTINGS), memory: { Dashboard: { settings: { default: memOf(row) } } } });
    delete seed[AUTH_KEY];   // the SDK dropped the session while the device was away
    const ctx = await openContext(browser, cloud, seed);
    const P1 = await openPage(ctx, 'classroom_dashboard.html', { signedIn: false });
    await P1.page.waitForFunction(() => window.IvritAccount && IvritAccount.status() === 'anonymous', null, { timeout: HYDRATE_MS }).catch(() => {});
    await P1.page.waitForTimeout(300);
    const m1 = (await meta2(P1.page)) || {};
    check('D4: a load with no stored session drops hydrated[uid] and keeps the sync memory (users[uid])', !(m1.hydrated || {})[UID] && !!((((m1.users || {})[UID] || {}).Dashboard || {}).settings || {}).default, JSON.stringify({ hydrated: m1.hydrated, users: Object.keys(m1.users || {}) }));
    await P1.page.evaluate(() => { document.getElementById('locationInput').value = 'Haifa'; updateLocation(); });
    const storedOut = ((await lsJSON(P1.page, 'hebrewDashboard_settings')) || {}).location;
    await setSession(P1.page);   // the teacher signs in again
    await P1.page.close();
    const from = cloud.log.length;
    const P2 = await openPage(ctx, 'classroom_dashboard.html');
    const d = await dashState(P2.page), live = await P2.page.evaluate(() => settings.location);
    check('D4: signed in again, the edit made signed out was PATCHed to the account (not replaced by the account copy)', storedOut === 'Haifa' && patchesSince(cloud, from, row.id).length >= 1 && row.data.location === 'Haifa' && d.location === 'Haifa' && live === 'Haifa' && reqs(cloud, from, 'DELETE').length === 0, JSON.stringify({ storedOut, cloudLocation: row.data.location, local: d.location, live, calls: methods(cloud, from) }));
    check('D4: 0 pageerrors', P1.errors.length === 0 && P2.errors.length === 0, P1.errors.concat(P2.errors).join(' | '));
    await ctx.close();
  }
  // ---- D5. the dashboard's .ivrit Merge never drops a class the file lacks ----
  if (want('D5')) {
    const cloud = new FakeCloud(CLOUD_ROWS());
    const ctx = await openContext(browser, cloud, SEED({ device: true }));
    const { page, errors } = await openPage(ctx, 'classroom_dashboard.html');
    const from = cloud.log.length;
    const applied = await page.evaluate(() => {
      const ls = JSON.parse(localStorage.getItem('hebrewDashboard_settings'));
      ls.rosters = { zz_9: { name: 'Kitah Zayin', names: ['Ziv', 'Gali'] } }; ls.activeRosterId = 'zz_9'; ls.pickerSessions = {};
      return IVRIT_CFG.apply({ liveState: ls }, 'merge');
    });
    const ok = await settled(page, DASH_TOOLS);
    const local = (await lsJSON(page, 'hebrewDashboard_settings')) || {};
    const rl = local.rosters || {};
    // (a file's class lists go to the shared classes — one Classes/class row — and the old roster key is not written)
    const posted = reqs(cloud, from, 'POST', 'class').map(e => e.body.name), zz = cloud.find('class', 'zz_9');
    check("D5: a Merge whose liveState lacks class lap_0 and adds zz_9 → no DELETE; lap_0 kept here and in the account; zz_9 inserted as a shared class, the old roster key left as it was", applied === true && ok && reqs(cloud, from, 'DELETE').length === 0 && !!rl.lap_0 && (rl.lap_0.names || []).length === 2 && !!cloud.find('roster', 'lap_0') && !rl.zz_9 && posted.includes('zz_9') && !!zz && zz.tool === 'Classes' && zz.data.students.length === 2, JSON.stringify({ applied, ok, rosters: Object.keys(rl), posted, calls: methods(cloud, from) }));
    check('D5: 0 pageerrors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // ---- D6. a sign-out on the Torah Trainer keeps the settings row's per-device fields ----
  if (want('D6')) {
    const cloud = new FakeCloud(CLOUD_ROWS());
    const lastPos = { readingKey: 'parsha:Bereshit', verse: '2:7', ts: 1759000000000 };
    const ctx = await openContext(browser, cloud, SEED({ extra: { hebrewTorahTrainer_settings: JSON.stringify({ hebFontSize: 2.2, showTranslit: true, lastPos, loopVerse: '1:3', karaokeBarCollapsed: true }) } }));
    const { page, errors, warnings } = await openPage(ctx, 'torah_trainer.html', { tools: TORAH_TOOLS });
    await page.waitForTimeout(2500);   // past the debounce: a save the page makes on its own has gone up by now
    await settled(page, TORAH_TOOLS);
    const omit = await page.evaluate(() => (IvritSaves.registry().find(e => e.tool === 'TorahTrainer' && e.kind === 'settings') || {}).omit || []);
    const isOmitted = (k) => omitted(k, omit);
    const row = cloud.find('settings', 'default', 'TorahTrainer');
    const before = (await lsJSON(page, 'hebrewTorahTrainer_settings')) || {};
    check('D6: the Torah Trainer settings went up without their per-device fields; the device holds lastPos and loopVerse', omit.includes('lastPos') && omit.includes('loopVerse') && !!row && row.data.hebFontSize === 2.2 && !Object.keys(row.data).some(isOmitted) && before.loopVerse === '1:3' && !!before.lastPos && before.lastPos.verse === '2:7', JSON.stringify({ omit, row: row && Object.keys(row.data).filter(isOmitted), before: { loopVerse: before.loopVerse, lastPos: before.lastPos } }));
    const reloaded = await clickSignOut(page);
    const snap = await lsAtLoad(page);
    const s = snap.hebrewTorahTrainer_settings ? JSON.parse(snap.hebrewTorahTrainer_settings) : null;
    check('D6: after the sign-out the stored blob keeps only the per-device fields (lastPos, loopVerse, *Collapsed); every travelling field is gone', reloaded && !!s && Object.keys(s).length > 0 && Object.keys(s).every(isOmitted) && s.loopVerse === '1:3' && !!s.lastPos && s.lastPos.verse === '2:7' && s.lastPos.ts === lastPos.ts && s.karaokeBarCollapsed === true && !('hebFontSize' in s) && !('showTranslit' in s), JSON.stringify({ reloaded, keys: s && Object.keys(s), warnings }));
    check('D6: 0 pageerrors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // ---- D7. a sign-out in tab A inside tab B's debounce: A's flush sends B's saved change, nothing goes after the logout ----
  if (want('D7')) {
    const cloud = new FakeCloud(CLOUD_ROWS());
    const row = cloud.find('settings', 'default');
    const ctx = await openContext(browser, cloud, SEED({ device: true }));
    const A = await openPage(ctx, 'classroom_dashboard.html');
    const B = await openPage(ctx, 'classroom_dashboard.html');
    await A.page.evaluate(() => { window.__before = true; IvritAccount.openMenu(); });
    await A.page.locator('[data-ivk="signout"]').waitFor({ state: 'visible', timeout: 5000 });
    await B.page.evaluate(() => { window.__before = true; document.getElementById('locationInput').value = 'Tiberias'; updateLocation(); });
    const t0 = Date.now();
    await A.page.locator('[data-ivk="signout"]').click();
    const reloadedA = await afterReload(A.page);
    const bcAt = (((await lsJSON(B.page, 'ivritSuite_syncMeta').catch(() => null)) || {}).signedOut || {}).at || null;
    const reloadedB = await afterReload(B.page);
    const iOut = cloud.log.findIndex(e => e.kind === 'logout');
    const afterOut = iOut >= 0 ? cloud.log.slice(iOut + 1).filter(e => e.table === 'saves') : [];
    // A's page flush writes nothing of its own (it changed nothing), so the store holds B's saved change and A's sign-out
    // flush sends it — before the logout; before that rule A wrote its older copy over it and B had to write it back.
    const iTiberias = cloud.log.findIndex(e => e.table === 'saves' && e.body && e.body.data && e.body.data.location === 'Tiberias');
    check("D7: tab A signed out inside tab B's 2 s window; A's sign-out flush sent B's change before the logout, and nothing was sent after it", reloadedA && reloadedB && iOut >= 0 && afterOut.length === 0 && iTiberias >= 0 && iTiberias < iOut && row.data.location === 'Tiberias', JSON.stringify({ reloadedA, reloadedB, broadcastAfterMs: bcAt && bcAt - t0, iTiberias, iOut, afterOut: afterOut.map(e => e.m), calls: methods(cloud, 0) }));
    const bNow = await B.page.evaluate((UID) => {
      const s = JSON.parse(localStorage.getItem('hebrewDashboard_settings') || '{}'), m = JSON.parse(localStorage.getItem('ivritSuite_syncMeta2') || '{}');
      return { status: IvritAccount.status(), location: s.location, mem: ((((m.users || {})[UID] || {}).Dashboard || {}).settings || {}).default || null };
    }, UID);
    // Tab A stripped the row before B followed, so B holds only its per-device fields: nothing of the row is B's own
    // change, and B keeps no record for it (a record kept here once made the next sign-in send the signed-out
    // defaults up as "changed here" — D48)
    check("D7: signed out, the device copy went with what the account holds (the change is in the account) and the sync memory keeps no record for that row", bNow.status === 'anonymous' && bNow.location !== 'Tiberias' && !bNow.mem, JSON.stringify(Object.assign(bNow, { warnings: A.warnings.concat(B.warnings) })));
    check('D7: 0 pageerrors in both tabs (through the sign-out)', A.errors.length === 0 && B.errors.length === 0, A.errors.concat(B.errors).join(' | '));
    await A.page.close();
    // the next sign-in on this device sends the change up
    const from = cloud.log.length;
    await setSession(B.page);
    await B.page.reload({ waitUntil: 'domcontentloaded' });
    await waitSignedIn(B.page);
    const ok = await settled(B.page, DASH_TOOLS, HYDRATE_MS);
    const local = ((await lsJSON(B.page, 'hebrewDashboard_settings')) || {}).location;
    check("D7: the next sign-in brings the change back from the account (downloaded, nothing sent over it)", ok && patchesSince(cloud, from, row.id).length === 0 && row.data.location === 'Tiberias' && local === 'Tiberias' && reqs(cloud, from, 'DELETE').length === 0, JSON.stringify({ ok, cloudLocation: row.data.location, local, calls: methods(cloud, from) }));
    check('D7: 0 pageerrors after the sign-in', B.errors.length === 0, B.errors.join(' | '));
    await ctx.close();
  }
  // ---- D8. the Torah Trainer's "Reset all settings" writes the defaults (a PATCH), never removes the row ----
  if (want('D8')) {
    const cloud = new FakeCloud(CLOUD_ROWS().concat([{ tool: 'TorahTrainer', kind: 'settings', name: 'default', data: { hebFontSize: 2.4, showTranslit: true, layout: 'interlinear' } }]));
    const row = cloud.find('settings', 'default', 'TorahTrainer');
    const ctx = await openContext(browser, cloud, SEED({}));
    const { page, errors, dialogs } = await openPage(ctx, 'torah_trainer.html', { tools: TORAH_TOOLS });
    await page.waitForTimeout(500);
    await settled(page, TORAH_TOOLS);
    const landed = await page.evaluate(() => ({ size: settings.hebFontSize, translit: settings.showTranslit }));
    const from = cloud.log.length;
    const atOnce = await page.evaluate(() => { resetAllSettings(); const raw = localStorage.getItem('hebrewTorahTrainer_settings'); return raw === null ? null : JSON.parse(raw).hebFontSize; });
    const ok = await settled(page, TORAH_TOOLS);
    const exp = await page.evaluate(() => { const e = IvritSaves.registry().find(x => x.tool === 'TorahTrainer' && x.kind === 'settings'); return { canon: IvritSaves._test.canonJson(IvritSaves._test.project(e, JSON.parse(JSON.stringify(DEFAULTS)))), size: DEFAULTS.hebFontSize, translit: DEFAULTS.showTranslit }; });
    const patches = patchesSince(cloud, from, row.id), last = patches[patches.length - 1];
    check('D8: "Reset all settings" writes the defaults to the stored key at once (the key is never removed)', atOnce === exp.size, JSON.stringify({ atOnce, expected: exp.size }));
    check('D8: "Reset all settings" (confirmed) → a PATCH of the settings row carrying the defaults; no DELETE, the row still there', landed.size === 2.4 && landed.translit === true && ok && !!last && last.rows === 1 && last.body.data.hebFontSize === exp.size && last.body.data.showTranslit === exp.translit && canonJson(row.data) === exp.canon && reqs(cloud, from, 'DELETE').length === 0 && !!cloud.find('settings', 'default', 'TorahTrainer') && dialogs.seen.some(d => d.type === 'confirm'), JSON.stringify({ landed, ok, patches: patches.length, same: !!last && canonJson(last.body.data) === exp.canon, cloud: { size: row.data.hebFontSize, translit: row.data.showTranslit }, calls: methods(cloud, from), dialogs: dialogs.seen.map(d => d.message.slice(0, 80)) }));
    check('D8: 0 pageerrors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // ---- D9. a first sign-in whose account settings replace the device's own: kept for download, then dismissed ----
  if (want('D9')) {
    const cloud = new FakeCloud(CLOUD_ROWS());
    const ctx = await openContext(browser, cloud, SEED({ meta2: false, device: true }));
    const { page, errors } = await openPage(ctx, 'classroom_dashboard.html');
    const d = await dashState(page);
    const rep = await lsJSON(page, 'ivritSuite_replaced');
    const keptOf = (u) => (u ? u[Object.keys(u).find(k => k.startsWith('Dashboard/settings/default#signin@'))] : null) || null;
    const kept = keptOf(rep && rep.users && rep.users[UID]);
    const note = () => page.evaluate(() => { const n = document.querySelector('#cloudSavesPanel .ivsav-replaced'); return n ? { text: n.textContent, buttons: [...n.querySelectorAll('button')].map(b => b.textContent) } : null; });
    const n1 = await note();
    check("D9: the account's settings landed and ivritSuite_replaced keeps the device's own (projected: no per-device field)", d.location === 'Atlanta, GA' && !!kept && !!kept.value && kept.value.location === 'Boston, MA' && !('rosters' in kept.value) && !('zoomLevel' in kept.value), JSON.stringify({ local: d.location, kept: kept && { tool: kept.tool, kind: kept.kind, location: kept.value && kept.value.location, keys: kept.value && Object.keys(kept.value).length } }));
    check('D9: the status line carries the note with Download and Dismiss', !!n1 && /replaced the ones this device had before you signed in/.test(n1.text) && n1.buttons.length === 2 && /Download/.test(n1.buttons[0]) && /Dismiss/.test(n1.buttons[1]), JSON.stringify(n1));
    const dl = n1 ? (await Promise.all([page.waitForEvent('download', { timeout: 15000 }).catch(() => null), page.evaluate(() => document.querySelectorAll('#cloudSavesPanel .ivsav-replaced button')[0].click())]))[0] : null;
    const file = dl ? JSON.parse(fs.readFileSync(await dl.path(), 'utf8')) : {};
    check("D9: Download → an .ivrit (AllTools, partial) whose data holds the device's earlier settings; the note stays", !!dl && /\.ivrit$/.test(dl.suggestedFilename()) && file.format === 'ivrit-save' && file.tool === 'AllTools' && !!file.data && !!file.data.dashboardSettings && file.data.dashboardSettings.location === 'Boston, MA' && file.data.dashboardSettings.dashTextHTML === '<div>hi</div>' && (await ls(page, 'ivritSuite_replaced')) !== null && !!(await note()), JSON.stringify({ name: dl && dl.suggestedFilename(), keys: Object.keys(file.data || {}), location: file.data && file.data.dashboardSettings && file.data.dashboardSettings.location }));
    if (n1) await page.evaluate(() => document.querySelectorAll('#cloudSavesPanel .ivsav-replaced button')[1].click());
    const n2 = await note();
    check('D9: Dismiss → the key is gone and so is the note', !!n1 && (await ls(page, 'ivritSuite_replaced')) === null && n2 === null, JSON.stringify({ key: await ls(page, 'ivritSuite_replaced'), n2 }));
    check('D9: 0 pageerrors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // ---- D10. an empty listing for a live account whose rows this device remembers: nothing removed, an error ----
  if (want('D10')) {
    const cloud = new FakeCloud(CLOUD_ROWS());
    cloud.profiles = [{ id: UID }];
    const mem = { Dashboard: { preset: { Morning: memOf(cloud.find('preset', 'Morning')) }, schedule: { '2026-2027': memOf(cloud.find('schedule', '2026-2027')) }, roster: { lap_0: memOf(cloud.find('roster', 'lap_0')) } } };
    const blob = Object.assign({}, DEVICE_SETTINGS, { rosters: { dev1_0: { name: 'My class', names: [] }, lap_0: { name: 'Kitah Alef', names: ['Noa', 'Eitan'] } }, activeRosterId: 'lap_0' });
    const ctx = await openContext(browser, cloud, SEED({ device: blob, memory: mem, extra: { hebrewDashboard_presets: JSON.stringify({ Morning: cloud.find('preset', 'Morning').data }), hebrewDashboard_schedules: JSON.stringify({ '2026-2027': cloud.find('schedule', '2026-2027').data }) } }));
    cloud.rows = [];   // the account answers no row at all (a broken policy or grant), yet it is alive
    const { page, errors } = await openPage(ctx, 'classroom_dashboard.html', { settle: false });
    const ok = await settled(page, DASH_TOOLS, HYDRATE_MS);
    await page.waitForTimeout(500);
    const r = await page.evaluate(() => ({ status: IvritAccount.status(), presets: Object.keys(JSON.parse(localStorage.getItem('hebrewDashboard_presets') || '{}')), schedules: Object.keys(JSON.parse(localStorage.getItem('hebrewDashboard_schedules') || '{}')), rosters: Object.keys(JSON.parse(localStorage.getItem('hebrewDashboard_settings') || '{}').rosters || {}).sort() }));
    const mem2 = await memoryOf(page, 'Dashboard', 'preset');
    const st = await statusLine(page, '#cloudSavesPanel');
    const asked = cloud.log.some(e => e.kind === 'user' && e.status === 200) && cloud.log.some(e => e.table === 'profiles' && e.status === 200 && e.rows === 1);
    check('D10: an empty listing for a live account (getUser 200, profiles 200) whose rows the memory names removes nothing: every local copy and the memory stay', ok && asked && r.presets.includes('Morning') && r.schedules.includes('2026-2027') && r.rosters.includes('lap_0') && mem2.includes('Morning'), JSON.stringify({ ok, asked, r, mem2, calls: methods(cloud, 0) }));
    check('D10: the status line is an error, no DELETE, still signed in', !!st && st.error && reqs(cloud, 0, 'DELETE').length === 0 && r.status === 'signed-in', JSON.stringify({ st, status: r.status }));
    check('D10: 0 pageerrors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // ---- D11. a deletion made while the first hydration waits on its listing is honoured ----
  if (want('D11')) {
    const rows = CLOUD_ROWS().filter(r => r.kind !== 'presetFolders').concat([
      { tool: 'Dashboard', kind: 'preset', name: 'Tefillah', data: { headerLang: 'he', showTimer: false } },
      { tool: 'Dashboard', kind: 'presetFolders', name: 'default', data: { v: 1, root: [{ t: 'item', name: 'Morning' }, { t: 'item', name: 'Tefillah' }] } }
    ]);
    const cloud = new FakeCloud(rows);
    const morning = cloud.find('preset', 'Morning'), tefillah = cloud.find('preset', 'Tefillah');
    const ctx = await openContext(browser, cloud, SEED({ device: true, memory: { Dashboard: { preset: { Morning: memOf(morning), Tefillah: memOf(tefillah) } } }, extra: { hebrewDashboard_presets: JSON.stringify({ Morning: morning.data, Tefillah: tefillah.data }) } }));
    // the page's first listing is held back 3 s: the teacher deletes the preset meanwhile
    cloud.delayFor = (url, m) => (m === 'GET' && /\/rest\/v1\/saves$/.test(url.pathname) && !url.searchParams.has('id') && cloud.delayed === 0) ? 3000 : 0;
    const { page, errors, dialogs } = await openPage(ctx, 'classroom_dashboard.html', { settle: false });
    const waiting = await waitLog(() => cloud.delayed > 0, HYDRATE_MS);
    const deletedEarly = await page.evaluate(() => { deletePreset('Tefillah'); return !JSON.parse(localStorage.getItem('hebrewDashboard_presets') || '{}').Tefillah && !window.IvritSaves._test.settled(['Dashboard']); });
    const ok = await settled(page, DASH_TOOLS, HYDRATE_MS);
    await page.waitForTimeout(2500);   // past the debounce: nothing brings it back
    const presets = (await lsJSON(page, 'hebrewDashboard_presets')) || {};
    const dels = reqs(cloud, 0, 'DELETE'), mem = await memoryOf(page, 'Dashboard', 'preset');
    check('D11: a preset deleted while the first hydration waited on its listing → one conditional DELETE after it, the row gone; the preset did not come back', waiting && deletedEarly && ok && dels.length === 1 && param(dels[0], 'id') === 'eq.' + tefillah.id && !cloud.find('preset', 'Tefillah') && !presets.Tefillah && !!presets.Morning && !mem.includes('Tefillah') && mem.includes('Morning') && reqs(cloud, 0, 'POST', 'preset').length === 0 && dialogs.seen.some(d => /account/i.test(d.message)), JSON.stringify({ waiting, deletedEarly, ok, presets: Object.keys(presets), mem, calls: methods(cloud, 0) }));
    check('D11: 0 pageerrors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // ---- D12. "Remove from this device" holds the settings blob back across a reload, until it changes ----
  if (want('D12')) {
    const cloud = new FakeCloud(WORKSHEET_ROWS());
    const deviceBlob = Object.assign({}, DEVICE_SETTINGS, { rosters: { dev_0: { name: 'Kitah Alef', names: ['Noa', 'Eitan'] } }, activeRosterId: 'dev_0' });
    const ctx = await openContext(browser, cloud, SEED({ meta2: false, device: deviceBlob, extra: { hebrewDashboard_presets: JSON.stringify({ Morning: { headerLang: 'en', showTimer: true } }) } }));
    const { page, errors } = await openPage(ctx, 'classroom_dashboard.html', { settle: false });
    const card = await page.waitForFunction(() => !!document.querySelector('.ivsav-overlay .ivsav-card'), null, { timeout: HYDRATE_MS }).then(() => true, () => false);
    await page.click('.ivsav-overlay .ivsav-btn[data-act="remove"]');
    const ok1 = await settled(page, DASH_TOOLS, HYDRATE_MS);
    await page.waitForTimeout(2500);
    const held = ((((await meta2(page)) || {}).noUpload || {})[UID]) || {};
    const settingsPosts = (from) => reqs(cloud, from, 'POST', 'settings').filter(e => e.body.tool === 'Dashboard');
    check('D12: Remove → the settings blob is held back in the sync memory (noUpload) and not uploaded', card && ok1 && typeof held['Dashboard/settings/default'] === 'string' && settingsPosts(0).length === 0 && !cloud.find('settings', 'default', 'Dashboard'), JSON.stringify({ card, ok1, held: Object.keys(held), calls: methods(cloud, 0) }));
    const from = cloud.log.length;
    await page.reload({ waitUntil: 'domcontentloaded' });
    await waitSignedIn(page);
    const ok2 = await settled(page, DASH_TOOLS, HYDRATE_MS);
    await page.waitForTimeout(2500);
    const held2 = ((((await meta2(page)) || {}).noUpload || {})[UID]) || {};
    check("D12: after a reload the device's settings blob is still not inserted (the hold survived the reload)", ok2 && settingsPosts(from).length === 0 && !cloud.find('settings', 'default', 'Dashboard') && typeof held2['Dashboard/settings/default'] === 'string' && (await overlays(page)) === 0, JSON.stringify({ ok2, held2: Object.keys(held2), calls: methods(cloud, from) }));
    const from2 = cloud.log.length;
    await page.evaluate(() => { document.getElementById('locationInput').value = 'Haifa'; updateLocation(); });
    const ok3 = await settled(page, DASH_TOOLS);
    const sRow = cloud.find('settings', 'default', 'Dashboard');
    check('D12: a later settings change → the blob is inserted (one POST carrying the change)', ok3 && settingsPosts(from2).length === 1 && !!sRow && sRow.data.location === 'Haifa', JSON.stringify({ ok3, calls: methods(cloud, from2) }));
    check('D12: 0 pageerrors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // ---- D13. sign out, sign in again within two minutes: the old broadcast is not about the new session ----
  if (want('D13')) {
    const cloud = new FakeCloud(CLOUD_ROWS());
    const ctx = await openContext(browser, cloud, SEED({ device: true }));
    const P1 = await openPage(ctx, 'classroom_dashboard.html');
    const reloaded = await clickSignOut(P1.page);
    const bc = ((await lsJSON(P1.page, 'ivritSuite_syncMeta')) || {}).signedOut || null;
    await setSession(P1.page);   // signs in again (a fresh session) right away
    await P1.page.close();
    const from = cloud.log.length;
    const P2 = await openPage(ctx, 'classroom_dashboard.html');
    const before = await dashState(P2.page);
    check("D13: signed out (the broadcast stamp written) and signed in again on a new page within two minutes; the account's rows landed", reloaded && !!bc && bc.uid === UID && Date.now() - bc.at < 120000 && before.presets.includes('Morning') && before.rosters.includes('lap_0') && before.location === 'Atlanta, GA', JSON.stringify({ reloaded, bc: bc && { uid: bc.uid, age: Date.now() - bc.at, rows: (bc.rows || []).length }, before }));
    await P2.page.evaluate(() => { window.__d13 = 1; document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('pageshow')); });
    await P2.page.waitForTimeout(1500);
    const ok = await settled(P2.page, DASH_TOOLS);
    const after = await dashState(P2.page);
    const still = await P2.page.evaluate(() => ({ marker: window.__d13 === 1, status: IvritAccount.status() }));
    check('D13: visibilitychange and pageshow on the new page ignore the earlier broadcast: no removal, no reload, the rows intact here and in the account', ok && still.marker && still.status === 'signed-in' && after.presets.includes('Morning') && after.schedules.includes('2026-2027') && after.rosters.includes('lap_0') && after.location === 'Atlanta, GA' && after.memory && reqs(cloud, from, 'DELETE').length === 0 && !!cloud.find('preset', 'Morning') && !!cloud.find('roster', 'lap_0'), JSON.stringify({ ok, still, after, calls: methods(cloud, from) }));
    check('D13: 0 pageerrors', P1.errors.length === 0 && P2.errors.length === 0, P1.errors.concat(P2.errors).join(' | '));
    await ctx.close();
  }
  // ---- D14. a button sign-out checks the account first: a definite "gone" removes nothing, trouble removes as usual ----
  if (want('D14')) {
    for (const code of [401, 500]) {
      const cloud = new FakeCloud(CLOUD_ROWS());
      const ctx = await openContext(browser, cloud, SEED({ device: true }));
      const { page, errors, warnings } = await openPage(ctx, 'classroom_dashboard.html');
      const before = await dashState(page);
      const from = cloud.log.length;
      cloud.failUser = code;   // from here on /auth/v1/user answers this
      const reloaded = await clickSignOut(page);
      const snap = await lsAtLoad(page);
      const s = JSON.parse(snap.hebrewDashboard_settings || '{}'), presets = JSON.parse(snap.hebrewDashboard_presets || '{}'), schedules = JSON.parse(snap.hebrewDashboard_schedules || '{}');
      const asked = cloud.log.slice(from).some(e => e.kind === 'user' && e.status === code);
      const st = await page.evaluate(() => ({ status: IvritAccount.status(), sb: Object.keys(localStorage).filter(k => k.startsWith('sb-')).length }));
      const kept = { preset: !!presets.Morning, schedule: !!schedules['2026-2027'], roster: !!(s.rosters || {}).lap_0, location: s.location || null };
      if (code === 401) check('D14: a sign-out while /auth/v1/user answers 401 (the account was deleted elsewhere) removes nothing: the preset, the schedule, the class list and the settings fields stay', before.presets.includes('Morning') && reloaded && asked && kept.preset && kept.schedule && kept.roster && kept.location === before.location && st.status === 'anonymous' && reqs(cloud, from, 'DELETE').length === 0, JSON.stringify({ reloaded, asked, kept, st, calls: methods(cloud, from), warnings }));
      else check('D14: with 500 instead (trouble, not an answer) the normal removal happens: the account\'s rows leave the device', before.presets.includes('Morning') && reloaded && asked && !kept.preset && !kept.schedule && !kept.roster && !kept.location && 'zoomLevel' in s && st.status === 'anonymous' && reqs(cloud, from, 'DELETE').length === 0, JSON.stringify({ reloaded, asked, kept, st, calls: methods(cloud, from), warnings }));
      check('D14 (' + code + '): 0 pageerrors', errors.length === 0, errors.join(' | '));
      await ctx.close();
    }
  }
  // ---- D15. the hub's restore of an older Trope progress backup honours the reset watermark ----
  if (want('D15')) {
    const cloud = new FakeCloud(CLOUD_ROWS());
    const device = { v: 1, resetAt: 1759000000000, tropes: { sofpasuk: { r: 1, w: 0 } }, families: {}, pbStreak: 0 };
    const ctx = await openContext(browser, cloud, SEED({ extra: { hebrewTropeTutor_progress: JSON.stringify(device) } }));
    const { page, errors, dialogs } = await openPage(ctx, 'index.html', { tools: [] });
    const clean = (p) => !!p && !(p.tropes || {}).etnachta && ((p.tropes || {}).sofpasuk || {}).r === 1 && !(p.families || {}).disjunctive && !p.pbStreak && p.resetAt === device.resetAt;
    const viaFile = await page.evaluate((old) => IVRIT_CFG.apply({ tropeTutorProgress: old }, 'merge'), Object.assign({}, TROPE_PROGRESS, { resetAt: 1700000000000 }));
    const p1 = await lsJSON(page, 'hebrewTropeTutor_progress');
    check("D15: the hub's .ivrit Merge of an older Trope progress backup (its resetAt older than the device's) brings no old mastery back; the watermark stays", viaFile === true && clean(p1), JSON.stringify(p1));
    await page.evaluate((old) => { document.getElementById('ieTextarea').value = JSON.stringify({ _hebrewBlenderExport: 1, tropeTutorProgress: old }); return importAllSettings(); }, TROPE_PROGRESS);
    const p2 = await lsJSON(page, 'hebrewTropeTutor_progress');
    check('D15: the pasted AllTools export of a backup with no watermark at all brings none back either', clean(p2) && dialogs.seen.some(d => d.type === 'confirm'), JSON.stringify({ p2, dialogs: dialogs.seen.map(d => d.type + ': ' + d.message.slice(0, 60)) }));
    const ok = await settled(page, [], 8000);
    const pRow = cloud.find('progress', 'default', 'TropeTutor');
    check("D15: the account's progress row (the hub syncs every tool) carries no old mastery either", ok && (!pRow || clean(pRow.data)), JSON.stringify({ ok, row: pRow && pRow.data, calls: methods(cloud, 0) }));
    check('D15: 0 pageerrors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // ---- D16. Flash Cards keep a field this build does not know ----
  if (want('D16')) {
    const cloud = new FakeCloud(WORKSHEET_ROWS());
    const future = { level: 3, note: 'from a newer build' };
    const ctx = await openContext(browser, cloud, SEED({ extra: { hebrewFlashCards_settings: JSON.stringify({ sheetPracticed: false, futureField: future }) } }));
    const { page, errors } = await openPage(ctx, 'flash_cards.html', { tools: FC_TOOLS });
    await page.waitForTimeout(2500);
    await settled(page, FC_TOOLS);
    const from = cloud.log.length;
    await page.evaluate(() => { const t = document.getElementById('sheetPracticedToggle'); t.checked = true; t.dispatchEvent(new Event('change', { bubbles: true })); });
    const ok = await settled(page, FC_TOOLS);
    const s = (await lsJSON(page, 'hebrewFlashCards_settings')) || {};
    const row = cloud.find('settings', 'default', 'FlashCards');
    check('D16: a settings change through the page (the practiced-sheet toggle) keeps the unknown futureField in the stored blob', s.sheetPracticed === true && canonJson(s.futureField) === canonJson(future), JSON.stringify({ sheetPracticed: s.sheetPracticed, futureField: s.futureField }));
    check("D16: ...and in the account's settings row", ok && !!row && row.data.sheetPracticed === true && canonJson(row.data.futureField) === canonJson(future), JSON.stringify({ ok, row: row && { sheetPracticed: row.data.sheetPracticed, futureField: row.data.futureField }, calls: methods(cloud, from) }));
    check('D16: 0 pageerrors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // ---- D17. a stale second tab at the sign-out: what it never changed does not come back over the account's newer copy ----
  if (want('D17')) {
    const cloud = new FakeCloud(CLOUD_ROWS());
    const row = cloud.find('settings', 'default');
    const ctx = await openContext(browser, cloud, SEED({ device: true }));
    const A = await openPage(ctx, 'classroom_dashboard.html');
    const B = await openPage(ctx, 'classroom_dashboard.html');
    // tab A changes the location and it reaches the account; tab B, in the background, still holds the old one in memory
    await A.page.evaluate(() => { document.getElementById('locationInput').value = 'Haifa'; updateLocation(); });
    const up = await waitLog(() => row.data.location === 'Haifa', WRITE_MS);
    const bOld = await B.page.evaluate(() => settings.location);
    // tab B has board text typed and not yet saved: its final flush at the sign-out writes it, with its stale location
    await B.page.evaluate(() => { window.__before = true; document.getElementById('dashEditor').innerHTML = '<div>from tab B</div>'; });
    const reloadedA = await clickSignOut(A.page);
    const reloadedB = await afterReload(B.page);
    const bNow = await B.page.evaluate(() => JSON.parse(localStorage.getItem('hebrewDashboard_settings') || '{}'));
    check("D17: tab A's location reached the account while tab B still held the old one; both tabs reloaded signed out; tab B's typed board text stayed on the device", up && bOld !== 'Haifa' && reloadedA && reloadedB && bNow.dashTextHTML === '<div>from tab B</div>', JSON.stringify({ up, bOld, reloadedA, reloadedB, board: bNow.dashTextHTML, location: bNow.location, warnings: A.warnings.concat(B.warnings) }));
    await A.page.close();
    // the next sign-in on this device: tab B's own change goes up, its stale location does not
    const from = cloud.log.length;
    await setSession(B.page);
    await B.page.reload({ waitUntil: 'domcontentloaded' });
    await waitSignedIn(B.page);
    const ok = await settled(B.page, DASH_TOOLS, HYDRATE_MS);
    const local = (await lsJSON(B.page, 'hebrewDashboard_settings')) || {};
    check("D17: the next sign-in keeps tab A's newer location in the account and on the device (tab B's stale copy did not revert it), and tab B's typed board text reached the account", ok && row.data.location === 'Haifa' && local.location === 'Haifa' && row.data.dashTextHTML === '<div>from tab B</div>' && local.dashTextHTML === '<div>from tab B</div>' && reqs(cloud, from, 'DELETE').length === 0, JSON.stringify({ ok, cloud: { location: row.data.location, board: row.data.dashTextHTML }, local: { location: local.location, board: local.dashTextHTML }, calls: methods(cloud, from) }));
    check('D17: 0 pageerrors in both tabs', A.errors.length === 0 && B.errors.length === 0, A.errors.concat(B.errors).join(' | '));
    await ctx.close();
  }
  // ---- D18. the session ended by itself, then an older copy was restored signed out: the next sign-in keeps both ----
  if (want('D18')) {
    const cloud = new FakeCloud(CLOUD_ROWS());
    const row = cloud.find('preset', 'Morning');
    const newer = JSON.parse(JSON.stringify(row.data)), older = { headerLang: 'he', showTimer: false };
    const ctx = await openContext(browser, cloud, SEED({ device: true }));
    const { page, errors } = await openPage(ctx, 'classroom_dashboard.html');
    const landed = ((await lsJSON(page, 'hebrewDashboard_presets')) || {}).Morning;
    // the session ends by itself (the stored session is gone at the next load), and the memory stays
    await page.evaluate((k) => localStorage.removeItem(k), AUTH_KEY);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.IvritAccount && IvritAccount.status() === 'anonymous', null, { timeout: HYDRATE_MS });
    const memKept = (await memoryOf(page, 'Dashboard', 'preset')).includes('Morning');
    // signed out, the device is its own: an older copy of the preset is restored over it (what a .ivrit Replace writes)
    await page.evaluate((older) => {
      const p = JSON.parse(localStorage.getItem('hebrewDashboard_presets') || '{}'); p.Morning = older; localStorage.setItem('hebrewDashboard_presets', JSON.stringify(p));
      const st = JSON.parse(localStorage.getItem('hebrewDashboard_settings') || '{}');   // ...and an older class list, one student short
      if (st.rosters && st.rosters.lap_0) { st.rosters.lap_0.names = ['Noa']; localStorage.setItem('hebrewDashboard_settings', JSON.stringify(st)); }
    }, older);
    const from = cloud.log.length;
    await setSession(page);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await waitSignedIn(page);
    const ok = await settled(page, DASH_TOOLS, HYDRATE_MS);
    const local = (await lsJSON(page, 'hebrewDashboard_presets')) || {};
    const presetRows = cloud.rows.filter(r => r.tool === 'Dashboard' && r.kind === 'preset');
    const holds = (v) => presetRows.some(r => canonJson(r.data) === canonJson(v));
    const localHolds = (v) => Object.values(local).some(x => canonJson(x) === canonJson(v));
    check("D18: the account's preset landed, and the memory survived a session that ended by itself", canonJson(landed) === canonJson(newer) && memKept, JSON.stringify({ landed, memKept }));
    check("D18: the next sign-in keeps both: the account still holds its newer copy beside the older one restored signed out, and so does the device", ok && holds(newer) && holds(older) && localHolds(newer) && localHolds(older) && reqs(cloud, from, 'DELETE').length === 0, JSON.stringify({ ok, cloud: presetRows.map(r => r.name + '=' + canonJson(r.data)), local: Object.keys(local), calls: methods(cloud, from) }));
    const roster = cloud.find('roster', 'lap_0');
    const localNames = (((((await lsJSON(page, 'hebrewDashboard_settings')) || {}).rosters || {}).lap_0) || { names: [] }).names || [];
    check('D18: the class list restored one student short merged instead of overwriting: the account and the device still hold both students', ok && !!roster && ['Noa', 'Eitan'].every(n => (roster.data.names || []).includes(n)) && ['Noa', 'Eitan'].every(n => localNames.includes(n)), JSON.stringify({ ok, account: roster && roster.data.names, local: localNames, calls: methods(cloud, from) }));
    check('D18: 0 pageerrors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // ---- D19. two devices change the same setting: one change is kept, the other version stays downloadable ----
  if (want('D19')) {
    const cloud = new FakeCloud(CLOUD_ROWS());
    const row = cloud.find('settings', 'default');
    const ctxA = await openContext(browser, cloud, SEED({ device: true }));
    const A = await openPage(ctxA, 'classroom_dashboard.html');
    const ctxB = await openContext(browser, cloud, SEED({ device: true }));
    const B = await openPage(ctxB, 'classroom_dashboard.html');
    await B.page.evaluate(() => { document.getElementById('locationInput').value = 'Haifa'; updateLocation(); });
    const okB = await settled(B.page, DASH_TOOLS);
    const from = cloud.log.length;
    await A.page.evaluate(() => { document.getElementById('locationInput').value = 'Eilat'; updateLocation(); });
    const okA = await settled(A.page, DASH_TOOLS, 10000);
    const kept = await A.page.evaluate((UID) => (((JSON.parse(localStorage.getItem('ivritSuite_replaced') || 'null') || {}).users || {})[UID] || {}), UID);
    const stash = kept[Object.keys(kept).find(k => k.startsWith('Dashboard/settings/default#both'))] || null, atSignIn = kept[Object.keys(kept).find(k => k.startsWith('Dashboard/settings/default#signin@'))] || null;
    const aLoc = await A.page.evaluate(() => JSON.parse(localStorage.getItem('hebrewDashboard_settings') || '{}').location);
    check("D19: both devices changed the location; the account's value (Haifa) stays, here too, and device A's own version (Eilat) is kept on device A", okB && okA && row.data.location === 'Haifa' && aLoc === 'Haifa' && !!stash && stash.why === 'both' && stash.value.location === 'Eilat' && reqs(cloud, from, 'DELETE').length === 0, JSON.stringify({ okB, okA, location: row.data.location, stash: stash && { why: stash.why, location: stash.value.location }, calls: methods(cloud, from) }));
    check("D19: the copy of device A's own settings kept at its first sign-in (Boston) is still there beside it", !!atSignIn && atSignIn.why === 'signin' && atSignIn.value.location === 'Boston, MA', JSON.stringify(atSignIn && { why: atSignIn.why, location: atSignIn.value.location }));
    await A.page.evaluate(() => { const h = document.getElementById('cloudSavesPanel'); let n = h; while (n) { if (n.classList) n.classList.remove('collapsed'); n = n.parentElement; } });
    const note = await A.page.evaluate(() => { const b = document.querySelector('#cloudSavesPanel .ivsav-replaced[data-why="both"]'); return b ? b.innerText : null; });
    let file = null;
    if (note) {
      const [dl] = await Promise.all([A.page.waitForEvent('download', { timeout: 8000 }).catch(() => null), A.page.evaluate(() => document.querySelector('#cloudSavesPanel .ivsav-replaced[data-why="both"] button').click())]);
      if (dl) { const fp = await dl.path(); file = { name: dl.suggestedFilename(), text: fp ? fs.readFileSync(fp, 'utf8') : '' }; }
    }
    check("D19: device A's status line names it and its Download holds device A's version", !!note && /changed on this device and on another one/.test(note) && !!file && /_settings_other_version_/.test(file.name) && file.text.includes('Eilat'), JSON.stringify({ note, file: file && { name: file.name, eilat: file.text.includes('Eilat') } }));
    // a second conflict on the same row before the first version was downloaded or dismissed: kept beside it
    await B.page.reload({ waitUntil: 'domcontentloaded' }); await waitSignedIn(B.page); await settled(B.page, DASH_TOOLS);
    await B.page.evaluate(() => { document.getElementById('locationInput').value = 'Tel Aviv'; updateLocation(); });
    const okB2 = await settled(B.page, DASH_TOOLS);
    await A.page.evaluate(() => { document.getElementById('locationInput').value = 'Akko'; updateLocation(); });
    const okA2 = await settled(A.page, DASH_TOOLS, 10000);
    const kept2 = await A.page.evaluate((UID) => (((JSON.parse(localStorage.getItem('ivritSuite_replaced') || 'null') || {}).users || {})[UID] || {}), UID);
    const both2 = Object.keys(kept2).filter(k => k.startsWith('Dashboard/settings/default#both')).map(k => kept2[k].value.location).sort();
    check('D19: a second conflict on the same setting keeps its own version (Akko) beside the first (Eilat); neither replaces the other', okB2 && okA2 && row.data.location === 'Tel Aviv' && both2.join('|') === 'Akko|Eilat', JSON.stringify({ okB2, okA2, location: row.data.location, both2 }));
    check('D19: 0 pageerrors on both devices', A.errors.length === 0 && B.errors.length === 0, A.errors.concat(B.errors).join(' | '));
    await ctxA.close(); await ctxB.close();
  }
  // ---- D20. a hidden background tab does not replay its older copy over another tab's newer, not-yet-sent edit ----
  if (want('D20')) {
    const cloud = new FakeCloud(CLOUD_ROWS());
    const row = cloud.find('settings', 'default');
    const ctx = await openContext(browser, cloud, SEED({ device: true }));
    const A = await openPage(ctx, 'classroom_dashboard.html');
    const B = await openPage(ctx, 'classroom_dashboard.html');
    // tab B goes to the background: hidden, it writes what it had then
    await B.page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); });
    await sleep(300);
    // tab A changes the location; inside A's 2 s window tab B hydrates in the background (a retry, the network back)
    await A.page.evaluate(() => { document.getElementById('locationInput').value = 'Haifa'; updateLocation(); });
    await sleep(250);
    await B.page.evaluate(() => IvritSaves.hydrate(['Dashboard']).catch(() => null));
    const right = await B.page.evaluate(() => ({ inB: settings.location, store: JSON.parse(localStorage.getItem('hebrewDashboard_settings') || '{}').location }));
    check("D20: right after the hidden tab B's background hydration the device still holds tab A's new location, and B's page re-read it (its older in-memory copy was never written)", right.store === 'Haifa' && right.inB === 'Haifa', JSON.stringify(right));
    const okA = await settled(A.page, DASH_TOOLS, 10000);
    await sleep(800);
    const stored = (await lsJSON(A.page, 'hebrewDashboard_settings')) || {};
    check("D20: tab A's new location reached the account and stays on the device; the hidden tab B did not write its older copy over it", okA && row.data.location === 'Haifa' && stored.location === 'Haifa', JSON.stringify({ okA, account: row.data.location, stored: stored.location, calls: methods(cloud, 0) }));
    check('D20: 0 pageerrors in both tabs', A.errors.length === 0 && B.errors.length === 0, A.errors.concat(B.errors).join(' | '));
    await ctx.close();
  }
  // ---- D21. a row deleted elsewhere between two listing pages: the short listing is refused, nothing leaves the device ----
  if (want('D21')) {
    const extra = ['P1', 'P2', 'P3', 'P4'].map(n => ({ tool: 'Dashboard', kind: 'preset', name: n, data: { headerLang: 'en', label: n } }));
    const cloud = new FakeCloud(CLOUD_ROWS().concat(extra));
    cloud.maxRows = 3;
    const ctx = await openContext(browser, cloud, SEED({ device: true }));
    const { page, errors } = await openPage(ctx, 'classroom_dashboard.html');
    const names = async () => Object.keys((await lsJSON(page, 'hebrewDashboard_presets')) || {}).sort();
    const first = await names();
    check('D21: with the server capped at 3 rows a page, every preset landed (the listing paged by its exact count)', ['Morning', 'P1', 'P2', 'P3', 'P4'].every(n => first.includes(n)), JSON.stringify({ first, pages: cloud.log.filter(e => e.m === 'GET' && e.table === 'saves' && /data_hash/.test(decodeURIComponent(e.search))).length }));
    // the next load: right after the first listing page, another device deletes P1 (on that page), so the next page skips one row
    cloud.afterPage = (entry, q) => { if (entry.from === 0 && /data_hash/.test(q.get('select') || '')) { cloud.afterPage = null; cloud.rows = cloud.rows.filter(r => !(r.kind === 'preset' && r.name === 'P1')); } };
    await page.reload({ waitUntil: 'domcontentloaded' });
    await waitSignedIn(page);
    const failed = await page.waitForFunction(() => window.__ev && window.__ev.hydrated.length > 0 && IvritSaves._test.idle(), null, { timeout: HYDRATE_MS }).then(() => page.evaluate(() => window.__ev.hydrated.map(d => d.ok))).catch(() => null);
    await sleep(500);
    const second = await names();
    check('D21: the short listing removed nothing from the device (every preset still here, P1 included) and the hydration reported failure', ['Morning', 'P1', 'P2', 'P3', 'P4'].every(n => second.includes(n)) && reqs(cloud, 0, 'DELETE').length === 0 && Array.isArray(failed) && failed.includes(false), JSON.stringify({ second, failed, calls: methods(cloud, 0).slice(-400) }));
    await page.reload({ waitUntil: 'domcontentloaded' });
    await waitSignedIn(page);
    const ok3 = await settled(page, DASH_TOOLS, HYDRATE_MS);
    const third = await names();
    check('D21: the next complete listing applies the other device\'s deletion (P1 gone) and keeps every other preset', ok3 && !third.includes('P1') && ['Morning', 'P2', 'P3', 'P4'].every(n => third.includes(n)), JSON.stringify({ ok3, third }));
    check('D21: 0 pageerrors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // ---- D22. the Dictionary's "use in generator" link (?wl=) leaves the remembered setup alone, here and in the account ----
  if (want('D22')) {
    const mine = { wsTitle: 'MINE — my Tuesday setup' };
    const dict = DICT_ROWS()[0];
    const cloud = new FakeCloud(WORKSHEET_ROWS().concat(DICT_ROWS(), [{ tool: 'Worksheet', kind: 'lastState', name: 'default', data: mine }]));
    const lastRow = cloud.find('lastState', 'default', 'Worksheet');
    const lists = {}; DICT_ROWS().forEach(r => { lists[r.name] = r.data; });
    const ctx = await openContext(browser, cloud, SEED({ extra: { hebrewBlender_lastState: JSON.stringify(mine), ivritSuite_wordLists: JSON.stringify({ v: 1, lists }) } }));
    const { page, errors } = await openPage(ctx, 'hebrew_blend_generator.html?wl=' + encodeURIComponent(dict.name), { tools: GEN_TOOLS });
    await sleep(2600);
    const ok = await settled(page, GEN_TOOLS);
    const view = await page.evaluate(() => ({ rw: typeof rwSource === 'string' ? rwSource : null, stored: JSON.parse(localStorage.getItem('hebrewBlender_lastState') || 'null') }));
    check('D22: the ?wl= link opened Real Words from that list, and the remembered setup stayed the teacher\'s on the device and in the account (no PATCH of it)', ok && view.rw === 'lists' && !!view.stored && view.stored.wsTitle === mine.wsTitle && lastRow.data.wsTitle === mine.wsTitle && patchesSince(cloud, 0, lastRow.id).length === 0, JSON.stringify({ ok, view: { rw: view.rw, title: view.stored && view.stored.wsTitle }, account: lastRow.data.wsTitle, calls: methods(cloud, 0).slice(-300) }));
    check('D22: 0 pageerrors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // ---- D23. a board being typed in a window without the focus survives another tab's download ----
  if (want('D23')) {
    const cloud = new FakeCloud(CLOUD_ROWS());
    const row = cloud.find('settings', 'default');
    const ctx1 = await openContext(browser, cloud, SEED({ device: true }));
    const A = await openPage(ctx1, 'classroom_dashboard.html');   // the board, on the projector
    const B = await openPage(ctx1, 'classroom_dashboard.html');   // a second tab on the same laptop
    // the teacher is typing a board message in tab A, then clicks into another window (A loses the focus, still visible)
    await A.page.evaluate(() => { enterInPlaceEdit(); const d = document.getElementById('dashTextDisplay'); d.innerHTML = '<div>Today: field trip forms due</div>'; d.dispatchEvent(new Event('input', { bubbles: true })); document.hasFocus = () => false; });
    // her phone changes the location in the account meanwhile
    const ctx2 = await openContext(browser, cloud, SEED({ device: true }));
    const P = await openPage(ctx2, 'classroom_dashboard.html');
    await P.page.evaluate(() => { document.getElementById('locationInput').value = 'Tiberias'; updateLocation(); });
    const okP = await settled(P.page, DASH_TOOLS);
    // tab B hydrates (a reload, a retry) and downloads it: a module write the board tab hears about
    await B.page.evaluate(() => IvritSaves.hydrate(['Dashboard']).catch(() => null));
    await settled(B.page, DASH_TOOLS);
    await sleep(600);
    const onBoard = await A.page.evaluate(() => ({ text: document.getElementById('dashTextDisplay').innerText, editing: document.getElementById('dashTextDisplay').getAttribute('contenteditable') }));
    check("D23: the board text typed in the unfocused window is still on the board after another tab downloaded a change", okP && row.data.location === 'Tiberias' && /field trip forms due/.test(onBoard.text) && onBoard.editing === 'true', JSON.stringify({ okP, account: row.data.location, onBoard }));
    // she finishes the edit: both the board text and the phone's location end up in the account and on the board tab
    await A.page.evaluate(() => { exitInPlaceEdit(true); });
    const okA = await settled(A.page, DASH_TOOLS, 15000);
    await sleep(500);
    const aNow = await A.page.evaluate(() => ({ board: settings.dashTextHTML, location: settings.location }));
    check("D23: after the edit ends the account holds the board text and the phone's location, and so does the board tab", okA && /field trip forms due/.test(row.data.dashTextHTML || '') && row.data.location === 'Tiberias' && /field trip forms due/.test(aNow.board || '') && aNow.location === 'Tiberias', JSON.stringify({ okA, account: { board: row.data.dashTextHTML, location: row.data.location }, aNow }));
    check('D23: 0 pageerrors in every tab', A.errors.length === 0 && B.errors.length === 0 && P.errors.length === 0, A.errors.concat(B.errors, P.errors).join(' | '));
    await ctx1.close(); await ctx2.close();
  }
  // ---- D24. a stale tab that closes with the network gone: the next fresh tab does not send its older copy up ----
  if (want('D24')) {
    const cloud = new FakeCloud(CLOUD_ROWS());
    const row = cloud.find('settings', 'default'), roster = cloud.find('roster', 'lap_0');
    const ctx = await openContext(browser, cloud, SEED({ device: true }));
    const A = await openPage(ctx, 'classroom_dashboard.html');   // the laptop tab where the teacher edits
    const B = await openPage(ctx, 'classroom_dashboard.html');   // the projector tab, open all day
    // A adds a student to Kitah Alef and writes a new board message; both reach the account
    await A.page.evaluate(() => { settings.rosters.lap_0.names.push('Yael'); document.getElementById('dashEditor').innerHTML = '<div>Newer board</div>'; saveSettingsToStorage(); });
    const okA = await settled(A.page, DASH_TOOLS, 15000);
    const upA = okA && (roster.data.names || []).includes('Yael') && /Newer board/.test(row.data.dashTextHTML || '');
    await A.page.close();
    // end of the day: the projector tab is closed while the network is gone (its corrective hydration cannot run)
    cloud.refuse = () => ({ status: 503, body: { message: 'Service Unavailable' } });
    await B.page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); });
    await sleep(500);
    // untouched, it writes nothing as it is hidden: its older copy never lands over the newer one
    const kept = await B.page.evaluate(() => { const s = JSON.parse(localStorage.getItem('hebrewDashboard_settings') || '{}'); return { names: ((s.rosters || {}).lap_0 || {}).names || [], board: s.dashTextHTML || '' }; });
    check('D24: the projector tab, untouched, writes nothing as it is hidden: the store keeps the newer class list and board', upA && kept.names.includes('Yael') && /Newer board/.test(kept.board), JSON.stringify(kept));
    // with a change of its own (a drawer setting kept until the drawer closes) it still writes its whole, older blob
    await B.page.evaluate(() => { settings.engFont = 'D24 Font'; document.dispatchEvent(new Event('visibilitychange')); });
    await sleep(500);
    await B.page.close({ runBeforeUnload: false });
    cloud.refuse = null;
    const P = await ctx.newPage();
    await P.goto(BASE + '/llms.txt', { waitUntil: 'domcontentloaded' }).catch(() => {});   // a plain file: reads the store without running a page
    const store = await P.evaluate(() => { const s = JSON.parse(localStorage.getItem('hebrewDashboard_settings') || '{}'); return { names: ((s.rosters || {}).lap_0 || {}).names || [], board: s.dashTextHTML || '', font: s.engFont }; });
    await P.close();
    check('D24: tab A\'s new student and board message reached the account; the projector tab, with a change of its own, then wrote its older board into this device\'s store (its old rosters had followed the store)', upA && store.names.includes('Yael') && !/Newer board/.test(store.board) && store.font === 'D24 Font', JSON.stringify({ upA, store }));
    // the next morning a fresh tab opens
    const from = cloud.log.length;
    const C = await openPage(ctx, 'classroom_dashboard.html');
    await sleep(2500);
    const okC = await settled(C.page, DASH_TOOLS, 15000);
    const cNow = await C.page.evaluate(() => ({ names: ((settings.rosters || {}).lap_0 || {}).names || [], board: settings.dashTextHTML || '' }));
    check("D24: the next fresh tab keeps the account's newer copy: Yael and the new board message stay in the account and come back to the device", okC && (roster.data.names || []).includes('Yael') && /Newer board/.test(row.data.dashTextHTML || '') && cNow.names.includes('Yael') && /Newer board/.test(cNow.board), JSON.stringify({ okC, account: { names: roster.data.names, board: row.data.dashTextHTML }, cNow, calls: methods(cloud, from) }));
    check('D24: 0 pageerrors', A.errors.length === 0 && B.errors.length === 0 && C.errors.length === 0, A.errors.concat(B.errors, C.errors).join(' | '));
    await ctx.close();
  }
  // ---- D25. a slow listing: the starter card opens on the 10 s guess and closes, unapplied, when the account's settings land ----
  if (want('D25')) {
    const cloud = new FakeCloud(CLOUD_ROWS());
    const row = cloud.find('settings', 'default');
    const board = row.data.dashTextHTML;
    cloud.delayFor = (url, m) => (m === 'GET' && /\/rest\/v1\/saves$/.test(url.pathname) && !url.searchParams.has('id') && cloud.delayed === 0) ? 13000 : 0;
    const ctx = await openContext(browser, cloud, SEED({ firstRun: true, hydrated: false }));
    const { page, errors } = await openPage(ctx, 'classroom_dashboard.html', { settle: false });
    const opened = await page.waitForFunction(() => document.getElementById('frModal').classList.contains('open'), null, { timeout: 15000 }).then(() => true, () => false);
    const ok = await settled(page, DASH_TOOLS, HYDRATE_MS);
    await sleep(500);
    const after = await page.evaluate(() => ({ open: document.getElementById('frModal').classList.contains('open'), seen: localStorage.getItem('hebrewDashboard_setupSeen'), board: settings.dashTextHTML }));
    // the teacher, back at the screen, picks a starter if the card is still showing
    const clicked = after.open ? await page.evaluate(() => { const b = document.querySelector('#frStarters .fr-starter'); if (b) b.click(); return !!b; }) : false;
    const ok2 = await settled(page, DASH_TOOLS, 10000);
    await sleep(500);
    check("D25: with the listing 13 s slow the starter card opened on the 10 s guess, then closed by itself when the account's settings landed, so no starter replaced them: the account's board text is untouched here and in the account", opened && ok && ok2 && !after.open && !clicked && after.seen === '1' && after.board === board && row.data.dashTextHTML === board, JSON.stringify({ opened, ok, after, clicked, account: row.data.dashTextHTML }));
    check('D25: 0 pageerrors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // ---- D26. a row the account no longer has leaves the device only into the recovery bin, offered for download ----
  if (want('D26')) {
    const cloud = new FakeCloud(CLOUD_ROWS());
    const morning = JSON.parse(JSON.stringify(cloud.find('preset', 'Morning').data));
    const ctx = await openContext(browser, cloud, SEED({ device: true }));
    const { page, errors } = await openPage(ctx, 'classroom_dashboard.html');
    const landed = !!((await lsJSON(page, 'hebrewDashboard_presets')) || {}).Morning;
    // the row disappears from the account without anyone deleting it here (another device, an operator, a restore)
    cloud.rows = cloud.rows.filter(r => !(r.kind === 'preset' && r.name === 'Morning'));
    await page.reload({ waitUntil: 'domcontentloaded' });
    await waitSignedIn(page);
    const ok = await settled(page, DASH_TOOLS, HYDRATE_MS);
    const presets = (await lsJSON(page, 'hebrewDashboard_presets')) || {};
    const bin = (((await lsJSON(page, 'ivritSuite_removedByAccount')) || {}).users || {})[UID] || {};
    const kept = bin[Object.keys(bin).find(k => k.startsWith('Dashboard/preset/Morning@'))];
    check('D26: the preset the account no longer lists left the device, and a copy of it is in the recovery bin', landed && ok && !presets.Morning && !!kept && canonJson(kept.value) === canonJson(morning), JSON.stringify({ landed, ok, presets: Object.keys(presets), kept: kept && kept.name }));
    await page.evaluate(() => { const h = document.getElementById('cloudSavesPanel'); let n = h; while (n) { if (n.classList) n.classList.remove('collapsed'); n = n.parentElement; } });
    const note = await page.evaluate(() => { const b = document.querySelector('#cloudSavesPanel .ivsav-replaced[data-why="removed"]'); return b ? b.innerText : null; });
    let file = null;
    if (note) {
      const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 8000 }).catch(() => null), page.evaluate(() => document.querySelector('#cloudSavesPanel .ivsav-replaced[data-why="removed"] button').click())]);
      if (dl) { const fp = await dl.path(); file = { name: dl.suggestedFilename(), json: fp ? JSON.parse(fs.readFileSync(fp, 'utf8')) : null }; }
    }
    const filePreset = file && file.json && file.json.data && (file.json.data.dashboardPresets || {}).Morning;
    check('D26: the status line names it and its Download is an .ivrit holding the removed preset', !!note && /no longer has it/.test(note) && !!file && /_removed_/.test(file.name) && canonJson(filePreset) === canonJson(morning), JSON.stringify({ note, file: file && file.name, filePreset }));
    await page.evaluate(() => [...document.querySelectorAll('#cloudSavesPanel .ivsav-replaced[data-why="removed"] button')].pop().click());
    await sleep(200);
    const after = { key: await ls(page, 'ivritSuite_removedByAccount'), note: await page.evaluate(() => !!document.querySelector('#cloudSavesPanel .ivsav-replaced[data-why="removed"]')) };
    check('D26: Dismiss clears the bin and the note', after.key === null && !after.note, JSON.stringify(after));
    check('D26: 0 pageerrors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // ---- D27. restoring the account's own backup (a partial file) adds what is missing and replaces nothing ----
  if (want('D27')) {
    for (const where of ['index.html', 'hebrew_blend_generator.html']) {
      const cloud = new FakeCloud(WORKSHEET_ROWS());
      const week1 = cloud.find('preset', 'Week 1', 'Worksheet');
      const newer = JSON.parse(JSON.stringify(week1.data));
      const ctx = await openContext(browser, cloud, SEED({}));
      const { page, errors } = await openPage(ctx, where, { tools: where === 'index.html' ? [] : GEN_TOOLS });
      await sleep(500);
      const from = cloud.log.length;
      // last term's account backup: an older Week 1 and a preset deleted since
      const file = { _ivritSuite: 1, format: 'ivrit-save', version: 1, tool: 'AllTools', partial: true, savedAt: '2025-06-01T00:00:00.000Z',
        data: { generatorPresets: { 'Week 1': { selectedLetters: ['ק'], selectedVowels: ['shva'], pageSize: 'a4' }, 'Old one': { selectedLetters: ['ז'] } } } };
      await page.evaluate((t) => ivritRestore(t, 'backup.ivrit'), JSON.stringify(file));
      await sleep(2600);
      const ok = await settled(page, where === 'index.html' ? [] : GEN_TOOLS, 15000);
      const local = (await lsJSON(page, 'hebrewBlender_presets')) || {};
      const oldRow = cloud.find('preset', 'Old one', 'Worksheet');
      check('D27 (' + where + "): the backup's older Week 1 did not replace the newer one, here or in the account; the preset only the backup had was added and went up", ok && canonJson(local['Week 1']) === canonJson(newer) && canonJson(week1.data) === canonJson(newer) && !!local['Old one'] && !!oldRow && patchesSince(cloud, from, week1.id).length === 0, JSON.stringify({ ok, local1: local['Week 1'], account1: week1.data, added: !!local['Old one'], oldRow: !!oldRow, calls: methods(cloud, from) }));
      check('D27 (' + where + '): 0 pageerrors', errors.length === 0, errors.join(' | '));
      await ctx.close();
    }
  }
  // ---- D28. an old-module tab's "delete from the cloud, keep it here" is honoured: the copy stays and is not re-sent ----
  if (want('D28')) {
    const cloud = new FakeCloud(CLOUD_ROWS());
    const row = cloud.find('preset', 'Morning');
    const mem = memOf(row);
    const v1 = { v: 1, users: { [UID]: { Dashboard: { preset: { Morning: { deletedCloud: true, h: mem.h, at: '2026-09-30T08:00:00.000Z' } } } } } };
    const ctx = await openContext(browser, cloud, SEED({ device: true, memory: { Dashboard: { preset: { Morning: mem } } }, extra: { hebrewDashboard_presets: JSON.stringify({ Morning: row.data, Default: {} }), ivritSuite_syncMeta: JSON.stringify(v1) } }));
    cloud.rows = cloud.rows.filter(r => r !== row);   // the old tab deleted it from the account
    const { page, errors } = await openPage(ctx, 'classroom_dashboard.html');
    await sleep(2600);
    const ok = await settled(page, DASH_TOOLS, 15000);
    const presets = (await lsJSON(page, 'hebrewDashboard_presets')) || {};
    const bin = (((await lsJSON(page, 'ivritSuite_removedByAccount')) || {}).users || {})[UID] || {};
    const sent = cloud.log.some(e => e.m === 'POST' && e.body && (Array.isArray(e.body) ? e.body : [e.body]).some(b => b.kind === 'preset' && b.name === 'Morning'));
    check("D28: the preset an old-module tab deleted from the account only (\"the copy on this device stays\") stays on the device, is not sent up again, and is not put in the recovery bin", ok && !!presets.Morning && !sent && !cloud.find('preset', 'Morning') && !Object.keys(bin).some(k => k.startsWith('Dashboard/preset/Morning')), JSON.stringify({ ok, presets: Object.keys(presets), sent, bin: Object.keys(bin) }));
    check('D28: 0 pageerrors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // ---- D29. the account deleted on this device: the copies kept for it stay, as this device's, shown signed out ----
  if (want('D29')) {
    const cloud = new FakeCloud(CLOUD_ROWS());
    const at = '2026-09-30T08:00:00.000Z';
    const rep = { v: 1, users: { [UID]: { ['Dashboard/settings/default#signin@' + at]: { tool: 'Dashboard', kind: 'settings', name: 'default', at, why: 'signin', value: { location: 'Boston, MA' } } } } };
    const bin = { v: 1, users: { [UID]: { ['Dashboard/preset/Evening@' + at]: { tool: 'Dashboard', kind: 'preset', name: 'Evening', label: 'Evening', at, value: { headerLang: 'he', showTimer: false } } } } };
    const ctx = await openContext(browser, cloud, SEED({ extra: { ivritSuite_replaced: JSON.stringify(rep), ivritSuite_removedByAccount: JSON.stringify(bin) } }));
    const { page, errors } = await openPage(ctx, 'classroom_dashboard.html');
    await page.evaluate((UID) => IvritSaves.forgetUser(UID), UID);   // what account.html's deletion does
    const users = async (k) => (((await lsJSON(page, k)) || {}).users) || {};
    const r2 = await users('ivritSuite_replaced'), b2 = await users('ivritSuite_removedByAccount');
    const dev = (u) => Object.values(u._device || {});
    check("D29: deleting the account keeps the copies kept for it (the device's earlier settings, the recovery bin) as this device's own; none dropped", !r2[UID] && !b2[UID] && dev(r2).some(x => x.value && x.value.location === 'Boston, MA') && dev(b2).some(x => x.name === 'Evening'), JSON.stringify({ r2: Object.keys(r2), b2: Object.keys(b2) }));
    // the account is gone: this browser is signed out, and the notes are there for whoever uses it
    await page.evaluate((k) => localStorage.removeItem(k), AUTH_KEY);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.IvritAccount && IvritAccount.status() === 'anonymous', null, { timeout: HYDRATE_MS }).catch(() => {});
    await page.waitForTimeout(800);
    const boxes = await page.evaluate(() => [...document.querySelectorAll('#cloudSavesPanel .ivsav-replaced')].map(b => b.getAttribute('data-why')).sort());
    let file = null;
    if (boxes.includes('removed')) {
      const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 8000 }).catch(() => null), page.evaluate(() => document.querySelector('#cloudSavesPanel .ivsav-replaced[data-why="removed"] button').click())]);
      if (dl) { const fp = await dl.path(); file = fp ? fs.readFileSync(fp, 'utf8') : ''; }
    }
    check('D29: signed out, the status line shows both notes, and the bin\'s Download holds the item', boxes.join('|') === 'removed|signin' && !!file && file.includes('Evening'), JSON.stringify({ boxes, file: !!file }));
    check('D29: 0 pageerrors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // ---- D30. settings changed while signed out after a button sign-out are kept when the account's land at the next sign-in ----
  if (want('D30')) {
    const cloud = new FakeCloud(CLOUD_ROWS());
    const ctx = await openContext(browser, cloud, SEED({}));
    const { page, errors } = await openPage(ctx, 'classroom_dashboard.html');
    const keptCopies = async () => { const u = (((await lsJSON(page, 'ivritSuite_replaced')) || {}).users || {})[UID] || {}; return Object.keys(u).filter(k => k.startsWith('Dashboard/settings/default#signin@')).map(k => u[k].value.location); };
    const loc0 = (await dashState(page)).location;
    const out1 = await clickSignOut(page);
    await page.evaluate(() => { document.getElementById('locationInput').value = 'Eilat'; updateLocation(); });   // signed out: a week of work here
    await page.waitForTimeout(400);
    const signedOutLoc = JSON.parse((await ls(page, 'hebrewDashboard_settings')) || '{}').location;
    await setSession(page);
    await page.reload({ waitUntil: 'domcontentloaded' }); await waitSignedIn(page);
    const ok1 = await settled(page, DASH_TOOLS);
    const after = await dashState(page), kept1 = await keptCopies();
    const note1 = await page.evaluate(() => { const b = document.querySelector('#cloudSavesPanel .ivsav-replaced[data-why="signin"]'); return b ? b.innerText : null; });
    check("D30: signed in again, the account's settings land (its location) and the location set while signed out (Eilat) is kept for download, named on the status line", loc0 === 'Atlanta, GA' && out1 && signedOutLoc === 'Eilat' && ok1 && after.location === 'Atlanta, GA' && kept1.includes('Eilat') && !!note1, JSON.stringify({ loc0, out1, signedOutLoc, ok1, location: after.location, kept1, note1: !!note1 }));
    // Dismiss, then two more sign-out / sign-in rounds with no edit: whatever the page writes on its own is kept at most
    // once, and once dismissed it never comes back
    const dismiss = () => page.evaluate(() => { const b = [...document.querySelectorAll('#cloudSavesPanel .ivsav-replaced[data-why="signin"] button')].pop(); if (b) b.click(); return !!b; });
    await dismiss();
    const round = async () => { await clickSignOut(page); await page.waitForTimeout(600); await setSession(page); await page.reload({ waitUntil: 'domcontentloaded' }); await waitSignedIn(page); return settled(page, DASH_TOOLS); };
    const ok2 = await round(); await dismiss();
    const ok3 = await round();
    const kept3 = await keptCopies();
    check('D30: after a dismiss, a sign-out and sign-in with nothing changed while signed out keeps no new copy (no note at every sign-in)', ok2 && ok3 && kept3.length === 0, JSON.stringify({ ok2, ok3, kept3 }));
    check('D30: 0 pageerrors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // ---- D31. Trope practice done signed out after a button sign-out survives the next sign-in, under an old reset ----
  if (want('D31')) {
    const reset = 1759000000000;
    const cloud = new FakeCloud([{ tool: 'TropeTutor', kind: 'progress', name: 'default', data: { v: 1, resetAt: reset, tropes: { etnachta: { r: 2, w: 0 } }, families: {}, pbStreak: 1 } }]);
    const TT = ['TropeTutor', 'Suite'];
    const ctx = await openContext(browser, cloud, SEED({}));
    const { page, errors } = await openPage(ctx, 'trope_tutor.html', { tools: TT });
    const landed = await lsJSON(page, 'hebrewTropeTutor_progress');
    const out = await clickSignOut(page);
    // What the sign-out left, read before the reloaded page runs (as S1 and D6 do): the Learn tab's first render
    // marks a family seen and saves a fresh progress, so a read after the reload races it.
    const gone = (await lsAtLoad(page)).hebrewTropeTutor_progress;
    await page.evaluate(() => { progress.tropes.sofpasuk = { r: 7, w: 1 }; progress.pbStreak = 5; saveProgress(); });   // practice, signed out
    await setSession(page);
    await page.reload({ waitUntil: 'domcontentloaded' }); await waitSignedIn(page);
    const ok = await settled(page, TT);
    const local = await lsJSON(page, 'hebrewTropeTutor_progress'), row = cloud.find('progress', 'default', 'TropeTutor');
    const good = (p) => !!p && ((p.tropes || {}).sofpasuk || {}).r === 7 && ((p.tropes || {}).etnachta || {}).r === 2 && p.pbStreak === 5 && p.resetAt === reset;
    check('D31: the practice done signed out (sofpasuk 7, streak 5) is merged with the account\'s, here and in the account; the old reset watermark stays', !!landed && landed.resetAt === reset && out && gone === undefined && ok && good(local) && good(row && row.data), JSON.stringify({ out, gone, ok, local, row: row && row.data }));
    check('D31: 0 pageerrors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // ---- D32. a nearly full storage: nothing reverts, nothing loops; a dispensable merge base makes room ----
  if (want('D32')) {
    // Fills this origin's storage with a filler key until only `free` characters are left (Font Maker Recents in real life).
    const fill = (page, free) => page.evaluate((free) => {
      localStorage.removeItem('__fill');
      let lo = 0, hi = 6000000;
      while (lo < hi) { const mid = Math.ceil((lo + hi) / 2); try { localStorage.setItem('__fill', 'x'.repeat(mid)); lo = mid; } catch (e) { hi = mid - 1; } }
      localStorage.setItem('__fill', 'x'.repeat(Math.max(0, lo - free)));
      return lo;
    }, free);
    for (const withBase of [false, true]) {
      const cloud = new FakeCloud(CLOUD_ROWS().filter(r => r.kind === 'settings'));
      const row = cloud.find('settings', 'default');
      const device = Object.assign({}, DEVICE_SETTINGS, row.data);   // the page's whole blob holding the account's settings, never remembered here
      const extra = { hebrewDashboard_settings: JSON.stringify(device) };
      if (withBase) extra.ivritSuite_syncBase = JSON.stringify({ v: 1, users: { [UID]: { 'Dashboard/old/default': { h: 'x', text: 'y'.repeat(4000) } } } });
      const ctx = await openContext(browser, cloud, SEED({ extra }));
      // a first visit that cannot reach the account: the page writes its own keys, nothing is remembered; then the
      // storage fills up (Font Maker Recents in real life)
      cloud.abortWhen = (url) => /\/rest\/v1\//.test(url.pathname);
      const pre = await openPage(ctx, 'classroom_dashboard.html', { signedIn: false });
      await pre.page.waitForTimeout(2500);
      await fill(pre.page, Number(process.env.D32_FREE || 400));
      await pre.page.close();
      cloud.abortWhen = null;
      const { page, errors } = await openPage(ctx, 'classroom_dashboard.html', { signedIn: false });
      await page.waitForTimeout(3000);
      const from = cloud.log.length;
      await page.evaluate(() => { document.getElementById('locationInput').value = 'Eilat'; updateLocation(); });
      await page.waitForTimeout(5000);
      const loc = JSON.parse((await ls(page, 'hebrewDashboard_settings')) || '{}').location;
      const calls = cloud.log.slice(from).filter(e => e.table === 'saves').length;
      const st = await statusLine(page, '#cloudSavesPanel');
      if (!withBase) {
        check('D32: storage full and no merge base to drop: the location set here stays (not reverted to the account\'s), no request loop, the status line says storage is full', loc === 'Eilat' && calls <= 2 && row.data.location === 'Atlanta, GA' && !!st && /storage for this site is full/.test(st.text), JSON.stringify({ loc, calls, account: row.data.location, st }));
      } else {
        const base = await ls(page, 'ivritSuite_syncBase');
        check('D32: storage full with a merge base: the base is dropped to make room, and the location goes up to the account', loc === 'Eilat' && base === null && row.data.location === 'Eilat' && calls <= 6, JSON.stringify({ loc, base: base && base.length, account: row.data.location, calls, st }));
      }
      check('D32 (' + (withBase ? 'base' : 'no base') + '): 0 pageerrors', errors.length === 0, errors.join(' | '));
      await ctx.close();
    }
    // a page's own save refused for lack of room after a normal load: the status line says so, and nothing from the
    // account lands over the edit that is only on screen
    {
      const cloud = new FakeCloud(CLOUD_ROWS());
      const ctx = await openContext(browser, cloud, SEED({ device: true }));
      const { page } = await openPage(ctx, 'classroom_dashboard.html');
      await fill(page, 0);
      const refusedWrite = await page.evaluate(() => { try { const p = JSON.parse(localStorage.getItem('hebrewDashboard_presets') || '{}'); p['New one'] = { headerLang: 'he', note: 'q'.repeat(2000) }; localStorage.setItem('hebrewDashboard_presets', JSON.stringify(p)); return false; } catch (e) { return e.name; } });
      const state = await page.evaluate(() => IvritSaves._test.tabState());
      const from = cloud.log.length;
      await page.evaluate(() => IvritSaves._test.hydrate(['Dashboard']).catch(() => null));
      await page.waitForTimeout(1500);
      const st = await statusLine(page, '#cloudSavesPanel');
      const lists = cloud.log.slice(from).filter(e => e.table === 'saves' && e.m === 'GET').length;
      check("D32: a page's own save refused for lack of room stops syncing on that page (no listing, nothing lands over the edit on screen) and the status line says storage is full", refusedWrite === 'QuotaExceededError' && state.storageFull === true && lists === 0 && !!st && /storage for this site is full/.test(st.text), JSON.stringify({ refusedWrite, full: state.storageFull, lists, st }));
      await ctx.close();
    }
  }
  // ---- D33. a too-big item refused by write-through after the hydration is counted by the sign-out and Erase confirms ----
  if (want('D33')) {
    const cloud = new FakeCloud(CLOUD_ROWS());
    const ctx = await openContext(browser, cloud, SEED({ device: true }));
    const { page, errors } = await openPage(ctx, 'classroom_dashboard.html');
    const before = await page.evaluate(() => IvritSaves.pendingSignOut().unsynced);
    await page.evaluate(() => { const p = JSON.parse(localStorage.getItem('hebrewDashboard_presets') || '{}'); p.Huge = { headerLang: 'en', note: 'z'.repeat(1900000) }; localStorage.setItem('hebrewDashboard_presets', JSON.stringify(p)); });
    await page.waitForTimeout(3500);
    const ok = await settled(page, DASH_TOOLS);
    const after = await page.evaluate(() => IvritSaves.pendingSignOut().unsynced);
    check('D33: a preset too big for the account, saved after the hydration, is counted as not in the account (the confirms do not promise the account keeps it)', ok && after >= before + 1 && !cloud.find('preset', 'Huge'), JSON.stringify({ ok, before, after }));
    check('D33: 0 pageerrors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // ---- D34. a first sign-in whose suite-wide preferences differ: the account's land and this device's are kept ----
  if (want('D34')) {
    const cloud = new FakeCloud([{ tool: 'Suite', kind: 'prefs', name: 'default', data: { dictNikudColors: { kamatz: '#abcdef' }, kbdLayout: 'qwerty' } }]);
    const ctx = await openContext(browser, cloud, SEED({ extra: { hebrewDictionary_nikudColors: JSON.stringify({ kamatz: '#123456', patach: '#654321' }), hebrewBlender_kbdLayout: 'abc' } }));
    const { page, errors } = await openPage(ctx, 'classroom_dashboard.html');
    const kept = (((await lsJSON(page, 'ivritSuite_replaced')) || {}).users || {})[UID] || {};
    const k = Object.keys(kept).find(x => x.startsWith('Suite/prefs/default#signin@'));
    const colors = JSON.parse((await ls(page, 'hebrewDictionary_nikudColors')) || '{}');
    check("D34: the account's preferences land, and this device's own (its nikud colours, keyboard layout) are kept for download", colors.kamatz === '#abcdef' && !!k && kept[k].value.dictNikudColors.kamatz === '#123456' && kept[k].value.kbdLayout === 'abc', JSON.stringify({ colors, kept: k && kept[k].value }));
    check('D34: 0 pageerrors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // ---- D35. an item edited in this tab while a hydration that plans to remove it runs: the edit is kept ----
  if (want('D35')) {
    const cloud = new FakeCloud(CLOUD_ROWS());
    const gone = cloud.add({ tool: 'Dashboard', kind: 'preset', name: 'Evening', data: { headerLang: 'he', showTimer: false } });
    const mem = memOf(gone);
    cloud.rows = cloud.rows.filter(r => r !== gone);   // deleted on another device
    const sched = cloud.find('schedule', '2026-2027');
    const ctx = await openContext(browser, cloud, SEED({ device: true, memory: { Dashboard: { preset: { Evening: mem } } }, extra: { hebrewDashboard_presets: JSON.stringify({ Morning: cloud.find('preset', 'Morning').data, Evening: gone.data, Default: {} }) } }));
    // the download of a schedule (the 'down' phase, before the removals) is held for 2.5 s: the teacher edits meanwhile
    cloud.delayFor = (url, m) => (m === 'GET' && url.searchParams.get('id') === 'eq.' + sched.id && cloud.delayed === 0) ? 2500 : 0;
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', e => errors.push(String(e && e.message || e))); page.on('dialog', d => d.accept().catch(() => {}));
    await page.goto(BASE + '/classroom_dashboard.html', { waitUntil: 'domcontentloaded' });
    const held = await waitLog(() => cloud.delayed > 0, HYDRATE_MS);
    await page.evaluate(() => { const p = JSON.parse(localStorage.getItem('hebrewDashboard_presets') || '{}'); p.Evening = { headerLang: 'he', showTimer: true, note: 'edited just now' }; localStorage.setItem('hebrewDashboard_presets', JSON.stringify(p)); });
    const ok = await settled(page, DASH_TOOLS, HYDRATE_MS);
    const presets = (await lsJSON(page, 'hebrewDashboard_presets')) || {};
    const bin = (((await lsJSON(page, 'ivritSuite_removedByAccount')) || {}).users || {})[UID] || {};
    check('D35: the preset edited during the hydration that would have removed it (deleted on another device) stays here with the edit, and is not moved to the recovery bin', held && ok && !!presets.Evening && presets.Evening.note === 'edited just now' && !Object.keys(bin).length, JSON.stringify({ held, ok, evening: presets.Evening, bin: Object.keys(bin) }));
    await page.evaluate(() => IvritSaves._test.hydrate(['Dashboard']));
    await settled(page, DASH_TOOLS);
    const up = cloud.find('preset', 'Evening');
    check('D35: the later edit wins: it goes up to the account again', !!up && up.data.note === 'edited just now', JSON.stringify(up && up.data));
    check('D35: 0 pageerrors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // ---- D36. a font re-saved after its deletion could not be sent: the deletion is undone, never sent later ----
  if (want('D36')) {
    const cloud = new FakeCloud(WORKSHEET_ROWS().concat([FONT_ROW()]));
    const ctx = await openContext(browser, cloud, SEED({}));
    const { page, errors } = await openPage(ctx, 'index.html', { tools: [] });
    await page.waitForFunction(() => listUserFonts().then(l => l.some(f => f.name === 'Morah Handwriting')), null, { timeout: 10000 }).catch(() => {});
    cloud.abortWhen = (url, m) => m === 'DELETE';   // the deletion cannot be sent now
    await page.evaluate(() => deleteMyFontFile('Morah Handwriting'));
    await waitLog(() => cloud.log.some(e => e.m === 'DELETE' && e.aborted), 10000);
    await sleep(300);
    cloud.abortWhen = null;
    const from = cloud.log.length;
    await page.evaluate(async (b64) => { const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); await saveUserFont('Morah Handwriting', u, 'Morah Handwriting'); }, B64);   // the same file again
    await sleep(1500);
    await settled(page, ['Suite'], 10000);
    await page.evaluate(() => IvritSaves._test.hydrate(['Suite']));
    await settled(page, ['Suite'], 10000);
    const memRec = ((((((await meta2(page)) || {}).users || {})[UID] || {}).Suite || {}).font || {})['Morah Handwriting'] || null;
    check('D36: the font saved again (same bytes) stays in the account: no DELETE is sent later, the memory holds no deletion', reqs(cloud, from, 'DELETE').length === 0 && !!cloud.find('font', 'Morah Handwriting') && !!memRec && !memRec.deleted && (await fontsIn(page)).includes('Morah Handwriting'), JSON.stringify({ calls: methods(cloud, from), mem: memRec, fonts: await fontsIn(page) }));
    check('D36: 0 pageerrors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // ---- D37. a stale Torah Trainer tab hidden and shown again never sends its older size over the other tab's ----
  if (want('D37')) {
    const cloud = new FakeCloud(CLOUD_ROWS().concat([{ tool: 'TorahTrainer', kind: 'settings', name: 'default', data: { hebFontSize: 2.4, showTranslit: true, layout: 'interlinear' } }]));
    const row = cloud.find('settings', 'default', 'TorahTrainer');
    const ctx = await openContext(browser, cloud, SEED({}));
    const A = await openPage(ctx, 'torah_trainer.html', { tools: TORAH_TOOLS });
    const B = await openPage(ctx, 'torah_trainer.html', { tools: TORAH_TOOLS });
    await settled(A.page, TORAH_TOOLS); await settled(B.page, TORAH_TOOLS); await sleep(WRITE_MS);   // the first hydration's own write settles
    await A.page.bringToFront();
    const fromA = cloud.log.length;
    await A.page.evaluate(() => setFontSize('heb', 2.9));   // B is on screen meanwhile: the storage event marks it stale
    const okA = await waitLog(() => patchesSince(cloud, fromA, row.id).some(e => e.body.data.hebFontSize === 2.9), 10000);
    const vis = (h) => B.page.evaluate((h) => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => h ? 'hidden' : 'visible' }); document.dispatchEvent(new Event('visibilitychange')); }, h);
    await vis(true); await sleep(WRITE_MS); await vis(false); await B.page.bringToFront(); await sleep(WRITE_MS);   // hidden: its flush runs and finds the store holding A's copy
    const from = cloud.log.length;
    const nik0 = await B.page.evaluate(() => { const was = settings.showNikkud; settings.showNikkud = !was; saveSettings(); return was; });
    const okB = await waitLog(() => patchesSince(cloud, from, row.id).length > 0, 10000) && await settled(B.page, TORAH_TOOLS, 10000);
    const inB = await B.page.evaluate(() => settings.hebFontSize);
    check("D37: tab B's own change reached the account beside tab A's size; B's older size never went up", okA && okB && row.data.hebFontSize === 2.9 && row.data.showNikkud === !nik0, JSON.stringify({ okA, okB, size: row.data.hebFontSize, nikkud: row.data.showNikkud, nik0, calls: methods(cloud, from) }));
    check("D37: tab B shows tab A's size", inB === 2.9, JSON.stringify({ inB }));
    check('D37: 0 pageerrors in both tabs', A.errors.length === 0 && B.errors.length === 0, A.errors.concat(B.errors).join(' | '));
    await ctx.close();
  }
  // ---- D38. an untouched Trope progress (the page's own first render) is a seed: no card, nothing sent until an answer ----
  if (want('D38')) {
    const TT = ['TropeTutor', 'Suite'];
    const cloud = new FakeCloud([]);
    const ctx = await openContext(browser, cloud, SEED({ meta2: false }));
    const { page, errors } = await openPage(ctx, 'trope_tutor.html', { tools: TT });
    await sleep(WRITE_MS);
    const minted = await lsJSON(page, 'hebrewTropeTutor_progress');
    const sent0 = reqs(cloud, 0).filter(e => e.m !== 'GET' && e.body && e.body.kind === 'progress').length;
    check('D38: the page minted its progress (one family seen) and no card asked about it, nothing of it sent', !!minted && Object.keys(minted.families || {}).length === 1 && (await overlays(page)) === 0 && sent0 === 0 && !cloud.find('progress', 'default', 'TropeTutor'), JSON.stringify({ minted, sent0, calls: methods(cloud, 0) }));
    const from = cloud.log.length;
    await page.evaluate(() => recordAnswer('etnachta', true));
    const ok = await waitLog(() => reqs(cloud, from, 'POST', 'progress').length === 1, 10000) && await settled(page, TT, 10000);
    const row = cloud.find('progress', 'default', 'TropeTutor'), local = await lsJSON(page, 'hebrewTropeTutor_progress');
    check('D38: the first answer sends it (one POST), the account = the device', ok && !!row && canonJson(row.data) === canonJson(local) && row.data.tropes.etnachta.r === 1, JSON.stringify({ ok, calls: methods(cloud, from) }));
    check('D38: 0 pageerrors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // ---- D39. Bulk preset edit open while the load's download of another device's newer preset lands: Save sends only what the teacher changed ----
  if (want('D39')) {
    const A = { dashTextHTML: '<div>Monday from this laptop</div>', hideWeather: false };
    const B = { dashTextHTML: '<div>Monday edited on the classroom PC</div>', hideWeather: true };
    const T = { dashTextHTML: '<div>Tuesday</div>', hideWeather: false };
    const cloud = new FakeCloud([]);
    const mon = cloud.add({ tool: 'Dashboard', kind: 'preset', name: 'Monday', data: B }), tue = cloud.add({ tool: 'Dashboard', kind: 'preset', name: 'Tuesday', data: T });
    const memory = { Dashboard: { preset: { Monday: { h: hashOf(A), id: mon.id, u: '2026-09-14T00:00:00.000Z', at: '2026-09-14T00:00:00.000Z' }, Tuesday: memOf(tue) } } };
    cloud.delayFor = (url, m) => (m === 'GET' && /(^|,)\s*data(,|$)/.test(url.searchParams.get('select') || '')) ? 5000 : 0;   // the downloads, not the listing
    const ctx = await openContext(browser, cloud, SEED({ memory, extra: { hebrewDashboard_presets: JSON.stringify({ Monday: A, Tuesday: T }), hebrewDashboard_tourSeen: '1' } }));
    const presetPatches = () => reqs(cloud, 0, 'PATCH').filter(e => (e.hit || []).some(h => h.startsWith('preset:')));
    const { page, errors, dialogs } = await openPage(ctx, 'classroom_dashboard.html', { settle: false });
    await page.click('#gearBtn'); await page.click('#dashTabPresets'); await page.click('#bulkPresetBtn');
    const opened = await page.evaluate((a) => !!_bpeDraft && _bpeDraft.Monday.dashTextHTML === a, A.dashTextHTML);
    const landed = await page.waitForFunction((b) => { try { return JSON.parse(localStorage.getItem('hebrewDashboard_presets')).Monday.dashTextHTML === b; } catch (e) { return false; } }, B.dashTextHTML, { timeout: HYDRATE_MS }).then(() => true, () => false);
    await page.click('.bpe-card[data-name="Tuesday"] .bpe-chip >> nth=0');
    const asked = dialogs.seen.length;
    await page.click('#bpeSaveBtn');
    const ok = await waitLog(() => presetPatches().length > 0, 10000) && await settled(page, DASH_TOOLS, HYDRATE_MS);
    await sleep(WRITE_MS);
    const local = (await lsJSON(page, 'hebrewDashboard_presets')) || {};
    check('D39: the other device\'s Monday, downloaded while Bulk preset edit was open, stays here and in the account; only Tuesday (changed) goes up; the save asks about 1 preset', opened && landed && ok && canonJson(local.Monday) === canonJson(B) && canonJson(cloud.find('preset', 'Monday').data) === canonJson(B) && canonJson(cloud.find('preset', 'Tuesday').data) !== canonJson(T) && presetPatches().every(e => e.hit.join() === 'preset:Tuesday') && /\b1\b/.test((dialogs.seen[asked] || {}).message || ''), JSON.stringify({ opened, landed, ok, local: local.Monday, account: cloud.find('preset', 'Monday').data, sent: methods(cloud, 0), asked: dialogs.seen.map(d => d.message) }));
    check('D39: 0 pageerrors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // ---- D40. a Torah Trainer deep link over an account another device has moved: the link's reading stays and goes up ----
  if (want('D40')) {
    const reading = (page) => page.evaluate(() => ({ key: settings.parshahKey, scope: settings.scope, hol: settings.holidayKey, custom: settings.customRef }));
    const moveRow = (cloud, patch) => { const r = cloud.find('settings', 'default', 'TorahTrainer'); r.data = Object.assign({}, r.data, patch); r.data_hash = hashOf(r.data); r.bytes = Buffer.byteLength(canonJson(r.data)); r.updated_at = cloud.stamp(); return r; };
    // This device syncs Bereshit, another device then opens `move`, and this device opens `q` (picking `pick` while the sync is held).
    const run = async (move, q, pick) => {
      const cloud = new FakeCloud(CLOUD_ROWS().concat([{ tool: 'TorahTrainer', kind: 'settings', name: 'default', data: { parshahKey: 'Bereshit', scope: 'parsha-full', hebFontSize: 2.2 } }]));
      const ctx = await openContext(browser, cloud, SEED({ extra: { hebrewTorahTrainer_tourSeen: '1' } }));
      const { page, errors } = await openPage(ctx, 'torah_trainer.html', { tools: TORAH_TOOLS });
      await page.waitForTimeout(2600); await settled(page, TORAH_TOOLS);
      moveRow(cloud, move);
      if (pick) cloud.delayFor = (url, m) => (m === 'GET' && /\/rest\/v1\/saves/.test(url.pathname) ? 6000 : 0);
      await page.goto(BASE + '/torah_trainer.html' + q, { waitUntil: 'domcontentloaded' });
      let picked = null;
      if (pick) {
        await page.waitForFunction(() => typeof settings !== 'undefined' && !!settings.parshahKey && !!document.getElementById('parshaSelect').options.length, null, { timeout: HYDRATE_MS });
        await page.waitForTimeout(800);
        await page.selectOption('#parshaSelect', pick, { force: true });
        picked = await page.evaluate(() => settings.parshahKey);
        cloud.delayFor = null;
      }
      await waitSignedIn(page); await settled(page, TORAH_TOOLS, HYDRATE_MS); await page.waitForTimeout(WRITE_MS); await settled(page, TORAH_TOOLS);
      const out = { end: await reading(page), account: cloud.find('settings', 'default', 'TorahTrainer').data, picked, errors };
      await ctx.close();
      return out;
    };
    const a = await run({ parshahKey: 'Noach', scope: 'parsha-aliyah-2' }, '?parsha=Vayera&scope=parsha-aliyah-3');
    check('D40: ?parsha=Vayera&scope=parsha-aliyah-3 over an account moved to Noach aliyah 2 → the page and the account end on Vayera aliyah 3 (not Noach, nor a mix)', a.end.key === 'Vayera' && a.end.scope === 'parsha-aliyah-3' && a.account.parshahKey === 'Vayera' && a.account.scope === 'parsha-aliyah-3', JSON.stringify({ end: a.end, account: [a.account.parshahKey, a.account.scope] }));
    const b = await run({ scope: 'custom', holidayKey: 'purim', customRef: 'Exodus 17:8-16', customLabel: 'Purim' }, '?ref=Exodus%206:2-6:9');
    check('D40: ?ref=Exodus 6:2-9 over an account moved to Purim → the range, here and in the account', b.end.scope === 'custom' && b.end.custom === 'Exodus 6:2-9' && b.end.hol === null && b.account.customRef === 'Exodus 6:2-9', JSON.stringify({ end: b.end, account: [b.account.scope, b.account.holidayKey, b.account.customRef] }));
    const c = await run({ parshahKey: 'Noach', scope: 'parsha-full' }, '');
    check('D40: no link (control) → the account\'s Noach lands', c.end.key === 'Noach', JSON.stringify(c.end));
    const d = await run({ parshahKey: 'Noach', scope: 'parsha-full' }, '?parsha=Vayera', 'Lech-Lecha');
    check('D40: a reading picked while the sync is held is not forced back to the link\'s (the usual merge decides)', d.picked === 'Lech-Lecha' && d.end.key !== 'Vayera', JSON.stringify({ picked: d.picked, end: d.end }));
    check('D40: 0 pageerrors', [a, b, c, d].every(r => r.errors.length === 0), [a, b, c, d].flatMap(r => r.errors).join(' | '));
  }
  // ---- D41. a Flash Cards ?wl= link whose list is only in the account, while another device's newer settings land ----
  if (want('D41')) {
    const FC_OMIT = ['audioEnabled', 'ttsRate', 'hideHomeBtn', 'sheetDuplex'];
    const fcProject = (b) => Object.fromEntries(Object.entries(b).filter(([k]) => !FC_OMIT.includes(k)));
    // the page's own blob (every key, normalized), from one anonymous load
    const capCtx = await browser.newContext({ serviceWorkers: 'block' });
    await capCtx.route('**/*', r => (r.request().url().startsWith(BASE) || r.request().url().startsWith('data:')) ? r.continue() : r.abort());
    const capPage = await capCtx.newPage();
    await capPage.goto(BASE + '/flash_cards.html', { waitUntil: 'domcontentloaded' });
    await capPage.waitForFunction(() => typeof saveSettings === 'function' && !!window.I18n, null, { timeout: HYDRATE_MS });
    await capPage.waitForTimeout(1200);
    const DEV = await capPage.evaluate(() => { saveSettings(); return JSON.parse(localStorage.getItem('hebrewFlashCards_settings')); });
    await capCtx.close();
    const ACC = Object.assign(fcProject(DEV), { mode: 3, cardCount: 25, inverse: true });   // another device changed the lesson
    const list = DICT_ROWS()[0];
    const pick = (o) => canonJson({ mode: o.mode, cardCount: o.cardCount, inverse: o.inverse, other: o.otherModeActive, sub: o.otherSubMode, src: o.wordsSource, ids: o.selectedWordListIds });
    const WANT = pick({ mode: 3, cardCount: 25, inverse: true, otherModeActive: true, otherSubMode: 'words', wordsSource: 'mylists', selectedWordListIds: [list.name] });
    for (const held of ['none', 'settings']) {
      const cloud = new FakeCloud([{ tool: 'FlashCards', kind: 'settings', name: 'default', data: ACC }, list]);
      const row = cloud.find('settings', 'default', 'FlashCards');
      if (held === 'settings') cloud.delayFor = (url, m) => (m === 'GET' && url.searchParams.get('id') === 'eq.' + row.id ? 4000 : 0);
      // this device synced the old copy and never had the list
      const memory = { FlashCards: { settings: { default: { h: hashOf(fcProject(DEV)), id: row.id, u: '2026-09-14T19:00:00.000Z', at: '2026-09-14T19:00:00.000Z' } } } };
      const ctx = await openContext(browser, cloud, SEED({ memory, extra: { hebrewFlashCards_settings: JSON.stringify(DEV) } }));
      const { page, errors } = await openPage(ctx, 'flash_cards.html?wl=' + list.name, { tools: FC_TOOLS });
      await page.waitForTimeout(held === 'none' ? 1000 : 5000); await settled(page, FC_TOOLS, HYDRATE_MS); await page.waitForTimeout(WRITE_MS); await settled(page, FC_TOOLS);
      const local = (await lsJSON(page, 'hebrewFlashCards_settings')) || {};
      check(`D41 (${held === 'none' ? 'as they come' : 'the settings download held'}): the list opened over the account's lesson, here and in the account`, pick(local) === WANT && pick(row.data) === WANT, JSON.stringify({ local: pick(local), account: pick(row.data), calls: methods(cloud, 0) }));
      await page.evaluate(() => IvritSaves.hydrate(['FlashCards']));   // what another tab's write, Retry or the online event starts
      await settled(page, FC_TOOLS, HYDRATE_MS); await page.waitForTimeout(WRITE_MS); await settled(page, FC_TOOLS);
      const again = (await lsJSON(page, 'hebrewFlashCards_settings')) || {};
      check(`D41 (${held === 'none' ? 'as they come' : 'the settings download held'}): a second sync in the tab keeps the list, here and in the account`, pick(again) === WANT && pick(row.data) === WANT, JSON.stringify({ local: pick(again), account: pick(row.data) }));
      check(`D41 (${held === 'none' ? 'as they come' : 'the settings download held'}): 0 pageerrors`, errors.length === 0, errors.join(' | '));
      await ctx.close();
    }
  }

  // ---- D42. the generator's Start fresh signed in holds, here and on a device still holding the older setup ----
  if (want('D42')) {
    // a real remembered setup (every key the page writes), from one anonymous load, with three letters chosen
    const capCtx = await browser.newContext({ serviceWorkers: 'block' });
    await capCtx.route('**/*', r => (r.request().url().startsWith(BASE) || r.request().url().startsWith('data:')) ? r.continue() : r.abort());
    const capPage = await capCtx.newPage();
    await capPage.goto(BASE + '/hebrew_blend_generator.html', { waitUntil: 'domcontentloaded' });
    await capPage.waitForFunction(() => typeof getSettings === 'function' && !!SHARE_DEFAULTS, null, { timeout: HYDRATE_MS });
    const SETUP = await capPage.evaluate(() => Object.assign(getSettings(), { selectedLetters: ['ג', 'ד', 'ה'] }));
    await capCtx.close();
    const cloud = new FakeCloud([{ tool: 'Worksheet', kind: 'lastState', name: 'default', data: SETUP }]);
    const memory = { Worksheet: { lastState: { default: memOf(cloud.find('lastState', 'default', 'Worksheet')) } } };
    const acc = () => (cloud.find('lastState', 'default', 'Worksheet') || {}).data || {};
    const extra = { hebrewBlender_lastState: JSON.stringify(SETUP), hebrewBlender_tourSeen: '1' };
    const view = (page) => page.evaluate(() => ({ letters: getSettings().selectedLetters.length, bar: getComputedStyle(document.getElementById('lastSetupBar')).display }));
    const ctxA = await openContext(browser, cloud, SEED({ memory, extra }));
    const a = await openPage(ctxA, 'hebrew_blend_generator.html', { tools: GEN_TOOLS });
    await a.page.waitForTimeout(500);
    const before = await view(a.page);
    await Promise.all([a.page.waitForNavigation({ timeout: HYDRATE_MS }).catch(() => {}), a.page.click('#lastSetupBar [onclick="startFreshSetup()"]')]);
    await a.page.waitForFunction(() => window.IvritSaves && IvritSaves._test.settled(['Worksheet', 'Suite', 'Dictionary']), null, { timeout: HYDRATE_MS });
    await a.page.waitForTimeout(WRITE_MS); await settled(a.page, GEN_TOOLS);
    await a.page.reload({ waitUntil: 'domcontentloaded' });
    await a.page.waitForFunction(() => window.IvritSaves && IvritSaves._test.settled(['Worksheet', 'Suite', 'Dictionary']), null, { timeout: HYDRATE_MS });
    await a.page.waitForTimeout(WRITE_MS); await settled(a.page, GEN_TOOLS);
    const next = await view(a.page);
    check('D42: Start fresh keeps the pristine marker in the account through its reload and the next visit, with no "setup is back" bar', before.letters === 3 && before.bar === 'flex' && acc().pristine === true && next.letters > 20 && next.bar === 'none', JSON.stringify({ before, next, account: JSON.stringify(acc()).slice(0, 60), calls: methods(cloud, 0) }));
    // another device: it synced the older setup and holds it; the account's row is now the marker
    const ctxB = await openContext(browser, cloud, SEED({ memory, extra }));
    const b = await openPage(ctxB, 'hebrew_blend_generator.html', { tools: GEN_TOOLS });
    await b.page.waitForTimeout(WRITE_MS); await settled(b.page, GEN_TOOLS);
    const onB = await view(b.page);
    const from = cloud.log.length;
    await b.page.goto(BASE + '/index.html', { waitUntil: 'domcontentloaded' });   // the generator's pagehide flush
    await sleep(WRITE_MS);
    check('D42: a device still holding the older setup shows the defaults once the marker lands, and leaving it keeps the marker', onB.letters > 20 && onB.bar === 'none' && acc().pristine === true && !reqs(cloud, from, 'PATCH').length, JSON.stringify({ onB, account: JSON.stringify(acc()).slice(0, 60), calls: methods(cloud, from) }));
    check('D42: 0 pageerrors', a.errors.length === 0 && b.errors.length === 0, a.errors.concat(b.errors).join(' | '));
    await ctxA.close(); await ctxB.close();
  }

  // ---- D43. a Torah Trainer practice link's look over an account another device has moved: it stays, unsaved ----
  if (want('D43')) {
    const look = { v: 1, colorCodeNikkud: true, showTranslit: true, hebFontSize: 2.8 };   // the ?s= object (LINK_DISPLAY)
    const sParam = Buffer.from(JSON.stringify(look), 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    const moveRow = (cloud, patch) => { const r = cloud.find('settings', 'default', 'TorahTrainer'); r.data = Object.assign({}, r.data, patch); r.data_hash = hashOf(r.data); r.bytes = Buffer.byteLength(canonJson(r.data)); r.updated_at = cloud.stamp(); return r; };
    const state = (page) => page.evaluate(() => ({ view: !!_linkView, banner: !document.getElementById('ttLinkView').hidden, nik: settings.colorCodeNikkud, translit: settings.showTranslit, size: settings.hebFontSize, key: settings.parshahKey, s: new URL(location.href).searchParams.has('s') }));
    // This device syncs Bereshit at size 2.2, another device then moves the account (`move`), and this device opens the link;
    // `btn` then presses one of the banner's buttons by a real click.
    const run = async (move, btn) => {
      const cloud = new FakeCloud(CLOUD_ROWS().concat([{ tool: 'TorahTrainer', kind: 'settings', name: 'default', data: { parshahKey: 'Bereshit', scope: 'parsha-full', hebFontSize: 2.2 } }]));
      const ctx = await openContext(browser, cloud, SEED({ extra: { hebrewTorahTrainer_tourSeen: '1' } }));
      const { page, errors } = await openPage(ctx, 'torah_trainer.html', { tools: TORAH_TOOLS });
      await page.waitForTimeout(2600); await settled(page, TORAH_TOOLS);
      if (move) moveRow(cloud, move);
      await page.goto(BASE + '/torah_trainer.html?s=' + sParam, { waitUntil: 'domcontentloaded' });
      await waitSignedIn(page); await settled(page, TORAH_TOOLS, HYDRATE_MS); await page.waitForTimeout(WRITE_MS); await settled(page, TORAH_TOOLS);
      const synced = await state(page);
      let pressed = false, end = null;
      if (btn) {
        const b = page.locator('#ttLinkView button[onclick="' + (btn === 'keep' ? 'linkViewKeep()' : 'linkViewRevert()') + '"]');
        pressed = await b.isVisible().catch(() => false);
        if (pressed) await b.click();
        await page.waitForTimeout(WRITE_MS); await settled(page, TORAH_TOOLS);
        end = await state(page);
      }
      const out = { synced, pressed, end, account: cloud.find('settings', 'default', 'TorahTrainer').data, errors };
      await ctx.close();
      return out;
    };
    const lookOn = (x) => x.view && x.banner && x.nik === true && x.translit === true && x.size === 2.8 && x.s;
    const ctl = await run(null);
    check('D43: no move (control) → the link\'s look on screen with its banner, nothing of it sent', lookOn(ctl.synced) && ctl.account.hebFontSize === 2.2 && ctl.account.colorCodeNikkud !== true, JSON.stringify({ synced: ctl.synced, account: [ctl.account.hebFontSize, ctl.account.colorCodeNikkud] }));
    const mv = await run({ parshahKey: 'Noach', hebFontSize: 2.4 });
    check('D43: an account moved to Noach at size 2.4 → the look stays on screen with its banner and ?s=, over the account\'s Noach; the account keeps 2.4', lookOn(mv.synced) && mv.synced.key === 'Noach' && mv.account.hebFontSize === 2.4 && mv.account.colorCodeNikkud !== true, JSON.stringify({ synced: mv.synced, account: [mv.account.parshahKey, mv.account.hebFontSize, mv.account.colorCodeNikkud] }));
    const k = await run({ parshahKey: 'Noach', hebFontSize: 2.4 }, 'keep');
    check('D43: then Keep these settings → the look is the reader\'s, here and in the account (Noach kept)', k.pressed && !k.end.view && !k.end.banner && k.end.size === 2.8 && k.end.nik === true && !k.end.s && k.account.hebFontSize === 2.8 && k.account.colorCodeNikkud === true && k.account.parshahKey === 'Noach', JSON.stringify({ pressed: k.pressed, end: k.end, account: [k.account.parshahKey, k.account.hebFontSize, k.account.colorCodeNikkud] }));
    const r = await run({ parshahKey: 'Noach', hebFontSize: 2.4 }, 'revert');
    check('D43: then Use my settings → the account\'s own (size 2.4) on screen, the banner and ?s= gone, nothing of the look sent', r.pressed && !r.end.view && !r.end.banner && r.end.size === 2.4 && r.end.nik !== true && r.end.key === 'Noach' && !r.end.s && r.account.hebFontSize === 2.4 && r.account.colorCodeNikkud !== true, JSON.stringify({ pressed: r.pressed, end: r.end, account: [r.account.parshahKey, r.account.hebFontSize, r.account.colorCodeNikkud] }));
    check('D43: 0 pageerrors', [ctl, mv, k, r].every(x => x.errors.length === 0), [ctl, mv, k, r].flatMap(x => x.errors).join(' | '));
  }

  // ---- D44. the generator's Real Words display choices land on another device and stay in the account ----
  if (want('D44')) {
    // the setup as a teacher makes it, by real clicks on one anonymous load
    const capCtx = await browser.newContext({ serviceWorkers: 'block' });
    await capCtx.route('**/*', r => (r.request().url().startsWith(BASE) || r.request().url().startsWith('data:')) ? r.continue() : r.abort());
    const capPage = await capCtx.newPage();
    await capPage.addInitScript(() => { try { localStorage.setItem('hebrewBlender_tourSeen', '1'); } catch (e) {} });
    await capPage.goto(BASE + '/hebrew_blend_generator.html', { waitUntil: 'domcontentloaded' });
    await capPage.waitForFunction(() => typeof getSettings === 'function' && !!SHARE_DEFAULTS, null, { timeout: HYDRATE_MS });
    await capPage.click('.blend-type-btn[data-type="realwords"]');
    await capPage.click('.rw-drill-btn[data-drill="reading"]');
    await capPage.click('label.toggle:has(#rwShowTranslit)');
    await capPage.click('.rw-transl-page-reading [data-transl="same"]');
    const SETUP = await capPage.evaluate(() => getSettings());
    await capCtx.close();
    const made = SETUP.realWords === true && SETUP.rwDrillType === 'reading' && SETUP.rwShowTranslit === false && SETUP.rwTranslPage === 'same';
    const cloud = new FakeCloud([{ tool: 'Worksheet', kind: 'lastState', name: 'default', data: SETUP }]);
    const acc = () => (cloud.find('lastState', 'default', 'Worksheet') || {}).data || {};
    const view = (page) => page.evaluate(() => { const s = getSettings(); return { rw: s.realWords, drill: s.rwDrillType, translit: s.rwShowTranslit, transl: s.rwTranslPage, bar: getComputedStyle(document.getElementById('lastSetupBar')).display }; });
    // another device of the account: signed in before, nothing of the generator on it
    const ctxB = await openContext(browser, cloud, SEED({ extra: { hebrewBlender_tourSeen: '1' } }));
    const b = await openPage(ctxB, 'hebrew_blend_generator.html', { tools: GEN_TOOLS });
    await b.page.waitForTimeout(WRITE_MS); await settled(b.page, GEN_TOOLS);
    await b.page.reload({ waitUntil: 'domcontentloaded' });
    await b.page.waitForFunction(() => window.IvritSaves && IvritSaves._test.settled(['Worksheet', 'Suite', 'Dictionary']), null, { timeout: HYDRATE_MS });
    await b.page.waitForTimeout(WRITE_MS); await settled(b.page, GEN_TOOLS);
    const onB = await view(b.page);
    await b.page.goto(BASE + '/index.html', { waitUntil: 'domcontentloaded' });   // the generator's pagehide flush
    await sleep(WRITE_MS);
    check('D44: the clicks made the setup (Real Words Reading, transliteration hidden, translation on the worksheet)', made, JSON.stringify([SETUP.realWords, SETUP.rwDrillType, SETUP.rwShowTranslit, SETUP.rwTranslPage]));
    check('D44: another device shows the account\'s Real Words choices', onB.rw === true && onB.drill === 'reading' && onB.translit === false && onB.transl === 'same' && onB.bar === 'flex', JSON.stringify(onB));
    check('D44: two loads and a page leave send nothing over them — the account keeps the choices', acc().rwShowTranslit === false && acc().rwTranslPage === 'same' && !reqs(cloud, 0, 'PATCH').length, JSON.stringify({ account: [acc().rwShowTranslit, acc().rwTranslPage], calls: methods(cloud, 0) }));
    check('D44: 0 pageerrors', b.errors.length === 0, b.errors.join(' | '));
    await ctxB.close();
  }
  // ---- D45. a Dashboard tab and a Name Tags tab open together: one set of shared classes, no doubles, a delete that holds ----
  if (want('D45')) {
    const DC_TOOLS = ['Dashboard', 'Suite', 'Classes'], NT_TOOLS = ['NameTags', 'Suite', 'Classes'];
    // the account as two old pages left it: a roster and a same-named list of the same two students, and a list of its own
    const cloud = new FakeCloud(CLOUD_ROWS().concat([
      { tool: 'NameTags', kind: 'list', name: 'Kitah Alef', data: { v: 1, rows: [{ he: '', en: 'Noa' }, { he: '', en: 'Eitan' }], extra: '' } },
      { tool: 'NameTags', kind: 'list', name: 'Kitah Bet', data: { v: 1, rows: [{ he: 'דָּן', en: 'Dan' }], extra: '' } }
    ]));
    const ctx = await openContext(browser, cloud, SEED({ device: true, extra: { hebrewNameTags_tourSeen: '1' } }));
    const A = await openPage(ctx, 'classroom_dashboard.html', { tools: DC_TOOLS });
    const B = await openPage(ctx, 'name_tags.html', { tools: NT_TOOLS });
    const both = async () => { await sleep(WRITE_MS); const a = await settled(A.page, DC_TOOLS, 15000), b = await settled(B.page, NT_TOOLS, 15000); await sleep(400); return a && b; };
    const classesIn = page => page.evaluate(() => IvritClasses.list().map(c => ({ id: c.id, name: c.name, n: c.students.length, stored: c.stored })));
    const classRows = () => cloud.rows.filter(r => r.tool === 'Classes' && r.kind === 'class').map(r => ({ id: r.name, name: r.data.name, n: (r.data.students || []).length }));
    const ok1 = await both();
    const a1 = await classesIn(A.page), b1 = await classesIn(B.page), rows1 = classRows();
    const names = l => l.map(c => c.name + ':' + c.n).sort().join(',');
    const wanted = 'Kitah Alef:2,Kitah Bet:1';   // (the device's untouched empty "My class" is not a class)
    check('D45: both tabs show the same classes — the roster and its same-named list as one class, the other list as its own', ok1 && names(a1) === wanted && names(b1) === wanted && a1.find(c => c.name === 'Kitah Alef').id === 'lap_0' && JSON.stringify(a1.map(c => c.id).sort()) === JSON.stringify(b1.map(c => c.id).sort()), JSON.stringify({ ok1, a1, b1 }));
    const posts1 = reqs(cloud, 0, 'POST', 'class').map(e => e.body.name).sort();
    check('D45: the account holds one row a class, each sent once (two tabs copying the same old data make the same ids)', names(rows1) === wanted && posts1.length === new Set(posts1).size, JSON.stringify({ rows1, posts1 }));
    // Name Tags adds a student: the Dashboard tab shows it without a reload, and no old key is written
    const from = cloud.log.length;
    const oldKeys = await A.page.evaluate(() => [localStorage.getItem('hebrewNameTags_lists'), JSON.stringify(JSON.parse(localStorage.getItem('hebrewDashboard_settings')).rosters)]);
    await B.page.evaluate(() => { IvritClasses.addStudent('lap_0', { he: '', en: 'Gali' }); });
    const ok2 = await both();
    const a2 = await A.page.evaluate(() => ({ n: IvritClasses.get('lap_0').students.length, old: [localStorage.getItem('hebrewNameTags_lists'), JSON.stringify(JSON.parse(localStorage.getItem('hebrewDashboard_settings')).rosters)] }));
    const oldReqs = cloud.log.slice(from).filter(e => e.table === 'saves' && e.m !== 'GET' && e.body && (e.body.kind === 'roster' || e.body.kind === 'list'));
    check('D45: a student added on Name Tags is on the Dashboard tab at once and in the account; the old roster and list are not written', ok2 && a2.n === 3 && classRows().find(c => c.id === 'lap_0').n === 3 && JSON.stringify(a2.old) === JSON.stringify(oldKeys) && oldReqs.length === 0 && cloud.find('roster', 'lap_0').data.names.length === 2, JSON.stringify({ ok2, a2: a2.n, oldReqs: oldReqs.length }));
    // the Dashboard deletes the class: it leaves both tabs and the account, with the old roster and list each page owns
    await A.page.evaluate(() => { IvritClasses.deleteClass('lap_0'); });
    const ok3 = await both(); await both();
    const a3 = await classesIn(A.page), b3 = await classesIn(B.page);
    if (process.env.SMOKE_DEBUG) { console.log(JSON.stringify(cloud.log.slice(from).filter(e => e.table === 'saves' && e.m !== 'GET').map(e => [e.m, e.status, e.search, e.body && e.body.kind, e.body && e.body.name]), null, 0)); console.log('A store', await A.page.evaluate(() => localStorage.getItem('ivritSuite_classes'))); }
    const left = { cls: !!cloud.find('class', 'lap_0'), roster: !!cloud.find('roster', 'lap_0'), list: !!cloud.find('list', 'Kitah Alef'), bet: !!cloud.find('list', 'Kitah Bet'), retired: !!(((cloud.find('retired', 'default', 'Classes') || {}).data || {}).retired || {}).lap_0 };
    check('D45: a class deleted on the Dashboard leaves both tabs, and the account loses its class row, its old roster (the Dashboard\'s) and its old list (Name Tags\')', ok3 && names(a3) === 'Kitah Bet:1' && names(b3) === names(a3) && !left.cls && !left.roster && !left.list && left.bet && left.retired, JSON.stringify({ ok3, a3, b3, left }));
    // both tabs reload: nothing of it comes back, nothing is sent again
    const from2 = cloud.log.length;
    await A.page.reload({ waitUntil: 'domcontentloaded' }); await B.page.reload({ waitUntil: 'domcontentloaded' });
    await A.page.waitForFunction(t => window.IvritSaves && IvritSaves._test.settled(t), DC_TOOLS, { timeout: HYDRATE_MS });
    await B.page.waitForFunction(t => window.IvritSaves && IvritSaves._test.settled(t), NT_TOOLS, { timeout: HYDRATE_MS });
    await both();
    const a4 = await classesIn(A.page), b4 = await classesIn(B.page);
    const writes = cloud.log.slice(from2).filter(e => e.table === 'saves' && e.m !== 'GET');
    check('D45: after both tabs reload the class stays gone and nothing is written', names(a4) === 'Kitah Bet:1' && names(b4) === names(a4) && writes.length === 0 && !cloud.find('class', 'lap_0'), JSON.stringify({ a4, b4, writes: writes.map(e => [e.m, e.body && e.body.kind, e.body && e.body.name]) }));
    check('D45: 0 pageerrors', A.errors.length === 0 && B.errors.length === 0, A.errors.concat(B.errors).join(' | '));
    await ctx.close();
  }
  // ---- D46, D47. a trainer's reading stays with its tab (the settings row carries it, so a merge brings the other side's along) ----
  const readingStays = async (tag, T) => {
    const TOOLS = [T.tool, 'Suite'];
    // the page's own stored blob and three readings its list offers, from one plain anonymous load
    let blob = null, picks = [];
    { const ctx0 = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 1280, height: 900 } });
      await ctx0.route('**/*', route => { const u = route.request().url(); return (u.startsWith(BASE) || u.startsWith('data:') || u.startsWith('blob:')) ? route.continue() : route.abort(); });
      const p0 = await ctx0.newPage();
      await p0.goto(BASE + '/' + T.file, { waitUntil: 'domcontentloaded' });
      await p0.waitForFunction((sel) => { const s = document.querySelector(sel); return s && s.options.length > 3; }, T.sel, { timeout: HYDRATE_MS }).catch(() => {});
      await p0.waitForTimeout(1200);
      await p0.evaluate(() => { try { saveSettings(); saveSettingsFlush(); } catch (e) {} });
      blob = await p0.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), T.lsKey);
      picks = await p0.evaluate(([sel, now]) => [...document.querySelector(sel).options].map(o => o.value).filter(v => v && v !== now).slice(1, 4), [T.sel, blob && blob[T.field]]);
      await ctx0.close(); }
    const usable = !!blob && picks.length === 3 && new Set(picks.concat([blob[T.field]])).size === 4;
    check(tag + ': the page stores its settings and offers three other readings', usable, JSON.stringify({ blob: !!blob, picks, now: blob && blob[T.field] }));
    if (!usable) return;
    const mk = () => {
      const cloud = new FakeCloud([{ tool: T.tool, kind: 'settings', name: 'default', data: Object.fromEntries(Object.entries(blob).filter(([k]) => !omitted(k, T.omit))) }, { tool: 'Suite', kind: 'prefs', name: 'default', data: { lang: 'en', darkMode: '0', inputMode: 'auto' } }]);
      const seed = SEED({ memory: { [T.tool]: { settings: { default: memOf(cloud.find('settings', 'default')) } }, Suite: { prefs: { default: memOf(cloud.find('prefs', 'default')) } } }, extra: { [T.lsKey]: JSON.stringify(blob), hebrewBlender_lang: 'en', hebrewBlender_darkMode: '0', [T.tourKey]: '1' } });
      return { cloud, seed };
    };
    const shown = (page) => page.evaluate((sel) => document.querySelector(sel).value, T.sel);
    const row = (cloud) => cloud.find('settings', 'default').data;
    const moveAccount = (cloud, fields) => { const r = cloud.find('settings', 'default'); r.data = Object.assign({}, r.data, fields); r.data_hash = hashOf(r.data); r.updated_at = cloud.stamp(); };
    const bigger = (page) => page.evaluate(() => { const sl = document.getElementById('optHebSize'); sl.value = String(parseFloat(sl.value) + 0.3); sl.dispatchEvent(new Event('input', { bubbles: true })); sl.dispatchEvent(new Event('change', { bubbles: true })); return parseFloat(sl.value); });
    const rest = async (...pages) => { await sleep(WRITE_MS); for (const pg of pages) await settled(pg, TOOLS, 15000); await sleep(400); };
    // two tabs
    { const { cloud, seed } = mk(); const ctx = await openContext(browser, cloud, seed);
      const A = await openPage(ctx, T.file, { tools: TOOLS }), B = await openPage(ctx, T.file, { tools: TOOLS });
      await A.page.bringToFront(); await A.page.selectOption(T.sel, picks[0]); await rest(A.page, B.page);
      const b0 = await shown(B.page);
      check(tag + ': two tabs — a reading picked in the first tab leaves the second on the one it opened', b0 === blob[T.field], JSON.stringify({ b0, opened: blob[T.field], picked: picks[0] }));
      await B.page.bringToFront(); await B.page.selectOption(T.sel, picks[1]); await rest(B.page, A.page);
      const a1 = await shown(A.page), b1 = await shown(B.page);
      check(tag + ': two tabs — a reading picked in the second tab stays there, the first keeps its own, the account holds the one picked last', b1 === picks[1] && a1 === picks[0] && row(cloud)[T.field] === picks[1], JSON.stringify({ a1, b1, account: row(cloud)[T.field], picks }));
      await A.page.bringToFront(); const size = await bigger(A.page); await rest(A.page, B.page);
      const a2 = await shown(A.page), b2 = await shown(B.page);
      check(tag + ': two tabs — a change of size alone leaves the first tab on its reading; the size reaches the account', a2 === picks[0] && b2 === picks[1] && Math.abs(row(cloud).hebFontSize - size) < 0.001, JSON.stringify({ a2, b2, size, account: row(cloud).hebFontSize }));
      const from = cloud.log.length; await sleep(WRITE_MS + 1500);
      const later = cloud.log.slice(from).filter(e => e.table === 'saves' && e.m !== 'GET');
      check(tag + ': two tabs — then nothing more is written', later.length === 0, methods(cloud, from));
      check(tag + ': two tabs — 0 pageerrors', A.errors.length === 0 && B.errors.length === 0, A.errors.concat(B.errors).join(' | '));
      await ctx.close(); }
    // a page left open while another device chose a reading
    { const { cloud, seed } = mk(); const ctx = await openContext(browser, cloud, seed);
      const A = await openPage(ctx, T.file, { tools: TOOLS });
      moveAccount(cloud, { [T.field]: picks[0], showTranslit: !blob.showTranslit });
      await A.page.selectOption(T.sel, picks[1]); await rest(A.page);
      const a = await shown(A.page), live = await A.page.evaluate(() => settings.showTranslit);
      check(tag + ': a page left open — the reading picked on it stays over the one another device chose since, and that device\'s other change arrives', a === picks[1] && row(cloud)[T.field] === picks[1] && live === !blob.showTranslit && row(cloud).showTranslit === !blob.showTranslit, JSON.stringify({ a, account: row(cloud)[T.field], live }));
      check(tag + ': a page left open — 0 pageerrors', A.errors.length === 0, A.errors.join(' | '));
      await ctx.close(); }
    // unchanged: a load opens where the teacher left off on another device
    { const { cloud, seed } = mk(); moveAccount(cloud, { [T.field]: picks[2] });
      const ctx = await openContext(browser, cloud, seed);
      const A = await openPage(ctx, T.file, { tools: TOOLS }); await sleep(600);
      // (the suite-preferences row is not this page's: each page keeps its own set of those fields)
      const sent = cloud.log.filter(e => e.table === 'saves' && e.m !== 'GET' && !((e.hit || []).length && e.hit.every(h => h === 'prefs:default')));
      check(tag + ': a fresh load still opens the reading the account holds, and sends nothing of its settings', await shown(A.page) === picks[2] && sent.length === 0 && A.errors.length === 0, JSON.stringify({ shown: await shown(A.page), want: picks[2], sent: methods(cloud), errors: A.errors }));
      await ctx.close(); }
  };
  if (want('D46')) await readingStays('D46', { file: 'tefillah_trainer.html', tool: 'TefillahTrainer', lsKey: 'hebrewTefillahTrainer_settings', sel: '#prayerSelect', field: 'prayerKey', omit: [], tourKey: 'hebrewTefillahTrainer_tourSeen' });
  if (want('D47')) await readingStays('D47', { file: 'torah_trainer.html', tool: 'TorahTrainer', lsKey: 'hebrewTorahTrainer_settings', sel: '#parshaSelect', field: 'parshahKey', omit: ['*Collapsed', 'lastPos', 'loopVerse'], tourKey: 'hebrewTorahTrainer_tourSeen' });

  // ---- D48. a button sign-out, then a sign-in on the same device: Schedule Sync and the colour coding come back ----
  const signInByCode = async (page) => {
    await page.evaluate(() => IvritAccount.openMenu());
    await page.fill('.ivacct-menu input[type=email]', EMAIL);
    await page.click('.ivacct-menu button[type=submit]');
    await page.waitForFunction(() => { const c = document.querySelector('.ivacct-menu .ivacct-code'); return !!c && !c.hidden; }, null, { timeout: 15000 });
    await page.fill('.ivacct-menu input[name=code]', '123456');
    await page.click('.ivacct-menu .ivacct-code button');
    await waitSignedIn(page);
  };
  for (const [viaCode, busy, fr] of [[false, false, null], [true, false, null], [true, true, null], [true, false, 'skip-first'], [true, false, 'skip-after'], [true, false, 'starter-after'], [true, false, 'starter-first'], [false, false, 'starter-first']]) if (want('D48')) {
    // busy: every period of every day is the Morning preset, all day long — a period is on the board at the sign-in
    const ALLDAY = { v: 1, periods: [{ start: '00:00', end: '23:59' }], weekend: true, cells: {} };
    DAYS.forEach(d => { ALLDAY.cells[d] = ['Morning']; });
    const settings = Object.assign({}, ACCOUNT_SETTINGS, { colorCodeNikkud: true, nikudColorOverrides: { kamatz: '#123456' } }, busy ? { scheduleWeek: ALLDAY } : {});
    const rows = CLOUD_ROWS().map(r => r.kind === 'settings' ? Object.assign({}, r, { data: settings }) : r);
    const cloud = new FakeCloud(rows);
    const ctx = await openContext(browser, cloud, SEED(fr ? { firstRun: true } : {}));
    const { page, errors } = await openPage(ctx, 'classroom_dashboard.html');
    const look = () => page.evaluate(() => { const s = JSON.parse(localStorage.getItem('hebrewDashboard_settings') || '{}'); return { enabled: s.scheduleEnabled, week: !!s.scheduleWeek, ccn: s.colorCodeNikkud, ov: JSON.stringify(s.nikudColorOverrides || {}), box: document.getElementById('scheduleEnabled').checked }; });
    const before = await look();
    const out = await clickSignOut(page);
    const signedOut = await look();
    const frOpen = await page.evaluate(() => document.getElementById('frModal').classList.contains('open'));
    if (fr === 'skip-first') { await page.evaluate(() => frDismiss()); }
    if (fr === 'starter-first') { await page.evaluate(() => frApplyStarter('hebrew')); }
    const from = cloud.log.length;
    if (viaCode) await signInByCode(page);
    else { await setSession(page); await page.reload({ waitUntil: 'domcontentloaded' }); await waitSignedIn(page); }
    const ok = await settled(page, DASH_TOOLS);
    const frOpenAfter = await page.evaluate(() => document.getElementById('frModal').classList.contains('open'));
    if (fr === 'skip-after') await page.evaluate(() => { if (document.getElementById('frModal').classList.contains('open')) frDismiss(); });
    if (fr === 'starter-after') await page.evaluate(() => { if (document.getElementById('frModal').classList.contains('open')) frApplyStarter('hebrew'); });
    await sleep(WRITE_MS); await settled(page, DASH_TOOLS);
    const after = await look();
    const row = cloud.rows.find(r => r.tool === 'Dashboard' && r.kind === 'settings');
    check('D48' + (viaCode ? ' (code, no reload)' : ' (reload)') + (busy ? ' (a period running)' : '') + (fr ? ' (starter card: ' + fr + ')' : '') + ': signed in again after a button sign-out, the board has Schedule Sync on and its colour coding back, and the account keeps them', before.enabled === true && before.ccn === true && out && ok && after.enabled === true && after.box === true && after.week && after.ccn === true && after.ov === '{"kamatz":"#123456"}' && row.data.scheduleEnabled === true && row.data.colorCodeNikkud === true && JSON.stringify(row.data.nikudColorOverrides) === '{"kamatz":"#123456"}', JSON.stringify({ before, signedOut, out, ok, after, account: { enabled: row.data.scheduleEnabled, ccn: row.data.colorCodeNikkud, ov: row.data.nikudColorOverrides }, calls: methods(cloud, from) }));
    check('D48: 0 pageerrors', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }
  // D48 two tabs: the board in tab A, the sign-out and the sign-in on the hub in tab B
  for (const act of ['none', 'skip', 'starter']) if (want('D48')) {
    const settings = Object.assign({}, ACCOUNT_SETTINGS, { colorCodeNikkud: true, nikudColorOverrides: { kamatz: '#123456' } });
    const rows = CLOUD_ROWS().map(r => r.kind === 'settings' ? Object.assign({}, r, { data: settings }) : r);
    const cloud = new FakeCloud(rows);
    const ctx = await openContext(browser, cloud, SEED({ firstRun: true }));
    const A = await openPage(ctx, 'classroom_dashboard.html');
      const B = await openPage(ctx, 'index.html', { tools: [] });
    await A.page.evaluate(() => { window.__before = true; });
    await clickSignOut(B.page);
    await afterReload(A.page, 15000);
    await A.page.waitForTimeout(1500);
    const look = () => A.page.evaluate(() => { const s = JSON.parse(localStorage.getItem('hebrewDashboard_settings') || '{}'); return { st: IvritAccount.status(), enabled: s.scheduleEnabled, ccn: s.colorCodeNikkud, ov: JSON.stringify(s.nikudColorOverrides || {}), box: document.getElementById('scheduleEnabled').checked, mem: { enabled: settings.scheduleEnabled, ccn: settings.colorCodeNikkud }, fr: document.getElementById('frModal').classList.contains('open') }; });
    const mid = await look();
    const from = cloud.log.length;
    await A.page.evaluate(() => { window.__before = true; });
    await signInByCode(B.page);
    const reloadedA = await afterReload(A.page, 15000);   // the board tab follows the sign-in: it reloads, signed in
    await A.page.waitForFunction(() => IvritAccount.status() === 'signed-in', null, { timeout: 15000 }).catch(() => {});
    await settled(A.page, DASH_TOOLS); await sleep(1000);
    const landed = await look();
    if (act === 'skip') await A.page.evaluate(() => { if (document.getElementById('frModal').classList.contains('open')) frSkip(); });
    if (act === 'starter') await A.page.evaluate(() => { if (document.getElementById('frModal').classList.contains('open')) frApplyStarter('hebrew'); });
    await sleep(WRITE_MS); await settled(A.page, DASH_TOOLS);
    const after = await look();
    const row = cloud.rows.find(r => r.tool === 'Dashboard' && r.kind === 'settings');
    check('D48 (two tabs, starter card: ' + act + "): the board tab follows the hub's sign-out and sign-in; Schedule Sync and the colour coding stay, here and in the account", reloadedA && landed.mem.enabled === true && landed.mem.ccn === true && after.st === 'signed-in' && after.enabled === true && after.box === true && after.ccn === true && after.ov === '{"kamatz":"#123456"}' && !after.fr && row.data.scheduleEnabled === true && row.data.colorCodeNikkud === true, JSON.stringify({ mid, landed, after }));
    check('D48 (two tabs): 0 pageerrors', A.errors.length === 0 && B.errors.length === 0, A.errors.concat(B.errors).join(' | '));
    await ctx.close();
  }
} finally {
  await browser.close();
  srv.kill();
}
const failed = results.filter(r => !r.ok);
console.log(`\n${results.length - failed.length} / ${results.length} checks passed; screenshots in ${SHOTS}`);
process.exit(failed.length ? 1 : 0);
