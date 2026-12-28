# Shared components — reference

> Binding rules live in `CLAUDE.md`; this file is how each shared block and suite-wide UX convention works, plus where each is implemented. Verify carrier lists by grep/sha before relying on them.

## My Fonts — shared font store, picker integration & upload (**every font-selector tool**)

Custom fonts built in the **Hebrew Font Maker** (and fonts users upload) live in a single
**IndexedDB** database that is automatically shared by every page because all tools are served from the
same origin. So a font saved in one tool appears in **every** tool's picker — no per-tool key needed.

### Shared store — byte-identical block
The store + helpers are delivered as one copy-identical block (like the `.ivrit` engine), marked
`/* ═══ shared: ivritsuite-fonts ═══ */ … /* ═══ end shared: ivritsuite-fonts ═══ */`. It defines:
- Constants: `IV_FONTS_DB = 'ivritsuite-fonts'`, `IV_FONTS_STORE = 'fonts'`, `IV_FONTS_CAP = 10`
  (keyPath `name`; record `{ name, family, bytes:ArrayBuffer, created }`).
- `listUserFonts()` → `[{name,family,created,size}]` newest-first (no bytes); `getUserFont(name)`;
  `saveUserFont(name, bytes, family)` (upsert; auto-prunes to the newest 10); `deleteUserFont(name)`;
  `loadUserFont(name)` → registers the stored bytes as a CSS-usable `FontFace` named exactly `name`.

Present (verbatim — sha-verify when you touch it) in **15 files**: `letter_discrimination.html` (the unlisted research beta: a checklist of study fonts, not a picker grid), `index.html`, `Hebrew_Font_Maker.html`, the eight
font-selector tools (generator, flash cards, dashboard, dictionary, torah trainer, trope tutor, letter learner, name tags), and
`tzviscript_family.html`, `tzviscript_cursive_family.html`, `akoderf_family.html` and `resources.html` (a store *consumer* — its font gallery reads `listUserFonts` but has no picker/uploader; its
"Use in IvritSuite" writes through `saveUserFont`, and when that would evict, it first asks with the fonts it would
remove, the same slice the block takes — `resources.fonts.full_confirm`, or `_many` past the cap; the family pages do the same for their fonts).

### Consumer pattern (in the picker)
Each font-selector tool keeps the block plus: `let MY_FONTS = []` + `const _loadedUserFonts = new Set()`,
`allFonts() { return MY_FONTS.concat(HEB_FONTS); }`, and `async function refreshMyFonts()` which maps
`listUserFonts()` into font objects `{ section:'My Fonts', name, family-or-stack:"'<name>', serif",
load:{type:'userfont'} }`, then calls `initFontSelector()` and re-applies a persisted user font.
`loadHebFont` gains a `userfont` branch (`loadUserFont(font.name)` via FontFace, deduped by
`_loadedUserFonts`); `initFontSelector` renders a **"My Fonts"** section header. Call `refreshMyFonts()`
at init. (Use `family` or `stack` to match whatever property that tool's `setHebFont` reads.)

### "Upload your own font?" — byte-identical block + per-page pick handler
A second shared block `/* ═══ My Fonts uploader (shared, identical across pages) ═══ */` defines
`ivUploadFontFromFile(file)` (validates via `new FontFace(name, bytes).load()`, de-dupes the name,
`saveUserFont`s it). The block contains ONLY that function (identical across all 10 carriers); the thin **pick handler lives BELOW the end marker and is per-page**: the six grid pickers
use `onUploadFontPick(input)` (`refreshMyFonts()` + `setHebFont(name)`), the Letter Learner's routes the new font into
its Coloring sheet's word font (`llCsSet('colorFont', name)`), the Name Tags page's makes it the tags' Hebrew font, the dashboard and flash cards add an extra
`onUploadEngFontPick` (routes to `setEngFont`), and `index.html`'s gear-modal manager uses
`onUploadFontPickIndex` (`renderMyFontsManager()` + `refreshFontsBackupCache()`). Each picker has a small
**"Upload your own font?"** `<label>` (the shared `hi-upload` icon before a `.hi-lbl` span that carries the `data-i18n`; hidden `<input type="file" accept=".ttf,.otf,.woff,.woff2">`)
directly **below the font grid**. The Letter Learner's picker is a `<select>` rather than a grid (the Coloring sheet
tab's "Hebrew font (words)": *Same as the card* first, then a "My Fonts" `<optgroup>`, then the Dictionary's
`HEB_FONTS` by section), with the same label under it. It exists once: the tab's options block, select and upload
label included, moves into the bulk print popup while that is open (`llCsMountOpts`) and back after.

### Backup (no extra wiring)
User fonts ride along in the `index.html` AllTools export as `userFonts` (base64 via
`refreshFontsBackupCache` / `_fontsBackupCache`) and are restored with `saveUserFont(... _ivB64ToBytes ...)`.
The export is synchronous and the font store is not, so the cache is the file's only view of the fonts: every hub
writer of the store brings it up to date (an upload and a font from the account refresh it; a removal drops the
font from it at once, with no wait on the store), and a refresh that lands redraws the window's "This file will
contain:" line, which counts the cache.
Because they live in IndexedDB (not `localStorage`), they need **no** per-tool key in the
export/import/erase functions beyond that already-present `userFonts` handling.

### Rule for any new tool with a Hebrew font selector
`js/ivrit-saves.js` reads and writes this same store for the account's `Suite`/`font` rows (one row per font,
the TTF base64 inside it), through its own small copy of the open/transaction pair rather than the page's (it
has to work on any carrier). Signed in, the fonts land at every page load and a new upload goes up by itself:
the module wraps the block's `saveUserFont` once write-through is armed (after it resolves, that one font's
row is sent), and never `deleteUserFont` — the block calls it to evict the oldest font at `IV_FONTS_CAP`,
which is not a deletion. Its own download write is deliberately **not** `saveUserFont`: eviction is right for
an upload the teacher just chose and wrong for a font arriving from the account, so at the cap the eleventh
font is skipped quietly and not even fetched (a note on the status line, `shared.cloud.status_font_full`, never a
toast) and the account keeps its row; an eleventh *upload* evicts locally as the block always did, and the
account keeps the evicted font too — it lands on this device again once there is room. A font leaves the account
only through an explicit delete — the hub's `deleteMyFontFile` and the Font Maker's remove-font modal call
`IvritSaves.fontDeleted(name)` while a session is stored (`IvritAccount.hasStoredSession()`), and their
confirms then say so (`home.alltools.myfonts.remove_confirm_cloud`, `fontmaker.modals.remove_font_body_cloud`).
The deletion is marked in the module's sync memory before any request, so one made while the SDK is still
loading or offline is sent by the next signed-in load. After a font lands, the module fires `ivritsuite:fonts` on `window`;
every picker page (the Font Maker and the hub included) listens and re-runs `refreshMyFonts()`. Every module
page hydrates `Suite`: a tool page through its own `attach()`, the hub, the Font Maker and the account page
through `attach({ tool: 'Suite' })`.

It **must**: (1) paste the shared `ivritsuite-fonts` block, (2) implement the consumer pattern above so a
**"My Fonts"** group appears and `refreshMyFonts()` runs at init, and (3) paste the **My Fonts uploader**
block + the "Upload your own font?" control below its picker. Custom fonts then work and upload everywhere
automatically.

---

## On-Screen Hebrew Keyboard — shared component (`resources.html`)

A collapsible click-to-type Hebrew keyboard (Letters / Nikkud / Trop tabs) that inserts characters
into a host text input at the caret — for users with no Hebrew layout installed (and for nikkud/trop,
which almost nobody can type). First shipped in the `resources.html` font-preview modal; built as a
shared component so any tool can adopt it.

### The two shared blocks (byte-identical, like the `.ivrit` engine)
- `/* ═══ shared: hebrew-keyboard CSS ═══ … ═══ end shared: hebrew-keyboard CSS ═══ */` — all `.hk-*`
  rules — and `/* ═══ shared: hebrew-keyboard ═══ … ═══ end shared: hebrew-keyboard ═══ */` — data
  tables + `mountHebrewKeyboard(cfg)`. **Copy both verbatim; never rewrite.** Current carriers:
  `resources.html` (font-preview modal), `hebrew_dictionary.html` (search box),
  `Hebrew_Font_Maker.html` (the Spacing tab's sample-text field),
  `classroom_dashboard.html` (the student-picker roster textarea — the field whose
  own placeholder is already Hebrew names), `name_tags.html` (the class list's Hebrew-name
  cells: `getInput` resolves the cell last focused, afresh on every key), and the font family pages
  `tzviscript_family.html`, `tzviscript_cursive_family.html` and `akoderf_family.html` (the typing box, `fontfamily.md`). When a page adopts
  the keyboard, re-true the carrier list in the marker comments of **all** carriers (same rule as
  the app-toast block) — and re-verify byte-identity by sha, don't eyeball it.
  **⚑ Use a multi-line anchor when you re-true it.** `resources.html`, `Hebrew_Font_Maker.html` and the
  font family pages each carry the **test-phrases** block too, whose header repeats the same
  "…byte-identical across carriers; carriers: …), then mount per page:" sentence with a *different*
  carrier set — so a one-line search-and-replace silently edits the wrong block's list (measured:
  2 matches per file). Anchor on the carrier line **plus** its predecessor, and sha-verify
  both blocks afterwards, not just the one you meant to touch.
- Everything is `HK_`/`hk`-prefixed and self-contained (own `hkSetPressed`, own `HK_GLYPH_CARRIER`),
  so the block drops safely into pages that already define `GLYPH_CARRIER`, `setPressed`, `esc`, etc.
  Per-page wiring lives **below** the end marker (the My-Fonts-uploader convention).
- Its colours ride the suite tokens, with one exception: every carrier keeps `--navy` at its light value
  in dark, so the block's single `body.dark` rule gives the open toggle and the selected tab the suite's
  dark selected-tab pair (`#2a4070`, border `#4a6aaa`) — without it both lose their plate on the dark page.

### Adding it to another tool (the whole recipe)
1. Copy the CSS block into the page `<style>` and the JS block into the inline script.
2. Add the two host elements next to the target input:
   `<button type="button" class="hk-toggle" id="…Toggle" aria-expanded="false" aria-controls="…Panel">⌨ Show Hebrew Keyboard</button>`
   + `<div class="hk-panel" id="…Panel" hidden></div>`. The button carries **no `data-i18n`** — its
   label is state-dependent (Show/Hide), JS owns it; the English text is only the pre-`I18n.ready`
   fallback (`applyStaticI18n` would stomp the expanded-state label on language switch).
3. From inside `DOMContentLoaded`, mount and keep the controller:
   ```js
   _hk = mountHebrewKeyboard({
     container: panelEl, toggleBtn: buttonEl,
     getInput: () => inputEl,          // target <input>/<textarea>
     onChange: reRenderPreview,        // REQUIRED: setRangeText fires NO 'input' event — the host
                                       // re-renders through this callback, never via input listeners
     getFontFlags: () => null          // or () => ({nikkud, trop, name}) to enable the coverage hint
   });
   ```
4. **If the host rebuilds its own markup, re-mount — don't mount once.** `resources.html` and the
   dictionary hold static toggle/panel/input nodes, so a single `DOMContentLoaded` mount lasts the
   page's life. The Font Maker's Spacing panel does not: `renderSpacingPanel()` replaces
   `#spacingBody.innerHTML` (and `renderGrids()` calls it on nearly every state change), discarding
   all three nodes and stranding the controller. There, read the state **before** the rebuild and
   re-mount at the tail of the render:
   ```js
   function renderSpacingPanel() {
     const kbd = hkSampleState();   // {open, tab} — read BEFORE innerHTML discards the old nodes
     body.innerHTML = '… hk-toggle button + empty hk-panel …';
     mountSampleKeyboard(kbd);      // mount, then setOpen(kbd.open) + re-click the saved tab
   }
   ```
   Mounting is cheap (the panel body only builds while open). Such a page needs **no**
   `_hk.applyI18n()` hook: `setOpen()` re-runs the toggle label through I18n, so
   `applyI18n()` → `renderGrids()` → `renderSpacingPanel()` → re-mount already re-localizes.
   Where the field feeds an undo-tracked model, `onChange` must also route through the field's own
   setter and **close the burst** (`setSpacingSample(v); udBurstCommit();`) — an open burst blocks
   Ctrl+Z, and the input's `change` event never fires for a programmatic `setRangeText` edit.
5. Call `_hk.applyI18n()` from the page's `applyI18n()` (pure re-render, read-only — safe; skip it
   on a re-mounting host per step 4), and `_hk.refresh()` whenever what `getFontFlags()` reports may
   have changed.
6. The keyboard needs **no CSP change** (no external resources) and **no new CSV rows** — all strings
   are `shared.kbd.*` (~99 rows, already translated). The page must load a Hebrew font named
   `'Frank Ruhl Libre'` (every tool already does) — key glyphs render in it, deliberately NOT in any
   user-selected/previewed font, so keys stay legible even when the previewed font has gaps.
   Frank Ruhl Libre has no te'amim, so `.hk-key-glyph` stacks `'IvritSuite Taamim'` after it (the
   self-hosted `fonts/IvritSuiteTaamim.woff2`: Frank Ruhl's letters with Noto Serif Hebrew's cantillation
   marks, `docs/reference/torah-and-trope.md` → *The te'amim fallback face*) — the Trop tab's keys
   and the `◌` carrier render from it; the page must declare that `@font-face` next to the Frank Ruhl one.
7. Finish per the Definition of done: the page is precached → **bump `sw.js` VERSION**; run
   `check-inline-js.mjs` + `check-i18n.js`; verify headless light+dark / desktop+~800px / EN+HE.
   (Adopting it into the Font Maker is a shipped feature → also bump `FONT_MAKER_VERSION` + add the
   changelog entry, in both `HELP_CONTENT.about` and the `fontmaker.changelog.*` CSV/`CUR_KEY` pair.)

### Behavior contract (don't regress these when touching the block)
- **Focus/caret:** the panel's delegated `pointerdown` calls `preventDefault()` so clicking keys never
  steals focus or collapses the caret (the standard on-screen-keyboard trick); keyboard activation
  (Tab + Enter) still works — every edit ends with `input.focus()`, except on a touch screen (`pointer:coarse`),
  where focusing the field from a tap raises the phone's own keyboard over the panel, so the field stays unfocused. Selection is read live with a
  remembered `{s,e}` fallback (tracked on `input/click/keyup/select/focus`), clamped to the value.
- **A tab or the layout button rebuilds the panel:** a press that had focus (Enter / Space) hands it to the
  rebuilt button for the same tab, or the layout button again — otherwise it would fall to `<body>`.
- **Backspace deletes ONE UTF-16 code unit** (all Hebrew letters/marks are BMP) — so it peels a single
  nikkud/trop mark off a pointed letter, which is the desired teaching behavior; a surrogate-pair
  guard keeps emoji whole. With a selection, it deletes the selection.
- **Layout toggle** (Letters tab only): alef-bet grid (`direction:rtl`, finals adjacent) vs Israeli
  SI-1452 rows (`ק ר א ט ו ן ם פ / ש ד ג כ ע י ח ל ך ף / ז ס ב ה נ מ צ ת ץ`). The qwerty rows are
  **pinned `direction:ltr` even in the Hebrew UI** — a physical layout is a coordinate system and
  must not mirror (same documented exception as the Font-Maker stage; don't "fix" it in an RTL sweep).
  The choice persists in `localStorage['hebrewBlender_kbdLayout']` (`'abc'` default | `'qwerty'`) —
  **site-wide and already registered at all five AllTools sites in `index.html`; adopters must NOT
  re-register it.** Panel open/closed state is deliberately NOT persisted (collapsed on page load,
  retained across modal reopens within the session).
- **Character-set rules:** vav-holam/shuruk insert **decomposed** two-char strings (`ו`+mark — the
  suite-wide "stored decomposed" rule; never FB-block precomposed codepoints). Trop covers the full
  Unicode range U+0591–U+05AF + meteg (32 keys, family-ordered, rare/poetic in a labeled row); there
  is deliberately **no sof-pasuk trop key** — Unicode unifies siluk with meteg (U+05BD), and the `׃`
  terminator lives in the Letters-tab punctuation row. Lone marks render on `HK_GLYPH_CARRIER = '◌'`
  (flip to `'א'` if a carrier font floats marks); glyph spans carry `lang="he" dir="rtl"`, and every
  key gets an `aria-label` with its localized name (glyph shapes mean nothing to a screen reader).
- **DOM-built rendering** (`createElement`/`textContent`, zero `innerHTML`), plain string concat
  (zero template literals — inline-script safety), colors via `var(--token, fallback)` only (dark
  mode = the token swap, no `body.dark` rules), logical CSS properties, keys ≥40px tall (34px utility
  row; ≥24px floor), and a **self-contained** reduced-motion tail inside the CSS block so the
  component stays correct on a page without the universal neutralizer.
- **Coverage hint:** when `getFontFlags()` reports `nikkud:false`/`trop:false`, the matching tab shows
  a `shared.kbd.hint_no_nikkud`/`_no_trop` note naming the font ({name} param); keys stay enabled.

---

## Test-phrase chips — shared component (font pages only)

A row of one-click Hebrew sample phrases that fill a font-preview field: **Shalom · Pangram ·
Alef-bet · Nikkud · Trop · Mixed**. Each phrase isolates **one** thing, so a font builder can tell
which part of a font a problem is in — letters vs. vowels vs. cantillation vs. mixed script —
instead of squinting at one sentence that mixes them. Modeled on the OpenSiddur catalogue's
"Test your text in every font" popup.

### Rule: add these ONLY when asked (a font family page always has them)
They belong on pages *about fonts*, where the field feeds a type specimen. A search box, a worksheet
title or a video URL has no specimen to show, and a row of chips there is noise — so this is not a
pattern new tools adopt by default, unlike the `.ivrit` engine or panel-collapse memory. Current
carriers: **`Hebrew_Font_Maker.html`** (the Spacing tab's sample-text field), **`resources.html`**
(the font-download page's preview modal), and **`tzviscript_family.html`**, **`tzviscript_cursive_family.html`** and **`akoderf_family.html`**
(the typing box; each hides the sample its fonts cannot draw, `fontfamily.md`). Deliberately **not** on `hebrew_dictionary.html`, which
carries the on-screen keyboard on its search box but has nothing to specimen.

### The two shared blocks (byte-identical, like the keyboard)
`/* ═══ shared: test-phrases CSS ═══ … */` (the `.tp-*` rules) and
`/* ═══ shared: test-phrases ═══ … */` (`TP_PHRASES` + `mountTestPhrases`). **Copy both verbatim;
never rewrite.** When a page adopts them, re-true the carrier list in the marker comments of **all**
carriers and re-verify byte-identity by sha. Everything is `TP_`/`tp`-prefixed and the DOM is built
with `createElement`/`textContent`, so the block drops safely into any page; per-page wiring lives
**below** the end marker.

### Host contract
```js
tp = mountTestPhrases({ container, getInput, onChange });   // container: an empty <div class="tp-row">
```
- On a page that also carries the keyboard, **pass the same `getInput`/`onChange`** — the two
  components edit one field and re-render through one callback.
- `onChange` is **required**, for the same reason it is on the keyboard: a scripted `input.value =`
  fires **no `input` event**, so the host's own `oninput` never runs.
- A chip **replaces** the field's contents (a phrase is a whole specimen, not an insertion), parks
  the caret at the end, and refocuses the field.
- Call `tp.applyI18n()` from the page's `applyI18n()`; a host that rebuilds its own markup
  re-mounts instead (the row holds no state — see the keyboard's re-mount rule, step 4).
- Where the field feeds an undo-tracked model, `onChange` closes the burst the same way the keyboard
  does (`setSpacingSample(v); udBurstCommit();`), so one chip is one undoable step.

### Data + i18n rules
- **The phrases are Hebrew content and are never translated** (`i18n-ignore`) — only the chip labels
  and their `title` tips are, under `shared.phrases.*`. Those **13 rows are already in the CSV, so
  adopting the block adds none.**
- Vav-holam/shuruk stay **decomposed** inside the phrase strings, like everywhere else in the suite;
  never an FB-block precomposed codepoint.
- Adding or changing a phrase means adding its `shared.phrases.<key>` **and** `<key>_tip` rows (en
  **and** he, so Check B stays clean), and keeping the one-phrase-one-purpose split — don't fold
  trop into the nikkud sample or the tester stops localizing faults.

---

## Resizable panels (sidebars, drawers, rails) — shared component

Every fixed-width side panel is drag-resizable through one shared engine: grab the seam (or focus
it and use arrow keys) to scale the panel; double-click or Enter restores the default. Current
surfaces: the **Dictionary, Generator and Letter Learner options sidebars**, the **settings drawers** on the
Dashboard / Torah Trainer, and the **Dashboard's two widget rails**. (The Trope Tutor's settings are
a tab, like the Font Maker's, so it carries no resize handle.) The Font
Maker's `.ws-split` workspace rails predate this block and deliberately stay on their own engine
(pointer-only) — don't fold them in as a drive-by.

### The two shared blocks (byte-identical, like the keyboard)
`/* ═══ shared: sidebar-resize ═══ … */` (JS — `mountSidebarResize(cfg)`) and
`/* ═══ shared: sidebar-resize CSS ═══ … */` (the `.sbr-*` rules). **Copy both verbatim; never
rewrite.** Carriers: `hebrew_dictionary.html`, `hebrew_blend_generator.html`,
`classroom_dashboard.html`, `torah_trainer.html`, `letter_learner.html`, `name_tags.html`, `tefillah_trainer.html`. When a page adopts or drops them,
re-true the carrier list in the marker comments of **all** carriers and re-verify byte-identity
by sha (same rule as the keyboard/app-toast blocks). Per-page wiring — the cfg object inside a
small `init…Resize()` mount call — lives **below** the end marker. The CSS block is
self-contained including its own reduced-motion tail, so a page whose reduced-motion block
enumerates selectors needs no extra entry.

### Host contract
```js
mountSidebarResize({
  handle,      // the .sbr-split element (canonical markup below)
  cssVar,      // '--tool-sidebar-w' — written on `scope` (default document.documentElement, so
               //   fixed cousins such as collapse tabs follow one write)
  scope,       // optional element that receives the var. A custom-property write restyles the
               //   writer's whole subtree every drag frame, so name the consumers' nearest common
               //   ancestor (the dashboard: .dashboard for its rails, the drawer for --drawer-w) and,
               //   when the consumer is that element itself, register the var `@property … inherits:
               //   false` so the frame restyles one element instead of the subtree. Leave the default
               //   when a fixed cousin outside any smaller ancestor reads the var (the dictionary's
               //   sidebar toggle) — measurements in loop-findings.
  storageKey,  // bare per-device key 'hebrew<Tool>_<thing>W' (registration rule below)
  anchor,      // 'start' | 'end' — the inline edge the PANEL is anchored to
  min, dflt,   // px floor + the dblclick / Enter-Space reset width
  max,         // number, or () => px for a dynamic ceiling (keep the neighbor column usable)
  onChange     // optional; fires with the width on every apply, drag frames included
}) → { set(px, persist), refresh() } | null
```
- Drag sign = `(anchor==='end' ? -1 : 1) × (dir==='rtl' ? -1 : 1)`, applied to pointer deltas
  **and** ArrowLeft/Right — the seam always follows the pointer/arrow *visually*. Keyboard is the
  APG window-splitter set: Arrow ±16, Shift+Arrow ±48, Home/End = bounds, Enter/Space = default.
- **One storage write per drag** (on pointerup), never per frame. A window resize re-clamps
  (debounced 150ms) from the user's pre-clamp *desired* width, so a squeeze is temporary.
- Pointer deltas divide by the handle's visual/layout scale (`getBoundingClientRect().width ÷
  offsetWidth`), so a zoomed ancestor (the dashboard's `style.zoom`) still tracks 1:1.
  `refresh()` re-applies the desired width — call it when a dynamic max's inputs change
  (`updateDashboardGrid` does, for the rails).

### Canonical handle markup
```html
<div class="sbr-split sbr-flex" id="sidebarSplit" role="separator" aria-orientation="vertical"
     tabindex="0" aria-valuemin="260" aria-valuemax="640" aria-valuenow="320"
     title="Drag to resize the sidebar (double-click to reset)"
     aria-label="Drag to resize the sidebar (double-click to reset)"
     data-i18n-title="shared.resize.sidebar_title"
     data-i18n-aria-label="shared.resize.sidebar_title"></div>
```
The three CSV keys already exist — `shared.resize.sidebar_title` / `.drawer_title` /
`.rail_title` — so adopting the component adds **no** rows. The `aria-value*` numbers are just
seeds; the mount rewrites them live. The inline English `title`/`aria-label` stay as pre-i18n
fallbacks beside their `data-i18n-*` siblings (standard pattern).

### Three geometry recipes — and what stays per-page
Every carrier keeps per-page: the `:root { --…-w: Npx; }` seed, the panel's
`width: var(--…-w, Npx)`, the handle's placement rule, and the kill rules (stacked media query,
print list, collapse interplay, ak-view-style overrides).
1. **In-flow sidebar** (dictionary, generator; the Letter Learner's sits at the inline-end like the dashboard's drawer — `flex-direction:row-reverse` on the row and `anchor:'end'`, the markup still options-first): handle class `sbr-split sbr-flex`, inserted as
   the aside's **immediate next sibling** — the collapse rule
   `#appSidebar.hidden + .sbr-split { display:none; }` depends on that adjacency. `anchor:'start'`.
   Dynamic max keeps the main column usable: `() => Math.min(HARD_MAX, window.innerWidth - MAIN_MIN)`.
   Add `.sbr-split` to the stacked-breakpoint kill and to any print / `body.ak-view` hide list.
   (Generator and Letter Learner extra: the fixed hide-tab is pinned by measurement — `positionSidebarTab`
   / `llPositionSidebarTab` is the `onChange` — just clear of the seam's grab zone, so it never swallows
   drags: the generator's at the seam's inline-end **+4px**; the Letter Learner's (an end-anchored sidebar)
   flush against the sidebar's own edge, its seam moved inside that edge by a page rule
   (`#llSidebarSplit { margin-inline-start:0; margin-inline-end:-7px; }`, over the sidebar's border and
   padding), so no strip of page shows between tab and sidebar; the dictionary's collapse tab keeps the
   generator's 4px.)
2. **Settings drawer** (dashboard, torah): handle class `sbr-split sbr-abs`, **first child**
   of `#settingsModal`, page rule `#settingsResize { inset-inline-start:-4px; }` (straddles the
   border seam; the handle intercepts its own pointerdowns, so a drag start never reaches the
   backdrop's click-to-close). `anchor:'end'`;
   `max: () => Math.min(640, Math.round(window.innerWidth * 0.92))` mirrors the CSS
   `max-width:92vw`. Hide it ≤560px (a `touch-action:none` edge strip would eat phone swipes).
   The `%`-based `translateX` closed state works at any width, and the `_settingsTrapKey` focus
   trap picks the handle up automatically (`[tabindex]:not([tabindex="-1"])`).
3. **Layout rail** (dashboard zones): handle class `sbr-split sbr-abs` as the zone's **last
   child** (stable under `renderPanelLayout`'s reparenting), positioned into the grid gap
   (`#zoneLeft > .sbr-split { inset-inline-end:-19px; width:14px; }` — a 14px strip centered in
   the 24px gap; left rail `anchor:'start'`, right rail `anchor:'end'`). Rail widths flow through
   custom properties referenced by the base `.dashboard` template AND every `.cols-*` variant —
   **never an inline `grid-template-columns`** (it would beat the ≤980px single-column query).
   Because the handle lives inside the zone, `updateDashboardGrid`'s `display:none` on an empty
   zone hides it for free; that function's tail calls `refresh()` on both rails so the survivor's
   dynamic max re-clamps. Rail max math measures **layout px** (`clientWidth` + computed
   padding/gap), never `window.innerWidth` — the dashboard's `style.zoom` scales the visual box
   only. The two rail mounts run in `initResizeHandles`' `requestAnimationFrame` — left, right, then that
   re-clamp — so the `clientWidth` read lands after init's last write instead of forcing a layout of the
   half-built page; keep that order, it decides which rail a window too narrow for both stored widths
   favours (the left).

### Collapse / close interplay
Resize never touches the collapse machinery — `toggleSidebar()`, `openSettings()`/
`closeSettings()`, Escape and backdrop behavior are unchanged, and whole-sidebar collapse state
stays deliberately unpersisted. The obligation runs the other way: a collapsed or hidden panel
must hide its handle (the `+` adjacency rule, the in-zone containment, the ak-view/print lists),
and the engine's pointerdown guard (`getComputedStyle(handle).display === 'none'`) makes a hidden
handle inert regardless. The Letter Learner hides its sidebar and seam together from a header gear
(`.ll-app.sidebar-hidden`, `aria-expanded` on the gear), per visit like the others; Name Tags does the same from the
generator's pair of edge tabs (`.nt-app.sidebar-hidden`). Every page's `‹ ›` tab glyphs carry no `.dir-arrow` flip —
they are bidi-mirrored characters, so the Hebrew UI already turns them (a flip on top turns them back;
`docs/reference/i18n.md` §5).

### Per-device width keys — erase-only registration
Every width key is `hebrew<Tool>_<thing>W`, a bare scalar holding the px number. It **tracks the
monitor, not the teacher**, so register it ONLY in `index.html` `eraseAllSettings()` (next to the
existing per-device comment) — never in `exportAllSettings`/`importAllSettings`/`IVRIT_CFG`, and
never inside a tool's settings blob or `getSettings()`. Current keys:
`hebrewDictionary_sidebarW`, `hebrewBlender_sidebarW`, `hebrewDashboard_drawerW`,
`hebrewDashboard_railLeftW`, `hebrewDashboard_railRightW`, `hebrewTorahTrainer_drawerW`,
`hebrewLetterLearner_sidebarW`. `hebrewTropeTutor_drawerW` is legacy: the Trope Tutor's drawer became a tab and nothing writes the
key any more, but `eraseAllSettings()` keeps it so Erase still clears it from devices that resized
the old drawer.

### Rule for any new tool
A new fixed-width options sidebar, settings drawer, or layout rail ships drag-resize via these
two blocks + a cfg — never a hand-rolled resizer. Pick the matching geometry recipe, mint the
width key per the rule above, and finish per the Definition of done (the page is precached →
**bump `sw.js` VERSION**; run `check-inline-js.mjs` + `check-i18n.js`; verify headless light+dark
/ EN+HE / desktop+stacked, including one RTL drag).

---

## Fullscreen idle-hide — shared block (every fullscreen-capable tool)
The exit-fullscreen control is only shown while the presenter is moving the mouse: after 3 s without
pointer, key, touch or wheel activity in fullscreen the block sets `body.fs-idle`; the next activity
clears it, and leaving fullscreen clears it. Nothing is saved.
- **Carriers (byte-identical JS, `/* ═══ shared: fullscreen idle-hide ═══ */`):** `Hebrew_Font_Maker.html`,
  `classroom_dashboard.html`, `flash_cards.html`, `hebrew_blend_generator.html`, `hebrew_dictionary.html`,
  `torah_trainer.html`, `trope_tutor.html`, `letter_learner.html`, `tefillah_trainer.html` (9). Pasted directly above each page's `toggleFullscreen()`;
  sha-verify after touching it.
- **Host contract (per-page CSS, deliberately not identical):** one rule
  `body.fs-idle <exit control>:not(:focus-visible) { opacity: 0; pointer-events: none; }` plus `opacity`
  in that control's `transition`, and a component-local `@media (prefers-reduced-motion: reduce)`
  neutralizer for it. The `:focus-visible` exception is what keeps a keyboard user from being timed out;
  `pointer-events: none` is what makes the first tap on a touch device reveal rather than activate.
  What fades: the floating `#fsExitBtn` (Font Maker also `#fsPanelsBtn`; dashboard/generator/torah), the
  dictionary's floating `#fsBtn`, and on flash cards / Trope Tutor (whose header stays visible in
  fullscreen) the header `#fsBtn`. The dashboard strip and torah `#ttFsBar` keep their own 4 s show/hide. Such a bar
  (the dashboard's `#fsStrip`, the Torah and the Tefillah Trainer's `#ttFsBar`) is hidden by opacity, which never takes
  its buttons out of the tab order, so it **shows on `focusin` and its hide function returns while a button inside it is
  `:focus-visible`** (a pointer's press is not, so the bar still fades after one); `focusout` re-arms the timer
  (`scripts/loop/probes/S675-fullscreen-bar-wakes-for-the-keyboard.mjs`).
  **While the settings drawer is open in fullscreen, `#fsExitBtn` goes under the drawer's backdrop**
  (`body.fullscreen:has(#settingsModal.open) #fsExitBtn`, on the dashboard and the two trainers): the button is pinned to
  the physical top right at z-index 200 and the drawer opens on the inline end, so left to right it lay over the drawer's
  Close button (`scripts/loop/probes/S675-fullscreen-exit-under-the-open-drawer.mjs`).
- **Verify** with a stubbed Fullscreen API (headless Chromium cannot enter real fullscreen): define
  `document.fullscreenElement` as a getter, dispatch `fullscreenchange`, then measure the control at
  t=0, after 3.3 s idle, after a `page.mouse.move`, while focused past the idle time, and after exit.

## Icons — shared block (the header on every page, and the control buttons inside the tools)

The header controls (Home / Back, the dark-mode toggle, Settings, Tour, Full Screen, the dashboard's
Blank-the-screen, and the account chip) carry inline SVG glyphs from one shared set instead of emoji, and so
do the in-page **control buttons**: play, pause, stop, reset / restore-default, retry / replay, loop, sound
and the music note on the chant buttons, and the **action buttons**: copy, copy-link, print, save, download,
upload, send and page, and the **dashboard's board controls**: the fullscreen quick strip (Settings, Timer, Pick,
Text, Video, Blank, Intermission), the student picker's Pick One / Make Groups pair (in the sidebar and in the strip's pick
popup) and the board's edit pencil, and the **Torah Trainer's picker controls**: the trope-colour chip (a
palette), the settings drawer's heading gear — the gear the dashboard's drawer heading and the Trope Tutor's
Settings tab carry too — and that drawer's seven tab glyphs (star, book, palette, music, calendar, link, gear: icon
above label through the page's own `.tt-tab` rule, `.hi-btn` still supplying the alignment; the star is the
Favorites tab, first in the strip, and its `hi-plus` Save-as-favorite button reuses the plus). The toolbar
above that page's reading keeps one glyph button, **Settings** (the gear beside its label, primary-styled at
the end of the Parsha row — the drawer's one entry, moved out of the header where a gear among six icon
buttons was overlooked); its Holiday Torah Readings (calendar) and Share (link) buttons moved into the
drawer, so the calendar glyph is the Calendar tab's and the link glyph the Share tab's (and its Copy link's).
Carriers: `index`, `hebrew_blend_generator`, `hebrew_dictionary`, `classroom_dashboard`, `flash_cards`,
`torah_trainer`, `trope_tutor`, `Hebrew_Font_Maker`, `resources`, `contact`, `privacy`, `terms`,
`account`, `404`, `letter_learner`, `parsha_emojis`, `name_tags`, `trope_atlas`, `reading_assignments`, `letter_discrimination`, `holiday_guide`, `tefillah_trainer`, `sefaria_enhancement_suite`, `tzviscript_family`, `akoderf_family`, `tzviscript_cursive_family`, and the generated `parsha/` and `holidays/` pages and `jewish-coloring-pages` (their copies are taken
from `parsha_emojis` by `scripts/build-parsha-pages.mjs` and `scripts/build-coloring-hub.mjs`, and from `holiday_guide` by `scripts/build-holiday-pages.mjs`, so they cannot drift); the chip's glyph lives in `js/ivrit-account.js` (`ICON_USER`).

### The two byte-identical parts
- **The `/* ═══ header-icons CSS ═══ */` block**, pasted before the main stylesheet's `</style>` on every
  carrier: `.hi` sizes the glyphs (16px, `currentColor`, so each button's own colour applies), `.hi-sun` is
  hidden until `body.dark` swaps it for `.hi-moon`, and `[dir="rtl"] .hi-arrow` mirrors the arrow on the
  Hebrew interface. Sha-verify it across carriers after any edit, like the other blocks.
- **The SVG set**, one snippet per glyph, identical on every carrier: `hi-arrow` (also carries `dir-arrow`
  for the pages' older mirroring rule), `hi-moon` + `hi-sun` (always both, the CSS picks one), `hi-gear`,
  `hi-help`, `hi-fs-enter` / `hi-fs-exit`, `hi-blank`, `hi-user`, the set that replaced the last emoji
  controls — `hi-close` (dismiss, clear, remove a row; it also unified the three characters `✕`, `×` and a
  literal `×` that were all doing this one job), `hi-trash` (destroy — deliberately NOT the same picture as
  close, because a teacher's only backup may be behind it), `hi-plus` (also the Torah Trainer's *Save current
  selection as favorite* button), `hi-bookmark` (save for later: it
  replaced `★`, `⭑` and the browser-bookmark `🔖`), `hi-star` (the Torah Trainer's Favorites tab — a saved
  reading, distinct from `hi-bookmark`'s save-for-later; its only carrier so far, markup only: the CSS block
  needed nothing), `hi-layout` and `hi-weather` (the dashboard's drawer tabs Display and Weather — a board with
  a header bar and a side column, and a sun behind a cloud; the dashboard is their only carrier so far, markup
  only as well; the strip's other five tabs reuse `hi-calendar`, `hi-group`, `hi-pencil`, `hi-bookmark` and
  `hi-gear`), `hi-target` (the Trope Tutor's Drill tab — two rings round a filled centre; its only carrier, markup only), `hi-type` (the Resources page's Fonts view toggle, beside Links' `hi-book` — a serifed T, symmetric so it needs no RTL flip; it replaced the colour 🔤 in that label; its only carrier, markup only),
  `hi-cloud`, `hi-keyboard`, `hi-search`, `hi-warning`,
  `hi-undo` / `hi-redo`, `hi-up` / `hi-down`, `hi-book` (now also on `torah_trainer.html`, its drawer's Text
  tab, copied verbatim from the Trope Tutor), `hi-folder` / `hi-folder-plus` and `hi-move` —
  plus the control family `hi-play`,
  `hi-pause`, `hi-stop`, `hi-reset`, `hi-retry`, `hi-loop`, `hi-sound` and `hi-music`, and the action family
  `hi-copy`, `hi-link`, `hi-print`, `hi-save`, `hi-download`, `hi-upload`, `hi-send` and `hi-page`, and the dashboard
  family `hi-timer`, `hi-dice`, `hi-group`, `hi-pencil`, `hi-video` and `hi-intermission` (the Blank/Video
  screen with two pause bars — symmetric, so it needs no RTL flip), plus `hi-calendar` (the Torah
  Trainer's Calendar tab, the dashboard's calendar import) and `hi-palette` (turning colour coding on) — the strip's Settings and Blank reuse `hi-gear` and
  `hi-blank`, the Torah Trainer's former toolbar Student handout button reused `hi-page` (the handout now
  lives in its drawer's Share tab, whose Print handout carries `hi-print`, so that page holds no `hi-page`
  any more), and the generator's **Generate Worksheet** reuses it — `hi-page` was already a lined sheet,
  which is exactly what that button produces, so it took the existing glyph instead of gaining a near-twin. One action keeps one picture wherever it appears. A glyph lives only on the pages that use it; what must match byte-for-byte is each snippet
  wherever it *does* appear. **`hi-move` (the folder tree's Move-to row button) was chosen against two
  alternatives — an arrow entering a folder, and an arrow meeting a bar — and the diagonal won partly
  because it needs no mirroring**: a sideways "move it over there" arrow reads backwards in the mirrored
  Hebrew row, so either alternative would have needed a `[dir="rtl"]` flip. Don't "fix" it to a horizontal
  arrow in a later sweep. Every snippet is
  `aria-hidden="true" focusable="false"`; the control's own `title` / `aria-label` names it. `.hi-sm` is the
  13px size the tiny settings buttons take and `.hi-btn` lines an icon up with its label inside a button.

### Host contract
- **A header string never carries the glyph.** `shared.darkmode.label_dark` / `_light`, the `*.header.home`,
  `*.header.back_link` and `*.tour_button` rows are plain words in both languages; the icon is markup.
  A button that shows a label keeps its `data-i18n` on an inner `<span class="hi-lbl">` (or the page's own
  `.hbtn-label`), never on the button, because `applyStaticI18n` would replace the SVG with the string.
- **A button may drop its label and keep only the glyph**, but then the translated name moves to
  `title` + `aria-label` (both `data-i18n-title` and `data-i18n-aria-label` on the same key, so the two stay
  in step in either language) and the button gets a rule holding it to the suite's 30px touch floor
  (WCAG 2.5.8) — the dashboard timer's Start / Pause / Reset are the example, icon-only so the four
  transport controls sit on one line. Only do it where the glyph is unambiguous on its own; a word the
  icon cannot carry (the timer's own *+1 min*, *Custom*, *Set*) keeps its label.
- **A heading takes its glyph the same way a button does** — all three settings drawers (Torah Trainer,
  dashboard, Trope Tutor) keep the `data-i18n` on a span beside the gear and get the gap from each page's own
  rule on `.settings-header h2`, never from `.hi-btn`, whose name (and `justify-content:center`) belongs to
  buttons. One drawer keeping an emoji while the others draw the icon is the inconsistency to avoid: a teacher
  moving between tools sees the headings side by side.
- **The dark toggle holds both `hi-moon` and `hi-sun`.** Its scripts write only `aria-pressed` and, on the
  labelled variant, the label text — `(_db.querySelector('.hi-lbl') || _db).textContent = …` — never the
  button's `textContent`. A second or third dark button (the dashboard drawer, the Torah
  Trainer's fullscreen bar) carries the same pair and the same rule. **Every dark button also carries a fixed
  `aria-label` with `data-i18n-aria-label="shared.darkmode.toggle_title"`**: the visible label flips between
  *Dark* and *Light*, and without the fixed name a screen reader hears "Light, pressed" while dark mode is on.
  The label says what a click does; `aria-pressed` carries the state.
- **Full screen** keeps each page's own swap code; the constants it swaps (`FS_ENTER` / `FS_EXIT` or
  `FS_ENTER_ICON` / `FS_EXIT_ICON`) hold the shared `hi-fs-enter` / `hi-fs-exit` snippets, and the button's
  initial markup holds `hi-fs-enter`.
- **A page sizes a glyph for its own control with a rule on the wrapper, never by editing the block** — the
  dashboard's fullscreen strip shows its seven at 22px through `.fs-strip-btn .fss-ico .hi` (a strip read from
  across the room; the emoji it replaced drew at ~19px) while the shared `.hi` stays 16px everywhere else.
- **Icon + label spacing** comes from the button's own `gap` (every labelled header button is
  `display:inline-flex; align-items:center; gap:5–6px`) or from `.hi-btn`; nothing in the block adds margins.
- **A button a script builds** takes its icon from a `const ICON_*` beside that page's other icon constants
  and is written with `innerHTML = ICON_X + esc(label)`, never `textContent` — a `textContent` write would
  drop the SVG. The list builders' `mk()` helpers read a leading `<` as icon markup (static markup from the
  page, never user data) and then always take the title as the button's accessible name.
- **Import takes the upload icon and export the download icon**, whichever way round the old glyph ran — the
  generator's backup pair used to point the other way, which read as the opposite action.
- **An `<option>` cannot hold an SVG**, so a control whose label lives in a `<select>` keeps its text glyph (the
  Font Maker's *Upload your own reference font…* option, the 🎵 the Torah Trainer's Reading picker puts on a
  chantable aliyah, and the language switcher, which draws its flag beside the closed select instead).
- **Not every glyph is a control.** The dashboard's day-badge emoji sets (⏪️▶️⏩️, 🔼⏹️🔽) are the pictures a
  teacher projects on the board, the flash cards' ↺ flips a card rather than resetting anything, the resources
  directory's category chips (🖨️ Printables, 🇮🇱 Hebrew…) are one emoji set the whole listing shares, the
  generator's printed Caller Sheet is worksheet output, the Torah Trainer's 💡 tip toast, its ✦ aliyah
  divider and the ✡︎ star on its empty card are ornaments rather than controls, and prose that
  mentions a control ("Tap ▶ to hear the melody") stays prose — leave all of them alone.
- **The Font Maker's two button helpers take an optional icon**: `fmActBtn(id, key, icon)` and a modal button
  descriptor's `icon` field, which makes `askModal` write `innerHTML` instead of `textContent`.
- **`askModal` takes an optional fourth argument, `titleIcon`** — inline SVG from the shared set, written as
  `innerHTML = titleIcon + esc(title)` with `.hi-btn` toggled on the heading; without it the heading goes back
  to `textContent`, so all 60-odd three-argument calls are unaffected. `#askTitle.hi-btn` overrides `.hi-btn`'s
  `justify-content:center` to `flex-start`, because a heading leads with its icon where a button centres it.
  Its *buttons* take an `icon` field the same way, which is how **Keep this export in my account** draws the
  cloud and both Send-a-font dialogs draw the paper plane.
- **`#askTitle` carries no `data-i18n`** — `askModal` owns its text (and its icon) on every open, so the
  attribute would let `applyStaticI18n` reset an open dialog's heading to *Notice* on a language switch. Same
  rule as the shared keyboard toggle: a label JS owns never also carries `data-i18n`.
- **`mkMini` now reads a leading `<` as icon markup**, like the list builders' `mk()`, and sets the button's
  `aria-label` from its title — an icon-only button has no text left to name it. The folder tree's four row
  buttons and its move menu take their glyphs from the `FT_ICON_*` consts at the top of the JS block,
  `FT_`-prefixed and self-contained like the keyboard's `HK_` set, so the block still drops into a page that
  has its own icon constants. **The move menu keeps the folder name in `textContent`** and adds the icon with
  `insertAdjacentHTML('afterbegin', …)`, so a name a teacher typed never reaches `innerHTML` and the block
  needs no `esc()`.
- **The keyboard toggle's icon is written by the shared block**, not by the host page: that label is
  state-dependent (Show / Hide) and carries no `data-i18n`, so `setOpen` writes the text and then prepends
  `HK_ICON`; each host button's inline markup holds the same snippet as its pre-`I18n.ready` fallback. That
  line carries an `i18n-ignore` — Check A reads `hkT(open ? 'a.b' : 'a.c')` as a hardcoded English ternary,
  but both arms are I18n keys.
- **Still text by decision, not by oversight:** the `▾` dropdown caret (a text caret in a text control, it
  mirrors correctly in RTL, and the panel twisty is pure CSS `content`), the folder tree's `⌂ Root` row and
  its `⠿` drag handle (the Move button's `▾` and the `⌂` before Root are the folder-tree block's CSS `content` with
  an empty alt — `content: ' ▾' / ''` — so their strings are the words alone and a screen reader reads only those), and every `✓`/`✗` that is a *status mark* rather than a button — a saved or exported
  confirmation, the flash-card and worksheet practice answers, the Trope Tutor's score line. Converting a
  status mark is a different job from converting a control; don't sweep them together.

### Adding the header to a new page
Paste the CSS block, copy the snippets from any carrier (never redraw them), put labels in `.hi-lbl` spans,
add the page to the carrier list in every block's header comment, sha-verify, and check the header headless
with the Playwright recipe in light + dark and EN + HE (the arrow must mirror, the toggle must swap moon for sun).
For the gold cracks, paste the `.kin-gap` span right after the title block (from any carrier, or
`node scripts/build-kintsugi.mjs --print`), give the title block `.kin-title` if it grows to fill the row (`flex:1`), add the page's `header{--kin-pt:…;--kin-pb:…;--kin-gap:…;}` line below the
block (its header's block padding and column gap), and run `node scripts/smoke-kintsugi.mjs --only <page>`
(`home.md` → *The header gap on every other page*).

### Header lockup (every page with the header)
The IvritSuite lockup — the cube and the wordmark — leads every header in place of the old ✡︎ star. Its CSS rides
inside the header-icons CSS block (so the generated `parsha/` and `holidays/` pages get it with the block); the files
are `brand/ivritsuite-lockup-english-dark.svg`, drawn for a dark ground, and `brand/ivritsuite-lockup-english.svg`,
the standard lockup with a navy wordmark, both precached in `sw.js`.
- **The header is navy in both themes, so the screen always shows the dark-ground lockup.** Every page prints
  `economy`, so paper drops the navy bar: the markup carries both images (`.bl-screen`, `.bl-print`) and the block's
  print rule swaps them, the print copy with an empty `alt`. The title and tagline beside it are the page's own: its
  print block gives the header a white plate under navy ink and a muted tagline (`header, body.dark header {
  background:#fff !important; color:#1a2744; } header p { color:#6b6050; }`, or its own equivalent, naming a title
  that sets its own white, as the Trope Atlas's `header h1` does) and hides `header .hright` — a page that leaves the
  white title prints its own name pale grey on white.
- **In a light contrast theme the screen lockup keeps a navy plate of its own.** Forced colours replace the navy bar
  with the system's ground, and on a light one the cream wordmark would vanish, so the block's
  `(forced-colors:active) and (prefers-color-scheme:light)` rule gives `.bl-screen` a navy background and a 6px navy
  shadow (`forced-color-adjust:none`; a shadow, so the picture's box and every wrap gate stay as they are). The images
  are never swapped there: the print copy's `alt` is empty, and the home page's heading is named by the screen copy.
  A dark contrast theme needs nothing.
- **The home page's heading is the lockup** (`<h1 class="brand-lockup">`, `alt="IvritSuite"`; the brand name is the
  same in both languages, so the alt has no key) and the 404's is the same heading with a link home inside it. **On
  every other page the lockup is a link home** before the page's own title, `.bl-div` drawing the divider between them,
  named by `shared.header.logo_home` (`data-i18n-aria-label`); the page's Home or Back button stays. A page title no
  longer repeats the brand ("Contact & Support", not "IvritSuite — Contact & Support").
- **There is one lockup:** the cube with the IvritSuite wordmark, in those two files. No version carries a Hebrew line
  under the wordmark, in any file (an SVG, a raster, a splash screen, a social card); one that turns up is deleted with
  every reference to it. The cube alone is the tab icon (`ops.md` → *Tab icon*).
- **Size is a custom property:** `--lockup-h` (38px) and `--lockup-h-sm` (32px under 600px); the home page and the 404
  set 50 / 42 on their heading, the home page 56px from 1280px up, and the home page's footer carries the lockup at
  48 / 38 (`home.md`). The `<img>`'s `width`/`height` attributes keep the aspect ratio before the file loads.
- The lockup never shrinks (`flex-shrink:0`), so it moves every page's wrap gate: a change to its size or to the
  divider is a header-control change (below).
- **The title row.** Beside the lockup and the button row, a tool page's title column can be squeezed long before
  anything spills: one word per line, a tagline of a dozen lines, or (where the title block may shrink to nothing) a
  longest word painting over the buttons. Each such page carries a title-row rule just above the shared block: up to
  its measured width the header wraps and the title takes the rest of the lockup's row (`header > .brand-lockup + *`,
  `flex-basis: calc(100% - var(--bl-row))`; the block sets `--bl-row` to what the lockup, its divider and the gap
  take, smaller under 600px with the smaller lockup), so the buttons get a row of their own — the generator's tablet
  rule (gate 3), generalized. The width is measured, not chosen: the widest width at which the one-row header is
  taller than the stacked one, in the real UI fonts, dark theme (its "Light" label is the widest), EN and HE, with a
  second `(pointer:coarse)` query 10px higher for the touch language select; the Trope Atlas, whose title only ever
  overflows sideways, uses the width at which its title stops overflowing its own box. The generator keeps its own
  tablet rules (their numbers moved by the lockup's 117px), the home page and the 404 need none (the lockup is the
  title there). The flash cards' grid header squeezes its title's `1fr` column the same way, so its one stacking
  rule takes the measured title-row width as its gate (it moves the title onto its own row and shrinks the
  controls together). Re-measure a page's title row whenever its title, its tagline or a header control changes width.

### Footer social links (every page with a footer)
IvritSuite's Instagram, Facebook and Threads accounts are in every footer (the *Follow* column of the navy footer —
`home.md` → *Footer* — and inline in the Font Maker's compact row): a `.footer-social` group
(`role="group"`, named by `shared.footer.social_label`) of three links that open in a new tab, each the platform's mark
(drawn for this suite in the header icons' outline style, `.hi`, no third-party icon set) beside its name. The names are
brand names, pinned English like the credits (`dir="ltr" lang="en"`, never a key). The row's CSS rides inside the
header-icons CSS block; the ink is each page's own footer link colour, and a page that styles its footer links inline
(the flash cards, the generator) restates that look for the row in one page rule. The Font Maker's footer is one compact
row by design, so there the group sits inline among its credits (`.footer-social.is-inline`). The generated `parsha/`
and `holidays/` pages take the row from their generators' templates. The home page's navy footer shows the same
row, markup unchanged, as round icon buttons through its own CSS, the names kept for a screen reader (`home.md` →
*Footer*). An account address changes in every footer and
both templates at once.

### The header's wrap gate (every page)
Each page lets its header wrap onto a second row only below a `max-width` that is that page's **measured
overflow ceiling** (its comment names the number): the widest width at which the one-row header still
spills past the screen, found at 1 px steps across 400–900 in EN and HE, light and dark — the dark theme's
"Light" label is the widest, and English usually sets the gate (a page whose button row holds a two-word Hebrew
label such as "דף הבית" can be set by Hebrew). The button row (`.hright`) does not shrink, so a control's label stays
on one line and the title block wraps instead; a shrinking row breaks a two-word label onto two lines long before
anything spills, which no overflow measurement sees. Anything that widens a header control (an icon, a
label, padding, a new control) moves every ceiling it touches, so re-measure all carriers and move the gates
in the same change; below the gate the page wraps, above it nothing moves. Never ungate the rules or give the
title block a zero flex-basis instead — both move layouts that already fit. Under a finger the language select
reads at 16px (`js/i18n.js`, so iOS does not zoom into it) and is 10px wider, so measure each ceiling twice —
with a mouse and with a touch context (`hasTouch` + `isMobile`, which flips `pointer:coarse`) — and where the
finger's ceiling is higher the gate carries it as a second query, `(pointer:coarse) and (max-width:…)`, so no
mouse layout moves. Measure in the real UI fonts: the fallback faces are wider and invent bands that are not there.
**Measure signed in too.** The account chip is a header control whose label changes: "Sign in" signed out, the
avatar and a first name of up to 16 characters signed in (`shortName()` in `js/ivrit-account.js`), up to 62px
wider. Measure each ceiling with a stored session and a 16-letter first name as well (the chip shows the cached
name while the SDK loads: hold the SDK request and seed `ivritSuite_accountCache`), and let the gate cover that
overflow ceiling. A title-row width stays the signed-out measure: above it a long name may give the title a second
line, which spills nothing.

## Holiday icons — shared block (the dashboard's countdown and the Torah Trainer's holiday readings)

One flat 48×48 SVG per holiday family, drawn in the suite's navy and gold and chosen by the maintainer from three
drafts each: Rosh Hashana (apple & honey), Yom Kippur (scales), Sukkot (sukkah), Shmini Atzeret (rain cloud),
Simchat Torah (open Torah), Chanukah (chanukiah), Tu BiShvat (fruit tree), Yom HaAtzmaut (the flag) and Lag BaOmer (bonfire) — the Holiday
Guide's drawings, moved here when the countdown began to name those days —, Purim (mask), Pesach (matzah), Shavuot (two tablets),
Tish'a B'Av (Kotel) and `generic` (a calendar page, for any title the matcher does not know). Carriers:
`classroom_dashboard` (the holiday countdown line, and the parsha line on a festival Shabbat) and `torah_trainer`
(the Calendar tab's seventeen `HOLIDAY_READINGS` buttons, the loaded reading's `.tt-ref-hdr` and the date lookup's
festival line); `parsha_emojis` carries the CSS block only, for its parasha cards, and so do `holiday_guide` and the
generated `holidays/` pages (copied from it by `scripts/build-holiday-pages.mjs`), for the Holiday Guide's drawings.
The weekly parasha icons reuse the CSS block's `.hol-ico` and palette (*Parasha icons* below). **The Holiday Guide
reads twelve of these drawings out of this block** (`HolidayGuide.md` → `**Symbol:** holiday-icons:<family>`,
`holiday-guide.md` → *The catalog*): after swapping one, re-run `build-holiday-guide.mjs` and
`build-holiday-pages.mjs` as well.

### The two byte-identical blocks
- **`/* ═══ holiday-icons CSS ═══ */`**, pasted right after the header-icons CSS block: `.hol-ico` carries the
  `--hol-*` palette (line, gold, gold-lt, paper, navy, red, green, blue, flame, ground) and its size — `1.5em`
  square, a negative `vertical-align`, `margin-inline-end` so it leads in both UI directions, `flex: 0 0 auto`
  for a flex host — and `html.dark-early body .hol-ico, body.dark .hol-ico` redefines the palette (a cream outline
  and paper in place of navy), so a dark toggle needs no re-render; an `@media print` copy of the light palette under
  the same dark selectors keeps paper ink navy from a dark page (both carriers' print blocks turn the page light, and
  their token remaps cannot reach the palette on `.hol-ico` itself). `.hol-ico svg` sets the 2px round outline
  from `--hol-line`; every fill in the drawings is a `var(--hol-*)`, and `--hol-ground` is the surface colour,
  used for cut-outs (the mask's eye holes). Under `@media (forced-colors: active)` `--hol-line` is `CanvasText` on
  every selector of the palette (forced colours never repaint an SVG's own colours, so a stored theme opposite the
  system's left the outline at 1.3:1); the fills keep the drawing's colours.
- **`/* ═══ holiday-icons JS ═══ */`**: `HOLIDAY_ICONS` (`{ family: '<svg inner markup>' }`),
  `HOLIDAY_ICON_RULES` (regexes over a lowercased English title, first match wins) and
  `holidayIconFor(title)`, which returns `<span class="hol-ico" aria-hidden="true"><svg viewBox="0 0 48 48">…</svg></span>`.
  It matches Hebcal's titles (`Erev Sukkot`, `Sukkot III (CH''M)`, `Chanukah: 3 Candles`) and the Trainer's
  reading names (`Passover — Day 7`, `Shemini Atzeret`), so Erev, Chol HaMoed and numbered days share their
  family.

### Host contract
- The icon is markup, never a glyph in a string: a page prepends `holidayIconFor(name)` to the escaped text
  (`el.innerHTML = holidayIconFor(name) + esc(label)`), the way the header-icons rule builds a button. The
  strings themselves carry no emoji.
- A `<select>` cannot hold an SVG, so the Trainer's parsha-picker `<optgroup>` keeps plain option labels.
- A page-only variant wraps `holidayIconFor` in that page's code below the end marker, never inside the block: the
  dashboard's `dashHolidayIcon()` draws Chanukah with that night's candles (`docs/reference/dashboard.md` →
  Holiday countdown icon) and hands every other title to `holidayIconFor`.
- Swapping a drawing means replacing that family's entry in `HOLIDAY_ICONS` on **both** carriers, re-truing the
  carrier list in both markers if a page joins, then sha-verifying the two blocks across carriers.

## Parasha icons and notes — generated modules (the dashboard's parsha line, the Torah Trainer's header, lookup and emoji gallery, the parsha emojis page, the parsha coloring pages)

One flat 48×48 SVG per weekly parasha, all 54 chosen by the maintainer from three drafts each, drawn in the holiday
icons' style and palette. The source is the catalog `ParashaEmojis.md` (repo root): each parasha's reading, a
one-sentence summary, what its emoji shows and why it was chosen, and the drawing — the inner markup on one line in
the section's one ```` ```html ```` block. That block is the only hand-edited copy of a drawing. After the English
**Summary:** and **Why this emoji:** come their Hebrew twins, **תקציר:** and **למה האימוג׳י הזה:** — unpointed
modern Hebrew, the same facts, ה׳ for God and אלוקים in a quoted verse (never the Name in full), geresh/gershayim
for abbreviations, a Torah quote in its own words. The catalog is the only hand-edited copy of those four sentences.
`node scripts/build-parasha-icons.mjs` checks the catalog (54 sections in `data/parshiyot.json`'s order and
spelling, each showing its preview; only the holiday icons' elements and attributes, and every fill and stroke
`none` or a `var(--hol-*)`; the paragraphs in one order, **Reading:** equal to the JSON's `ref`, and each summary and
reason one plain-text sentence — no markup, entity, ASCII quote or bidi control, the Hebrew ones with no Latin
letter, no nikkud and no full divine name) and writes `js/parasha-icons.js`, `js/parasha-notes.js` and the previews
`docs/parasha-emojis/<key>.svg` (the key is the English name lowercased with everything but a–z dropped); it runs
both modules in a `vm` before writing, `--check` exits 1 when an output is stale, and `--catalog=<path>` checks a
copy without writing. Both modules are precached, so a rebuilt one needs the `sw.js` `VERSION` bump.

### Module and host contract
- `js/parasha-icons.js` is a classic script (`window.ParashaIcons`) loaded right after `js/hebrew-calendar.js` on
  `classroom_dashboard`, `torah_trainer` and `parsha_emojis`; it reads no settings, `I18n` or DOM. `ParashaIcons.html(i)` returns
  `<span class="hol-ico" aria-hidden="true"><svg viewBox="0 0 48 48" focusable="false">…</svg></span>` for parasha
  index `i` (HebCal's: 0 = Bereshit … 53 = V'Zot HaBerachah, `parshiyot.json`'s `n − 1`) and `''` for anything
  else; an array returns one icon per index, in its order.
- `js/parasha-notes.js` (`window.ParashaNotes`) is loaded by `torah_trainer`, deferred, for its emoji gallery, by
  `parsha_emojis`, as a classic script before its inline one, for its cards, and by `classroom_dashboard`, the same
  way, for the parsha popup its parsha line opens;
  `ParashaNotes.get(i)` returns a frozen `{ summary: { en, he }, why: { en, he } }` of plain-text sentences for the
  same index (`null` for anything else), and `count` is 54. The sentences are catalog content with their own English
  and Hebrew, picked by `I18n.lang` — never CSV keys; a page still escapes them.
- It draws with the holiday-icons CSS block (`.hol-ico`, the `--hol-*` palette and its dark swap), so a page that
  shows parasha icons carries that block, and a dark toggle needs no re-render.
- As with a holiday icon, the markup is prepended to the escaped name (the name always follows; the icon is
  `aria-hidden`), never a glyph in a string, and a `<select>` keeps plain labels. A doubled week shows both halves'
  icons in DOM order, so the first half leads in either direction; the line holding them needs its own `dir` (an
  inline span without one takes the surrounding direction, and the icons would trail Hebrew text).
- Where they show: the dashboard's parsha line (`docs/reference/dashboard.md` → This week's parsha), the Trainer's
  reading header, date lookup and emoji gallery (`docs/reference/torah-and-trope.md` → Torah portion lookup), and the
  parsha emojis page (*The parsha emojis page* below). A festival week leads with its `holidayIconFor` family
  instead, and a custom or holiday range in the Trainer shows no parasha icon.
- Each host page has its own on/off switch, *Show parsha emojis* (`showParshaIcons` in that page's settings blob,
  default on): the dashboard's Date & Time section and the Trainer's Display section. Off, the page shows no
  parasha icon and no festival icon standing in for one; the holiday icons that predate the parasha icons (the
  dashboard's countdown line, the Trainer's holiday buttons and holiday-reading header) stay. The parsha emojis page
  has no switch: the icons are what it shows.

### The parsha emojis page (`parsha_emojis.html`)
The Trainer's emoji gallery as a page of its own, with a coloring-sheet printer; it stores only that printer's
options (one synced `settings` row, tool `EmojiTorah` — the page was `emoji_torah.html` before its launch, and its
tool id, `hebrewEmojiTorah_*` keys, `emojitorah.*` i18n keys and `et-` code keep that name). It is linked from the
hub's *Parsha Emojis* tile (in the *Explore* group), every *Related Hebrew Tools* footer and the Torah Trainer gallery's
heading row, indexed, in `sitemap.xml`,
the hub's `ItemList` (so in `llms.txt`'s Tools) and `sw.js` `CORE_ASSETS`. **`emoji_torah.html` is a forwarding
stub**: `noindex`, a canonical to the new page, a 0-second `meta refresh` and a `location.replace` that keeps the
query and hash (a sign-in return's `?code=` or `#ivsignin=` still lands); no gtag (a hop would count twice), no
splash block, not precached, not in the sitemap. It draws the gallery's cards (`etCard`, the markup of `renderParashaGallery` with an `et-`
prefix) from `data/parshiyot.json?v=1` (the Trainer's `?v=`), `ParashaIcons` and `ParashaNotes`, and carries the
header-icons and holiday-icons CSS blocks.
- **The view bar** is a group of `aria-pressed` toggle buttons, one pressed at a time: *Today's parasha* (the
  default on every load; the page remembers no choice), the five books (`torah.custom.book_*` labels) and *View All*,
  with an end group of *Print coloring sheets* and *Print*. It is sticky above 600px and scrolls with the page below (its buttons wrap to
  three rows on a phone); while it is sticky, Print keeps to the end of the first row and the views wrap beside it
  (a row of its own would pin more of the window); a view change from below its resting place brings the new view's
  top up under it. In View All (and the every-card fallback) the book headings stick under the pinned bar, as the
  Trainer gallery's do (`.et-many` on `#etCards`; `--et-bar-h` is the bar's live height from a `ResizeObserver`, and
  the root's `scroll-padding` keeps keyboard focus below the bar and a stuck heading); a single book's view leaves
  them in flow, and paper always does.
- **This week** is `HebCal.parshaForDate(today)` on the Torah Trainer's own Diaspora/Israel choice
  (`hebrewTorahTrainer_settings.schedule`, read through `ivritSafeParse` and never written; Diaspora when absent).
  A Shabbat that reads a festival portion steps on a week at a time (up to four) to the next parasha, with a note and
  a *Next parasha* badge instead of *This week's parasha*; a doubled week shows both cards with a note. A split week
  (after the Diaspora's eighth day of Pesach or second of Shavuot falls on Shabbat, Israel reads a parasha ahead) adds
  one line naming the other schedule's reading on that same Shabbat — "In Israel: {name}", "Outside Israel: {name}" or
  "Outside Israel: a holiday reading" (`HebCal.parshaForDate(date, { israel: !israel })`; a pair joined by
  `emojitorah.today.other_pair`); a week both schedules share has none. *Today's
  parasha* shows the week's card(s) larger under "Shabbat, {date}" (`Intl.DateTimeFormat` in `I18n.lang`); the
  other views mark them in place with the gallery's gold border and the badge. Without `HebCal`, *Today's parasha*
  says so and shows every card.
- **Each card's foot** is "View in Torah Trainer ↗", `torah_trainer.html?parsha=<en>` in a new tab
  (`target="_blank" rel="noopener"`; the deep link sets that device's saved reading, as the dashboard's parsha link
  does), its `aria-label` naming the parasha and the new tab. The text column stretches to the card's height so the
  links sit on the cards' bottom edges.
- **Print** keeps the chosen view's cards on white paper, two across, none split between sheets; the header, view
  bar, footer and card links are hidden.
- **Print coloring sheets** (disabled until `parshiyot.json` loads) opens a popup modelled on the Letter Learner's
  bulk print: parasha chips under the five book headings, each heading a checkbox that ticks or clears its book's
  parashot and shows partly ticked (`indeterminate`) while only some are (opened with the current view's parshiyot ticked, through
  `etVisibleIdx()`, which `etRender` shares; the selection is never stored), copies 1–40 with collated sets or
  grouped by parasha — or *Names from a class list*, one copy per student with the name on its Name line
  (`docs/reference/class-roster.md` §6.6), *Colored in* (off), portrait / landscape, Letter / A4, pages per sheet (1 / 2 / 4, each radio
  drawn as its paper), the printed text's language (English /
  Hebrew / Both; until chosen it follows the site), six Include switches (Hebrew title, English title, verse numbers,
  synopsis, picture explanation, name line) and seven 50–150% size sliders (a slider is disabled while its part is
  off; the Name line's works while a class list's names print, which puts the line on the sheets whatever its switch says), the account status line at the foot of the options, and a preview grid with one thumbnail per parasha and a
  `× N` badge — or, two or four to a sheet, the run's sheets of paper themselves (`etCsRenderPapers`: copies and order
  as they print, margins and cut lines included, at most 60 drawn, the rest named in the note), redrawn after each fit
  pass so the copies carry the fitted text; the pages are then kept off screen in `_etCsSheets`. Focus is trapped while it is open; Escape and the close button return focus to the opener.
- **The sheet** (`etCsBuildSheet`) is a size container at its place's proportions on paper (`etCsLayout`: the printed
  box, the paper less the 0.35in margins; two to a sheet turn the paper and sit side by side or one above the other, four
  make a 2 × 2 grid, 0.3in apart), everything inside in `cqmin` — its layout sits in the inner `.et-cs-page`, since a container's own
  padding would resolve `cqmin` against the viewport; in the preview a page or paper carries `content-visibility:auto` (its
  size is explicit, so the grid never moves; the fit's off-screen clones and the print run are never skipped), so a size
  drag lays out only the sheets in view. Portrait runs name line, titles, verse line, picture,
  synopsis, explanation, the `IvritSuite.com` credit; landscape puts the picture left of the text column. The printed
  labels and the books' Hebrew names are in-page `i18n-ignore` constants (printed content follows the sheet's
  language); Hebrew text is `lang="he" dir="rtl"`, and the verse range sits in a `<bdi dir="ltr">`. The picture
  shrinks first; `etCsFitAll` then measures offscreen clones at the exact print size (borderless, as they print, with
  their text `ET_CS_FIT_SPARE` = 2% larger, because paper can wrap a line the screen kept) and steps the text factor `--k`
  down by 0.05 to 0.7, and the popup's `aria-live` note names a sheet that was shrunk or still overflows. Printing
  sets `@page` in `<style id="etPageSize">` (the paper turned as the layout says) while the popup is open, fills
  `#etCsPrintArea` (a child of `<body>`) with the clones in the chosen order, grouped into `.et-cs-paper` grids of one,
  two or four with a dashed cut line in each gutter, and the print CSS under `body.et-cs-open` hides everything else;
  `beforeprint` fills it for Ctrl+P.
- **The line art** (`etCsDrawing` → `etCsConvert`; the conversion and its measuring live in `js/coloring-art.js`, the
  engine this page shares with `holiday_guide.html` — `holiday-guide.md` → *The line art*) is derived from the drawings at run time, never stored: every
  token is a `var(--hol-*)`, so the conversion reads paint by walking up to the root, measures the geometry once on a
  hidden attached copy (box area, the largest separately drawn piece, the topmost earlier fill under each shape; every
  piece is added before the first read, and `etCsSync` appends the sheets only after building them all, so no read lays
  out more than its own copy), and repaints. Lines print at 0.45 of the site's weight; an ink line followed by a coloured copy of the same shape keeps
  its full width and the copy becomes its inside (a band for a line, a silhouette for a fill) — the drawing's order is
  never changed, because a later fill covers what came between. A fill with no line of its own gets a thin outline,
  except shine (a light patch on a warm fill, or in pieces too small to colour) and a small navy detail (solid
  black); thin light lines on paint print grey. *Colored in* writes the light palette's literal colours. A conversion
  that leaves a token behind logs `[coloring]` and fails `node scripts/parasha-coloring-review.mjs`, which renders
  all 54 as site / line art / coloured in into `docs/parasha-coloring-review/` — re-run it and look at every row
  whenever `ParashaEmojis.md` changes a drawing.
- While `parshiyot.json` loads, the `role="status"` line says so (`emojitorah.loading`); a failed fetch puts its note
  there with the suite's in-place *Try again* under it (`#etRetry`, `shared.corpus.retry_button`: kept across
  re-renders, it re-runs `etLoad()` and, after a keyboard press, hands the focus to the new button or the chosen
  view). Without `ParashaNotes` the cards show the icon, names and range only. `applyI18n` re-renders the cards,
  read-only.
- **Under the cards, *Parsha coloring pages for every Torah portion*** (`#etSheets`, screen only) names all 54 by
  book, English and Hebrew (the Hebrew leads in the Hebrew UI), each linking to that parasha's coloring page
  (`parsha/<slug>.html`, below); the cards cover this week's alone until a book is chosen, so this static list is what
  a search engine reads of the rest. Each card's foot also carries *Coloring page* (`etPageOf(p)`, same tab) before the
  Trainer link. **`?parsha=<name>`** (`etDeepLink`, once per visit after the data and `I18n` are ready; the Trainer's
  letters-only, any-case matching, so `lech-lecha`, `Lech-Lecha` and `lechlecha` are one parasha) opens that
  parasha's book and the coloring popup with it alone chosen (`etCsOpen([i])`); an unknown name is ignored and the
  address is never rewritten. It is where a coloring page's Print button lands.

### The parsha coloring pages (`parsha/<slug>.html`, generated)
One static, indexable page per parasha for searches like "Parshat Noach coloring page", **generated** by
`node scripts/build-parsha-pages.mjs` from `ParashaEmojis.md` (read by `scripts/parasha-catalog.mjs`, the parser
`build-parasha-icons.mjs` shares) — run it after `build-parasha-icons.mjs` whenever the catalog changes, never edit
an output; `--check` exits 1 when a page, the sitemap block or a picture is stale. The slug is the English name
lowercased, apostrophes dropped and spaces turned into hyphens (`chayei-sara`, `vzot-haberachah`), the same as
`etPageOf` and the `?parsha=` links.
- **A folder of pages outside the root** (the Holiday Guide's `holidays/` is the other: `holiday-guide.md` → *The generated pages*). Every path in them is absolute (`/js/…`, `/parsha_emojis.html`,
  `/manifest.webmanifest`) and they fetch no data, so the root rule's reason (relative `data/` fetches) does not
  apply; the folder keeps 54 generated files out of every root-page census. They are not precached (network-first on
  a visit, like any page) and carry no account wiring, no splash block and no tour. `parsha/index.html` forwards a
  bare `/parsha/` to the list (`noindex`, the `emoji_torah.html` stub's pattern).
- **What each holds:** the title, description, OG/Twitter and JSON-LD (`BreadcrumbList`, and a `LearningResource`
  whose `ImageObject` carries the CC BY-NC-SA `license`, `acquireLicensePage`, `creditText` and creator, for Google
  Images' licensable badge); the breadcrumb; an `h1` in English and Hebrew; the reading (its book a `torah.custom.book_*`
  span in the UI's language, as the parsha emojis page's cards write it, then the verses in a left-to-right `bdi`); **Also spelled:** (the
  catalog's optional `**Also spelled:**` line — other English spellings, comma-separated, checked by the parser); the
  seven often-doubled parshiyot's partner (`PAIRS` in the script); the sheet's picture; **Print this coloring page**
  (`/parsha_emojis.html?parsha=<slug>`: every print option, no second copy of the sheet builder); the Torah Trainer
  link; the English summary, the drawing's title and description and why it was chosen, then the Hebrew summary and
  reason (both languages whatever the UI's, the Hebrew first in the Hebrew UI); the previous and next parasha (the
  cycle wraps) and the list. Ctrl+P on the page prints the picture alone, filling the page (a printed page is under the
  760px breakpoint, so the print block lifts the narrow screens' cap on the picture).
- **Copied from `parsha_emojis.html` at build time**, so they cannot drift: the gtag snippet with the cleaned
  `page_location`, the Google Fonts links, both no-flash IIFEs, the palette, the header icons and the header-icons CSS
  block (the generated pages are listed among its carriers). The page CSS is inline (pages are network-first; an
  external stylesheet would sit cache-first behind the service worker).
- **`js/parsha-page.js`** (the pages' one script, deferred after `i18n.js` and `hebrew-calendar.js`): the dark toggle,
  `applyI18n` (static chrome, the picture's alt, the partner line) and the next Shabbat that reads the parasha
  (`HebCal.nextOccurrence`, on the Trainer's Diaspora/Israel choice, read and never written; V'Zot HaBerachah says
  Simchat Torah). The chrome is `parshapage.*` in the CSV; the names and the catalog's sentences are content.
- **Sefaria's Linker** (`linker.v3.js`, loaded by `js/parsha-page.js` once the page has loaded) makes the verse
  citation in the English about text a link to those verses on Sefaria, in a new tab, and reports the page and its
  citations to Sefaria (it posts the page's readable text and canonical address; `privacy.legal.thirdparty` says so).
  The page's CSP allows `www.sefaria.org` in `script-src` and `connect-src` and nothing else of Sefaria's. It runs in
  `link` mode, never `popup-click` (the pop-up swallows Tab, so its Read More link is out of a keyboard's reach), with
  `whitelistSelector: '.pp-about'` and everything but the English about text in `excludeFromLinking` (in the Hebrew a
  book's name is often an ordinary word; the reading line's book is a `data-i18n` span `applyI18n` rewrites). Besides
  each page's citation it links a second verse in the same parentheses and the parasha's own name where the prose
  uses it (to the whole parasha). It styles its links `all: unset` inline, so the builder's `.pp-about a.sefaria-ref`
  rules restore the page's link look and focus ring with `!important`. Offline or blocked (every smoke route-aborts
  foreign origins), the citation stays plain text and nothing throws.
- **The pictures** (`parsha/img/<slug>-coloring-page.png`, 992 × 1312) are the popup's own default sheet (outline,
  Letter portrait, English text), rendered by the script with Playwright (Google Fonts allowed) and reduced to 64
  colours with PIL when it is installed. `parsha/img/inputs.json` keeps a hash of what each sheet shows; a picture
  re-renders when it changes (`--images=all` forces all; bump `RENDER_VERSION` when the sheet builder's look
  changes), and a re-rendered picture needs the `sw.js` `VERSION` bump (static media is cache-first per version).
- **Sitemap and `llms.txt`:** the script writes one `<url>` per page between the *parsha coloring pages* markers in
  `sitemap.xml` (keeping each `<lastmod>`, which `update-sitemap.mjs` owns); `update-llms-txt.mjs` lists the 54 as one
  line. `check-i18n` and `check-inline-js` scan `parsha/` too, and `node scripts/smoke-parsha-pages.mjs` loads every
  page.

### The coloring pages hub (`jewish-coloring-pages.html`, generated)
The one page that lists every coloring page on the site, for searches like "Jewish coloring pages" and "Hebrew
coloring pages": the alef bet (each letter a link to its sheet in the Letter Learner,
`/letter_learner.html?letter=<id>&tab=coloring`), the 54 parsha pages one book of the Torah at a time and the holiday
pages, each as its sheet's picture with its English and Hebrew names. **Generated** by `node scripts/build-coloring-hub.mjs`; never edit
the page. Run it after `build-parsha-pages.mjs` or `build-holiday-pages.mjs` writes anything (the page carries each
picture's `?v=`, and its footer nav is copied) and after the Letter Learner's list of sheets changes; `--check` exits
1 when the page is stale.
- **Nothing is written twice:** the letters are read from `#llSheets` in `letter_learner.html` (the script fails when
  that list's markup no longer matches its pattern), the parshiyot from `ParashaEmojis.md`, the holidays from
  `HolidayGuide.md` (the ones that have their symbols), each picture's `?v=` from its own builder's
  `img/inputs.json`. The script also fails while a page or picture it would link is missing, or while `sitemap.xml`
  does not list the page.
- **A root page with a hyphenated name** (the address is the search phrase; every other root page is a tool named
  with underscores). Every path on it is absolute, it fetches no data, has no account wiring and stores nothing. Its
  chrome is copied from `parsha_emojis.html` at build time, as the parsha pages copy it, and its CSP is theirs.
- **Its inline script** owns the dark toggle, `applyI18n` (the static chrome and every picture's alt, through the
  parsha and holiday pages' own `parshapage.img_alt` / `holidaypage.img_alt`) and **This week**: copies of the cards
  of the parasha read this Shabbat (both when two are read together; the next one when a festival's portion takes the
  Shabbat) and of the holiday under way or coming next (`HebCal.parshaForDate` / `nextHoliday`, on the Trainer's
  Diaspora/Israel choice, read and never written). Without the calendar module the row stays hidden.
- **The parsha section shows one book at a time** (all 54 at once was nine screens of scrolling on a phone): five
  tabs (`.ch-book-tab` in a `tablist`, named by `torah.custom.book_*`) over five panels (`.ch-book`), shipped with
  the first book open and the rest `hidden`. The script opens the book being read now (the book of the card *This
  week* shows), and a chosen book rides `history.state` (`chBook`), so Back from a parsha page returns to the book
  it was opened from. The card or letter tile tapped rides there too (`chLeft`, `chNow`, `chTop`: its link, whether it
  was a *This week* copy, its top on the screen; a modified click opens a new tab and records nothing): the browser
  restores the scroll before a Hebrew UI's language lands, in the longer English layout, so once the language is in
  the return puts that card back where it was, unless the reader has scrolled, and forgets it (a reload keeps the
  browser's own scroll). Where the browser has `beforematch`, a closed book is `hidden="until-found"`, so a
  find-in-page for a parasha's name opens its book — which is why the page's `[hidden]` rule excepts that value.
  Arrow keys walk the tabs as they lie on the screen (mirrored in the Hebrew UI), Home and End jump. All 54 cards
  stay in the markup: paper and a browser without scripts (the `<noscript>` style) show all five books under their
  `h3` headings, which the screen hides because the tab is the name. A card in a closed book reports a size to
  `getBoundingClientRect()` all the same — test with `checkVisibility()`.
- **Search:** the title, description, `h1` and the three section headings carry the phrases people type ("alef bet
  coloring pages" with its other spellings in the paragraph, "parsha coloring pages", "Jewish holiday coloring
  pages"); JSON-LD is a `BreadcrumbList`, a `CollectionPage` whose `ItemList` names the three sets, and a `FAQPage`
  that mirrors the page's questions (`coloringhub.faq.*`). The three sets' own pages say "coloring pages" in their
  title, description and headings too, and each links up to this page under its list of sheets
  (`shared.coloring.all_link`); every footer's Related Hebrew Tools nav links it (`shared.nav.link_coloringpages`).
- **The social card** (`jewish-coloring-pages.png`, 1200 × 630) is one sheet of each set: Noach's and Chanukah's
  pictures and the Alef sheet cut out of the Letter Learner's own card. `--og` re-renders it (bump `OG_V` in the
  script so a shared link refetches it); it is rendered by itself only when missing.
- **Listed like a tool:** its `<url>` in `sitemap.xml` (hand-kept, beside the tools'), the hub's `ItemList` and
  navigation entries (so `llms.txt`'s Tools), the hub's *Coloring Pages* tile (in the *Teach & print* group), the 404 page's link,
  and `sw.js` `CORE_ASSETS`. The strings are `coloringhub.*`.

## Shared UX components — the conventions all tools are converging on

These are the cross-tool UX patterns the suite is standardizing, documented the same way as the
`.ivrit` engine and folder-tree component: **canonical pattern, then a rule for new tools**, plus an
**Implemented on:** line that states the *current* reality (which may be "not yet implemented anywhere").
These lines are a snapshot — verify by grep before relying on them, and update them when a pattern spreads.

### 1. Guided tour engine
Non-modal spotlight: a dim full-page overlay with a spotlight cutout computed from the target's
`getBoundingClientRect()`, a floating card (title, 1–2 sentences, "Step X of N", Back / Next / ✕ End),
Escape to end, arrow keys to navigate, resize-safe, `scrollIntoView` the target first (the shared block also brings
the target back into view when the keyboard focus re-enters the card after a Tab walk round the page, so the fixed
card is never focused off the screen; the per-file engines still leave it where the target went), and **zero project/
settings mutations**. It **never auto-launches** — entry is a header **Tour** button (the shared `hi-help` icon + the word) with a one-time
first-visit pulse gated by a `hebrew<Tool>_tourSeen` flag (set once so the pulse never returns).
- **Implemented on:** `hebrew_blend_generator.html`, `hebrew_dictionary.html`, `classroom_dashboard.html`,
  `torah_trainer.html`, `Hebrew_Font_Maker.html`, `flash_cards.html`, `trope_tutor.html`, `letter_learner.html`,
  `name_tags.html` and `tefillah_trainer.html` — **all 10 tools**. The last four share one engine as a `═══`-marked block,
  `/* ═══ shared: tour engine ═══ … ═══ end shared: tour engine ═══ */` (JS only, byte-identical — sha-verify it):
  each page declares `TOUR_SEEN_KEY` (its `hebrew<Tool>_tourSeen` key) and `TOUR_STEPS` (`{ target(), titleKey,
  bodyKey }`) **above** the block, and keeps its own markup (`#tourBtn`, `#tourSpot`, `#tourCard`) and CSS. A step
  whose target is hidden is skipped, and "Step X of N", Back and Done count only the steps shown now (`_tourCounter`;
  the dictionary's and the Trainer's per-file copies count by a target's presence, because their steps reveal
  hidden panels). A page whose steps point into a view that can be hidden opens it from its Tour button before the
  engine starts, a view switch that saves nothing: `name_tags.html`'s `ntTourStart` (the sidebar and the class list),
  `trope_tutor.html`'s `tuTourStart` (the Learn tab, which holds five of its nine steps' targets) and
  `letter_learner.html`'s `llTourStart` (the options sidebar, which holds its last two steps' targets). The other six
  are still **per-file engines**. Flags are
  `hebrew<Tool>_tourSeen` except Font Maker's legacy `hebrewFontMaker_tourDone`. The generator's engine is
  a copy of Font Maker's; flash cards' and the trope tutor's are copies of the generator/torah lineage
  ("keep the engines in sync"). **Not** on `index.html` or `resources.html`.
- **A live language switch during a tour:** the page's `applyI18n` re-shows the open step
  (`if (_tourActive && _tourIdx >= 0) _tourShow(_tourIdx, 1)`), which puts the card in the new language and the
  spotlight back on its target after the page mirrors. Without it, `applyStaticI18n` flips only the Next button
  (it carries `data-i18n`, so the last step's "Done" also turns back into "Next") and the spotlight stays where the
  target used to be. **Implemented on:** the generator, the trope tutor, the Letter Learner, the dashboard, the
  dictionary, the Torah Trainer and the Font Maker (both its tours; the step's reveal re-selects the tab it already
  shows). The Torah Trainer's call never advances the tour: a reading step parked while
  Sefaria answers re-parks (`_tourHoldForReading`), and a step is re-shown only when `_resolveStep` finds its
  target. Flash cards re-label the card in place but don't move the spotlight.
- **Rule:** a new tool's tour pastes the shared tour-engine block and re-trues its marker's carrier list; when you
  next touch one of the six per-file engines, move that page onto the shared block (house convention,
  byte-identical across files) so the copies stop drifting. Any **new** tool ships a tour.
  A tour must touch none of the undo/dirty/state machinery — read-only overlay only.

### 2. Accessible tooltips (tap + keyboard, not hover-only)
Hover is preserved, **and** tap/click plus Enter/Space toggle the bubble; Escape, an outside click, or
blur closes it; only one is open at a time; the bubble is viewport-clamped and has **no** fixed-duration
auto-hide timer. The trigger carries `tabindex="0"`, `role="button"`, `aria-expanded`, and
`aria-describedby` pointing at the bubble. A hover-opened bubble is WCAG 1.4.13's too: it stays up while the
pointer moves onto it, and Escape hides it (closing only the bubble, ahead of a drawer or tour); and a click or
key on a trigger or inside its bubble never reaches the control the trigger sits in (a label, a collapse header —
the generator runs its handlers in the capture phase for this).
- **Implemented on:** `hebrew_blend_generator.html` (via `.tooltip-wrap`/`.tooltip-box`), plus
  `hebrew_dictionary.html`, `torah_trainer.html`, and `classroom_dashboard.html` (via `.tip-wrap`/`data-tip`
  + `bindTip`), and `flash_cards.html` (its `tooltipIIFE` carries the `bindTip` wiring
  adapted to `.has-tip` triggers + the `#tipFloat` `.show`/opacity model; its one native-`<button>`
  trigger is hover/focus-only by design). The dashboard's `wire()` carries `aria-expanded`/
  `aria-describedby`, so all tooltip carriers meet the full contract.
  `trope_tutor.html` carries a verbatim copy of the torah_trainer `bindTip` IIFE.
- **Rule:** no new hover-only tooltips anywhere. New `data-tip`s must inherit the page's accessible
  handler automatically (don't hand-roll a one-off).

### 3. Share links (`?s=` state in the URL)
Serialize the tool's shareable state as a **diff against a pristine-defaults baseline** (so the URL stays
short), URL-safe-encode it into a **`?s=`** param, and restore it on init with **silent failure on garbage**.
Writing a link **never navigates**; loading a link **never clobbers** the user's saved presets/profiles
— it only sets the live view (that clobber-guard measured clean on all four carriers).
- **Implemented on: SIX pages** — verify by grep before trusting this line; it has gone stale before. `hebrew_dictionary.html`
  (`serializeDictState`/`applyDictState`, also persists `hebrewDictionary_lastState`) and
  `hebrew_blend_generator.html` (`shareB64Encode`, auto-restores on load) both write `?s=` **and** mirror
  it into the address bar with `history.replaceState`. `flash_cards.html` ships **both** mechanisms — the
  paste-in teacher share code (`shareCodeEncode`/`shareCodeDecode`) **and** a `?s=` URL twin
  (`copyShareLink`) read back at init; it is NOT paste-code-only. **A code too long for the host rides
  after `#s=`** (`_fcShareUrl`): the live host answers "URI Too Long" past 8,190 bytes of path + query, and a
  My Word Lists deck carries its words in the code (about 40 fit), so past `FC_LINK_QUERY_MAX` the same code
  goes in the fragment, which a browser never sends; `_fcLinkCode()` reads either form at init, and a
  `hashchange` that brings a code that decodes reloads the page (a link that differs from the open tab only
  in its fragment loads nothing by itself). A sign-in started on a `#s=` page returns to the setup, not the
  drill: `redirectTarget()` drops the fragment. The same link is also offered on the
  results screen (`#shareDeckBtn`, `copyDeckShareLink`): settings, not the shuffled cards, so it opens a
  fresh drill on the same rules, and it hides under Save-as-Preset's rule (a ladder level, or a
  Mistakes / Weak-cards deck, which no setting describes). Both carry the whole
  `getSettings()` except the sender's own **Include my settings** switch (`shareIncludeLook`, on by
  default), which never travels. With the switch off they also leave out `SHARE_LOOK_KEYS` (both
  fonts and the vowel color coding). Both receiving paths run `withOwnLook()`: a code that names
  none of those keys keeps the reader's own look instead of the defaults `applySettings` gives a
  missing field. The generator's hand-off link, which carries no look, now gets the same
  treatment. The reader's switch is never set by a code.
  `torah_trainer.html`'s practice link (`copyPracticeLink`/`practiceLinkURL`) deliberately uses
  **readable params** (`?parsha=&scope=&v=`, `?holiday=<key>&v=` for one of the `HOLIDAY_READINGS`,
  or `?ref=<Book C:V-C:V>` for an arbitrary verse range) rather than an opaque blob — a link a
  student can read, colons and all (`prettyLinkURL` hands back the `%3A` that `URLSearchParams`
  escapes). A verse range is what a teacher assigning six pesukim actually wants to send, so it
  comes from whichever selection the teacher made last: a Copy-bar selection outranks the scope the
  reading is open at, and a gappy one widens to its full span with the toast saying so. A parasha reading
  on the Triennial or Weekday cycle travels as `?ref=` too: the cycle stays home, and `?scope=` names an
  aliyah the reader would count on their own cycle. **What makes
  `?ref=` safe is that neither end trusts a character of it** — `parseSharedRef` rebuilds the ref
  from parsed integers plus a book that must be a key of `TORAH_BOOK_CHAPTERS`, so nothing the URL
  carried can reach Sefaria; anything it cannot rebuild is `null` and the link is ignored in
  silence. `?holiday=` may ride alongside `?ref=` to keep a narrowed holiday's name, and supplies it
  only while `refWithin` says the range really sits inside that reading. Copy link and its **Include my
  settings** switch live in the settings drawer's Share tab (*Practice link* section), reached through the
  toolbar's Settings button (`#gearBtn`) — the toolbar holds no Share button; `syncShareBtn` HIDES the
  link rows (`#ttShareWrap`, never disables them) and shows the tab's `#ttShareNone` note when there is no
  shareable reading at all. The switch (remembered in the settings blob) adds a `?s=` beside the readable
  params: the display
  settings as a versioned diff against `DEFAULTS`, validated at both ends by one table
  (`LINK_DISPLAY`). The reading stays readable; `?s=` only says how it looks. With no presets to
  protect, the page's clobber guard is a **link view** — the sender's look on screen, the reader's
  own still what every save writes, until they keep it or go back (`torah-and-trope.md` → *Practice
  link*).
  `tefillah_trainer.html` carries the Trainer's practice link for a prayer (`?prayer=<key>&nusach=<id>`, the
  same settings-drawer Share tab, **Include my settings** switch and link view; `tefillah-trainer.md`), and the
  unlisted `letter_discrimination.html` its study link (`?s=`, or `#s=` when long; `letter-discrimination.md`).
- **`replaceState` is NOT universal:** the generator and dictionary mirror the link into the address bar;
  `torah_trainer` and `flash_cards` copy to the clipboard and leave it alone. Measured and deliberately
  LEFT as-is (both persist their state independently, so a refresh loses nothing, and the
  flash-cards payload would fill the bar with a long blob) — do not "converge" it without asking.
  (Torah's receiving side drops its consumed `?s=` once the reader decides, the generator's
  `_stripShareParams` shape; the emitter still never touches the bar.)
- **Rule:** any tool that gains shareable state uses `?s=` (a paste code may coexist where one already
  does; readable params are acceptable where the link is meant to be human-legible, as torah's is; a code
  that can outgrow the host's address limit moves to `#s=` past it, as flash cards' does).
- **Button icon:** the affordance carries the shared `hi-link` glyph on all four carriers (in the markup,
  never a 🔗 in the label) — a link, not a clipboard or paperclip, which read as "copy text" and
  "attachment" rather than "link".
- **A copy says "Copied" only when it copied** (every copy button, share links included): the async
  clipboard first, then the textarea route when it is missing or refuses — a page framed in an LMS without
  clipboard permission refuses the async clipboard, yet `execCommand('copy')` still works there — and the
  confirmation only when one of them succeeded (`execCommand`'s return value counts), the focus the
  textarea took handed back to the button. **Implemented on:** the dictionary (`dictCopyText`, every copy
  button), the Torah and Tefillah Trainers (`ttCopyToClipboard`, verse copies and Copy link), the generator
  (`copyShareLink`), Flash Cards (`copyViaTextarea`), the hub, the dashboard and `letter_discrimination.html`
  (`ldCopyLink`). **When both routes refuse, a Copy link button says so** where the page confirms a copy:
  `shared.toast.copy_link_failed` ("Could not copy. The link is: {url}") for a link up to 300 characters,
  `shared.toast.copy_link_blocked` past it (a Flash Cards deck's link runs to thousands, a screenful) — on the
  generator, the dictionary, Flash Cards (both its buttons) and the Tefillah Trainer in the app toast, on the Torah
  Trainer in its hint toast (selectable while shown); `letter_discrimination.html` shows its study link inline, at any
  length. Both toasts wrap a word longer than their box (`overflow-wrap`; a link has no spaces).

### 4. Reduced motion
Every page must carry a `@media (prefers-reduced-motion: reduce)` block, and **every** animation added
anywhere — first-visit pulses, tour transitions, timer/omer pulsing, fades — must be neutralized inside it.
- **Implemented on:** every page with any animation — `torah_trainer.html`,
  `hebrew_blend_generator.html`, `hebrew_dictionary.html`, `classroom_dashboard.html`,
  `Hebrew_Font_Maker.html`, `404.html`, `flash_cards.html`, `index.html`, `resources.html`,
  `contact.html`, `trope_tutor.html`, `letter_learner.html` (**12 files**, complete; measured at runtime).
  (`privacy.html` and `terms.html` declare zero animations/transitions, so a block on either would
  be a no-op — their reduced-motion result is *blind*, not clean, and proves nothing about coverage.)
- **Two block shapes, and which to use.** Nine of the eleven open with the **universal neutralizer**
  (`*, *::before, *::after { animation-duration: .001ms !important; … }`, then page-specific rules
  below it) — prefer this for any new block: at (0,0,0) it loses to every class selector, so static
  cues still win, and it cannot silently miss a declaration added later. `404.html` and
  `trope_tutor.html` still **enumerate** their selectors; both measure 0 animating under `reduce`
  today (controls: 2 and 67 animating with `reduce` off), so they are correct, not pending — but an
  enumeration has to be extended by hand every time that page grows. Use `0.001ms`, never `0`: a
  zero-duration animation never fires `animationend`, and cleanup code depends on it.
- **Rule:** if you add an animation to a page, that page needs the reduced-motion block, and your
  animation must honor it. Verify by **measuring the live page** under
  `newContext({reducedMotion:'reduce'})`, not by grepping for the block — coverage is the property
  that breaks, and a page can carry a block that no longer covers it. Always run the `reduce`-off
  control too, so a zero that had nothing to neutralize is not mistaken for a zero that earned it.

### 5. Inline validation, never `alert()`
Validation should surface as **inline notes in the owning panel** plus a short summary near the primary
action; a primary action that can't run gets `aria-disabled` + a stated reason rather than a dead click or
a modal `alert()`. (`confirm()` for genuinely destructive actions — erase, reset-both-schemes — stays; the
hub's FIRST erase gate is an `ivritAskMode`-shaped dialog, `ivritAskErase`, because it offers a backup
before erasing — its final `confirm()` stays as it was.)
- **Implemented on:** every tool with a validated primary action — re-true this census with
  `grep -o "function _set[A-Za-z]*Note\|function _retire[A-Za-z]*" *.html` before trusting it. The
  generator (`_setPresetNameNote`, `_setGenerateNote`), flash cards (`_setStartNote`/`_setWeakNote`,
  `_setPresetNameNote`, `_setSaveDeckNote`, `_setWsHandoffNote`), the dashboard (`_setPresetNameNote`,
  `_setWeekSaveNote`, `setLocNote`, `pickerClassNote`, `timerCustomNote`) and the Torah Trainer
  (`_setRangeNote`, `_setCopyAllNote`) each pair an `aria-live` note with `aria-disabled` on the action
  it blocks. Blocking `alert()` still exists on the hub, flash cards, generator, dashboard, Torah
  Trainer, dictionary and Trope Tutor (none in the Font Maker, which uses `status()`/`askModal`);
  migrate the validation-shaped ones inline as you touch each panel.
- **Rule:** do not add **new** `alert()`-driven validation; wire new validation inline. Leave existing
  `confirm()` destructive-action guards in place.
- **Rule:** a standing note retires as soon as the input it complains about changes (the generator's
  `toggleLetter`, flash cards' `_retireStartNote(key, ok)` and `_retireWsHandoffNote()`, the dashboard's
  `_retireWeekSaveEmptyNote()`), never only on the next press of the primary action — otherwise the
  button stays announced as `aria-disabled` after the teacher has fixed the problem.
- **Rule:** a note helper takes and stores the i18n **key** (+ params), never rendered `I18n.t()` text,
  and the page's `applyI18n` re-renders every note still on screen — a text-storing note keeps its old
  language across a live EN⇄HE switch. Shapes: a module-level `_<x>NoteKey` re-rendered from
  `applyI18n` (generator, flash cards, dashboard), the key stashed on the element's
  `dataset.i18nKey` (Torah Trainer), or — when the note is a built fragment — the render closure itself
  (contact's `showStatus(render)` keeps it in `_statusRender`; the captcha-missing note carries a
  mailto link, so it re-runs the renderer rather than re-translating a key).

### 6. First-run affordances
One-time nudges / setup cards / starter layouts, each gated by a `hebrew<Tool>_<flag>` localStorage flag so
they show **once** and never again; never a modal wall, never an auto-launching tour.
- **Implemented on:** `classroom_dashboard.html` (`STARTERS` starter-layout card, `hebrewDashboard_setupSeen`),
  `hebrew_blend_generator.html` (`QUICK_START_RECIPES` quick-start drawer/chips), and `Hebrew_Font_Maker.html`
  (mobile warning via `hebrewFontMaker_mobileWarnDismissed`; the old welcome card + `hebrewBlender_welcomeSeen`
  were replaced by the new-font onboarding wizard — see the Font Maker section).
- **Rule:** gate every first-run affordance behind its own `*_seen`/`*_dismissed` flag (which is
  export-exempt but erase-cleared — see the localStorage flag guidance above). **Deliberate exception:**
  the Font Maker's onboarding wizard is a *launcher*, not a nudge — it opens on every fresh start with
  no restorable autosave ("autosave wins": the Continue/Start-fresh prompt always runs first, and
  Continue never shows it), so it is intentionally not gated by a seen-flag.

#### The extension card — shared block (`torah_trainer.html`, `tefillah_trainer.html`)
A one-time, non-modal card about the Sefaria Enhancement Suite browser extension, at the bottom of the page's start
edge (left in English, right in Hebrew): the extension's icon (`ses/icon.svg`, lazy, so a visit that never shows the
card never fetches it), its name, one sentence, a link to `sefaria_enhancement_suite.html`, "Not now" and a close
button.
- **The two byte-identical blocks:** `ses-promo CSS` (self-contained: its slide-in, reduced motion, print) and
  `ses-promo` (JS: `sesPromoInit()`). The `#sesPromo` markup is the same on both pages too.
- **Host contract:** below the JS block's end marker, `SES_PROMO_CFG = { key, also }` (this page's
  `hebrew<Tool>_sesPromoSeen` and the other trainer's) and one call of `sesPromoInit()` once the strings are in
  (`I18n.ready`). The block reads the page through what both trainers share: `body.fullscreen`, `.tour-card`,
  `#settingsModal`, `#ttBulkDock`, `.tt-audio-bar`, the two toasts, `#ttReading` (where focus goes on close).
- **When it shows:** once per device across the two trainers (the flag is set when the card shows; either flag set
  keeps it away), from 768px wide only (a desktop browser's extension, and on a phone that edge is the install
  hint's). A visit that cannot show it leaves the flag alone, so the card waits for the next one: a phone, a
  projected (fullscreen) board, a stored student session (`IvritAccount.storedRole()`), an open drawer, dialog or
  tour.
- **It steps aside, it never covers:** it sits under the copy dock, the drawer's backdrop and every dialog
  (`z-index` 55), and is hidden while the tour, the copy dock or the chant bar is up, in fullscreen, on paper, and
  behind a toast on a window under 1200px (a toast is centred above the same edge). While it shows it reserves its
  edge (`html.sesp-open`, `--sesp-h`) the way the hub's What's-new card does, so a control that takes keyboard focus
  is never under it.
- **Keyboard:** it takes no focus by itself; Escape closes it while focus is inside it and does nothing else.
- The flags are erase-only (`eraseAllSettings`; `storage-and-backup.md`).

### 7. Keyboard / touch parity
Documented keyboard shortcuts get visible `<kbd>` hint rows (surfaced on keyboard-capable devices);
touch-primary tools get gesture equivalents; every new interactive element must be keyboard-operable.
- **Implemented on** (census measured across all seven tools):
  **One heavy surface.** `Hebrew_Font_Maker.html` carries the full treatment — global shortcut handler +
  `?` cheat sheet via `shortcutGroups()`/`openShortcuts()` + the key shown as a cap, with its
  `aria-keyshortcuts` and title, on the buttons listed in one table (`KH`: Undo / Redo in four
  places, Copy / Paste / Select all, the Draw tools, Select / Marquee / Pen, rulers and grid, the
  Shapes tool's Cancel; the pen's Cancel path is in the table too but names its key only in its
  title and `aria-keyshortcuts`; ⌘ and `Meta` on a Mac — `docs/reference/font-maker.md` → *Shortcut
  keys on buttons*). Other keys that act on a control — brush size, pen style, swapping Draw / Erase,
  Delete, Insert point, Next unfinished letter — show no cap and are listed in the cheat sheet (some
  also in the control's title). The right shape for a tool with dozens of shortcuts, and the only one.
  **Five light surfaces, all `<kbd>` hints without a cheat sheet.** `flash_cards.html`:
  two `.fc-kh-set` rows under the card nav that swap with `setListenChrome()`, because a listening round
  takes different keys (no flip, no Y/N), plus numbered `.lc-key` badges on the listening tiles — the
  first home the 1–9 tile keys ever had. `torah_trainer.html`: one `.tt-key-hints`
  row under `#ttReading` documenting the reading rover's five keys (Enter/Space play a word, arrows move
  word by word, Home/End jump to the ends), which had been implemented since the rover shipped and
  surfaced **nowhere** — no `<kbd>`, no `aria-keyshortcuts`, no `title`, no visible copy.
  `hebrew_dictionary.html`: a single inline `<kbd>/</kbd>` beside the search box.
  `classroom_dashboard.html`: its two bare-letter presenter keys, **B** (Blank) and **I** (Intermission),
  as `.fss-key` corner badges on those two buttons of the fullscreen strip (Flash Cards' `.lc-key` idiom),
  each button carrying `aria-keyshortcuts` and the key in its `title`.
  `letter_learner.html`: an open card steps with ←/→ (by visual direction, Flash Cards' rule) and PageUp/PageDown
  (what a presentation clicker sends) — one `aria-hidden` `.ll-kh` line under the card's head, the keys in Prev / Next's
  `title` and in their `aria-keyshortcuts` (`llNavKeys()`, re-stated on a language switch); a focused field, slider, radio
  set or tab keeps its own keys, so the card opens with the focus on Next rather than on its tab strip.
  All are gated `@media (pointer: fine)` — a touch device has no keys to press.
  **⚑ The arrow caps do NOT mirror the same way in the carriers that have them, and that is
  deliberate.** Flash cards' caps (and the Letter Learner's) carry `.dir-arrow` because its nav follows *visual* direction via
  `_rtlNav()`, so RTL shows the RIGHT arrow as "previous". Torah Trainer's caps deliberately do **not**:
  its rover follows the *Hebrew*, which is always RTL, so `onReadingKeydown` hardcodes ArrowLeft = next
  word — measured identical in the EN and HE UIs. Mirroring those caps would make the hint state the
  opposite of what the keys do. Do not "converge" them in an RTL sweep.
  **`aria-keyshortcuts` is the suite's way of exposing a shortcut whose visible badge is `aria-hidden`**:
  the dictionary's `/`, flash cards' Y/N buttons and 1–9 listening tiles, and the dashboard strip's B / I. It states the key
  without touching the element's accessible name. Not added where the key is a role's *default*
  activation (Space/Enter on a `role="button"`), per ARIA authoring practice.
  **Nothing surfaced in the other two, and that is correct, not a gap:** `hebrew_blend_generator.html`
  and `trope_tutor.html` have no documented *global* shortcuts to surface.
  Their document-level handlers bind only Escape-to-close (trope) and, in the generator,
  Escape plus Enter/Space — and that Enter/Space is default activation on a focused tooltip trigger,
  not a shortcut. Nothing there is a key a user must be told about. Beyond that,
  `trope_tutor.html` applies APG-standard **widget** keyboard operability: roving arrow-key nav
  on its `role="tablist"` plus `aria-pressed`/`role="radiogroup"` toggles — an application of the
  keyboard-operability rule below, not a documented shortcut needing a `<kbd>` hint; `torah_trainer.html`'s
  settings-drawer tablist (`.tt-tabs`) carries the same handler beside its rover — Left/Right by visual
  direction, Home/End, wrap, automatic activation.
  **No tool currently ships touch-gesture equivalents** (no `touchstart`/swipe handlers anywhere —
  Flash Cards flips on plain tap).
- **Rule:** any new shortcut is shown as a `<kbd>` hint (and registered in the cheat sheet on the one tool
  that has one) **and** named in the triggering control's `title`; if its visible badge is `aria-hidden`,
  it also carries `aria-keyshortcuts`. Any new interactive element is reachable and operable by keyboard.

- **Hand-rolled overlays and floating menus carry a keyboard contract**: a modal (`.ie-modal`, `.sg-backdrop`, the settings drawers, `fcModalize`, `ivritAskMode`, the dashboard's `_trapTabWithin` dialogs) remembers its opener, moves focus in, wraps Tab/Shift+Tab inside, closes on Escape and restores focus on every close path; a floating menu (the folder-tree Move ▾, the dashboard ⋯ day menu, the flash cards sheet menu) is `role="menu"` of `menuitem`s with `aria-haspopup`/`aria-expanded` on its trigger, focus on the first item, Tab/arrows cycling, Escape closing and refocusing the trigger (stopped, so a page-level Escape does not also fire), and a scroll or resize that closes it (it is placed against its trigger) handing the focus back to the trigger without scrolling the page back when the keyboard was inside it (a key it does not take — Page Down, End, an arrow in the sheet menu — scrolls the page, and a menu hidden under the focus drops it to `<body>`). Tour cards are the deliberate exception (`aria-modal="false"`; Tab walks the page, Escape ends the tour and restores focus). Measure it, never assume it — the hub's engine copy and the chrome pages drifted silently.

**Focus ring colour.** Every page declares `--focus-ring` next to its `--gold` (light `#a0701c`, dark
`var(--gold)`), and every `:focus` / `:focus-visible` outline in the page's own CSS uses it, as do the shared
`sidebar-resize` CSS and the rings `js/i18n.js`, `js/ivrit-account.js` and `js/ivrit-saves.js` inject
(`var(--focus-ring,var(--gold,#c9922a))`, so a page without the token keeps the old gold). The light value clears 3:1 against
white, cream, the warm-grey tab strips and the navy header alike; `--gold` itself is 2.1–2.75:1 on the
light surfaces, and `--gold-text` is 2.4:1 on navy, so neither can be the ring. A new ring rule uses the
token, never `var(--gold)`.

**Sliders speak their readout.** A range slider whose value is the number its readout prints (a rem size, a
×-rate, a %) needs nothing more; one whose value is a position or a code — the generator's and the
dictionary's 0–100 font-size and Tracing Spacing/Size sliders, the Torah Trainer's and the Trope Tutor's
semitone sliders — carries `aria-valuetext` set by the same writer that fills the readout (the readout's text,
or a sentence naming it), and its markup carries the default's text for the first paint. Measure it in
Chrome's own accessibility tree, never from the markup. Every slider's box is `height:24px` (the native one is
about 16px, under the WCAG 2.5.8 floor), and the reset button beside it meets the suite's 30px touch floor.

### 8. Hebrew text carries `lang="he"` (at rendering chokepoints)
Hebrew content must be marked `lang="he"` so screen readers switch to a Hebrew voice instead of
mispronouncing it with an English one. Mark at the **rendering chokepoint / nearest stable ancestor**,
not per-letter: wrap the shared colorizer's return (`colorizeHebrew` in the dictionary and flash cards,
`hebDisplay` in the dashboard) in a single `<span lang="he">…</span>`, and add `lang="he"` to the
builder template strings for glyph tiles (letter/vowel selectors, worksheet `.heb` cells). Put the
attribute in the **template/builder string** so it survives re-render. Never place `lang="he"` output
inside an HTML **attribute** value (the wrapper's quotes would break it), and don't mark a container
whose text is majority-English (e.g. mixed `<option>` labels). Verify: `document.querySelectorAll('[lang="he"]').length > 0` after render.
- **Implemented on:** `torah_trainer.html` (verse containers), `hebrew_dictionary.html`,
  `flash_cards.html`, `hebrew_blend_generator.html`, `classroom_dashboard.html`,
  `Hebrew_Font_Maker.html` (glyph tiles), `trope_tutor.html` (glyph tiles +
  example/question words), `letter_learner.html` (the grid's glyphs, every vowel form, the words and the font tiles).
- **Rule:** any new Hebrew-rendering surface marks its output `lang="he"` at the chokepoint.

### 9. Panel-collapse memory — a drawer that was tidied once stays tidy
A teacher who collapses the panels they don't use should not have to do it again next lesson. Every
collapsible `.panel` remembers its open/closed state across visits, via one `═══`-marked shared block
(`/* ═══ IvritSuite panel-collapse memory ═══ */ … /* ═══ end shared: panel-collapse memory ═══ */`),
byte-identical across its five carriers (sha-verify when you touch it) — copy it, don't
rewrite it. It exposes `panelMemSave()` / `panelMemApply()` and depends only on a per-page
**`PANEL_MEM_CFG`** (the `IVRIT_CFG` pattern):
```js
const PANEL_MEM_CFG = {
  scope: '.panel-title',                 // '#screenSetup .panel-title' where the page has panels outside the sidebar
  read()      { return ivritSafeParse(localStorage.getItem('hebrew<Tool>_panels')); },   // the dedicated key
  write(map)  { localStorage.setItem('hebrew<Tool>_panels', JSON.stringify(map)); },
  afterApply() { syncCollapseAria(); }                            // the page's own aria-expanded sync
};
```
- **Panels are keyed by the `data-i18n` key on their title**, so identity is language-independent (a
  layout saved in English restores in Hebrew) and there are no ids to invent or keep in sync. Every
  `.panel-title` in the suite already carries one; a title without one is simply not remembered.
- **A key absent from the stored map keeps that panel's markup default** (captured once, pre-restore, in
  `PANEL_MEM_DEFAULTS`) — so a panel added in a later release opens or closes per its own markup instead
  of inheriting a neighbour's state. This is why the engine never treats "missing" as "expanded".
- **Where the map lives is per-page, and the engine never touches localStorage itself.** Every carrier keeps
  it in a dedicated `hebrew<Tool>_panels` key, read via `ivritSafeParse` and registered in all five AllTools
  sites (the dashboard, the one carrier that kept the map inside its settings blob, left the list — below).
- **Implemented on:** the five collapse carriers — `hebrew_blend_generator.html`, `flash_cards.html`,
  `hebrew_dictionary.html`, `letter_learner.html` (its options sidebar's three panels), `name_tags.html` (its five). (The Trope Tutor, the Torah Trainer and the Classroom Dashboard left the list when
  their settings became flat tabs — the Tutor's in the Font Maker's layout, the Trainer's and the dashboard's
  inside their drawers, though the Trainer was the block's origin; an old `panelsCollapsed` in any of the three
  settings blobs is simply carried along unread, and the Trainer's and the dashboard's cloud rows still omit
  `*Collapsed` — on the dashboard that glob now covers only the board columns' and video panel's own
  `dowCollapsed` / `weatherCollapsed` / `timerCollapsed` / `pickerCollapsed` / `videoCollapsed`, which are not
  this block.) Sub-section headers
  (`.sub-section-hdr`, `.adv-section-title`, `.pos-sec-hdr`, `.rw-section-header`) are **not** covered —
  only `.panel`.
- **Rule:** a new tool with collapsible panels ships this block + its `PANEL_MEM_CFG`, calls
  `panelMemApply()` immediately after `initPanelCollapse()` at init, and calls `panelMemSave()` from
  **every** writer of `.collapsed` — the click/keyboard toggle *and* any Expand-all / Collapse-all
  button. Give each new `.panel-title` a `data-i18n` key (it needs one for translation anyway) and it
  is remembered automatically; nothing else per-panel is required.

---

### 10. Header skip link — the keyboard bypass, on every page
An `<a class="skip-link">` as the **first child of `<body>`**, hidden off-screen until it takes keyboard
focus, then dropping in at the top inline start. One rule, identical on every carrier modulo
indentation and whitespace — paste it, do not re-author it:
```css
.skip-link {
  position:absolute; inset-inline-start:8px; top:-48px; z-index:200;
  background:var(--navy); color:#fff; padding:8px 14px;
  border-radius:0 0 6px 6px; font-size:0.8rem; font-weight:600;
  text-decoration:none;
}
.skip-link:focus { top:0; outline:2px solid var(--focus-ring); outline-offset:2px; }
```
- `inset-inline-start`, never `left` — a physical inset pins the link to the same side in Hebrew
  (measured S397: `he` logical start 1168px vs 8px in `en`). **No `transition`**: it must appear the
  instant focus reaches it, and the bare rule is then safe on `privacy.html` / `terms.html` / `404.html`,
  which have no motion and no `prefers-reduced-motion` block to neutralize one in.
- The **`href` is per page**, pointing at that page's own main-content element, and that element carries
  **`tabindex="-1"`** so focus really lands on it: `#ttReading`, `#tuMain`, `#appContainer` (dictionary),
  `#mainContent` everywhere else.
- The **label names the destination** (maintainer's call, S397): one key per page under that page's own
  prefix — `home.a11y.skip_to_tools`, `worksheet.a11y.skip_to_worksheet`, `dashboard.a11y.skip_to_board`,
  and so on. Hebrew uses the `דילוג ל…` form and that page's own vocabulary. Never a single shared label.
- **Implemented on:** 24 root pages (every one but the harnesses, the `emoji_torah.html` stub and `trope_review.html`) and every generated `parsha/` and `holidays/` page but the two forwarders (`index.html`). The dictionary's separate `.skip-results` is a *mid-page* bypass
  of the results grid — a different affordance, not a second header skip link.
- **Rule:** a new page ships this block, an anchored target with `tabindex="-1"`, and its own label key.
