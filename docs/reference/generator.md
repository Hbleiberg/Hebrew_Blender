# Hebrew Blend Generator — reference

> Binding rules live in `CLAUDE.md`; this file is how the generator's selectors and worksheet build work.

## Letter Selector (`hebrew_blend_generator.html`)

### CSS

```css
/* Control buttons row above the grid */
.letter-controls { display: flex; gap: 6px; margin-bottom: 10px; }

/* Small action buttons (All, None, No Sofit, Dagesh Tav checkbox) */
.btn-xs {
  font-size: 0.72rem; padding: 3px 8px;
  border: 1px solid var(--border); border-radius: 4px;
  background: var(--white); cursor: pointer;
  font-family: inherit; color: var(--navy); transition: background 0.15s;
}
.btn-xs:hover { background: var(--warm-gray); }

/* Main blend grid — 5 columns RTL */
.letter-grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 5px; direction: rtl; }

/* Letter tile */
.letter-tile {
  display: flex; flex-direction: column; align-items: center; gap: 1px;
  padding: 5px 3px; border: 1px solid var(--border); border-radius: 5px;
  cursor: pointer; transition: all 0.15s; user-select: none; background: var(--white);
}
.letter-tile:hover    { border-color: var(--gold); }
.letter-tile.selected { background: var(--navy); border-color: var(--navy); color: var(--white); }
.letter-tile .heb  { font-size: 1.2rem; font-family: var(--heb-font); direction: rtl; }
.letter-tile .name { font-size: 0.55rem; text-align: center; line-height: 1.2; opacity: 0.75; direction: ltr; }

/* Dark mode */
body.dark .letter-tile          { background: #1e2535; border-color: var(--border); color: #dde4f0; }
body.dark .letter-tile.selected { background: #2a4070; border-color: #4a6aaa; }
body.dark .letter-tile:hover    { border-color: var(--gold); }

/* Real-word grid (6 cols) and lock grids (5 cols) use .rw-letter-tile / .lock-letter-tile
   with the same selected/hover/dark rules but slightly smaller font-sizes (1rem / 0.95rem) */
@media (max-width: 700px) { .letter-grid { grid-template-columns: repeat(4, 1fr); } }
```

### HTML structure

```html
<div class="letter-controls">
  <button class="btn-xs" onclick="selectAllLetters()">All</button>
  <button class="btn-xs" onclick="clearAllLetters()">None</button>
  <button class="btn-xs" onclick="selectNoSofit()">No Sofit</button>
  <label class="btn-xs" style="display:flex;align-items:center;gap:5px;cursor:pointer;">
    <input type="checkbox" id="dageshTavToggle" onchange="setDageshTav(this.checked)"
      style="accent-color:var(--gold);width:13px;height:13px;">
    Dagesh Tav / Sav
  </label>
</div>
<div class="letter-grid" id="letterGrid"></div>
```

Each tile is generated dynamically:
```html
<div class="letter-tile [selected]" data-heb="[CHAR]">
  <span class="heb">[CHAR]</span>
  <span class="name">[name]</span>       <!-- e.g. "Alef", "Kaf sofit" -->
</div>
```

Sofit letters are rendered as sibling tiles immediately after their base letter tile, with `.name` text `"[name] sofit"`.

### Key JS functions

| Function | What it does |
|---|---|
| `initLetters()` | Builds the grid; skips vav-variants, normalTav/dageshTav depending on `dageshTavEnabled` |
| `toggleLetter(heb, el)` | Adds/removes from `selectedLetters` Set; toggles `.selected` class |
| `selectAllLetters()` | Selects all non-sofit + all sofit letters |
| `clearAllLetters()` | Clears `selectedLetters`; removes all `.selected` |
| `selectNoSofit()` | Selects all base letters, deselects sofits |
| `setDageshTav(bool)` | Swaps tav ת ↔ dagesh-tav תּ + sav in all grids; calls `initLetters()` |
| `updateCombosCount()` | Recalculates possible combinations and updates `#combosCount` display |

### State
```js
let dageshTavEnabled = false;
let selectedLetters  = new Set(/* all letters except dageshTav/savVariant */);
```

---

## Vowel Selector (`hebrew_blend_generator.html`)

### VOWEL_GROUPS data structure

Each group defines one colored collapsible box:
```js
{
  key: 'aqua',                          // identifier
  sound: 'AH',                          // phonetic label in header
  colorName: 'Aqua',
  colorHtml: '<u>A</u>qua',            // header color label (underlined first letter)
  label: 'AH sound',
  bg: 'rgba(0,180,210,0.18)',           // light mode section background
  border: '#00b4d2',                    // light mode border + header text color
  darkBg: 'rgba(0,160,190,0.25)',       // dark mode background
  darkBorder: '#00c4e0',                // dark mode border + header text color
  vowels: [
    { key:'a',      label:'Kamatz',       sub:'AH sound', nikud:'אָ', isMain:true  },
    { key:'patah',  label:'Patach',       sub:'AH sound', nikud:'אַ', isMain:true  },
    { key:'hpatah', label:'Hataf Patach', sub:'short AH', nikud:'אֲ', isMain:false },
    { key:'hkamatz',label:'Hataf Kamatz', sub:'short AH', nikud:'אֳ', isMain:false },
  ]
}
```

Seven groups: `aqua` (AH), `red` (EH), `grey` (EY/Tzere), `green` (EE), `yellow` (OH), `blue` (OO), `purple` (Shva).

### CSS

```css
.vowel-grid { display: flex; flex-direction: column; gap: 0; }

/* Each group section — background/border set inline from group data */
.vowel-group-section { transition: background 0.15s; }

/* 2-column chip grid inside each section */
.vowel-group-chips { display: grid; grid-template-columns: 1fr 1fr; }

/* Individual vowel chip (label wrapping checkbox + text) */
.vowel-chip {
  display: flex; align-items: center; gap: 4px;
  font-size: 0.78rem; cursor: pointer; user-select: none;
  padding: 4px; border-radius: 4px; transition: background 0.15s;
}
.vowel-chip:hover { background: var(--warm-gray); }
.vowel-chip input { accent-color: var(--gold); width: 14px; height: 14px; cursor: pointer; }

body.dark .vowel-chip       { color: #dde4f0; }
body.dark .vowel-chip:hover { background: rgba(255,255,255,0.06); }
```

### HTML structure (dynamically generated per group)

```html
<div class="vowel-group-section" data-group="aqua"
     style="background:rgba(0,180,210,0.18); border:1.5px solid #00b4d2; border-radius:6px; padding:5px 7px; margin-bottom:4px;">

  <!-- Collapsible header — click toggles chipsWrap visibility, rotates arrow -->
  <div style="font-size:0.68rem; font-weight:700; letter-spacing:0.04em; color:#00b4d2;
              display:flex; justify-content:space-between; align-items:center; cursor:pointer;">
    <span>AH Sound – <u>A</u>qua</span>
    <span class="vg-arrow" style="font-size:0.75rem; transition:transform 0.2s;">▾</span>
  </div>

  <!-- Vowel chips grid (hidden when collapsed; arrow rotates -90deg) -->
  <div class="vowel-group-chips">
    <label class="vowel-chip" data-key="a">
      <input type="checkbox" onchange="toggleVowel('a', this.checked)">
      <span style="display:flex; align-items:center; gap:6px;">
        <span style="font-family:var(--heb-font); font-size:1.4rem; direction:rtl; min-width:24px; text-align:center;">אָ</span>
        <span><strong>Kamatz</strong><br><span style="color:var(--muted); font-size:0.72rem;">AH sound</span></span>
      </span>
    </label>
    <!-- …more chips -->
  </div>
</div>
```

### Controls above the grid

```html
<div style="display:flex; gap:5px; margin-bottom:8px;">
  <button class="btn-xs" onclick="setAllVowels(true)">All</button>
  <button class="btn-xs" onclick="setMainVowels()">Main</button>
  <button class="btn-xs" onclick="setAllVowels(false)">None</button>
</div>
```

### vcholam / shuruk "Count as letter" toggle

Shown only when vcholam (`וֹ`) or shuruk (`וּ`) is selected:
```html
<div id="vavAsLetterRow" style="display:none; margin-top:10px; border-top:1px solid var(--border); padding-top:8px;">
  <label style="display:flex; align-items:center; gap:6px; font-size:0.78rem; cursor:pointer;">
    <input type="checkbox" id="vavAsLetterCheck" onchange="setVavAsLetter(this.checked)" checked
      style="accent-color:var(--gold); width:13px; height:13px;">
    Count <span style="font-family:var(--heb-font); direction:rtl;">וֹ/וּ</span> as a letter
    <!-- tooltip explaining standalone vav vs. vowel-marker behavior -->
  </label>
</div>
```

### Key JS functions

| Function | What it does |
|---|---|
| `initVowels()` | Builds all group sections + chip checkboxes dynamically; wires collapse toggle |
| `toggleVowel(key, checked)` | Updates `selectedVowels` Set; calls `updateCombosCount()` + `updateVavAsLetterVisibility()` |
| `setAllVowels(bool)` | Adds/removes all vowel keys; syncs all checkboxes |
| `setMainVowels()` | Selects only vowels with `isMain:true` |
| `setVavAsLetter(val)` | Sets `vavAsLetter` bool (affects blend generation) |
| `updateVavAsLetterVisibility()` | Shows `#vavAsLetterRow` only when vcholam or shuruk is selected |
| `refreshVowelGroupColors()` | Re-applies group bg/border colors after dark-mode toggle |

### State
```js
let selectedVowels = new Set(/* MAIN_VOWEL_KEYS by default */);
let vavAsLetter    = true;
```

**The two vowels written with a vav (Vav Holam `vcholam`, Shuruk `shuruk`) have no mark in `NIKUD`** — a generator that
builds an item as "letter + `NIKUD[vowel]`" prints the letter bare. Every generator goes through `withNikud()` (which
appends `וֹ` / `וּ`) or, while `vavAsLetter` is on, draws the vav alone: the 1-Letter generator, the Bingo single-item
draw and `generateNikudOnly()` (Vowels Only, whose other vowels stand on a silent alef) share that one rule.

---

## Worksheet Chunked Build (`hebrew_blend_generator.html`)

Large Class-Set standard-blend builds (> ~600 cells) are **chunked**: `renderWorksheet` builds
version 0 synchronously, then streams the remaining versions in `setTimeout(0)` chunks
(`_wsBuildQueue`/`_wsBuildToken`/`_wsBuildTimer`/`_wsBuildAnchor`, defined just above
`renderWorksheet`). Small/single-version worksheets remain fully synchronous. Contract rules:

- **Reading `#worksheet` right after triggering a render?** Call **`flushWorksheetBuild()`** first —
  it synchronously finishes any in-flight build. Already wired: the `beforeprint` listener (covers
  both print buttons + Ctrl+P), `exportPDF`, and `liveGenerate`'s rollback snapshot.
- **Writing `#worksheet.innerHTML` outside `renderWorksheet`?** The connectivity sentinel
  (`_wsBuildAnchor`) makes pending chunks self-cancel when a foreign render replaces the worksheet —
  but a new writer *should* still call **`cancelWorksheetBuild()`** explicitly (belt-and-braces;
  `renderWorksheet` itself cancels at the top).
- The queued thunks read live control state (QR toggle, title, header language, dagesh toggle) at
  **execution** time; every such control currently re-renders via `renderWorksheet` on change (which
  cancels the build). Keep that invariant for any new control those builders read.
- Headless verification must **poll** for the final `.sheet` count (or `_wsBuildQueue.length === 0`)
  after a large-class-set Generate — never count synchronously.

**Where Class Set applies** (`classSetApplies()`): `generate()` draws versions only on its 2/3-Letter blend
path, and only the standard sheets and Matching lay them out — so the `#rowClassSet` row, the Generate
button's "(N versions)" label and the count itself (the draw, `liveIsHeavyMode`) act only there; Bingo,
Gematria, Tracing, a self-check, 1-Letter, Vowels Only, Real Words and Number Practice print one version.
The stored count is kept while the row is hidden. A new drill that lays out `classSetSheets` joins that test.
**Names from a class list** (`#rowClassNames`, under the Class Set row and shown with it): one version per
student of a shared class, the name on each version's Name line and as its answer key's label — never stored
(`docs/reference/class-roster.md` §6.7). A new Class Set layout passes the version's `gnVersionName(i)` to
`wsMetaHTML` and builds its label through `gnVerHtml`.

**Exclude Repeats** (`#excludeRepeats`): no letter twice in a row inside a blend. `drawBlends` (every 2/3-Letter
sheet and each Class Set version) keeps the 1st ≠ 2nd and redraws a 3rd that repeats the 2nd (a blend is skipped
when the pool has no other letter), the same rule as `generateBingoBlend` / `generateBingoBlendThree`; a 1st that
matches the 3rd is allowed. In Name the Letter it tries every chosen letter before one repeats. Whole blends can
still repeat; the tooltip (`worksheet.layout.exclude_repeats_tooltip`) says exactly this, so change both together.

---

## Page count under Print / Export PDF (`updatePrintCount`)

Print and Export PDF both send one page per `.sheet` (student sheets, `.answer-key-sheet`, tracing
pages), `.bingo-page` and `.caller-sheet` — the same units `exportPDF` captures — so `#printCount`
(the live region under the sidebar's Print / PDF buttons) and `#genFabCount` (its `aria-hidden` twin
on the frozen footer, wrapped onto its own line) say how many pages a click will send before it
happens. The count is not called from the renderers: one `MutationObserver` on `#worksheet`'s child
list (every page unit is a direct child; the tracing probe sheet is appended and removed in the same
task) coalesces to a frame and re-counts, which is what keeps it right through a presentation-only
re-render (Answer Key on/off) and the chunked Class Set pump that appends sheets after
`enableButtons()` already ran. Zero units (the empty state, before the first Generate) hides both
hosts; `applyI18n()` re-renders the text on a language switch. One known gap: a caller sheet counts as
one unit though Print and Export PDF both give a long one several pages (an 8-card set's 192 calls take
three). The sidebar's `padding-bottom` and
the mobile `.main-content` padding reserve the footer's taller post-Generate height.

**While Export PDF runs** (about a second a unit — each `html2canvas` capture is one long task), one export at a
time (`_pdfExporting`; a second press returns), and both Export PDF buttons — the sidebar's `#pdfBtn` and the
footer's PDF — are disabled with their `.hi-lbl` reading `worksheet.actions.pdf_generating` while the libraries load,
then `worksheet.actions.pdf_page_progress` ("⏳ Page {i} of {n}…", units as above) before each capture, which waits
for a frame (a 100 ms timer in a background tab) so the count paints. `finally` puts back each label from its own
`data-i18n` key, the icons and the enabled state, and returns the focus to whichever of the two had it.

---

## Settings restore guard

`applySettings()` keeps only known letter/vowel keys (`isKnownLetterKey`/`isKnownVowelKey`, built from `LETTERS` heb + sofit and `VOWELS` keys) when it rebuilds `selectedLetters`/`selectedVowels`; unknown members from a share link, preset or `.ivrit` file are dropped one by one, never the whole set, so `getLetter()` can't return undefined inside `generate()`.

The same guard applies per value: every `<select>` restores through `applySelectValue(id, v)` (only an option the select offers), every number/range input through `applyNumberValue(id, v)` (finite numbers only), and every button-row enum (`npGender`, `npDisplay`, `rwStarPage`, `traceLineStyle`, `cwClueLang`, `matchTarget`, `rwDrillType`…) through `isOffered(v, list | rowSelector, dataKey)`, which reads the allowed set from the row's own `data-*` attributes so a new button is covered without a second list. An unoffered value leaves the current pick; nothing is written to the control as `""` or `NaN`, so the remembered setup never saves garbage back. `setHebFontSize(val)` (called directly by presets and the shared `hebrewBlender_hebFontSize` key) clamps to 0–100 and falls back to 50 for a non-finite value. Keep the legacy `colorCodingMode` migration ahead of its check.

**A restore draws nothing.** Before the first Generate the worksheet shows the static "Ready to Generate" state, and a setter `applySettings()` calls must not redraw over it: `renderWorksheet()` with nothing drawn yields an empty sheet or a mode's "select letters" note, and on a load-time restore it runs before `I18n.ready`, so that note was the raw key. Presentation re-renders are gated — `if (blends.length)` at most sites, `recolorWorksheet()` (`liveArmed`: a Generate has settled) for the colour-coding controls (`toggleColorCoding`, `setColorMode`, the colour pickers, `setVowelScheme`, and the dark toggle through `updateColorPickerValues`). A JS-built empty state goes through `emptyStateHTML(titleKey, bodyKey)`, which carries its keys as `data-i18n` so `applyI18n()`'s static sweep re-translates it once the locale lands and on a language switch; the number-bingo range note, whose body takes `{params}`, builds its own.

**What this device cannot show still travels through it.** A restore records each value the guards above could not apply in `_unapplied` (`field → { value, live }`, `live` = the control's own value at that moment, filled in at the end of `applySettings`); `rememberSetup()` overlays `value` onto the remembered setup as long as the control still reads `live` (untouched since), so a setup synced from another device — a select option or an enum this build does not offer — goes back up unchanged, and a deliberate change here wins. The same rule for fonts: `setHebFont(name)` with a name this device lacks (a My Font made elsewhere) keeps the choice — writes `hebrewBlender_hebFont` when asked, highlights no `.font-opt`, leaves the CSS face — and, once `refreshMyFonts()` has answered (`_myFontsLoaded`), names it in `#hebFontMissing` (`shared.fonts.missing_note`). Saved word lists travel by **id** (`selectedWordListIds`, kept as given whether or not the list is here yet; the picker renders what exists and the pool skips the rest) with the names beside them: `wlNamesForSetup()` emits the names the last applied setup carried, verbatim, while the selection is unchanged (`_wlAppliedNames`), else resolves them afresh; an older blob with names only is resolved through `wlNameIndex()`.

**The remembered setup (`hebrewBlender_lastState`).** `rememberSetup(force)` writes nothing on a `?ak=` load (`_answerKeyView`: the answer-key view has a pristine sidebar) and nothing while a setup the page could not apply is *held* (`_lastSetupHeld`, set by `restoreLastSetup()` instead of deleting the key) unless forced — `generate()` and a restored `.ivrit` file force, the `pagehide` save and the cloud module's flush do not. A pristine setup is the absence of a setup: with no key stored and every control at `SHARE_DEFAULTS`, nothing is written, so *Start fresh* leaves no blank setup behind to be synced over a real one (signed in, its tooltip `worksheet.lastsetup.start_fresh_title_cloud` says the account's copy stays). Signed in, *Start fresh* writes the marker `{ v: 1, pristine: true }` instead of removing the key; it counts as no setup too (nothing is written over it while the controls equal `SHARE_DEFAULTS`), and `restoreLastSetup()` meeting it after a setup was restored this visit (the marker downloaded from another device) puts the controls back to `SHARE_DEFAULTS`, keeping the font, Hebrew size and Live update, and hides the bar. A honoured `?s=` or `?wl=` link is stripped from the address bar (`_stripShareParams()`, the other params kept) once applied, so a reload reopens the remembered setup instead of replaying the link; *Copy link* still mirrors the current setup into the bar. A colleague's link that was only opened is not the teacher's own setup: `restoreFromURL()` keeps the setup as it arrived (`_urlSetupText`, the controls' `getSettings()` right after the link applied — for `?wl=`, after Real Words from that list is switched on, just before its Generate), and while `_urlSetupActive` and the controls still equal it `rememberSetup` writes nothing — forced or not, so neither the link's own Generate, nor `pagehide`, nor the cloud module's flush remembers it (or, signed in, sends it to the account) until a control changes. Nor do its font, Hebrew size and Live update become the teacher's saved defaults: those are suite-wide preferences (`hebrewBlender_hebFont`, `_hebFontSize`, `_livePreview`; signed in, the account's IvritSuite row, which the Dictionary and Font Maker read too), so `restoreFromURL()` puts their keys back as they were once the link has applied. The view keeps the link's values: the slider and `livePreviewEnabled` are what `getSettings()` reads, and the font on show is `_linkHebFont`, which `getSettings()`, `initFontSelector()` and `refreshMyFonts()` read before the key; any saving `setHebFont()` (a pick, a preset, a restore) clears it.

---

## Worksheet header — the Name / Date line

`wsMetaHTML()` is the single source of the `Name: ___ Date: ___` block (English or עברית after
`headerLang`), called from every sheet builder's header template and from the tracing probe — bingo
cards and caller sheets never carried it. The Layout panel's *Name / Date line* toggle
(`#nameDateToggle`, default on) is its one gate, read live so the chunked Class Set thunks follow it;
off, the function returns `''` and `.ws-header` (flex, space-between) keeps just the title block.
`toggleNameDate(on)` re-renders in place through `rerenderCurrentSheet()` when a `.sheet` exists; the
setting travels as `showNameDate` (getSettings → presets, the remembered setup, `.ivrit`, `?s=`, the
cloud row) and is a `LIVE_PRESENTATION_KEYS` member (same items, no reshuffle); a blob without the key
leaves the line on.

**The sheet's heading** (`rwSheetTitle(fallback)`): while the Title box still holds its default ("Hebrew Blends"), a
Real Words, Name the Letter or Tracing sheet prints its own name instead, on the student sheet, the answer key and the
QR key alike; a title the teacher typed prints as typed, and a blend sheet keeps the default.

---

## Word source — the imported list and "⭑ Save as Word List"

The Real Words drills draw from `rwSource` = `all` (the corpus) | `lists` (checked saved Word Lists,
by id) | `imported` (the paste-in `customWordlistData`, memory only and deliberately outside
`getSettings()`, so an `imported` preset restores an empty pool). `saveImportedAsWordList()` is this
page's one writer of the suite-wide `ivritSuite_wordLists` store: it parses the textarea (no prior
Import click needed), stores the Dictionary's word shape `{word, translation, translit, pos, era}`
deduped by `word` under the Dictionary's caps (50 lists, 200 words — `CW_SAVE_MAX_*`, kept equal to
`WL_MAX_*`) with the same id shape, and then selects that list under `lists` (`selectedWordListIds`,
`setRwSource('lists')`), so the next preset, remembered setup, `.ivrit` file or share link carries it
by id. It never edits or removes a list. Validation is inline (`#cwImportStatus` + `aria-disabled`
on the button, the preset-name flow's shape); the confirmation lives in `#rwListSaveNote` above the
picker and `_syncRwSourceUI()` clears it on the next source change. Signed in, the store is the
Dictionary's `wordList` row, and the generator's `alsoPull: ['Dictionary']` hooks send the new list up like any other write.

---

## Practice-type subtitle (`#headerSub`)

The worksheet header's subtitle is static markup (`data-i18n="worksheet.header_sub"`). `setBlendType(type)` overwrites it with a per-type line from the CSV (`worksheet.header_sub_two` / `_one` / `_three` / `_nikud`) through `I18n.t`, only once the locale has loaded (an unresolved key leaves the static line in place). `applyI18n()` re-applies the static key, so a language switch shows the generic subtitle until the next type click — a known two-slot quirk, kept until the maintainer picks one wording.

---

## PDF export (`exportPDF`)

html2canvas and jsPDF load from cdnjs on the first click (`ensurePdfLibs`, inside the export's `try`), not
in `<head>`: as parser-blocking scripts they held every visit's first paint for the CDN. A failed load is
not cached, so a click after the network returns loads them and clears the failure note it left.
Each `.sheet` (or `.bingo-page` / `.caller-sheet`) is captured with html2canvas at `scale: 2` and placed with
one `pdf.addImage(..., undefined, 'FAST')` per page — except the caller sheet, a list of every call that
runs to several pages: `addCallerPdfPages` places its capture at full width on pages of the Landscape Print
toggle's orientation (never bingo's forced landscape) and cuts each page between two rows of calls (the
row tops measured in html2canvas's clone), which is how Print pages it; fitted to one page it shrank to a
6 cm strip. **The `'FAST'` compression argument is required** —
without it jsPDF stores the decoded raster raw (~10 MB per page, 107 MB for an 8-card bingo set). Bingo
cut lines are drawn as vector primitives after the image, at positions measured from the captured canvas.
The capture itself is synchronous and costs ~0.3–1 s of main thread per page; the button reads
"Generating…" for the duration.
For the capture `#worksheet` is pinned at its own computed `max-width` (inline `width`, `max-width:none`,
restored in `finally`): the sheet is fluid on screen and the capture takes it as laid out, so without the pin
a narrow window exported a narrow layout. Below 700px the phone rules still restyle the sheet's contents
(header stacked, Hebrew at 0.75×); only the width is pinned.
Colour-coded nikkud is painted in the screen theme's palette inline, and the clone's dropped `.dark` cannot
outrank an inline colour: each syllable `colorizeHebrew` builds also carries `--nik-paper` (the scheme's
light palette, or the teacher's override) and a `nik-lt` / `nik-ul` / `nik-hl` class, and the `onclone`
writes that colour into the clone (Highlight keeps its tint there; the print block draws it as an underline,
since the dialog's background-graphics-off default drops the tint).
A Self-Check's screen rows (score and timer bars, both control rows, a flipped card's Got it / Missed) are one
selector, `SC_SCREEN_ROWS`, the twin of the print block's `display:none` list: the `onclone` drops them, and the
canvas height is the sheet's measured with them out for a moment, so the page is not shrunk around a blank band.
A new screen-only row joins both lists.
A Self-Check card's two faces (`.flip-card-front` / `-back`, `.rw-flip-front` / `-back`) share one grid cell of their
inner, never absolute boxes in a fixed height: the card is as tall as its taller face (90px at least), so a long
translation or the Real Words Gematria back (the word, its value, the transliteration and the translation) stays
inside it on screen, on paper and in the export. A Real Words card fills its grid row (one height a row); a
`.flip-card` keeps its own height, since a flipped card's Got it / Missed would stretch its neighbours.
`.self-check-grid` is right-to-left for the cards' order, so what a card holds says its own direction: its Latin
lines `ltr`, and its chrome (the "tap to reveal" hint, Got it / Missed) the UI's — `ltr` in the English UI.

## Real Words card grids (`.rw-grid`)

Every builder of a Real Words card grid sets `grid-template-columns: repeat(cols, 1fr)` inline (4–6 from the
item count, passed through `rwGridCols`, which adds two under Landscape Print as blend sheets take ten) **and**
writes the same count to `--rw-cols`. The Landscape toggle re-lays the drawn sheet through `rerenderCurrentSheet`
(same items), so a new grid builder takes its count from `rwGridCols` too. On screen only, `.rw-grid[style*="--rw-cols"]`
lets a narrow sheet (a phone, a window with the sidebar beside it) take fewer columns, never one narrower
than 100px, and keeps exactly `--rw-cols` wherever they fit; print is not screen and the PDF capture pins
`#worksheet` at full width, so paper and the PDF keep the builder's columns. A new card grid writes both.

## Blend grids (`.blends-grid`)

A blend sheet's builder sets its columns inline (`autoCols`), and where its cells cannot shrink below their content
(Inverse's write box, Gematria and the Real Words Gematria answer key, Name the Letter) calls
`blendGridFit(grid, cols, floor)`, which writes `--bg-cols` and
`--bg-floor`: on screen only, such a grid takes fewer columns on a narrow sheet, none narrower than the floor, and
exactly `--bg-cols` wherever they fit. Landscape Print is ten columns on paper (the print block). On screen, and in
Export PDF's capture — screen media, with `#worksheet` pinned at its 760px — `body.landscape-mode .blends-grid` takes
ten where they fit and fewer where they do not (the floor is `--bg-floor`, or 46px where a grid carries none), so an
Inverse sheet shows and exports seven whole columns rather than ten with the last one past the sheet's edge. A new
blend grid whose cells have a hard minimum width calls `blendGridFit`.

On paper an Inverse sheet of 46 items or more (nine or ten rows) takes tighter cells in the print block, chosen by
`:has(> .blend-cell-inv:nth-child(46))`: ten rows then fit the one page the count under Print promises, and ten columns
fit its width. The write box keeps its size — it is where the student writes.

**Two builders draw a blend sheet, and both read the drill.** `appendStandardBlendSheets` draws 2-Letter and 3-Letter
(and each Class Set version); the `oneLetter || nikudOnly` branch of `renderWorksheet` draws 1-Letter and Vowels Only.
Reading, Fill Vowels and Inverse are offered under all four practice types, so each builder picks the cell
(`renderInverseCell` with its `blendGridFit` under Inverse, else `renderHebrewCell`), the answer key's cell, the QR
payload's type and the instruction line from `isInverse` / `fillVowels` — a drill added to one builder is added to
the other (the second once printed the Reading sheet, answers and all, under Inverse).
