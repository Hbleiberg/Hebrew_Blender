# Storage & backup — reference

> Binding rules live in `CLAUDE.md`; this file is how the existing systems work. Keep it free of session ids, dates and digests.

## Import / Export All Settings (`index.html`)

`index.html` has a gear button that opens a modal with **Export All Settings**, **Import All Settings**, and **Erase All Settings**. These functions bundle every tool's localStorage data into a single JSON blob so users can back up and restore everything in one step.

### Current localStorage keys included

| Blob key | localStorage key | What it holds |
|---|---|---|
| `generatorPresets` | `hebrewBlender_presets` | Hebrew Blend Generator saved presets |
| `dashboardPresets` | `hebrewDashboard_presets` | Classroom Dashboard saved presets |
| `dashboardSchedules` | `hebrewDashboard_schedules` | Classroom Dashboard saved schedules (legacy single-day `[{preset,until}]` arrays AND v2 weekly entries `{v:2, week:{…}}` — both shapes coexist in the same map) |
| `dashboardSettings` | `hebrewDashboard_settings` | All Classroom Dashboard settings (zoom, video URL, header size, Jewish-calendar widget toggles `showHolidayCountdown`/`showShabbatTimes` (Shabbat times reuse the weather `location`) and the parsha line's `showParsha`/`showParshaIcons`/`parshaSchedule`, the teacher's own event countdown `eventTitle`/`eventDate` (the board's, kept out of presets and starters the way `intermissionHTML` is), Timer toggles `showTimer`/`showTimerFullscreen`, Omer toggles `showOmerCounter`/`showOmerEnglish`/`showOmerProgress`, the weekly Schedule Sync grid `scheduleWeek` (present only once a user builds/imports one — its presence selects the weekly engine; `v: 2` carries a `cycle` of 2–4 weeks sharing the bell times, `cells` staying Week A) + the class-color map `presetColors`, etc.; the drawer collapses nothing any more, so an older blob's `panelsCollapsed` map only rides along unread). It also still holds the class lists as they were before the shared classes (`rosters`): read by `js/ivrit-classes.js`, never written by an import — the hub's file import and paste (`dashboardSettingsSplit`) and the dashboard's own `.ivrit` restore drop a file blob's `rosters`, `pickerSessions` and `activeRosterId` (the file's classes go through `IvritClasses.importFile`), so this device's pick sessions and active class stay |
| `flashCardPresets` | `hebrewFlashCards_presets` | Flash Cards saved presets |
| `blenderLastState` | `hebrewBlender_lastState` | Generator last-session state (the `?s=` share-state diff, persisted on change); object blob, empty = never-set (skipped on import) |
| `generatorPresetFolders` / `dashboardPresetFolders` / `dashboardScheduleFolders` / `flashCardPresetFolders` / `flashCardProfileFolders` / `torahTrainerFavoriteFolders` | `hebrewBlender_presetsFolders` / `hebrewDashboard_presetsFolders` / `hebrewDashboard_schedulesFolders` / `hebrewFlashCards_presetsFolders` / `hebrewFlashCards_profilesFolders` / `hebrewTorahTrainer_favoritesFolders` | The six folder trees (`{v:1,root:[…]}`) that organize the preset lists — see "Nested Folders" below. Always merged via `ftImportTree(key, incoming, false)`, **never** `Object.assign` (that clobbers `root`) |
| `flashCardSettings` | `hebrewFlashCards_settings` | All Flash Cards live settings (mode, selected letters/vowels, color-coding, fonts, timer, number/color/emoji sub-modes, word-list selections, etc.); flat settings blob merged field-by-field via `ivritSafeAssign` |
| `flashCardPbStreak` | `hebrewFlashCards_pbStreak` | Flash Cards personal-best streak (scalar string; imported as the **max** of existing vs incoming) |
| `flashCardProfiles` | `hebrewFlashCards_profiles` | Flash Cards saved profiles (import merges via `mergeFlashCardProfiles`). A profile may carry `studentId`, its link to one student of a shared class (`classes`, below); the page's own `.ivrit` file carries the classes beside the profiles so the links find their students |
| `dictAudioEnabled` / `dictTranslitStyle` / `dictTtsRate` / `dictEmojiSettings` | `hebrewDictionary_*` | Hebrew Dictionary settings |
| `dictLastState` | `hebrewDictionary_lastState` | Dictionary last filter/session state (`getDictState()` minus the search query); object blob merged via `ivritSafeAssign`, empty = never-set (skipped on import) |
| `wordLists` | `ivritSuite_wordLists` | Suite-wide saved Word Lists (`{v:1,lists:{}}`); merged one level deep via `wlMergeIntoStorage` so a shallow assign can't clobber `lists`. Written by the Dictionary's manager and by the generator's *⭑ Save as Word List* (one new list from the pasted import, the same id shape and caps); Flash Cards and the generator's picker read it |
| `classes` | `ivritSuite_classes` | The suite-wide class roster (`{ v:1, classes: { id: class }, retired }`): one class and its students for every roster-using tool. **Written only by `js/ivrit-classes.js`**; the export is `IvritClasses.exportAll()` (the stored classes plus the ones still only a view of an old Dashboard roster or Name Tags list) and every import goes through `IvritClasses.importFile(data, mode)`, which also reads an older file's `dashboardRosters`, `dashboardSettings.rosters` and `nameTagLists` — never a hand-rolled merge (`docs/reference/class-roster.md`). Its per-device memory `ivritSuite_classesLegacy` is erase-only |
| `torahTrainerSettings` | `hebrewTorahTrainer_settings` | Torah Trainer settings |
| `torahTrainerFavorites` | `hebrewTorahTrainer_favorites` | Torah Trainer favorite readings (the drawer's Favorites tab): a flat map by name, `{ [name]: { v:1, ref, color, ts, settings? } }` — `ref` is one of the three practice-link forms (`parsha` / `holiday` / `ref`), `settings` an optional display snapshot in the `LINK_DISPLAY` vocabulary; merged via `ivritSafeAssign`. Its tree is `torahTrainerFavoriteFolders` in the folder-trees row above. The Torah Trainer has no `IVRIT_CFG` of its own, so both travel only through this file and the account (`docs/reference/torah-and-trope.md` → *Settings drawer → Favorites*) |
| `tefillahTrainerSettings` / `tefillahTrainerFavorites` / `tefillahTrainerFavoriteFolders` | `hebrewTefillahTrainer_settings` / `hebrewTefillahTrainer_favorites` / `hebrewTefillahTrainer_favoritesFolders` | The Tefillah Trainer: its settings (an object blob merged via `ivritSafeAssign`), its favorite prayers (a flat map by name, `{ [name]: { v:1, ref: { kind:'prayer', prayer, nusach }, color, ts, settings? } }`, merged by name — a favorite is a pointer the page looks up in its catalog on every open) and their folder tree (`ftImportTree`). The page's own `.ivrit` file carries the same three. `docs/reference/tefillah-trainer.md` |
| `tropeTutorSettings` | `hebrewTropeTutor_settings` | Trope Tutor settings (tradition, melody, key and voice, tune speed and practice, font, drill toggles, playback rate); object blob merged via `ivritSafeAssign`, empty = never-set (skipped on import) |
| `letterLearnerSettings` | `hebrewLetterLearner_settings` | Letter Learner options (which vowels show, the Fonts tab, the dagesh-pair layout, word audio, this device's chosen voice, the Coloring sheet's `color*` fields — orientation, paper size, pages per sheet, letter or hint, colored in or line art, the Include switches, the size sliders, the words' font — and the bulk print popup's chosen letters, copies and order); object blob merged via `ivritSafeAssign`, empty = never-set (skipped on import). The page has no `IVRIT_CFG` of its own, so it travels only through this file and the account |
| `emojiTorahSettings` | `hebrewEmojiTorah_settings` | Parsha Emojis coloring-sheet options (colored in or line art, paper size, orientation, pages per sheet, the printed text's language — absent until chosen, meaning the site's language — the six Include switches, the seven size sliders, copies and order; the chosen parshiyot are not stored); object blob merged via `ivritSafeAssign`, empty = never-set (skipped on import). The page has no `IVRIT_CFG` of its own, so it travels only through this file and the account |
| `nameTagSettings` / `nameTagLists` | `hebrewNameTags_settings` / `hebrewNameTags_lists` | The Name Tags page: its design and print options (a settings blob merged via `ivritSafeAssign`, empty = never-set), and its class lists as they were before the shared classes, keyed by list name (`{ v, rows: [{ he, en, tr?, ex? }], extra }`) — still exported as the device holds them, **never written by an import**: a file's `nameTagLists` goes through `IvritClasses.importFile` into the shared classes (row `classes`, above). The page's own `IVRIT_CFG` (tool `NameTags`) carries `classes`, the class it was saved on (`activeClass`) and `liveState`, and still reads an older file's `nameTagLists`. Which class is open, `hebrewNameTags_activeClass`, is per device and erase-only (the older `hebrewNameTags_activeList` likewise) |
| `tropeAtlasSettings` | `hebrewTropeAtlas_settings` | The Trope Atlas: its view choices — the common key, grid or stacked layout, the readings shown, note names, the phrase browser's melody and clause group; object blob merged via `ivritSafeAssign`, empty = never-set (skipped on import). The page has no `IVRIT_CFG` and offers no account, so it travels only through this file |
| `holidayGuideSettings` | `hebrewHolidayGuide_settings` | The Holiday Guide: its coloring sheets' options — symbols per page, the labels, nikkud, the title, the cut line, the meanings, the name line, line art or coloured in, the paper; object blob merged via `ivritSafeAssign`, empty = never-set (skipped on import). The holiday and the ticked symbols are never stored. The page has no `IVRIT_CFG` and offers no account, so it travels only through this file |
| `tropeTutorProgress` | `hebrewTropeTutor_progress` | Trope Tutor mastery (`{v:1,tropes:{key:{r,w}},families:{},pbStreak}`); imported via `tropeProgressMerge` — per-trope `r`/`w` and `pbStreak` as **max** of existing vs incoming, visited families as **union** (never a shallow assign); the newest `resetAt` watermark is kept and a side whose watermark is older is dropped, so mastery from before a reset does not come back |
| `userFonts` | *(IndexedDB `ivritsuite-fonts`, not localStorage)* | Custom fonts, base64-bundled at export — see "My Fonts" section. With an account each font is also one `Suite`/`font` row (`docs/reference/accounts-and-cloud.md` → *A teacher's own fonts*); the backup accepts either shape, an array from this page's own export or one entry per font name from the account |
| `inputMode` | `hebrewBlender_inputMode` | Backup UI preference: `'auto'` (.ivrit file) or `'manual'` (text block) — see ".ivrit Save Files" below |
| `hebFont` / `hebFontSize` | `hebrewBlender_hebFont` / `_hebFontSize` | Shared Generator+Dictionary display prefs (selected Hebrew font + size); scalar strings, empty = never-set (skipped on import); both readers clamp the size to 0–100 |
| `livePreview` | `hebrewBlender_livePreview` | Generator live-preview toggle (`'1'`/`'0'`); scalar string, empty = never-set (skipped on import) |
| `kbdLayout` | `hebrewBlender_kbdLayout` | On-screen Hebrew keyboard letter-layout choice (`'abc'` \| `'qwerty'`), site-wide across every keyboard carrier; scalar string, empty = never-set (skipped on import) |
| `fmLastAuthor` | `hebrewFontMaker_lastAuthor` | Font Maker onboarding wizard's remembered author name; scalar string, empty = never-set (skipped on import) |
| `dictNikudColors` | `hebrewDictionary_nikudColors` | The Dictionary's nikkud colour coding: `{ on, mode: 'letter'\|'highlight'\|'underline', overrides: {vowelKey: '#hex'} }`. **Validated on read** (`dictColorsLoad`): `colorizeHebrew` interpolates a colour into a `style` attribute, so an unknown vowel key or a value failing `/^#[0-9a-fA-F]{3,8}$/` is dropped — the blob can arrive from a restored file or an account |
| `uiLang` / `darkMode` | `hebrewBlender_lang` / `hebrewBlender_darkMode` | The suite-wide UI-language choice (`'en'`\|`'he'`) and theme choice (`'1'`\|`'0'`). Registered on the maintainer's call: these are **identity** prefs, not per-device ones — the language especially is what a Hebrew-reading teacher would most notice losing on a new machine. `uiLang` is **validated on import** against `I18n.supported` (via `_ivLangOk`) because every page's no-flash `<head>` IIFE reads the stored value unvalidated; `darkMode` accepts only the two literal strings, so a stored `'0'` survives the surrounding truthiness tests |
| `generatorPanels` / `flashCardPanels` / `dictPanels` / `letterLearnerPanels` / `nameTagPanels` | `hebrewBlender_panels` / `hebrewFlashCards_panels` / `hebrewDictionary_panels` / `hebrewLetterLearner_panels` / `hebrewNameTags_panels` | Which collapsible panels the user left open, on the five collapse carriers (the dashboard's, the Trope Tutor's and the Torah Trainer's settings are flat tabs with nothing to collapse — an older blob's `panelsCollapsed` map rides along unread). Flat `{data-i18n key: bool}` maps merged via `ivritSafeAssign`; empty = never-set (skipped on import). See [Panel-collapse memory](#shared-ux-components--the-conventions-all-tools-are-converging-on) |

The twelve preference rows above — `inputMode`, `hebFont` / `hebFontSize`, `livePreview`, `kbdLayout`, `fmLastAuthor`,
`uiLang` / `darkMode`, and the Dictionary's `dictTranslitStyle`, `dictTtsRate`, `dictEmojiSettings`, `dictNikudColors` — also travel with an
account, as the cloud module's one *IvritSuite preferences* row (`SUITE_PREFS` beside the registry in `js/ivrit-saves.js`;
`docs/reference/accounts-and-cloud.md` → *The suite-wide preferences row*). The three panel maps, `dictAudioEnabled` and
`dictLastState` stay per device.

### Rule: any new tool with persistent data must be added here

When a new tool is added to this site that saves **any** data to `localStorage`, its key(s) must be added to all three functions in `index.html`:

**`exportAllSettings`** — add one entry to the blob object:
```js
myToolPresets: JSON.parse(localStorage.getItem('hebrewMyTool_presets') || '{}'),
```

**`importAllSettings`** — add a corresponding merge block:
```js
if (parsed.myToolPresets) {
  const existing = ivritSafeParse(localStorage.getItem('hebrewMyTool_presets') || '{}');
  localStorage.setItem('hebrewMyTool_presets', JSON.stringify(ivritSafeAssign(existing, parsed.myToolPresets)));
}
```
Use `ivritSafeAssign` (never bare `Object.assign` — CLAUDE.md Security rule 1) so importing merges with existing data rather than wiping it, drops the prototype-pollution keys, and ignores a non-object value (a string or array would otherwise spread element-by-element into garbage entries). If a key holds a flat settings object (not a presets map), use `ivritSafeAssign` the same way — the imported values overwrite the existing ones field-by-field.

**`eraseAllSettings`** — add the key to the array:
```js
'hebrewMyTool_presets',
```

Note: `eraseAllSettings` also purges the orphaned `ivritsuite-impact-v1` / `ivritsuite-impact-optout`
keys — leftovers of a removed community-impact feature. Leave that cleanup in place; don't "fix" or
re-add those keys.

### Naming convention for localStorage keys

Follow the existing pattern: `hebrew<ToolCamelCase>_<dataType>`.

Examples:
- `hebrewBlender_presets` — Generator presets
- `hebrewDashboard_presets` — Dashboard presets
- `hebrewDashboard_settings` — Dashboard settings blob
- `hebrewDashboard_schedules` — Dashboard schedules

### localStorage flag guidance — what belongs in AllTools

Not every key belongs in the three AllTools functions. Split them:

- **Real cross-machine data → MUST register** (all three functions, per the rule above). Anything a
  user would expect back on a new machine: settings blobs, presets, saved profiles/schedules, folder
  trees, last-session state, and live-preview/display preferences. If a tool persists it and losing it
  on a new device would upset the user, it's data.
- **One-time UI flags → EXEMPT from export/import, but `eraseAllSettings` SHOULD clear them.** Flags
  whose only job is "don't show this again" — `*_tourSeen` / `hebrewFontMaker_tourDone`, `*_setupSeen`,
  `*_welcomeSeen`, `*_hintSeen`, `*_mobileWarnDismissed`, and similar dismissals. Backing these up would
  just re-suppress first-run help on a fresh machine, so they stay out of export/import — but **erase
  means fresh start**, so add them to `eraseAllSettings`. Also in this erase-only set today:
  `hebrewDashboard_purgeDismissed`, `hebrewDashboard_bpeMasterCollapsed` (Bulk preset edit's master row folded on this
  device), `hebrewBlender_pwaDismissed`, `hebrewBlender_whatsNewSeen` (the hub's
  What's-new card — see below), `hebrewTorahTrainer_sesPromoSeen` and `hebrewTefillahTrainer_sesPromoSeen` (the
  trainers' one-time card about the browser extension; either one set keeps it from both), `hebrewFontMaker_inputMode`, `hebrewNameTags_activeClass` and the older
  `hebrewNameTags_activeList` (which class the Name Tags page last had open on this device — a per-device pointer, like
  the dashboard's omitted `activeRosterId`), `ivritSuite_classesLegacy` (the shared roster's per-device memory), `hebrewFlashCards_profileClass` (the class Flash
  Cards' profile list is narrowed to),
  `hebrewBlender_lastBackupAt` (the ISO time this device last saved an AllTools `.ivrit`; drives the
  "Last backup from this device" line under the hub's inventory, gold-tinted past 30 days), and the
  Font Maker's `hebrewFontMaker_uiPrefs` workspace-prefs blob. (Per-device UI prefs like `hebrewBlender_zoom`,
  `hebrewBlender_hideZoomBar`, the resizable-panel width keys (`hebrew<Tool>_<thing>W` — see
  [Resizable panels](#resizable-panels-sidebars-drawers-rails--shared-component), all erase-registered),
  and transient caches like `hebrewDashboard_shabbatCache` are also legitimately export-exempt.)

Reconcile whenever you touch storage: every key a tool writes should be *either* registered in all three
functions *or* consciously in the exempt set above. Treat a key that is real data yet missing from
export/import as a bug to fix, not a pattern to copy.

- **The hub's What's-new card** (`index.html`, `whatsNewInit`) is a non-modal card shown once per announcement to a
  *returning* visitor: one whose browser held any `hebrew*`, `ivritSuite_*` or `sb-*` key before this load (read in
  `<head>` into `window.__ivReturning`, before the page's own first-visit writes such as `hebrewBlender_inputMode`).
  `hebrewBlender_whatsNewSeen` holds the id (`WN_ID`) of the last announcement this device showed or skipped: a first
  visit stores the current id without showing anything, and the card stores it when it shows. It never opens over
  the AllTools window or the account's name step / device-extras card (it waits for the next visit). The next
  announcement changes `WN_ID` and the `home.whatsnew.*` strings, and every device that saw this one sees that one once.
  Its "Show me" button goes to what the card announces: today the browser extension's page, which has no tile.
- **Account session keys are not settings.** `sb-hhkmqwpjsyxdeuhvcyis-auth-token` (+ its transient
  `-code-verifier`) is written by the Supabase SDK, `ivritSuite_accountCache` and `ivritSuite_signInRequest` (the
  address a sign-in code was last asked for here, which an emailed link fills in) by `js/ivrit-account.js`,
  and, by `js/ivrit-saves.js`, `ivritSuite_syncMeta2` (what this device last synced, per account — the v2 sync
  memory, the old v1 memory kept as a hint, the mark that the device-extras card was asked for that account, the
  settings rows and folder trees *Remove from this device* held back, and `held`, the suite-wide preference fields
  this device could not apply), `ivritSuite_syncMeta` (now only the write stamps other tabs re-read on and the
  sign-out broadcast), `ivritSuite_syncBase` (each settings row's last synced value, the base of a field-by-field
  merge) and `ivritSuite_replaced` (a settings version a merge did not keep — the device's own settings the
  account's copy replaced at a first sign-in, or the other side's version of a setting both changed — kept for
  download until dismissed) and `ivritSuite_removedByAccount` (the recovery bin: a copy of each item removed here
  because the account no longer lists it, until dismissed; both kinds of copy become this device's own when the
  account is gone, and are shown signed out too); none of them ride export/import (a session must never travel
  in a file, and sync memory is per device) — the kept copies leave through their own status-line downloads, and
  Erase All's *Back up first* downloads them after the AllTools file (`IvritSaves.downloadKept()`) — and
  `eraseAllSettings` calls `IvritSaves.suspend()`
  right after its final confirm (so nothing it removes goes up as a deletion) and removes every `sb-` key plus
  the six `ivritSuite_*` keys — "erase" also means signed out on this device — then reloads when a session was
  there. Which of the keys above have an account copy is decided in one place, `IVRIT_SYNC_REGISTRY` in
  `js/ivrit-saves.js` (never here). Details: `docs/reference/accounts-and-cloud.md`.

---

## .ivrit Save Files (Automatic Input) — **REQUIRED on every tool with presets/settings**

Users back up and restore via a downloadable **`.ivrit` file** (a plain JSON text file with a custom extension) — a portable "save file" they keep on their own computer. This is the **default, preferred** backup mechanism going forward. Every tool's backup area has an **Automatic Input / Manual Input** toggle at the top:

- **Automatic Input** (default) — a *Save to .ivrit file* button plus a drag-and-drop / browse zone for restoring. **This is the norm — build it into every new tool.**
- **Manual Input** — the legacy copy-and-paste textarea (kept for users who already have text backups). The hub's export is compact JSON on one line — the box's cost is its line count, and an indented busy profile froze the click for seconds; import reads either form.

The toggle choice is remembered site-wide in `localStorage['hebrewBlender_inputMode']` (`'auto'` | `'manual'`).

Implemented on: `hebrew_blend_generator.html` (tool `Worksheet`), `classroom_dashboard.html` (`Dashboard`), `flash_cards.html` (`FlashCards`), `name_tags.html` (`NameTags`), `tefillah_trainer.html` (`TefillahTrainer`), and `index.html` (`AllTools`). The Dictionary, Torah Trainer, Trope Tutor, Letter Learner and Parsha Emojis page have no `IVRIT_CFG` of their own — their settings (and the Torah Trainer's favorite readings + folder tree, its one saved-item list) are backed up **only** through the `AllTools` file on `index.html` and, with an account, the cloud rows.

### File format

```jsonc
{
  "_ivritSuite": 1,
  "format": "ivrit-save",     // gate: anything else is rejected
  "version": 1,
  "tool": "Worksheet",        // tool identity — survives the user renaming the file
  "savedAt": "2026-05-30T...",// ISO timestamp
  "partial": true,            // optional — an account's copies only: filled in, never replacing (see below)
  "data": { /* presets + liveState, or the AllTools bundle */ }
}
```

- **Filename**: `<Month>_<Day>_<Year>_<Tool>.ivrit` — e.g. `May_30_2026_Worksheet.ivrit`, `August_15_1994_Dashboard.ivrit`, `April_27_2008_AllTools.ivrit`. Built by `ivritDateStamp()` + `IVRIT_CFG.tool`.
- **`tool` is the source of truth**, NOT the filename. On import, the embedded `tool` is compared to the page's `IVRIT_CFG.tool`; a mismatch warns the user before proceeding (an `AllTools` file is accepted on any page; single-tool files are accepted on the matching page). This is why the tool name lives *inside* the file.
- A single-tool `data` holds **both** `presets` (the full named-preset collection) **and** `liveState` (the result of `getSettings()` — the current on-screen configuration). The `AllTools` `data` holds the same bundle object as `exportAllSettings`.

### Import behavior — always **ask Merge vs Replace**

`ivritRestore()` shows a small modal (`ivritAskMode()`) on every import:
- **Merge** — keep current data, add the file's (matching keys overwritten via `ivritSafeAssign`).
- **Replace** — clear current data first, then load only the file's.
- **While a session is stored, Merge is the only choice** (`IvritAccount.hasStoredSession()`; the dialog says
  so with `shared.ivrit.restore_signed_in_note`): signed in, the tool's keys are the account's cache and write
  through, so a Replace would delete the account's items on every device. Every carrier's `ivritAskMode` — the
  three byte-identical tool copies and the hub's adapted AllTools copy — applies the rule, and a Merge while
  signed in writes through like any edit, which is how a `.ivrit` file or the account page's zip refills an
  account.
- **`partial: true` skips the question and fills in.** The saves module writes it on the account backup
  (`IvritSaves.bundleAll()`, the account page's zip) and on the device-extras card's backup of the device's own
  items: those files hold one side's copies only
  — a settings row omits the per-device fields (zoom, panel layout, collapsed panels…) — so a Replace would
  delete what the device alone holds, and a backup is older than what it is restored over, so a Merge would put
  its older copies over newer ones (and, signed in, into the account). Every carrier's `ivritRestore` and the
  hub's copy read the flag and apply with `mode = 'fill'`: a name, list id, settings field or preference this
  device already holds keeps its value, a font it holds keeps its bytes, and only what is missing is added
  (class lists, profiles, progress and trees merge as they always do); then they say so
  (`shared.ivrit.status_partial_merged`); `IVRIT_CFG.apply` is awaited and
  a `false` return means "nothing for this tool" (`shared.ivrit.nothing_for_tool`). The account backup also
  carries `dashboardRosters` (`{ rosters: { id: { name, names } } }`, imported by the hub's
  `mergeDashboardRosters` after `dashboardSettings` and by the dashboard's own `IVRIT_CFG.apply`) and, under
  `cloudUnknown`, rows of a kind this build's registry does not know (`[{tool, kind, name, data}]`, kept for a
  newer build to import; the hub ignores the key), and `suitePrefs`, the account's copy of the suite-wide
  preferences row (`{ lang, darkMode, kbdLayout, inputMode, hebFont, hebFontSize, livePreview, fmLastAuthor,
  dictTranslitStyle, dictTtsRate, dictEmojiSettings }`), which the hub's two import paths unfold into the flat
  keys of the table above before their validated branches run. The hub's textarea import accepts the whole
  `.ivrit` envelope too (it reads `data`).
- The prompt is an accessible dialog on every carrier, the hub's adapted copy included: `role="dialog"` + `aria-modal` + `aria-labelledby=ivritAskTitle`, focus lands on Merge, Tab is trapped across the three buttons, Escape cancels, and focus returns to the opener. Its keys are heard on the document in the capture phase while it is open (removed when it closes), not on its overlay: a click on its own text leaves the focus on `<body>`, which an overlay listener never hears, so focus outside the box wraps back in, and capture keeps the handled Escape ahead of the page's own Escape handlers (the dashboard's skips a key already handled). The hub's copy additionally stops the handled Escape/Tab so its document-level AllTools-modal handler does not close that modal behind the prompt — keep that when re-syncing it from the engine.

### Pattern: per-file `IVRIT_CFG` + shared engine

Each file defines a small **`IVRIT_CFG`** object, then pastes the **shared engine** verbatim (the block between the `═══ IvritSuite .ivrit save-file engine ═══` comment markers — it is byte-for-byte identical across the four tool pages (generator, flash cards, dashboard, name tags; the `showAppToast` interleave that once broke this was extracted into its own shared block, re-unifying the engine); copy it, don't rewrite it. The restore-success path calls the shared **`showAppToast`** (non-blocking toast), not a blocking `alert()`. **Exception:** `index.html` carries a deliberately adapted AllTools superset of the engine — extra `wlMergeIntoStorage`, a legacy-blob payload shape, and a "reload open tool pages" success `alert()` (kept as a blocking, actionable instruction; index has no `showAppToast`) — do not "fix" it back to the shared text).

**Shared `app-toast` block.** `showAppToast(msg, ms)` (no `ms`: 2.6 s for a short message, then 50 ms per character, 8 s at most, so a two-line message is readable; an explicit `ms` wins), `appToastEl()` (the `#appToast` `role=status` region, made empty at `DOMContentLoaded` so a screen reader already knows the live region when the first message lands) + `let _appToastTimer` live in a byte-identical `/* ═══ shared: app-toast ═══ … ═══ end shared: app-toast ═══ */` JS block placed immediately **before** the `.ivrit` engine block, with a matching `/* ═══ shared: app-toast CSS ═══ … */` block (the `#appToast` rules + a self-contained `@media (prefers-reduced-motion)` neutralizer) in each `<style>`. Both blocks are identical across `hebrew_blend_generator.html`, `classroom_dashboard.html`, `flash_cards.html`, `hebrew_dictionary.html`, `letter_learner.html`, `name_tags.html` and `tefillah_trainer.html` — copy verbatim, like `ivritsuite-fonts` / folder-tree. The dictionary has **no `.ivrit` engine** (AllTools-only backup), so its copy sits immediately before the shared `ivritsuite-fonts` block instead, and the Letter Learner (neither engine nor fonts store) keeps its copy before its fullscreen idle-hide block — the placement rule is "before the page's first shared block", and the marker comment's carrier list must be re-trued in **all** carriers whenever one is added, so the blocks stay byte-identical. `index.html` does **not** carry it. Torah Trainer's `showHintToast` and the Trope Tutor's `showToast` are separate sibling toasts with distinct ids/selectors — not part of this block; each likewise makes its region empty at load (`hintToastEl()` / `toastEl()`).

```js
const IVRIT_CFG = {
  tool: 'MyTool',                 // also becomes the filename suffix + embedded tag
  gather() {                      // what a Save writes
    return {
      presets: JSON.parse(localStorage.getItem('hebrewMyTool_presets') || '{}'),
      liveState: getSettings()    // current controls — see Preset Save/Restore rule below
    };
  },
  apply(data, mode) {             // what a Restore does; mode is 'merge' | 'replace'
    const incoming = data.presets || data.myToolPresets; // also accept an AllTools bundle key
    if (incoming) {
      const base = mode === 'replace' ? {} : JSON.parse(localStorage.getItem('hebrewMyTool_presets') || '{}');
      localStorage.setItem('hebrewMyTool_presets', JSON.stringify(ivritSafeAssign(base, incoming)));
      renderPresets();
    }
    if (data.liveState) applySettings(data.liveState);
  }
  // needsReload: true  → set this if there is no clean live re-apply path; the engine then skips the success alert and you reload in apply()
};
```

The shared engine provides: `ivritDateStamp`, `ivritStatus`, `setIvritMode`, `ivritSaveFile`, `ivritAskMode`, `ivritToolMismatch`, `ivritRestore`, `ivritReadFile`, `ivritInit` (auto-runs on DOM ready). It depends only on `IVRIT_CFG` and the standard UI element IDs.

### Required UI markup (in the backup area)

The shared `.ivrit-*` CSS block (with `var(..., fallback)` colors so it works on any page) + the toggle + `#ivritAuto` (Save button, `#ivritDrop`, `#ivritFileInput`, `#ivritStatus` — which carries `role="status"` so save/restore feedback is announced to screen readers) + `#ivritManual` (the legacy textarea, `display:none` by default). Copy an existing page's markup (e.g. the Generator's "Backup Presets" sub-panel).

Unlike the JS shared blocks, this `.ivrit-*` CSS is **convention-shared but deliberately NOT `═══`-marked byte-identical**: the *rules* are identical across the generator/dashboard/flash_cards copies, but leading indentation legitimately differs because the block sits at a different `<style>` nesting depth in each file. A Pass F consistency sweep should treat that indentation delta as expected, not drift — do not "fix" it to byte-identity (it would only mis-indent two of the three copies against their surrounding CSS). 

### Rules for new tools / new options

1. **Every new tool that saves presets or settings MUST implement this** (toggle + `IVRIT_CFG` + shared engine + UI markup) and register its key(s) in the `index.html` AllTools functions (see section above).
2. **Anything captured by `getSettings()` is automatically saved in the `.ivrit` file** via `liveState` — so the Preset Save/Restore rule below (add every new control to `getSettings()`/`applySettings()`) is also what keeps `.ivrit` files complete. New options need no extra `.ivrit` wiring beyond that.

---

## Preset Save/Restore
This rule applies to **every tool that defines `getSettings()`/`applySettings()`** —
currently `hebrew_blend_generator.html`, `flash_cards.html`, and `classroom_dashboard.html`.
Whenever a new UI control is added to one of those tools, it must be included in both:
- `getSettings()` — serialize the control's current value
- `applySettings()` — restore the value and call any related UI toggle functions (e.g. `toggleGematriaMode()`, `updateModeVisibility()`) so dependent rows update correctly

Because `.ivrit` save files store `liveState = getSettings()`, keeping `getSettings()`/`applySettings()` complete is what makes both presets **and** `.ivrit` files capture every control. No separate `.ivrit` step is needed per control.

**Consumer sites type-check the stored member before using it.** An import merges the presets
map shallowly (`ivritSafeAssign`), so a hand-edited `.ivrit` can leave a non-object member under
`presets` (or a `{v:2, week:<garbage>}` saved schedule). `loadPreset` applies only a plain-object
preset (flash cards: its `.settings`; the generator: the value itself), `duplicatePreset` copies
only one, and the dashboard's `normalizeScheduleWeek` returns `null` for a week whose `periods`
is not an array — a garbage member is left in the store untouched, never applied, saved or
minted into a blank grid that replaces the teacher's real one.

**Restore paths accept only a value the UI offers.** The same untrusted sources reach every field of
`applySettings()` (a share link, a preset, a `.ivrit` `liveState`), so a value is applied only when the
control could have produced it: the generator restores a `<select>` through `applySelectValue(id, v)`
(the option must exist), a number/range input through `applyNumberValue(id, v)` (finite only) and a
button-row enum through `isOffered(v, list | rowSelector, dataKey)` (the row's own `data-*` values);
flash cards use `_clampChoice`/`_clampEnum(v, allowed, dflt)` and typeof checks for the two booleans and
the font ids; the dictionary's `applyDictState` matches `copyMode` against its radio group and keeps
`shoreshRoot` only as a string. An unoffered value leaves the current pick — it is never written to the
control as `""`/`NaN` and never saved back. Range setters that a preset or `.ivrit` file calls
directly clamp at the setter: the dashboard's twelve text-size setters go through
`_sizeNum(val, sliderId)` (a non-finite value takes the slider's `defaultValue`, anything else is
clamped to its `min`/`max`), and the generator's and dictionary's `setHebFontSize` clamp the shared
`hebrewBlender_hebFontSize` to 0–100 (junk → 50), and the Torah Trainer's and Trope Tutor's
`loadSettings` run their rate/size fields through `_sliderNum(val, sliderId, dflt)` (the same
shape, keyed to each field's own slider) — so a label never reads `NaNrem`/`Infinityrem`
and the stored value is always a number. Legacy migrations (the generator's old `colorCodingMode`
values, flash cards' `numberFront:'translit'`) run before the check so they still apply.

(`torah_trainer.html`, `hebrew_dictionary.html`, and `trope_tutor.html` have no preset collection
of their own — they persist a single `settings`/last-state object instead, so the equivalent
obligation there is to add every new control to that object's save/restore path. The Torah Trainer's
favorites are the one exception: a saved-item list beside its settings blob, with its own folder tree,
that `resetAllSettings` leaves alone.)

**Restore paths use `??`, never `||`, for numeric/boolean fields.** `x = s.field || default`
silently discards a legitimately-stored `0`/`''`/`false` (the recurring "falsy-zero" bug —
`cardCount || 10` turns a saved 0 into 10). Use nullish-coalescing (`s.field ?? default`) so only
`null`/`undefined` fall back. This applies to counts, sizes, positions, indices, and toggles-as-
numbers in `applySettings`/size-setter restores. Leave `||` for genuine display fallbacks on
possibly-missing DOM and for array/object defaults (`s.list || []`), which carry no falsy-zero risk.

---

## Preset Lists — Nested Folders (file tree)

All seven saved-item lists are organized by a **nested folder tree** with drag-and-drop and a
touch-friendly **"Move ▾"** menu, via one shared component:

- Generator presets, Flash Cards presets, Flash Cards profiles, Dashboard presets, Dashboard
  saved schedules, Torah Trainer favorite readings, Tefillah Trainer favorite prayers. (Flash Cards' active-profile dropdown stays a flat list.)

### Sidecar overlay model — never restructure the stores
The item store stays a flat `{name:...}` object and is the **source of truth for which items
exist**. Folders live in a SEPARATE per-list localStorage key as a tree that *references items by
name*. This keeps existing presets, `.ivrit` files, Teacher Share Code, and `DEFAULT_PRESET`
seeding working untouched. Tree shape:
```jsonc
{ "v":1, "root":[ {"t":"item","name":"X"},
                  {"t":"folder","id":"f_ab12","name":"Unit 1","collapsed":false,"children":[ ... ]} ] }
```
Six folder keys (naming `hebrew<Tool>_<thing>Folders`): `hebrewBlender_presetsFolders`,
`hebrewFlashCards_presetsFolders`, `hebrewFlashCards_profilesFolders`,
`hebrewDashboard_presetsFolders`, `hebrewDashboard_schedulesFolders`,
`hebrewTorahTrainer_favoritesFolders`, `hebrewTefillahTrainer_favoritesFolders`.

### Shared component (one byte-identical block per file, like the `.ivrit` engine)
Marked `/* ═══ IvritSuite folder-tree component (shared, identical across pages) ═══ */` (JS) plus a
matching `.ft-*` CSS block. Carried by generator, flash_cards, dashboard, torah_trainer, tefillah_trainer (which render trees
and have the `.ft-*` CSS; the Torah Trainer's Favorites list adds its own color dot to each row from
`buildItemRow` and positions it with CSS `order` rather than touching the block) **and `index.html`**, which
deliberately uses only the block's data helpers
(`ftRead`/`ftImportTree`/`ftDuplicateName`) for AllTools import/export — it never calls
`mountFolderTree` and has no `.ft-*` CSS. That's by design, not dead code. Entry point:
```js
mountFolderTree({ treeKey, container, listItemNames(), buildItemRow(name)→actionButtonsDOM, noun, onAfterChange? })
```
- `syncTree(tree, names)` runs on every render: prunes item nodes whose name left the store, dedupes
  (first occurrence wins), repairs folder ids/fields, appends new store names at root. Store↔tree
  stays consistent automatically — so a renamed/deleted/imported preset just re-surfaces at root.
- `ftMergeTrees(existing, incoming) → tree` is the one **pure** merge rule, used by `ftImportTree`
  (an `.ivrit` merge) and handed to the cloud module as each tree's `merges` helper: folders match by
  name at the same level and merge recursively (the local folder's id and collapsed state win); an
  item appears exactly once — filed inside a folder on either side beats unfiled at the root, and the
  local placement wins when both sides file it; local order first, the incoming side's new nodes
  appended in its order; empty folders from both sides are kept; an incoming folder whose id clashes
  gets a fresh one. `ftImportTree(key, incoming, replace)` = `replace ? write incoming : write(merge)`.
- Items reuse the existing `.preset-item` styling; folders use `.ft-folder*`. All names render via
  `textContent` (XSS-safe — no inline `onclick` interpolation).
- DnD = reorder + drop-into-folder (modeled as pure tree transforms then full re-render; a folder
  can't drop into itself/a descendant). The **Move ▾ menu** (`ftPaths` → Root + every folder
  breadcrumb) is the authoritative path and the only one that works on touch (HTML5 DnD doesn't
  fire on touch). The menu is appended to `<body>` with `position:fixed` so it escapes any
  `overflow:hidden` panel (e.g. the dashboard settings drawer). **Keyboard contract** (the flash
  cards sheet-menu idiom — keep it when re-syncing the block): the Move ▾ / ↗ trigger carries
  `aria-haspopup="menu"` + `aria-expanded`; the menu is `role="menu"` of `role="menuitem"` buttons,
  labelled from the trigger; focus moves to the first item on open; Tab/Shift+Tab and ↓/↑ cycle
  inside it (it sits at the end of `<body>`, so Tab would otherwise leave the page); Escape closes
  it and returns focus to the trigger, and is stopped there so a page-level Escape (the dashboard
  drawer's) does not also fire; an outside click closes without moving focus; choosing a
  destination re-renders the tree and puts focus on the moved node's own Move button.
- Folder CRUD: New folder / New subfolder / Rename (`prompt`) / Delete (`confirm`; children move up
  — underlying items are NEVER deleted). Collapse state lives on the folder node (persists + backs up).
  The folder **name is its disclosure button** (`button.ft-folder-name`, `aria-expanded`): a click
  anywhere on the head still toggles, Enter/Space on the name toggle it, and because a toggle
  re-renders the tree, focus is put back on the folder's new name button; the ▾ twisty only draws the
  state (`aria-hidden`). Without it a collapsed folder's items have no keyboard path at all.

### Rule for any new preset-bearing list
1. Render it with `mountFolderTree(cfg)` (don't hand-roll rows; reuse the existing action functions
   in `buildItemRow`); reordering is the folder tree's drag handle and its "Move ▾" menu. No page
   carries the old per-file `makeSortable` helper any more.
2. Register its folder key in **`index.html`** all three functions (`exportAllSettings` +
   `importAllSettings` via `ftImportTree(key, incoming, false)` + `eraseAllSettings`) AND the AllTools
   `IVRIT_CFG.gather/apply`.
3. Add the key to the tool's own `IVRIT_CFG.gather()`/`apply()` (gather via `ftRead`, apply via
   `ftImportTree(key, incoming, mode==='replace')`) so folders travel with the tool's `.ivrit`.
   **Never `Object.assign` a tree** — that clobbers `root`; always go through `ftImportTree`.
   (The Torah Trainer has no `IVRIT_CFG`, so its favorites tree skips this step: it travels through
   AllTools and the account only, like the rest of that page's data. The Tefillah Trainer has one, and its tree
   rides its `.ivrit` file.)
4. Give each item a **Duplicate (⧉)** button. The per-tool `duplicate<Thing>(name)` deep-copies the
   stored value under `ftDuplicateName(name, existsFn)` (file-system style: "X" → "X 1" → "X 2"; the
   trailing number is the base for the next free one), then places the copy right after the original
   in the same folder via `ftInsertAfter(treeKey, name, newName)`, then re-renders. It's additive, so
   no `confirm`. `ftDuplicateName`/`ftInsertAfter` live in the shared folder-tree block.
5. Where a list offers **Rename** (the dashboard's and the generator's presets, the Torah Trainer's favorites), the
   per-tool `rename<Thing>(name)` asks with `prompt` (the current name filled in), refuses a name already taken (a
   toast — never a merge, which would destroy that item), rekeys the store in its order, and renames the tree's item
   node in place (`ftLocate` → `node.name`) before re-rendering, so the item keeps its folder; left to `syncTree`, the
   new name would re-surface at root. A rename reaches the account as a delete plus an add (no backend change).

