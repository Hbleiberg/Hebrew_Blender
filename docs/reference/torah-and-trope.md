# Torah Trainer, Trope Tutor & vowel color schemes — reference

> Binding rules live in `CLAUDE.md`; this file is how nikkud/trope color coding and the Trope Tutor work.

## Vowel Color Scheme — Default / TaL AM (all three picker tools)

There are **two selectable vowel color schemes**, chosen by a single setting
`vowelColorScheme: 'default' | 'talam'` present on **`classroom_dashboard.html`**,
**`hebrew_blend_generator.html`**, **`flash_cards.html`**, and **`torah_trainer.html`**
(every tool that color-codes nikkud):

- **`default`** — the original 7-group palette/arrangement (Aqua/AH, Red/EH, Grey/Tzere,
  Green/EE, Yellow/OH, Blue/OO, Purple/Shva).
- **`talam`** — matches the **TaL AM curriculum vowel poster**: 6 color families, a different
  order, and a different grouping. Tzere **merges into the Eh/gold group**, Cholam is **navy**,
  Shva is **grey** (deliberately *not* black — black is unreadable in highlight/underline modes).

TaL AM grouping & poster order (top→bottom):

| Group color | Sound | Vowel keys (in order) |
|---|---|---|
| Red | AH | `a`, `patah`, `hpatah`, `hkamatz` |
| Gold/Yellow | EH | `tzere`, `e`, `hsegol` |
| Green | EE | `i` |
| Navy/Blue | OH | `vcholam`, `o` |
| Orange | OO | `shuruk`, `u` |
| Grey | Shva | `sh` |

### How it's wired (identical pattern in all four files)

`classroom_dashboard.html` and `torah_trainer.html` are **display-only** (no vowel picker), so they
have `activeNikudDefaults` + `activeColorDefs` but **not** `activeVowelGroups`/`VOWEL_GROUPS_TALAM`.
The generator and flash cards add the picker pieces on top.

Three scheme-aware accessors sit next to the color constants and are the **only** lookups the
rest of the code uses:

```js
let vowelColorScheme = 'default';                 // dashboard uses settings.vowelColorScheme
function activeNikudDefaults(dark){ /* TALAM_DEFAULTS_* vs NIKUD_DEFAULTS_* */ }
function activeColorDefs(){        /* VOWEL_COLOR_DEFS_TALAM vs VOWEL_COLOR_DEFS */ }
function activeVowelGroups(){      /* VOWEL_GROUPS_TALAM vs VOWEL_GROUPS — gen/cards only */ }
```

- **`getNikudColor`** reads `activeNikudDefaults(isDark)` (override check still first), so
  **`colorizeHebrew` output recolors automatically** — no change to the colorizer itself.
  **Torah Trainer exception:** its `colorizeHebrew` no longer bakes inline `style=` per
  syllable — it emits `<span class="nik nik-<key>">`, and a single **`applyNikkudColors()`** pushes
  the active palette into `--nikv-<key>`/`--nikh-<key>` body vars + a `body.nik-mode-<mode>` class
  (mirroring the trope layer's CSS-var model). So on the Torah page a color / mode / scheme / dark
  change is a **var+class swap with no reading re-render** (the heavy `renderText` tokenize+innerHTML
  is skipped — `data-twi` karaoke indices are untouched); only `showNikkud`/`showCantillation`/
  layout/on-off, which change the actual text or span presence, still call `renderText`. The other
  three tools still recolor via a re-render.
- **`initColorPickers`** iterates `activeColorDefs()` → the per-vowel picker **list re-orders**.
- **`initVowels`** / `refreshVowelGroupColors` (generator + flash cards) iterate
  `activeVowelGroups()` → the **vowel picker boxes re-group/recolor**. In TaL AM mode
  `initVowels` **omits the group headers** (the colored boxes already convey the grouping);
  `refreshVowelGroupColors` targets the header via `.vowel-group-header` so it's a no-op when absent.
- **`setVowelScheme(s)`** sets the scheme, **clears `nikudColorOverrides`** (so the new palette
  shows cleanly), re-runs the builders, calls `syncSchemeButtons()`, re-renders output, and saves.
- **`resetNikudColors`** (the **Reset** button) **must first `confirm()`** — because
  `nikudColorOverrides` is keyed by vowel and shared across schemes, resetting clears the user's
  custom colors for **both** Default and TaL AM. Bail out if the user cancels:
  ```js
  if (!confirm('Are you sure? This resets your custom vowel colors for both the Default and TaL AM schemes.')) return;
  ```

### Where the switch is surfaced
The three controls live in one row **below the color-picker list**, in the order
**Default · TaL AM · Reset** (Default/TaL AM pick the scheme via `setVowelScheme`; Reset clears
overrides via the confirm-gated `resetNikudColors`):
- **Dashboard:** `#vowelSchemeRow` (three `.vowel-scheme-btn` buttons).
- **Torah Trainer:** `#colorResetRow` (reuses the `.vowel-scheme-row` / `.vowel-scheme-btn` styles;
  shown via `toggleColorOptionsVisibility`, which calls `syncSchemeButtons()`).
- **Generator / Flash Cards:** a three-button segmented control inside the
  **"Color Code Nikkud" / color-coding section of Advanced Settings**.

The scheme is serialized in `getSettings()`/`applySettings()` (gen/cards → presets + `.ivrit`)
and in the dashboard / Torah Trainer `settings` objects (`hebrewDashboard_settings` /
`hebrewTorahTrainer_settings`), so it needs **no extra `index.html` AllTools wiring**.

### Rule for any future vowel / color-coding option
A new vowel key or color-coding control must be added to **both schemes**: the default **and**
TaL AM color maps (`NIKUD_DEFAULTS_*` + `TALAM_DEFAULTS_*`), **both** ordered picker-def arrays
(`VOWEL_COLOR_DEFS` + `VOWEL_COLOR_DEFS_TALAM`), and **both** group arrays
(`VOWEL_GROUPS` + `VOWEL_GROUPS_TALAM`, generator + flash cards) — then to
`getSettings()`/`applySettings()`. Keep the vowel **keys** identical across both schemes so the
key-based helpers (`getNikudColor`, All/Main/None) work under either scheme. **Torah Trainer also
needs a matching `.nik-<key>{--nik-c:var(--nikv-<key>);--nik-h:var(--nikh-<key>)}` CSS line** (the
`applyNikkudColors()` loop over `VOWEL_COLOR_DEFS` sets the vars for any new key automatically, but
the CSS class→var mapping is manual).

---

## Trope Color Coding (`torah_trainer.html`)

A second, composable color dimension alongside nikkud coloring: each **word** is classed by its
cantillation **clause family** and, beside it, by its own **mark**. Settings keys (in the
`hebrewTorahTrainer_settings` blob, so no AllTools wiring): `colorCodeTrope` (bool) + `tropeCodingMode`
(`'highlight'` tint by default or `'underline'`, read through `tropeModeKey()`: any other stored value
shows as Highlight and stays stored) + `tropeColorOverrides` (family → hex, validated on
every read with the **strict `TROPE_HEX6_RE`** (`#rrggbb` only, not the looser `HEX_COLOR_RE`) —
imported blobs are untrusted, AND the value takes an appended `59` alpha suffix and seeds
`<input type=color>`, both of which require the 6-digit form) + `tropeColorBy` (`'phrase'` by default or
`'mark'`, read through `tropeColorByKey()`, the same unknown-value rule) + `tropeMarkColors` (mark key →
hex, the same strict check, `getTropeMarkColor`) + `tropeMarksOff` (the mark keys left uncolored while
coloring by mark, in `TROPES` order with any key the page does not know kept after them, read through
`tropeMarkOn()`; one writer, `setTropeMarkOn`, plus the list's Color all / Color none).

- **Color by: Trope phrases or Individual trope.** The Colors tab's `optTropeBy` radios (`#tropeByRow`, shown
  with the pickers while trope coloring is on). By phrase is everything below. By mark, every mark of the
  `TROPES` taxonomy (`js/trope-staff.js`; `TROPE_MARK_KEYS`, its keys and phrase order) has its own color
  (`TROPE_MARK_DEFAULTS_LIGHT` / `_DARK`: marks that stand side by side in a phrase are kept apart, sof pasuk
  and etnachta keep their clause's red and orange, none near the karaoke gold) and a checkbox, so a teacher can
  follow one mark through a reading or color only the marks a class is learning. A word's mark is
  `tropeMarkOf(rawTok)`: the last mark wins as in `tropeFamilyOf`, a pashta written twice (kadma's codepoint
  first) is one pashta, the verse's last word is `sof_pasuk` by position, a maqaf proclitic inherits its
  partner's mark, and the realign path passes `tropeMarkOf` to `tropeRealignFamilies` as its classifier; the
  etnachta split is a clause rule and does not apply. **Every word always carries both classes**
  (`trope-<fam>` and `tm tm-<mark>`), so switching is a body class (`body.trope-by-mark`) and the
  `--tropem-<mark>-bg` / `-line` / `-bar` vars `applyTropeColors()` sets (transparent, and the staff bar the
  uncolored `--border`, for an unchecked mark) — never a rebuild. The class → var lines (`.tm-<mark>` →
  `--tm-bg` / `--tm-line` / `--tm-bar`) are generated once from `TROPE_MARK_KEYS` into `<style
  id="ttTropeMarkVars">` (the `.nik-<key>` idiom without the hand-kept list); every family rule carries
  `:not(.trope-by-mark)` and the mark rules sit beside them at the same `:where()` specificity, on screen, in
  the underline look, under-word transliteration, print and the Trope staff's bars (`staffEnsureSvg` classes
  each `.tu-pbar` with its unit's mark; munach legarmeh is munach). The picker list (`initTropeColorPickers` →
  `initTropeMarkPickers`) shows the marks under their family's heading, a color pick checks its mark, and
  Reset (`torah.confirm.reset_trope_mark_colors`) clears the mark colors and checks every mark. The mark names
  are the Ashkenazi transliterations in both UIs (`tropeMarkNameEl`, `dir="ltr" lang="en"`), as the Trope
  Tutor's chips name them. The copy path reads `tm-<mark>` the same way (an unchecked mark pastes uncolored).

- **The Colors tab's two sections are one list each, and the list is the on/off switch.** Vowel
  color coding is No highlight · Letter · Highlight · Underline (radios `optColorMode`), trope
  color coding No highlight · Highlight · Underline (`optTropeMode`). No highlight writes
  `colorCodeNikkud` / `colorCodeTrope` = `false` and keeps the stored mode (the "Color-code the
  trope" chip turns trope coloring back on in it); the booleans stay the storage because older
  pages, practice links, cloud rows and AllTools files all read them. During a practice link's view
  a pick is one decision (`linkViewClaim`): a look makes both of its list's settings the reader's at
  once, No highlight only the on/off, and the chip, the list's choice of the stored look, claims
  both. `syncFormToSettings` (and
  `syncTropeModeRadios()`, which the "Color-code the trope" chip above the reading also calls)
  is the settings → list half: an unknown vowel mode shows as Letter, the way
  `applyNikkudColors` draws it. Turning vowel coloring on or off re-renders (the `.nik` spans
  exist only while it is on); every other change is a var/class swap. Layout: each list drops
  under its label when it does not fit beside it, no choice breaks mid-label, and the vowel list
  is a 2×2 block (`.tt-color-grid`), because its four English choices need about 321px, more than the
  section's row offers at the default drawer width. The page's
  `.radio-group` radios are visually hidden but focusable (the Trope Tutor's rule, with
  `position:relative` on the group so they scroll with the drawer), so the lists stay
  keyboard-operable like the switches they replaced; the drawer's focus trap skips unchecked
  radios. Every `.radio-group` on the page is a `role="group"` named by `aria-labelledby` from its
  visible label; the two karaoke groups also take the *Karaoke highlighting* section heading
  (`torah.settings.panel_karaoke`, `#lblKaraokeHdr`, on the Audio tab), so their Highlight does not sound
  like the color lists'.

- **Taxonomy**: `TROPE_CHAR_TO_FAMILY` maps codepoints to 7 families (`sofpasuk`, `etnachta`,
  `katon`, `segol`, `revia`, `geresh`, `rare`; ordered defs in `TROPE_COLOR_DEFS` — the single
  source of truth: `TROPE_FAMILIES`, the pickers, the legend chips and the print key are derived
  from it). Sof pasuk is **positional** — the last Hebrew token of each verse (tokenizeHebrew is
  one-verse-per-call); U+05BD is never mapped (Unicode unifies siluk with meteg). **The Etnachta
  clause is half positional:** the etnachta mark (U+0591) is its own family, while mercha, tipcha
  and munach map to `sofpasuk` per mark, and `tokenizeHebrew` then moves every `sofpasuk` word
  before the verse's etnachta word into `etnachta` (the first half leads into etnachta, the second
  into sof pasuk). A verse without an etnachta keeps them all; in a double-cantillation verse
  the last word resolved to `etnachta` splits; a realign desync that stops short of the
  etnachta uncolors those words rather than guess their half. Etnachta's default is orange
  beside sof pasuk's red. Zarqa/zinor U+0598 **and** U+05AE
  both map to `segol` (Unicode names are swapped in the wild). U+05AB/AC/AD (poetic accents)
  deliberately unmapped. Multi-family word → **last** mark wins (`tropeFamilyOf`). The chart is
  a **deliberate per-mark pedagogical approximation**: conjunctives (munach, mercha, kadma,
  darga) serve several clause types in real leining (munach often serves zakef katon/revia), so
  a munach word can show a different family than its disjunctive — known and accepted;
  context-aware clause propagation is a possible future refinement.
- **Detection reads the ORIGINAL verse text** (parallel split zipped by index) so trope coloring
  works with cantillation hidden. `stripNikkud`'s range swallows maqaf/paseq, so the zip is
  guarded by an array-length equality check; on mismatch `tropeRealignFamilies` recovers each
  display word's family by letter-matching (letters are never stripped), bailing to uncolored on
  any desync — no color, never wrong color. The splitter and `data-twi` sequencing are
  untouched — karaoke timing alignment depends on them.
- **Presentation is class-based, never inline styles**: `trope-<fam>` classes on `.tt-word` +
  `--trope-<fam>-bg`/`-line` CSS vars set on `<body>` by `applyTropeColors()` (the chokepoint,
  called at the top of `renderText()`). All trope selectors are **`:where()`-wrapped** at
  (0,1,0) specificity so `.tt-word:hover` and karaoke `.active` always win — keep it that way.
- **The underline look**: `body.trope-underline-fallback` switches words from background tint
  to a thick `text-decoration` clause underline (offset below the nikkud) when the teacher
  chooses Underline, **or automatically by the collision rule**: nikkud coloring on **and** any
  vowel look but Underline (`colorCodingMode !== 'underline'`: Highlight's syllable tints would
  stack with the word tint, and Letter's colored letters measured 1.85–2.1:1 on it; an unknown
  mode draws as Letter) with nikkud shown, whatever the trope list says (the tip says so). The
  one class carries both causes. The translit-under rules read it, and so do the
  legend's swatches, which switch from the tint to the solid `-line` color under it (`--tt-sw-bg` /
  `--tt-sw-line`). The copy path (`_inlineCopyStyles`) never reads it: it applies the same rule to
  the copy's own options and marks (Copy → Nikkud can include vowels the screen hides, or drop ones
  it shows). Print always underlines.
- **Legend** `#ttTropeLegend` sits above `#ttReading`; by phrase its chips come from `TROPE_COLOR_DEFS`, by mark
  one per mark of the reading on screen that is checked (`tropeLegendMarks()`, memoized on the verse array, no
  tip). `buildTropeLegend()` runs from `applyTropeColors` and rebuilds only when the chips it would draw differ
  (`applyI18n` forces it), and swatches read the body vars (the tint, or
  the solid line color while `body.trope-underline-fallback` is set), so theme, picker and look
  changes recolor them for free. It shows only when trope coloring is on **and** a
  reading is loaded (hidden over the empty state). The "Learn the trope names →" link renders
  only when `const TROPE_TUTOR_URL` is non-null — set to `'trope_tutor.html'` since the Trope
  Tutor shipped (see its section below). **A reading drawn in another melody links to the tutor on it:**
  `readingTutorMelody()` names the melody off the loaded reading — `'highholiday'` for the four readings that
  carry `melody:'highholiday'` in `HOLIDAY_READINGS` (custom scope + `holidayKey`, so a range narrowed inside the
  reading keeps it), a holiday's or special Shabbat's haftarah part its own tune (`readingTune`: the Haftarah
  chart, or the Eicha chart for the Tisha B'Av haftarah, whose entry lists `tunes:['eicha','haftarah']` — the
  reading header offers the choice, `tuneChoiceHTML` / `setReadingTune`, kept in `settings.staffTuneChoice[key]`),
  `'haftarah'` for a parasha's haftarah, else null — a chart chosen in the Trope staff panel wins (`tutorLinkMelody()`:
  `staffMelody()` unless that is the year-round chart) — and then the legend shows its melody link
  `#ttTropeTutorLinkM` (text `torah.trope_legend.tutor_link_melody` with `{melody}` from `trope.melody.*`,
  written by `syncTropeTutorLink()`, which `applyTropeColors` and `applyI18n` call) and the reading header adds
  `.tt-hh-link` (`torah.reading.melody_trope_link`) whether or not trope colour is on (screen-only like the
  header; off in fullscreen). Both open `trope_tutor.html?melody=<key>`; the recording chip stays off on a
  haftarah — PocketTorah's haftarah recordings are in that melody. The chant recordings for those readings are
  still PocketTorah's year-round melody, and the header says so: while Chant can play the reading
  (`currentReadingChantable()`), a `.tt-notice-chip` right after `.tt-hh-link` reads
  `torah.reading.hh_chant_chip`, and its tap tip (`torah.reading.hh_chant_tip`) says the day's
  reading is chanted to the High Holiday melody the tutor's staffs show. It carries its own
  `aria-label` (`bindTip` names a chip without one "More information", hiding its text from a
  screen reader); like the page's other notice chip it stays in fullscreen, where the link is left
  off, and is print-hidden. On paper the color→family key travels via the **print
  band** (superseding the older in-flow legend print): `#ttPrintBand`, print-only, in flow
  directly above `#ttReading` (so it prints once, on sheet 1), populated by `buildPrintBand()`
  in the beforeprint handler: range label + compact clause key. The old card's 35%-tint
  (`--trope-<fam>-bg`) swatches collapsed into one grey band on a greyscale copier, so the
  band's swatches use the SOLID `--trope-<fam>-line` ink the printed underlines use (by mark, one chip per
  mark of the legend, in `--tropem-<mark>-line`). **Sheets
  2..N are identified by `@page` margin boxes** (`@top-left`/`@top-right`, Chromium 131+;
  other engines print an unlabelled margin): the range label on the reading's start side and
  a `counter(page) " / " counter(pages)` opposite, fed by four `--tt-print-*` custom properties
  `setPrintMarginVars()` sets on `<html>` in beforeprint and clears on afterprint, with
  `@page :first` suppressing the label on sheet 1 (the band is there). The boxes are pinned
  `direction:ltr` (a Hebrew UI would bidi-reorder "2 / 23"). **Never re-stamp the band with a
  `position:fixed` element at a negative `top`:** Blink stacks page areas contiguously, so each
  sheet's copy paints at the FOOT of the previous sheet, over its last line, and the last sheet
  gets none (measured on 30 PDFs at every margin setting; the receipts are in `loop-findings.md`). The in-flow legend card and
  `.tt-ref-hdr` are print-hidden (the band replaces them on paper); on-screen legend behavior
  is unchanged. The band never prints spuriously — beforeprint hides it when no reading is
  loaded, and its chips render only with trope coloring on.
- **Credits on paper:** the footer is not on the print hide list, so every printed reading and handout ends with the
  shared footer's compact print strip (the credit line, then `.hf-src`: the Hebrew text's and the translation's
  source and licence, as the Tefillah Trainer prints its credits). A last sheet can hold the strip alone (the Trope
  staff layout on Genesis 1:1–2:3): `break-before:avoid` on the footer does not pull a line back across the
  already-split reading wrappers.

---

## Trope Tutor (`trope_tutor.html`)

**The staff engine is `js/trope-staff.js`**, one classic same-origin script this page, the Torah
Trainer and the Trope Atlas load right before their inline `<script>` (plain globals): the `TROPES` taxonomy, the pitch model
(`keySignature`, `motifPitchPos`, `shiftedKey`…), the staff primitives, `layoutPhraseStaff` /
`renderPhraseStaff`, the phrase-file validation, and the reading-staff functions the Trainer's *Trope staff*
layout uses (below). It reads no `settings`, no `I18n` and no DOM but `createElementNS`; a function that
needs a page's state (`tuneShiftVal`, `staffKey`, `noteNameAt`, `renderMotifStaff`, the tune players)
stays in its page. A change to the engine is proved by snapshotting every Learn and Phrases staff's
`outerHTML` before and after (the melody × key × voice × note-names matrix) — the two must be byte-identical
unless the change means to move a note; the reading-staff half the tutor never calls (`tropeUnitsOfVerse`,
`tropeContextsOf`, `tropeChooseFigures`, `tropeBuildReadingRow`, `tropeSubRow`, `tropeSplitSystems`) is proved by
`node scripts/smoke-trope-staff.mjs` instead.

A standalone Learn + Phrases + Drill page for the cantillation marks. **Zero runtime Sefaria dependency** —
it consumes only the pre-built static index plus PocketTorah MP3 streams. Its CSP therefore has
**no `sefaria.org`** (and no `esm.sh`); if a change seems to need either, the design has drifted —
stop and reconsider. Shell (dark mode, tooltips, tour, toast, My Fonts) is copied from
`torah_trainer.html`. **Settings are the last tab**
(Learn | Phrases | Drill | Settings) laid out like the Font Maker's Settings tab: a serif heading per group over a
hairline rule (`.tu-set-title`, the Font Maker's `.adv-group-title` twin: 0.98rem bold, so a group outranks its items), the group's items in a grid (three across, two below 1024px, one below 640px) with small
uppercase item labels, and nothing to collapse — so the page carries no panel-collapse memory. The
groups are names and tradition (primary names, and a pointer to the two Melody dropdowns), sing along (key, voice, note
names, tune speed, play each tune and the sing-back pause — see *Key and voice*, *Note names* and *Tune practice*
below), drill, Hebrew font, and a shared row of progress, your account and about.
There is no header gear; `openSettings()` survives only as `setMode('settings')` for the tools smoke; the *Your
account* group (`#setCloud`, `trope.settings.panel_cloud`)
hosts the shared account status line (`#cloudSavesPanel`). Switching to the tab
re-syncs the controls from `settings`; every control saves on change. Print hides the tab like Drill.
**Focus across rebuilds:** a chip press rebuilds its row (the Learn families, the Phrases groups), and the rebuilt chip
of the same family or group (`data-fam` / `data-group`) takes the focus back; `setMode` hands the focus to the chosen
tab when the switch hides the panel that held it (Next family on the last family, Next group on the last group, Back
to Learn), and a caller that opens something inside the new tab (`openLearnFor`) moves it on.

- **Index**: `data/trope/trope_index.json` — `{v:1, system:"torah", built, tropes:{<key>:[{p,a,w,ref,he,s,e}]}}`
  where `p` = parsha pocket key, `a` = aliyah "1"–"7", `w` = 0-based sung-word index (= timings
  index), `s`/`e` = clip bounds in seconds (**`0` is valid — never `||`-default these**). Built
  offline by **`node scripts/build-trope-index.mjs`** (plain Node, zero deps; `--source=export`
  default = Sefaria's public GCS text export, `--source=api` mirrors the live v3 endpoint; HTTP
  cache in gitignored `source-data/trope-cache/`). The builder excludes any aliyah whose word count
  doesn't match its PocketTorah timings — never a shifted clip. Timings semantics (audio-audited, mirrored in torah_trainer's `loadKaraoke`): a leading `0.0` is word 0's *nominal
  onset*, NEVER a droppable lead-in sentinel; in the two files with one extra timing (Shemot-1,
  Bamidbar-3) the extra value is a TRAILING end-of-last-word marker, dropped before the count
  check. (The old leading-drop rule shifted those two aliyot one word late.) The builder also
  fails loudly on its Genesis 1:1 smoke test. It rewrites `docs/trope_index_report.md`; re-run it,
  commit both files together, AND bump the `?v=` on the page's index fetch (the sw.js `DATA_CACHE`
  matches exact URLs — the `?v=` bump is what refreshes returning users) whenever the taxonomy or
  selection rules change.
- **The Total Torah clip index**: `data/trope/trope_index_totaltorah.json` — `{v:1, system:"torah",
  clips:"totaltorah", built, license, credit, tropes:{<key>:[{p,ref,f,v,w,he,s,e}]}}`, the *Year Round
  [Conservative]* melody's clips: `p` the parasha's pocket key (as the PocketTorah index writes it, so the Learn
  card's parasha link and the drill's same-parasha preference read both alike), `ref` "C:V", `f` the verse file
  (`gen-001-001.mp3`, played from `TT_AUDIO_BASE`), `v` the source video's YouTube id (the permission's per-verse
  link), `w` the clip's first word (= timings index), `he` the sung word (a maqaf compound joined), `s`/`e` in
  seconds — `e` null for the verse's last word, which plays to the file's end (the pipeline cut each verse at the
  next pause). Built offline by **`node scripts/build-trope-totaltorah-index.mjs`** (plain Node, zero deps;
  `--check` proves the committed file is a fresh build) from the Total Torah manifest and timings and the same
  Sefaria export (MAM, the edition the timings were aligned against — asserted), each verse split by
  `tropeUnitsOfVerse` from `js/trope-staff.js` loaded in a vm (piece *i* is timings index *i*; the builder carries
  no copy of the taxonomy); a verse is used only while `verified`, `timingsVerified` and its timings count its words
  plus one, never from the double-cantillation passages, and never a directly recorded verse (Genesis 28:5–6: no video to link to).
  A clip is a sung word carrying exactly one Learn-card mark (munach legarmeh and two-mark words are out),
  0.35–6 s (8 s for rare marks, 15 s for shalshelet — the cantor chants more slowly than PocketTorah's reader, and
  the long marks' length is the lesson), the 0.6–3 s band first, one per parasha per pass spread through the Torah,
  cap 40 per mark, in Torah order. The page validates every entry (`_ttIndexFrom`: the file name and the video id
  against the Trainer's patterns before either reaches a URL or an href) and drops a bad one alone; a bad or missing
  file leaves only that melody without examples (its cards say `trope.learn.tt_examples_unavailable`, the drill
  start `trope.drill.tt_index_not_loaded`, both with the Try again). It rewrites
  `docs/trope_totaltorah_index_report.md`; commit both, and bump `TT_INDEX_URL`'s `?v=` on the page.
- **Melody motifs**: `data/trope/trope_motifs.json` — `{v:1, system:"torah", key, built, license,
  tropes:{<key>:{notes:[{p,d}], verified, source}}}`, where `p` = semitones from B4 (the treble
  middle line: the chart's tonic A4 is `-2`, its low A3 `-14`) and `d` = relative duration 1–4,
  read from the row as `docs/tropepatterns.md` section A says: anything shorter than a quarter
  (a triplet note or a grace note included) is 1, and a longer note, tied notes merged, takes the
  nearest of 2 (quarter), 3 (dotted quarter) and 4 (half). The
  top-level `key` is a major key name (`"A"`); the page draws that signature and spells in-key
  notes without accidentals, so a natural appears only where the chart prints one. A note outside
  the key is spelled by `motifPitchPos`'s rule — raised 1st and 4th, lowered 3rd, 6th and 7th —
  which gives the charts' own spellings: A major's lowered seventh is G♮, and C major writes F♯ and
  B♭.
  **The file is the Learn cards' staff** — the year-round drill plays PocketTorah recordings, not the motifs (a
  motif file sounds the drill only in a melody nobody recorded: *Drill* below) — and it is fetched `?v=6`. **Every shipped entry is `verified:true`,
  hand-transcribed from the printed Ashkenazi cantillation chart recorded in
  `docs/tropepatterns.md`** (each `source` names the chart row it comes from; the row is read onto
  the staff's four values as section A there says — a grace note is a full eighth, since the staff has
  no smaller value (zarka's F♯4 before KA, the D4 each telisha sings T′ on, yetiv's Y′), tied notes are
  one held note, rests drop; pazer holds its two opening D4s as one quarter, the maintainer's
  correction of the print; `geresh_muqdam` has no figure and no entry). **`node
  scripts/build-trope-phrases.mjs` checks both motif files on each run**: they must carry exactly the
  cards section A's table names, each `verified:true`, its `source` naming the table's row, with
  whole-number `p` and `d` 1–4, and each must equal its row reduced as above. It fails on a
  difference, printing the notes the row gives. The pazer correction is applied before it compares,
  and only while row 30 still prints PA D4(e) ZER D4(s): otherwise the build fails with "departure no
  longer applies". To change a motif, fix the row in `docs/tropepatterns.md` first, edit the JSON by hand
  to match, keep `verified:true`, run the phrases builder green, bump the `?v=`, and audition it
  with the card's tune button. Figures longer than eight notes widen their staff, and one reaching
  below A3 deepens it; the card header wraps it below the names (and on a phone a staff too wide for
  its card shrinks to fit, `max-inline-size:100%`).
  **The High Holiday melody is a second file, `data/trope/trope_motifs_hh.json`** (same shape,
  `system:"highholiday"`, `key:"C"` — no signature, so its B♭ and telisha ketana's F♯ draw with their
  accidentals), transcribed from the same book's High Holiday chart for the 21 marks it covers;
  shalshelet, mercha kefula, karnei parah and yerach ben yomo have no entry (they never occur in the
  Rosh Hashanah or Yom Kippur readings). Its one grace note, yetiv's Y′, is a full eighth as in the
  Torah file (A4 A4 G4; the Torah yetiv is B4 B4 A4). It is fetched `?v=4` beside the Torah file and validated the same way,
  each file on its own, so one failing never blanks the other melody's staffs. **The Haftarah melody is a third
  file, `data/trope/trope_motifs_haftarah.json`** (`system:"haftarah"`, `key:"Eb"` — three flats, as Portnoy and
  Wolff print the chart; its sof pasuk comes to rest on C, so the readouts name the relative minor, C minor), which
  the phrases builder **derives** from `docs/tropepatterns.md` section H through section A's Haftarah column on
  every run (never hand-edited; every entry `verified:true` — an entry reads `verified:false` only while its row
  carries `[unverified]`, which no row does), fetched `?v=2` and validated like the others; every mark the chart
  prints has a figure in it (it prints no row for geresh muqdam, karnei parah, shalshelet or yerach ben yomo).
  **Three more files are derived the same way** — `trope_motifs_esther.json` (Esther, section I, `key:"Eb"`),
  `trope_motifs_megillot.json` (Shir HaShirim, Ruth and Kohelet, section J, `key:"C"`) and
  `trope_motifs_eicha.json` (Eicha, section K, `key:"Eb"`) — each holding the marks its chart prints
  (`docs/tropepatterns.md` → A names the row behind every entry), fetched `?v=1` each and validated like the others.
  **The Melody dropdown** (`#tuMelodySel`, at the end of the key bar, which moves between the Learn and Phrases
  tabs with the melody note in `#tuKeyDock` (`setMode`): `settings.melody`, `'torah'` by default, one of
  `MELODY_KEYS` — torah, conservative, highholiday, haftarah, esther, megillot, eicha — through the one writer `setMelody`;
  `syncMelodyNote` sets the dropdown and shows the melody's note span) picks which file draws the Learn staffs,
  which chart the Phrases tab shows, what the tune buttons play and what the drill plays. Its twin on the Drill
  start screen (`#drillMelodySel`, *Drill* below) writes the same setting through the same `setMelody`, so a choice
  there moves the Learn staffs too. The key bar shows once the dictionary has
  loaded; only its key controls (`#tuKeyCtl`) wait for staffs to move, so a melody whose motif file is missing
  can be left (`syncTuneControls`). `MELODY_INFO` is the one table behind it: each melody's file with its
  `?v=` (null for a melody not yet transcribed) and the note span under the bar (the note names the chart and its source — the Avery/Binder charts or
  The Art of Cantillation — so the bar carries no separate credit), whether the key readout names the relative
  minor (haftarah and eicha, whose sof pasuk comes to rest on C: `keyNameText` through `trope.key.name_minor`,
  as the Trainer's staff readout does), whether the Phrases cards have examples (year-round and High Holidays —
  the census reads no other text), whether the chart's closing ends a chapter (the three megillah charts) and
  `drillTunes` — a melody nobody recorded (High Holidays, Haftarah, Esther, the three Megillot, Eicha), whose drill
  plays its chart's tunes (`drillUsesTunes`; *Drill* below).
  Two more fields carry the *Year Round [Conservative]* melody — Cantor Arianne Brown's own, the Total Torah
  recordings' (*Recording sources* below): `clips: 'totaltorah'`, so the Learn examples and the drill's Hear and
  Melody questions come from the Total Torah clip index (`activeIndex()`, `examplesFor(key, melody)`; every other
  melody reads PocketTorah's), and `staffs: false`, no motif file and no phrase rows yet: each card the year-round
  chart prints a row for says so where its staff would be (`trope.learn.no_staff_yet_m`), the key controls stay
  hidden (nothing to move), the Phrases tab shows `trope.phrases.no_rows_yet_m` with no Try again, and the melody
  note names the cantor and Adas Israel. The clips follow the melody at every play: a Total Torah example row
  carries the link to its verse's complete video under its reference (`trope.learn.watch_youtube`, the Trainer's
  `torah.recsrc.watch_youtube` as its title — the permission's per-verse link, a link and never an embed), its parasha link opens the Trainer on that recording for the visit
  (`&reader=totaltorah`), the footer's pinned-English credit `#tuFooterAudioTT` shows through `syncMelodyNote` while
  the melody is chosen, and a drill session snapshots the melody it started under (`drill.melody`, read through
  `drillMelody()`, so a choice made on another tab mid-session never mixes two recordings in one question; the start
  screen's dropdown shows the same setting, and `setMelody` refreshes the screen). *Adding the Conservative rows later* (below) is the recipe for
  the transcription.
  The closing group's title and each closing card's tag name what the closing ends (`closingTitleKey`): an
  aliyah on the year-round and High Holiday charts (`trope.phrases.group_closing`, the card tag
  `trope.phrases.aliyah_end_tag`), the haftarah on the Haftarah chart (`trope.phrases.group_closing_haftarah`;
  a haftarah is read whole), and a chapter and the book on the megillah charts
  (`trope.phrases.group_closing_chapter`); the Haftarah and megillah cards carry their group's title. Any
  other stored value shows the year-round staffs and stays stored (`melodyKey()`), so a newer page's choice
  survives a round trip. **`?melody=<key>`** (the Torah Trainer's links: `highholiday` from a Rosh Hashanah or
  Yom Kippur reading, `haftarah` from a haftarah, a megillah's own melody) shows that melody for the visit only
  — `_melodyOverride`, read once at init, never saved or synced, silent on any other value; the bar shows it.
  Choosing in the bar or on the Drill start screen, or Reset all, replaces it and drops the param with
  `history.replaceState` (the other params and the hash stay), so a reload after a choice does not bring the link's
  melody back. The bar's note
  (`#tuMelodyNote`, one span per melody with its own static `data-i18n`, shown by `syncMelodyNote`) names the
  melody and its chart — it prints with the chart, the dropdown does not; a card whose chart prints no row for its
  mark says so where the staff would be (`trope.learn.no_figure_m`); the staff's aria-label names the melody
  (`trope.learn.motif_aria_m`, `trope.phrases.staff_aria_m`); Settings keeps only a pointer to the two dropdowns
  (`trope.melody.where`); the tour's second step lands on the bar. The motif builder never reads or writes the High Holiday
  file — there are no High Holiday recordings to draft from — so it is edited by hand like a verified
  entry (the phrases builder checks it against its rows), and its `?v=` is bumped on every change.
  **The tune button** (beside the names on every card with a motif) plays the staff as Web Audio
  oscillator tones at the staff's pitch — the written pitch (B4 = 493.88 Hz, the octave children and
  women sing) moved by the Key setting, an octave lower with Low voices (below) — one
  `d` unit = 0.32 s divided by the tune speed (`tuneRate`; *Tune practice* below), lighting each
  `.tu-motif-note` with `.is-sounding` as it sounds; one tune at a time, it stops the clip engine before
  starting and a clip start or a mode switch stops it (`stopTune()`). The highlight re-finds the card by its
  `data-key` on every note, so a language-switch re-render mid-tune keeps working. No new CSP
  origin: it is `AudioContext` only.
  The machine path still exists: **`node scripts/build-trope-motifs.mjs`** `[--force]
  [--only=<tropeKey>]` pitch-tracks (YIN) the same PocketTorah clips the Learn cards play and takes
  the medoid contour across 2–3 examples, writing `verified:false` drafts and rewriting
  `docs/trope_motifs_report.md`; commit both files together and bump the `?v=` exactly as for the
  index above. Three things that make this builder unlike every other script here:
  - **`verified:true` entries are HUMAN work and the default run preserves them verbatim**, extra
    fields (`source`) and the top-level `key` included; with the whole file verified, a default run
    rewrites only the top level and the report. **`--force` re-analyzes verified entries too and
    will silently discard those corrections** — it is the one destructive flag in `scripts/`.
    Prefer `--only=<tropeKey>`, which carries every other entry through untouched. The smoke test
    allows up to sixteen notes per entry (drafts are cut at eight).
  - **It is the ONE builder with an npm dependency** — a deliberate, documented exception to the
    repo's zero-dep rule: MP3 decoding needs `mpg123-decoder` (`npm install` it at the repo root;
    `node_modules/`, `package.json`, `package-lock.json` are gitignored, so nothing is committed).
    Downloads go through `curl` because Node's `fetch` ignores `HTTPS_PROXY`; MP3s cache in
    gitignored `source-data/motif-cache/`, so re-runs are offline and byte-identical.
  - **Its output is CC BY-SA 4.0**, not the repo's license: the hand transcriptions are released
    that way to match, and any machine draft derives from PocketTorah recordings (© Russel Neiss &
    Rabbi Charlie Schwartz). Both the JSON and the report carry the notice; keep it on anything
    derived from them.
  The script exits non-zero if a smoke test fails — never commit its output without a green run.
- **Phrases**: `data/trope/trope_phrases.json` — every row of the six printed charts note for note (41
  Torah, 33 High Holiday + row 20's second setting, 40 Haftarah + the derived closings 40b–40d, 41 Esther,
  39 Shir HaShirim / Ruth / Kohelet + the end-of-book 39a, 38 Eicha), for a staff of a whole reading. The Torah
  and High Holiday charts are the teacher's (Avery/Binder); the other four are *The Art of Cantillation, Vol. 2*
  (Portnoy and Wolff, UAHC Press, 2001), appendices D–G, transcribed in `docs/tropepatterns.md` sections H–K.
  The Phrases tab fetches it (`?v=5`, in `docs/reference/ops.md`'s list — the Torah Trainer's Trope staff
  fetches the same URL); bump that with every rebuild that changes it. The tutor draws the melody the bar
  chooses (`phraseSet()`, any of the six); `PHRASE_GROUPS` orders each chart's rows into its clause groups (a
  row the table does not name joins *More phrases*).
  - It is built by `node scripts/build-trope-phrases.mjs` from the fenced row blocks in
    `docs/tropepatterns.md` sections B, C and H–K, which are **the only hand-edited copy of the notes**,
    and from section A's table (the first table in that file whose header begins `Mark (tutor key)`);
    every other line of the file is prose the builder never reads. Fix a note there and re-run the
    builder, never edit the JSON. Every melody's rows are smoke-tested
    against the builder's per-melody `SMOKE` table (the marks its chart lacks, its key, its range, its
    `[aliyah-end]` rows and the verse endings they close), and a melody marked `derived: true` in `MELODIES`
    has its motif file written from section A's column on every run and checked against its rows like the
    two hand-kept files.
  - Zero dependencies, offline. It writes `docs/trope_phrases_report.md`: every figure of every mark
    in every printed context, and the staff check above.
  - **Shape.** `{v:1, built, license, source, tpq:48, values, melodies:{torah|highholiday|haftarah|esther|
    megillot|eicha:{key, rows}}, figures}`. Each row is flat: `{n, he, tags, notes:[{p, v, t, g?, r?, tie?, a?}],
    syl:[{t, hyphen, unit, from, to}], units:[{k, from, to}], tup:[{from, to, n?}], slur:[{from, to, dashed?}]}`.
    - `p` is semitones from B4, as in the motif files; a rest (`r`) has no `p`.
    - `t` is ticks at 48 to the quarter; a note under a 3 or 6 bracket carries its real (two-thirds) length,
      a note under any other bracket number its written length.
    - `tup` is a printed bracket; `n` is its number when it is not 3 (the `5{…}` over Eicha's revia run, the
      `8{…}` of the Haftarah geresh). `tags` may carry `aliyah-end` (a closing: the end of an aliyah, of the
      haftarah on the Haftarah chart, or of a chapter and the book on the Megillot charts) and `derived` (a closing the chart does not print, built from
      its printed one for a shorter verse ending — the Haftarah rows 40b–40d). `values` includes `64`.
    - Syllables (underlay syllables: the mark's own name, never a Torah word's), marks, triplets and
      slurs are spans of note indices, so a triplet or slur may cross from one mark into the next.
      `dashed` marks a dashed slur (`~~`), which no row prints yet.
    - `figures.<melody>.<mark>` lists each distinct figure as `{refs, prev, next}`: `refs` holds the
      `[row, mark index]` pairs that sing it, and `prev`/`next` the marks printed before and after
      it (`^` and `$` are the row's edges).
  - **Checks.** The builder refuses any line that does not read back exactly as written. It also
    refuses:
    - a missing or doubled row;
    - an unknown mark or value;
    - a Torah F, C or G written without its ♯ or ♮;
    - an accidental the chart never prints;
    - a triplet that is not at least two sounding notes worth three of one value;
    - a tie across two mark lines, from a rest or touching a grace note, and a slur from a rest;
    - a syllable of rests only, or a `-` on a mark line's last syllable;
    - a tag anywhere but right after the row number, or a bracket or Latin letter in the Hebrew;
    - a header whose Hebrew marks differ from its lines, compared one for one (a two-word mark
      name printed with its mark on both words counts once: telisha gedola in this chart, and zakef
      gadol or karnei parah if a print doubles them).

    `--doc` and `--lenient` build a second reading, so they need an `--out` outside `data/` and
    `docs/`. `built` keeps its date when nothing changed, so a re-run is byte-identical. It is CC BY-SA 4.0,
    like the motif files.
  - It reads the **`TROPES` taxonomy** from both carriers, which it requires to be byte-identical, and
    adds `munach_legarmeh`; it carries no copy of the block.
  - **`--census`** is the one networked path. It reads the whole Torah text (Sefaria's public export,
    the same gitignored `source-data/trope-cache/merged-<Book>.json` files and curl fallback as the
    index builder) and the four `melody:'highholiday'` readings parsed from `torah_trainer.html`'s
    `HOLIDAY_READINGS`. It counts every mark-before-mark context against the chart and writes
    `docs/trope_contexts_report.md`; nothing is written until the census passes too.
    - The report names the phrase JSON's sha1 on its Chart line, and a plain run warns when the JSON
      it builds differs (re-run with `--census`). It keeps its own date while its content is unchanged.
    - The aliyot are `data/pockettorah/aliyah.json`'s (the Torah Trainer's), each paired with its
      parasha by its first verse; the report notes the two aliyah ends Hebcal's calendar puts elsewhere.
    - A maqaf compound is one word. The text draws the legarmeh line full-size and a paseq small
      (`<small>׀</small>`): the line after a munach makes it munach legarmeh, and a paseq leaves the
      mark before it as it is. The loader refuses any edition but *Miqra according to the Masorah*,
      and the census fails if no small paseq is found.
    - Genesis 35:22 and the two Decalogues are left out, because they carry two cantillation systems.
    - Its smoke tests: Genesis 1:1's seven marks, 5,846 verses, 122 High Holiday verses, and none of
      the four marks the High Holiday chart omits in those readings.
    - **Real examples.** The same run writes `data/trope/trope_phrase_examples.json` (CC BY-SA 4.0,
      budget 64 KB): up to four places where the Torah sings each chart row. A match is a run of
      consecutive words carrying the row's marks, one mark per word, with no paseq or legarmeh line
      inside it; runs no conjunctive leads into are preferred, and an `[aliyah-end]` row's run ends an
      aliyah while no other row's does.
      - Year-round rows are `{p, a, ref, he, s, e}`: PocketTorah's parasha and aliyah and the clip
        from the first word's onset to the next word's; `e` is `null` at an aliyah's end, where the
        clip plays out. High Holiday rows are `{ref, he}`: PocketTorah recorded only the year-round
        melody. Their aliyah ends are the builder's `HH_ALIYAH_ENDS`.
      - An aliyah is used only when its words and taps agree one for one (a maqaf-joined word takes
        one tap per piece; 375 of 378 do). A run is dropped when its onsets step back, repeat or wait
        over 4 s (10 s where a rare mark is sung), or when it lies in `TIMING_SLIPS`.
      - **`TIMING_SLIPS`** lists the stretches where the taps slip by a word while the count still
        matches: an extra tap in one place and a missing one in another. **`--census --audit-audio`**
        re-derives the table by listening. It downloads every recording once (about 640 MB), decodes
        it with `mpg123-decoder` as the motif builder does, and keeps only a 10 ms loudness envelope in
        the gitignored `source-data/trope-cache/audio-env/`. Nearly every verse opens after a pause,
        and a good tap for a verse's first word sits right beside it. The run fails unless the table
        is exactly what it hears, and unless Bereshit 1 listens clean.
      - Smoke tests: row 1 finds Genesis 1:3 at Bereshit 1 (23.60–26.30 s); row 40 has Numbers 35:5
        alone; only row 41 has `e: null`; Shemini 6 is slipped at Leviticus 11:9; and each of the
        five backward or repeated onsets fails the gap rule.
      - The file keeps its own `built` date while unchanged, and a plain run warns when its rows no
        longer follow the chart. The contexts report's last section lists every pick with its clip
        times: listen to a few before trusting a new build.
    - `docs/tropepatterns.md` → *G. Toward a parasha staff* reads the result.
- **The Phrases tab** (`#phrasesView`) draws that file: one clause group at a time (`PHRASE_GROUPS`, the
  charts' own teaching order, 12 Torah, 11 High Holiday, 12 Haftarah, 12 Esther, 11 Megillot and 11 Eicha groups; a
  row the table misses joins a last "More phrases" group, so every row shows exactly once), in the melody the
  Melody dropdown chooses (a melody with `staffs: false` — the Conservative melody — has no rows and says so).
  - **A card per row**: its number, the Hebrew as printed, a chip per mark (glyph and name in the chosen
    tradition; it opens that mark's Learn card through `openLearnFor`, and hovering or focusing it lights
    the mark's notes, bar and syllables), the staff, and a play button.
    - Munach legarmeh has no Learn card (it is not in `TROPES`): its chip is a plain label, from the
      page-local `PHRASE_LEGARMEH`.
    - The chips row is pinned LTR like the staff, so the chips stand in the notes' order in either
      language.
  - **`renderPhraseStaff(row, opts)`** is full notation and pure: `layoutPhraseStaff` places everything
    around the middle line from the row, `{key, shift}` and (with note names on) the caller's `names` alone,
    and the drawing turns that into SVG with the staff primitives the Learn staff uses. It is the building
    block of the Torah Trainer's reading staff (`docs/tropepatterns.md` → G; *Trope staff* below), which
    passes the options the tutor never does — all default-off, so the tutor's output is unchanged:
    `opts.lyrics === false` (no syllable text; the syllables neither space the notes nor take a line),
    `row.words` (one label per word, `{from, to, w}`: each is centred under its notes and pushes the
    next one clear; their centres come back as `L.words`), `opts.accidentals === 'unit'` (a sign holds
    to the end of its mark's figure, not the row), `opts.layout` (a layout already computed, so wrapping
    and drawing share one), and `famOf(k, ui, rowUnit)`'s extra arguments. It draws:
    - every value and dot, and a rest of any value at its engraved height (`phraseRestGlyph`): a
      hooked rest has a knob per flag, from the third space down (a 32nd's third in the fourth), on a
      stem to the second line (eighth) or the bottom line; a quarter rest spans the middle three
      spaces; a half rest sits on the middle line; a dot rides in the third space. The layout spaces a
      rest by the glyph's own reach (the charts print eighth rests, and the Esther and Megillot charts
      sixteenth rests too);
    - beams per syllable, which break at rests and grace notes and split a run over eight at the
      quarter, with deeper beams and stubs for sixteenths and 32nds; the note farthest from the middle
      line turns a beam's stems;
    - flags, ties, slurs (fitted to clear the notes and accents inside them) and triplets (a bare 3 on
      a beam that is exactly the triplet, else a bracket above);
    - grace notes, small and slashed (row 41's pair is beamed);
    - accents and tenuto lines above the staff;
    - accidentals held to the end of the row, since the chart has no bar lines;
    - the syllables with their hyphens, and a family-coloured bar over each mark's notes;
    - the note names, when shown (*Note names* below), on their own line between the staff and the
      syllables.

    Spacing grows with the log of each note's length and widens for accidentals, dots, flags and
    syllables. A row wider than its card scrolls inside an LTR wrapper, which is also its keyboard stop
    and carries its label.
  - **Examples** (`buildPhraseExamples`, screen only) come from `data/trope/trope_phrase_examples.json`
    (`?v=1`; *Real examples* above), checked like the chart. A row whose marks (`k`) no longer match the
    chart shows *Examples could not be loaded* rather than another phrase's words.
    - Each example's words light every mark in its own word (the Learn cards' `renderMarkedWord`, one
      word at a time), with the parasha and verse as the Learn cards write them.
    - On the year-round melody a button plays PocketTorah's recording of those words through
      `playClip`. It stays pressed until the clip ends or anything stops it (`_pexId`, reset from
      `stopClip`).
    - An `[aliyah-end]` example has `e: null`: `playClip` then sets `_stopAt` to `Infinity`, so the
      seek watcher still heals a snapped-back seek, and the recording's `ended` event closes the clip
      and calls its `onEnd`.
    - On the High Holiday melody the examples are words only, named by their reading (Rosh Hashanah,
      day 1 or 2; Yom Kippur morning or afternoon). The melody banner says there are no recordings,
      and a row the readings never sing says so.
    - On the Haftarah, Esther, Megillot and Eicha melodies a card has no examples block at all
      (`MELODY_INFO`'s `examples`: the census reads the Torah and the High Holiday readings only); the
      melody banner (`#tuMelodyNote`, one span per melody) says so for the Haftarah only.
  - **The tune** is `togglePhraseTune`, on the Learn tune's scale (an eighth is 0.32 s at 1×): ties sound
    as one note, a rest is silent for its whole value and lit while it lasts (the note before it goes
    dark, so nothing looks held through the pause), and a grace note is quick and borrowed from the
    note it leads into.
    No other note is shorter than `PHRASE_MIN_NOTE` (0.1 s at 1×, scaled by the tune speed). The
    chart's 32nds (80 ms at this tempo) and triplet 32nds (53 ms: gershayim's turn, the High Holiday
    segol's run) would blur into one sound, so they are held that long and the tune stretches around
    them. The staff still shows the printed rhythm.
    Both tunes go through `_playTuneCore`, so `stopTune()` stops either, and a clip, a tab switch or a
    settings change stops both. A phrase tune's id is `phrase:<melody>:<row>`; the Drill's tunes (*Drill* below) use
    the same scheduler, with the id `drill:<mark>`.
  - **One key bar.** `setMode` moves `#tuKeyBar` into `#tuKeySlotPhrases` and back above the family
    chips. On the Phrases tab, `syncTuneControls` names the phrase chart's key and waits for that file,
    not the motif file.
  - **Rendering is read-only and lazy.** The tab renders when it is shown, and then only while it is
    showing: through `renderPhrasesIfShown()` beside every `renderLearn()` (melody, key, voice,
    tradition, reset, cloud reread, retry) and in `applyI18n`. The group on screen belongs to the visit
    and is never stored.
  - **Failure.** The file is parsed with `ivritSafeParse` and checked row by row (`_validPhraseRow`); a
    row that does not hold together is left out. A missing or bad file never touches Learn or Drill:
    the tab says so and offers *Try again* (`retryLoadData`).
  - **Print.** Ctrl+P or *Print phrases* on this tab sets `body.tu-print-phrases` and prints
    `#tuPhrasePrintSheet`: every group of the melody, built by the same card builder, in the key on
    screen (the key bar's line prints while the staffs are moved), without controls or examples. From
    any other tab, the Learn chart prints as before.
- **Key and voice** (Settings → *Sing along*, and the key bar `#tuKeyBar`, on the Learn and Phrases tabs). Two fields of the
  settings blob move every staff and its tune; the motif files are never touched.
  - **`tuneShift`** (whole half steps, −6…6, default 0) moves every note of every melody and redraws the
    staff in the key it lands on: `staffKey()` = `shiftedKey(file key, shift)`, which reads the tonic's new
    pitch class off `MAJOR_KEY_BY_PC` (C, D♭, D, E♭, E, F, F♯, G, A♭, A, B♭, B — the fewer-accidentals
    spelling, F♯ for the tritone), and an unmoved chart keeps its own key name. `keySignature` and
    `motifPitchPos` take the new key as they took the printed one, so the chart's chromatic notes keep
    their degree — the lowered 7th and the High Holiday raised 4th — which is why D♭ major writes C♭ and
    F♯ major B♯: respelling them would bend the figure's shape. Every combination was checked note by
    note (spelled pitch = sounding pitch), and at 0 every staff is byte-identical to the unmoved page.
    The deepest staff is the High Holiday melody at −6 (C♯3, four ledger lines; the existing height
    rule deepens it), the highest note F5 (Torah +6), so nothing grows at the top.
  - **`tuneVoice`** (`'high'` or `'low'`, read through `tuneVoiceKey()`: any other stored value shows as
    high and stays stored) never moves a note: Low voices writes a small `8` under the clef (the treble
    clef that sounds an octave down, as men sing the printed chart) and the tune plays an octave lower,
    in a fuller tone — a cached `PeriodicWave` of five harmonics, falling back to the triangle if one
    cannot be built — because a triangle's faint overtones cannot carry A2–B3 through a phone or
    Chromebook speaker.
  - **One writer, one reader.** `setTuneShift(v)` (clamped through `_sliderNum`, like `loadSettings`) is
    called by the Settings slider, the bar's arrows (`stepTuneShift`; `aria-disabled` at the ends so
    focus stays) and both resets; it saves, stops a playing tune (the `setMelody` precedent) and
    re-renders Learn. `setTuneVoice(v)` does the same for the voice. `syncTuneControls()` is the read-only
    half, called from `renderLearn`, `syncFormToSettings` and `applyI18n`, so a melody change (which
    renames the key: +3 is C major on the year-round staffs, E♭ major on the High Holiday ones), a reset,
    a cloud download and a language switch all repaint both controls. It writes no text before
    `_i18nReady`, and the bar stays hidden until then and while the melody's motif file is missing.
  - **Text.** The key name is `trope.key.name` around one of twelve `trope.key.note_*` names (Hebrew: the
    pointed solfège of the page's intro, "לָה מז'ור"); the distance is `trope.key.rel_*` (plural
    `.one`/`.other`). The Settings readout is the signed number ("+3", pinned `dir="ltr"`) so its width
    never moves the slider's track; the note under it and the slider's `aria-valuetext` name the key.
    Only the bar's own buttons write its polite live region (`#tuKeyLive`), so the slider and a
    language switch do not announce twice.
  - **Paper.** The print chart is built by `renderLearn`, so it prints in the chosen key. The bar prints
    only while moved (`.is-moved`: a shift or Low voices), without its arrows and reset, so a moved chart
    names its key and a printed-key chart carries no key line.
  - The recordings (Learn examples and the drill) keep the reader's own pitch; the Torah Trainer's
    chant pitch is the tool for moving a recording.
- **Note names** (Settings → *Sing along* → Note names: Off, A B C, Do re mi). One field of the settings blob,
  `noteNames` (`'off'` by default, `'letters'` or `'solfa'`, read through `noteNamesKey()`: any other stored
  value shows no names and stays stored), writes a name under every note of every staff, on the Learn cards and
  the Phrases tab alike. The data files are never touched, and with names off every staff is byte-identical to one
  drawn without the feature. The Torah Trainer's Trope staff offers the same choice (`staffNoteNames`; *Trope
  staff* → *Note names* below).
  - **What a name says.** `noteNameAt(p, key, mode)` reads a note where the staff writes it: `motifPitchPos`'s line
    or space, and the alteration it sounds (its own sign, else the key signature's), in the key the staff is drawn
    in. *A B C* is that letter with its ♯ or ♭, so C♯ in A major although the signature carries the sharp.
    *Do re mi* is movable do, not fixed do: do is the tonic of the drawn key (the note the key is named after), so a
    staff moved by the Key setting keeps its names, and a note outside the key carries the sign it takes against the
    signature (A major's G♮ is ti♭, the High Holiday C major's F♯ is fa♯). Every staff's names were checked in all
    13 keys: each letter sounds its note, and each syllable names the note's distance from the tonic and never changes
    with the key.
  - **Text.** The syllables are `trope.notes.solfa_1`…`_7` (English do re mi fa sol la ti; Hebrew the pointed דוֹ רֵה מִי
    פָה סוֹל לָה סִי of the key names). A Hebrew syllable's `<text>` carries `lang="he"` and `direction="rtl"`, so its ♯
    or ♭ reads after it. The key bar still names keys in fixed do in Hebrew (לָה מז'ור), so the Settings note says
    that do starts from the note the key is named after.
  - **Where.** On a Learn card the names share one line under the lowest ink (a head below the staff with its
    accidental, or a stem hanging from a note on or above the middle line), the staff deepening to hold it, and the
    staff widens until no two neighbouring names touch (`noteNameWidth` estimates each at its bold width). On the
    Phrases tab `buildPhraseCard` passes `names` to `renderPhraseStaff` (index-aligned with the row's notes; a rest
    has none and a grace note's is smaller). Its layout gives them the line under the staff, moves the syllables one
    line down, and spaces the notes so that a name never touches the one before it. Every name is a
    `<text class="tu-nn">` inside its note's group.
  - **Lit.** Names are `--muted`. The sounding note's name turns `--gold-text` (dark: `--gold-light`) and bold with
    its head, and a Phrases chip lights its mark's names with its notes: colour and weight only, no motion.
  - **Spoken.** While names are shown, the staff's label ends with them (`trope.notes.staff_aria`): the Learn SVG's
    `aria-label`, and the Phrases scroller's.
  - **One writer.** `setNoteNames(v)` saves, then re-renders Learn and, while it shows, the Phrases tab. A tune that
    is playing keeps playing, since the tune finds its staff again at each note. `syncTuneControls()` checks the
    radios. The staffs draw no names before the dictionary has loaded (`noteNamesMode()`, the key bar's rule), and
    `applyI18n` re-renders them in the new language. Both print sheets carry the names, printed muted.
- **Tune practice** (Settings → *Sing along* → Tune speed and Play each tune, and *Slow for learning* on the key
  bar). Three fields of the settings blob shape every tune, the Learn cards' and the Phrases tab's alike; the staffs
  never change, so nothing re-renders.
  - **`tuneRate`** (0.5–1.5×, default 1, clamped by `_sliderNum` on load, read through `tuneRateVal()`) is the
    tunes' own speed: `playTune` and `togglePhraseTune` divide their 0.32 s eighth by it, and so does the Drill's tune
    in a melody nobody recorded (`playDrillTune`, through the same `_motifTimeline`). The recordings keep the
    Drill group's `playbackRate`, which no tune reads. *Slow for learning* (`TUNE_SLOW`, 0.70×) is a toggle button in
    Settings with a twin on the key bar: pressed while the speed is 0.70, back to 1.00 when pressed again.
  - **`tuneRepeats`** (1, 2 or 3, read through `tuneRepeatsVal()`) and **`tuneEcho`** (on only when `true`) make each
    press a practice: the tune plays that many times, and with the sing-back pause each play is followed by the
    class's turn — the staff's listening tint gives way to a dashed frame (`.is-echo`, inset so the Phrases scroller
    cannot clip it) and its notes light again in time with no sound. A breath of two eighths (0.64 s ÷ the speed)
    comes before every part but the first; in it the part before goes dark, and a turn's frame shows at once (its
    lights wait for the breath to end). Any other stored value plays as the default and stays stored.
  - **One schedule.** `_playTuneCore` lays the practice on one timeline and puts it on the clock at once: every
    oscillator in `_tuneOscs`, every light and turn in `_tuneTimers`. So `stopTune()` cancels all of it — the button
    pressed again, a clip, a tab or family switch, a new speed, a print (`beforeprint`, registered before the print
    builders', and the *Print chart* button) — and clears `.is-echo`. `_tuneTurn` says a turn is showing, so a
    re-render mid-turn (a language switch) paints the new staff dashed too.
  - **Spoken.** A turn writes `trope.tune.your_turn` to `#tuTuneLive`, a polite `.vh` region at the top of `<main>`
    (outside the tab views, which hide); the turn's end and `stopTune()` empty it.
  - **Writers.** `setTuneRate(v)` (the slider, its reset and both Slow buttons through `toggleTuneSlow`) saves and,
    since a practice is scheduled whole, stops a playing one rather than let it run on at the old speed.
    `setTuneRepeats` and `setTuneEcho` save only (Settings tab, where no tune plays). `syncTuneControls()` paints all
    of them, both Slow buttons' `aria-pressed` included; the buttons keep one name. The bar's Slow is screen-only.
- **`TROPES` taxonomy** — one `═══`-marked table (26 entries — zarka is a single entry carrying
  both codepoints: key, chars, display, Ashkenazi +
  Sephardi names, family, rare flag) kept **byte-identical** between `scripts/build-trope-index.mjs`
  and `js/trope-staff.js` — the staff engine both the tutor and the Torah Trainer load, which is where
  the tutor reads it from (same convention as the `.ivrit` engine; copy, don't rewrite). Family
  assignment mirrors torah_trainer's `TROPE_CHAR_TO_FAMILY`; family hues mirror
  `TROPE_DEFAULTS_LIGHT/_DARK` — keep both pages' color language in sync. The one difference is
  munach: a card sits in one family, so the tutor's Etnachta clause is munach and etnachta (the
  chart's "munach before etnachta", the figure the munach card sings) and mercha and tipcha stay
  with sof pasuk, while the trainer colors all three by the half of the verse they stand in
  (above). `sof_pasuk` has no chars (positional; siluk = meteg U+05BD, never mapped); `zarka` matches BOTH U+0598 and U+05AE
  (Unicode's swapped names) and displays corpus-dominant U+05AE; `geresh_muqdam` has zero corpus
  occurrences (the Learn card handles example-less tropes).
- **Audio clip engine**: ONE `<audio id="tuAudio">`; `playClip(ex)` resolves the MP3 through `clipUrl` — a
  PocketTorah clip `{p,a,w,ref,he,s,e}` via `manifest[p].audioBase` (URL = `POCKET_AUDIO_BASE +
  encodeURIComponent(audioBase + '-' + a + '.mp3')`), a Total Torah clip `{p,ref,f,v,w,he,s,e}` as `TT_AUDIO_BASE
  + f` once `f` passes `TT_FILE_RE` (`clipFileKey` is `p|a` or `p|f`, the parasha first either way, so
  `pickExample`'s same-parasha preference reads both alike; the CSP's `media-src` carries both hosts, and the element
  has no `crossorigin`, so no CORS is involved) —
  swaps `src` only when the file changes, seeks after `loadedmetadata`, and stops at `e` via
  an rAF watcher + `timeupdate` fallback (the `_verseEndStopAt` pattern; iOS timeupdate is ~4 Hz).
  `playbackRate` (the recordings' speed only; the staff tunes read `tuneRate`) is re-asserted in the `play`
  handler (iOS resets it). Failures add the file to
  `_badFiles` and call `onError` — drills **never dead-end**: substitute example → regenerate
  question (different trope) → skip, with a toast at each step.
- **Rendering is DOM-built** (`createElement`/`textContent`) for all index-derived Hebrew —
  `renderMarkedWord` clusters base letters + combining marks (U+0591–U+05C7) and wraps the hit
  cluster in `.mark-hit`; index strings never pass through `innerHTML`. Glyph tiles render marks on
  the `GLYPH_CARRIER` (`'◌'` dotted circle — one constant; flip to `'א'` if a font floats marks).
  Frank Ruhl Libre has no te'amim or `◌`, so any cluster carrying a mark renders whole (letter +
  nikkud + te'am) from the `'IvritSuite Taamim'` fallback at the end of every `--heb-font` stack
  (`fonts/IvritSuiteTaamim.woff2`); without it every mark is tofu on stock macOS/iOS.
  **The fallback face is built, not downloaded** (*The te'amim fallback face*, below).
  Postpositive/prepositive marks sitting at word edges is **correct**, not a bug — `docs/tropepatterns.md` → G,
  *Where each mark sits*, says which marks and where.
- **Persistence** (no presets, no `.ivrit` engine — AllTools-only backup):
  `hebrewTropeTutor_settings` (tradition ashk/seph, `melody`, `tuneShift`, `tuneVoice`, `noteNames`, `tuneRate`,
  `tuneRepeats`, `tuneEcho`, hebFont, hebFontSize, `tropeBigLetters`, drill-type toggles, `drillScope`, `drillLength`, playbackRate) and `hebrewTropeTutor_progress` (`{v:1, tropes:{key:{r,w}}, families:{}, pbStreak}`).
  Registered in all five AllTools sites in `index.html`; progress imports go through
  `tropeProgressMerge` (r/w/pbStreak = max, families = union). `hebrewTropeTutor_tourSeen` is the
  export-exempt, erase-cleared tour flag.
  `renderLearn` marks the family on screen visited (`families`) and saves as it renders, except under
  `_chartPrintBuild` (the print chart) or `_i18nRerender` (the `applyI18n` re-render) — both read-only paths.
- **Drill**: 5 / 10 / 20 questions per session (`drillLength`, default 10, picked on the drill start
  screen); `drillScope` and `drillLength` are both **validated at read time**, never at load, because
  a settings blob arrives from an AllTools import or a cloud download — and both selects are JS-built,
  so `syncDrillSelects()` rebuilds them from every path that can change the stored value (a language
  switch, a cloud download, a settings reset). Three types (Identify / Hear / Melody) toggleable in settings
  (last one refuses to uncheck **inline**, no alert). Answers sampled weighted by
  `0.35 + (1 − mastery)` (rare ×0.5, no adjacent repeats); questions stable-sorted by clip file key
  to minimize MP3 hops; distractors sampled without replacement, weighted toward same-family ∪
  `CONFUSABLE_PAIRS` (pashta↔kadma etc.) as the answer's mastery rises. Melody choices are two-tap:
  first tap plays, second tap answers.
  - **The melody to drill** is chosen on the start screen (`#drillMelodySel`, *Which melody?*): the key bar's Melody
    dropdown again, one setting (`settings.melody`) and one writer (`setMelody`), so a choice here moves the Learn
    staffs too and drops a `?melody=` link's per-visit choice. It is JS-built from `MELODY_INFO` in the bar's order
    with the bar's labels (`buildDrillMelodySel`, the first of `syncDrillSelects`' three), and `syncMelodyNote` keeps
    its value in step with the bar's without rebuilding it. The line under it (`#drillMelodySrc`, written by
    `updateDrillStart` and named by the select's `aria-describedby`) says what the drill sounds like in that melody:
    PocketTorah's recordings (`trope.drill.src_pockettorah`), Cantor Brown's Total Torah recordings
    (`trope.drill.src_totaltorah`), or the chart's tunes (`trope.drill.src_tunes`).
  - **How many answers** (`#drillChoicesSel`, *How many answers to choose from?*, under the question count): 2, 3 or 4
    (`settings.drillChoices`, one of `DRILL_CHOICES`, 4 by default — two for a first grade), validated on every read
    by `drillChoices()` as `drillLength()` is, and read once per session into `drill.choices`: every question builder asks
    `pickDistractors` for `drillDistractors()` = that count less one, so Identify, Hear and Melody questions all show it
    (a Melody question in a recorded melody can show fewer when a distractor has no clip, as before). It travels with
    the settings row like the question count.
  - **A melody nobody recorded** (`MELODY_INFO.drillTunes`: High Holidays, Haftarah, Esther, the three Megillot,
    Eicha — PocketTorah's reading is the year-round melody, so its clips would drill the wrong melody) plays each
    mark's figure from its own motif file instead, exactly as the Learn card's tune button sounds it (the Sing along
    key, voice and tune speed, `_motifTimeline`), once (`playDrillTune` passes `once` to `_playTuneCore`: no repeats,
    no sing-back turn, no button pressed and no staff lit). `drillSound(key, ex, cbs, melody)` sounds a question's
    own mark — the Hear question's autoplay and its Play the melody button, the Identify question's sound after the
    answer, the feedback's Replay and the review list's ▶ — and picks the clip or the tune from the melody; a tune
    never fails to load, so only a clip reaches `onError`. Each Melody choice's first tap makes the same choice inline
    (`buildMelodyChoices`), where a recorded choice re-picks its own example when its clip fails.
    - A mark is drillable there when the chart prints a figure for it (`motifFor` in that melody's set) and the
      index has a word for an Identify question (`drillableTropes(melody)`), so a mark the chart does not print is
      never asked. The questions show an index example's word only, never play its file: `pickExample` takes any of
      them (`anyFile`), and the session skips the sort by file key, keeping its no-adjacent-repeat order.
    - A chart can sing two marks alike (the festival megillot's munach and mercha, Eicha's etnachta and sof pasuk):
      `pickDistractors(answer, n, byEar)`, asked by the Hear and Melody questions with `byEar`, then offers no choice
      whose figure (`drillTuneSig`, the notes' `p:d` run) equals the answer's or one already chosen. An Identify
      question's name choices keep the twin, which is a fair distractor by sight.
    - A melody whose motif file did not load (loadData leaves it null) cannot drill: the start screen says
      `trope.drill.chart_not_loaded`, keeps *Start drill* locked and shows the Try again, as for a missing Total
      Torah index (`trope.drill.tt_index_not_loaded`).
    - Mastery stays one record per mark whatever the melody, like the Conservative melody's: `recordAnswer` is
      unchanged and the progress blob gains no field.
- **Results screen**: `showResults()` distils the session's wrong answers into `_lastMissed` (first
  miss per mark wins, keeping the clip that was playing and the session's melody, `mel`) and `buildMissedReview()`
  renders that list **read-only** — safe to re-render on a language or font change, it never touches progress. Each row
  offers ▶ (replay the clip, or the mark's tune in `mel`: a melody chosen since never changes what it plays) and
  "Study →" (`openLearnFor(key)`); "Drill these marks" sets
  `_missedPool`, a **one-session answer-pool override** that `startDrill()` consumes on its first
  line, before any bail can return, so it can never leak into the next ordinary drill (no storage
  key, nothing synced, nothing to reset). The button lives inside `#resReview`, so a clean sweep
  hides it with the list. Both mastery grids render `.tu-mcell` as a real `<button>` calling
  `openLearnFor(key)`, which switches `currentFamily`, renders, scrolls to and focuses the card
  (`data-key`) and flashes `.pulse-attn`; it **deliberately marks the family visited** — unlike the
  `_i18nRerender` / `_chartPrintBuild` read-only paths — because the student really is about to
  study it. `setMode('drill')` re-shows the start screen whenever no session is active, so a Learn
  detour from the results screen ends there: the score is gone, but while `_lastMissed` holds marks the chosen
  melody can sound, the start screen repeats their count and "Drill these marks" (`#drillStartReview`, filled by
  `updateDrillStart()`, so a tab switch, a language change, a melody choice and a reset all keep it current);
  `startDrill` leaves the others out of the focused pool the same way, and an ordinary drill starts if none is left.

- **Adding the Conservative rows later.** The *Year Round [Conservative]* melody ships with `staffs: false`: Cantor
  Brown's melody has no printed chart, so its rows are transcribed by ear from the Total Torah recordings when the
  maintainer gets to them. The recipe, in this order: (1) **licence first** — the phrases builder stamps CC BY-SA 4.0
  on `trope_phrases.json` and on every derived motif file, and a transcription of Cantor Brown's melody is not covered
  by the recordings' permission as written, so agree its terms with Adas Israel (or give it its own file and licence
  string) before a row is committed; (2) **the rows and the builder in one commit** — `docs/tropepatterns.md` → L
  holds the 41 row headers to transcribe against; the rows go in as column-0 ```trope-conservative``` fences in the
  grammar of its *How to read this file*, and `scripts/build-trope-phrases.mjs` gets `MELODIES.conservative`
  (`info: 'trope-conservative'`, `derived: true`, `motifs: 'data/trope/trope_motifs_conservative.json'`, the key, the
  row count, `spell` and `rule`) with its `SPELLING`, `SMOKE` and `DEPARTURES` entries and a *Conservative row*
  column in section A's table (an unknown fence info string fails the build, so neither half ships without the
  other); (3) `js/trope-staff.js`: `TROPE_LEARN_ROW.conservative` and `conservative` in `TROPE_MELODIES`, with
  `scripts/smoke-trope-staff.mjs`'s `MELS` and key assertion; (4) `trope_tutor.html`: `MELODY_INFO.conservative.file`
  (the derived motif file with its `?v=`), drop `staffs: false`, `PHRASE_GROUPS.conservative`, the melody note, tip
  and tour copy; `torah_trainer.html`: the `#optStaffMelody` option and its `STAFF_*` sets; (5) the `?v=` bumps —
  `trope_phrases.json` on both pages and the Trope Atlas (one value), the motif file in `MELODY_INFO`, `ops.md`'s list — and `sw.js`;
  then the phrases builder, `smoke-trope-staff.mjs` and the staff snapshot matrix, green.

---

## Trope staff (beta) — `torah_trainer.html`

**Staff ink in forced colours (the Trainer, the Tutor and the Atlas).** A staff's ink is `currentColor`, and each page
sets `color: var(--text)` on the staff's SVG — a colour an SVG sets for itself is never replaced by forced colours, so
each page's `@media (forced-colors:active)` block ends by naming the staff rules again: the SVG `CanvasText`, the
note-name letters `CanvasText`, the highlighted and the sounding note `Highlight` (its head's outline `CanvasText`),
the family bars `GrayText`, dark twins named by specificity. A new colour rule inside a staff gets its twin there, or a
contrast theme that disagrees with the site's stored light / dark choice draws it in the wrong theme's colour.

A fourth Layout (`settings.layout === 'staff'`, the radio beside Page view on the Text tab's Layout row, with the
suite's `.beta-tag`): the
reading drawn on a music staff, a verse at a time, the words under their notes. Engine: `js/trope-staff.js`
(above); data: `data/trope/trope_phrases.json`, fetched lazily on the first staff render with the **same `?v=`
the tutor uses** (`STAFF_PHRASES_URL`; bump both together) through `ivritSafeParse` + `_phraseSetsFrom`, which
validates each of the six melodies' rows on its own (`TROPE_MELODIES`: torah, highholiday, haftarah, esther,
megillot, eicha; a row with a value `PHRASE_VALUE` does not list is dropped, so the table carries every value the
file uses, the Megillot chart's `64` included). Design: `docs/tropepatterns.md` → G; its
*What the syllable data must carry* and *From a figure to a word* are the contract for the syllable placement the
beta leaves open.

- **From text to notes.** `tropeUnitsOfVerse(v.hebrew)` reads the verse's marks on the Trainer's own split
  (`/(\s+|־)/`: one *piece* per Hebrew-bearing token, the way `tokenizeHebrew` emits `.tt-word`s): a maqaf
  joins the next piece to the cell (one sung word), a repeated mark counts once (this text writes a doubled
  pashta, segol, zarka or telisha as two of the same sign), a kadma glyph on a word that also carries pashta is
  read as a double pashta's first half, not a kadma (some editions write it so; this text never does), the last
  cell takes `sof_pasuk`, a `׀` token after a munach makes
  it `munach_legarmeh` (**a paseq prints the same and cannot be told apart in the API text — accepted for
  the beta**), and an unmarked cell sings with the cell after it. `tropeContextsOf(set)` indexes every
  printed figure by the marks before and after it; `tropeChooseFigures` picks one per unit — a connecting
  mark by the mark it leads into, else the pause its chain reaches; a pausing mark by its neighbours; then
  the Learn card's row (`TROPE_LEARN_ROW`, § A's table — one column per melody, which the phrases builder checks
  against the table on every run); then the mark's first figure; a mark the High Holiday chart lacks falls back
  to the year-round chart (the four Portnoy–Wolff charts stand alone) — and the last verse of a PocketTorah
  aliyah (`staffIsAliyahEnd`, from `aliyahLookup`'s `endC/endV`), of a haftarah or a custom range (`staffIsRefEnd`:
  the `C:V` the reading's ref ends with, `refEnd`, so a two-part haftarah closes at its second part's end), or of
  a megillah's chapter or book (`staffMegillahEnd`),
  takes the `[aliyah-end]` closing whose marks end it — the longest, and between two of one length the one
  `opts.closingRow` names (the Megillot chart's end-of-book 39a beside its end-of-chapter 39).
  `tropeBuildReadingRow` stitches the picks into one row in the phrase file's shape (each figure's own
  syllables, which carry the beaming; a triplet or slur only when it lies inside one figure) plus `words`,
  one per cell; `tropeSplitSystems` wraps it between words to `#ttReading`'s width (with `opts.namesOf`, at the
  width each system is drawn at with its note names).
- **The melody** is `staffMelody()`: the Trope staff panel's Melody dropdown when a chart is chosen there
  (`#optStaffMelody`; `settings.staffMelody`, `'auto'` by default — `staffMelodyChoice()`; `setStaffMelody` its one
  writer; it travels in a practice link like the other staff looks; while a chart is chosen the header's Tisha B'Av
  tune choice hides and, when Chant can play the reading and the chart is not the recording's melody, a
  `torah.reading.staff_chant` chip says the recording sings its own), else `readingTutorMelody() || 'torah'`: the
  four High Holiday readings draw
  the High Holiday chart, a haftarah (`currentReadingCtx.isHaftarah` — the haftarah scope is the only Nevi'im
  text the page shows: practice links and the Custom range picker accept the five Torah books only) the
  Haftarah rows (a holiday's or special Shabbat's haftarah part the same, the Tisha B'Av haftarah the Eicha rows
  by its tune choice), everything else the year-round chart; the key is `shiftedKey(set.key, staffShift)` — the
  Haftarah and Eicha rows are printed in E♭ (three flats) and their sof pasuk comes to rest on C, so the drawer's
  readout names the relative minor, C minor (`STAFF_MINOR_SETS`, `staffKeyText` through `trope.key.name_minor`);
  Low voices draws the 8 under every clef. **The four Portnoy–Wolff charts stand alone** (`STAFF_STANDALONE`):
  `staffSetName()` never falls back to the Torah chart for them (no rows for the tune in the file → the words
  alone and the `no_haftarah` chip, "Tune unavailable"), `fallbackCtx` is null, and the reading's last verse
  takes their `[aliyah-end]` closing through `staffIsRefEnd` — the C:V the reading's ref ends with (`refEnd`),
  never `staffIsAliyahEnd`'s Torah aliyah ends; a holiday's Torah text and a custom range close at the containing
  parsha's PocketTorah aliyah ends and at their own last verse. The rows are a transcription of Portnoy and
  Wolff's charts (`docs/tropepatterns.md` → H–K); the header's `haftarah_beta` chip shows only while a row of the
  tune carries the `unverified` tag, which none does — the mechanism stays for a future row read in doubt.
- **The markup contract.** `renderStaffView` mirrors `renderInterlinear`'s verse shell — `.tt-verse[data-vk]`,
  the bulk checkbox, `.tt-verse-num`, Read / Chant / **Tune** / Loop / Copy — then `.tt-staff-rows` holding
  one `.tt-staff-sys` per system (`data-svk` = its verse, `data-sys` = its index — **never `data-vk`**, which
  every verse consumer walks: the custom-reading word map in `updateKaraokeWordRefs`, click-to-seek's
  `hebWordIndexInVerse`, the verse observer, bulk select — so a system carrying it was read as a verse, and
  the map lit a later system's words together with the verse's first ones): an SVG (or its `aspect-ratio`
  placeholder, either `--tt-sys-w` wide — the SVG's share of the system's box) over `.tt-staff-words.tt-heb`,
  a row of absolutely placed `.tt-staff-cell`s (`left` in percent of the box, `dir="rtl"` inside) each holding
  its word's piece span(s) — **the very `.tt-word[data-twi]` spans `tokenizeHebrew` emits**,
  collected through its optional `sink` argument, one per piece in reading order, inside `.tt-heb`, inside
  `[data-vk]`. So `updateKaraokeWordRefs`, click-to-seek, `hebWordIndexInVerse`, the rover, the verse
  observer, bulk select and the copy path work unchanged; **never special-case the staff in a `.tt-word`
  consumer.** Every verse's staff is dropped for its interlinear Hebrew row — never a misaligned staff —
  when the data is not there yet (a header chip; the render re-runs on arrival) or failed (chip + Try
  again), for a haftarah only while the loaded file has no Haftarah rows (chip), for a double-cantillation verse
  (`STAFF_DOUBLE_CANT`: Genesis 35:22, the two Decalogues), and when the marks' piece count disagrees with
  the page's.
- **Widths** are measured (canvas `measureText`) in the computed font of two hidden probe spans outside
  `#ttReading` (Hebrew at `--tt-heb-size`, Latin at `--tt-translit-size`), memoized by font + text, so the
  layout spreads figures apart for a long word. The systems are wrapped to `#ttReading`'s width, so
  `staffRelayoutSoon()` re-renders (debounced, this layout only, only when the width really changed, never
  under a playing tune or chant — it waits for the stop or pause) from a `ResizeObserver`, `fonts.ready`,
  the fonts' `loadingdone` (a My Font arrives late), `setHebFont` and `setFontSize`. The memo is keyed by the
  font's name, not its load state, so `fonts.ready` and `loadingdone` first call `staffRemeasure()`: it re-takes
  every width remembered in the probes' current fonts (dropping the rest) and the re-wrap runs only when one moved —
  a width taken in the fallback before the face arrived never outlives it, and a load that changes nothing
  (the UI's faces, a face the words already had) re-renders nothing. `staffInitWatchers` reads `fonts.ready` in
  the task after init's (a timer of 0): the read brings the page's style up to date, and init calls it before the
  reading's Sefaria request goes out; nothing is measured before the first staff render, so the wait loses nothing.
- **A system's box and its scaling.** Each `.tt-staff-sys` is a size container (`container-type:inline-size`)
  whose box is the system's natural width on screen; `.tt-staff-words` restates `--tt-heb-size` and
  `--tt-translit-size` in `cqw` of that box (`staffFontPx` — at full width they equal the page's sizes, so the
  screen is unchanged), and the SVG and the cells' `left` are shares of it. A box drawn narrower than its
  container — `max-inline-size:100%` — therefore shrinks its SVG, its cells and their words by the one factor,
  never colliding the words (the Playwright recipe's print emulation cannot show the difference: the resize
  observer re-wraps a live page; `page.pdf()` fires the print events). Without `cqw` support (`STAFF_CQ`) the
  vars are not written and the words keep their size.
- **Paper.** `beforeprint` (`staffPrintEnter`, before `staffEnsureAllSvg`) re-renders once with `_staffPrintWrap`
  on: the systems are wrapped to `STAFF_PRINT_W` (a landscape Letter sheet's reading width at Chrome's default
  margins; A4 landscape is wider) and every system's box is that wrap (a one-word system wider than it keeps its
  own), so a landscape sheet prints them at full size and a portrait one scales the whole page by one factor
  instead of squeezing only the wide systems. The flag lives only around that render; `staffAfterRender` notes
  in `_staffPaperShown` whether the screen holds the paper wrap, `afterprint` (`staffPrintExit`) renders the
  screen wrap back while it does — except under a handout, whose own exit render (its listener runs after) is
  the screen's — and any other render (a resize, a handout exit that beat `afterprint`) is the screen's too, so
  a browser that never fires `afterprint` heals on its next relayout. The handout's geniza marker rides inside
  the reading, so every render on that path is bracketed by `genizaMarkOut` / `genizaMarkIn`. The handout's
  Large / Extra large sizes reach the text layouts only: the staff's words are measured and sized at the
  screen size.
- **Words.** The Translit switch (the Text tab's *Show transliteration*) drives the Latin line here too: with it on, the cells are `tokenizeHebrew`'s
  under-word cells (`.tt-wh` + `.tt-wtl`) whatever the placement radios say (a separate transliteration row
  would duplicate the `.tt-word[data-twi]` spans; the Transliteration section's note on the Text tab says so in this layout), so
  `body.translit-under` is on and `karaokeFollowEffective()` is `'hebrew'`. `staffWords` is the sub-choice under
  the switch — `'both'` (the Hebrew with its Latin line) or `'translit'` (the Latin line alone;
  `body.staff-words-translit` hides `.tt-wh`); a stored `'hebrew'` (the retired third choice) reads `'both'` and
  stays stored. A dead library falls back to the Hebrew with the existing chip, and the handout, which turns the
  switch off, prints the Hebrew alone. The Translation switch (the Text tab's *Show translation*) adds the verse's translation under its systems
  (`.tt-verse-row > .tt-translation`, no row label, left-aligned to the notation, sized by `--tt-english-size`).
- **Lazy SVG.** Layouts are computed for every verse at render (they place the words); each system's SVG is
  drawn by `staffEnsureSvg` when an `IntersectionObserver` sees it near the viewport, when the tune or the
  chant highlight reaches it, and all at once in `beforeprint`. A 146-verse reading lays out in ~130 ms.
- **Tune** (`staffTune(vk)`, the header's *Play tune* = `staffTuneAll`): the verse's notes as oscillator
  tones by the tutor's rules (an eighth is 0.32 s ÷ `staffTuneRate` — the drawer's Tune speed slider, mirrored by
  the audio bar's Tune row in this layout under `body.layout-staff`, one writer `setStaffTuneRate`, read at the
  tune's next play; ties one note; rests silent; a grace
  note quick and borrowed; nothing under `STAFF_MIN_NOTE`; B4 = 493.88 Hz moved by the key, an octave down
  in the 5-harmonic wave with Low voices), on its own lazily created `AudioContext`. Each note lights
  `.tu-pn.is-sounding` (the system `svg.is-playing`) and its word's spans take `.active` — the teacher's
  karaoke style. `stopStaffTune()` is the one exit and is called wherever another sound starts (`speakVerse`,
  `chantVerse`, `startLoop`, both seeks, `chantHolidayWord`, Read all, Chant all, `toggleAudioPlay`, the
  element's `onplay`), by `renderText`, the handout and `beforeprint`; `staffStopOthers()` is the reverse.
  The verse's Tune is a toggle: `aria-pressed` says it is playing and its name stays "Play the tune of verse
  …" (the icon turns to stop). *Play tune* is not one: like *Chant all* it carries no `aria-pressed`, and its
  label says what a press does (*Play tune* / *Stop tune*).
- **Chant** is untouched: `paintKaraokeIdx` additionally calls `staffPaintPiece(twi, on)`, which lights
  `.is-hl` on every `.tu-pn` / `.tu-pbar` of the unit(s) of the sung piece's cell (`_staffUnitsByTwi`,
  rebuilt by `staffAfterRender`) — the whole figure, by section; `clearKaraokeHighlight` clears it. In a
  custom or holiday reading (the word map keyed by verse) the sung word lights alone, because only the
  `.tt-verse` is a `[data-vk]`.
- **Colour.** The bar over each figure takes the piece's Trainer family (positional etnachta / sof pasuk
  halves, from `tokenizeHebrew`'s sink) and is coloured only under `body.trope-on`; the words are coloured,
  underlined and hovered by the reading's own rules. The SVG's class names are the engine's (`tu-pstaff`,
  `tu-pn`, `tu-pbar`), rescoped under `.tt-staff-sys`.
- **Settings** (`DEFAULTS`, clamped in `loadSettings`, read through `staffWordsKey` / `staffShiftVal` /
  `staffVoiceKey` / `staffNoteNamesKey` / `staffRateVal`; one writer each: `setStaffShift`, `setStaffVoice`,
  `setStaffNoteNames`, the Words radios, `setStaffTuneRate` (the drawer's slider, the audio bar's Tune row and
  the reset); `syncStaffControls` the read-only half, also from `applyI18n`): the drawer's *Trope staff* section on the Audio tab — Words, Key (−6…+6; the readout names the key with the
  tutor's `trope.key.*` strings), Voice, Note names, Tune speed. Words, key, voice and note names ride the
  practice link (`LINK_DISPLAY`); the speed syncs in the blob like `karaokeRate` and never travels. The systems are pinned `direction:ltr` in both UIs (notation), and the
  rover's arrows follow the notation there (`onReadingKeydown` flips `delta`) — unless the Direction below is Right to left.
- **Direction** (`staffDir`: `'ltr'` or `'rtl'`, read through `staffDirKey()`; an unknown stored value reads left to right
  and stays stored; one writer `setStaffDir`; the Direction radios in the section; it rides the practice link). Right to
  left is the mirror image, the Hebrew's reading order, as some Hebrew music is printed: `renderStaffView` marks each
  system `.is-rtl`, `staffEnsureSvg` passes `rtl: true` to `renderPhraseStaff`, and the engine draws the row as usual
  inside a `<g class="tu-rtl" transform="matrix(-1 0 0 1 W 0)">` that reflects it about the row's middle, then turns
  every `<text>` (the clef, the 8, the signature and accidentals, the triplet 3, the names, the syllables — collected
  through `_textSink` while it draws) and every rest back upright about its own x, a start-anchored glyph anchoring at
  its end so it keeps its side of the note. The page places each word cell at the mirrored share of the box
  (`natW/boxW − share`), a mirrored system hugs the right edge (`.tt-staff-sys.is-rtl { margin-inline-start:auto }`),
  and the rover's arrows follow the Hebrew. Without the option the engine's tree is byte-identical (the tutor never
  passes it; its Learn and Phrases staffs snapshot the same across melody × key × voice × names, and
  `smoke-trope-staff.mjs` has the rtl case). Tune, chant highlight, click-to-seek and print are untouched: they are
  class- and `data-twi`-based, and the paper render is the same render.
- **The melodies' names.** The maintainer identifies the teacher's charts (the year-round and High Holiday charts) as
  the Avery/Binder (Reform) melody; the Haftarah, Esther, Megillot and Eicha rows are transcriptions of *The Art of
  Cantillation, Vol. 2* (Portnoy and Wolff, UAHC Press, 2001); and PocketTorah's recordings are a Reform
  melody (named only as "Reform", never by a cantor's name). Both pages say so where the staffs and the recordings are: the Trainer's Trope staff
  section (`torah.staff.melody_credit`) and Audio speeds & pitch section (`torah.audio.recording_credit`), both on
  the drawer's Audio tab, audio-bar credit
  (`torah.audio.recording_melody`) and High Holiday recording chip; the tutor's Learn intro, the melody note
  under the key bar (one span per melody, each naming its chart's source) and the Settings note, example play
  buttons, FAQ and footer credit. The Trainer's second recording source, Total Torah (*Recording sources* below), is
  Cantor Arianne Brown's own Conservative melody — named as its own tradition where it plays (the audio-bar credit, the
  Audio tab's credit, the reading header's chip), never as PocketTorah's and never as the charts' — and the PocketTorah chips stand
  down while it plays. The tutor's *Year Round [Conservative]* melody is that recording's: its option label names only
  the tradition, and its melody note, the example rows' video links, the footer credit, the Learn intro, the Settings
  notes and the FAQ name Cantor Brown and Adas Israel — never PocketTorah's melody, never a chart.
- **Note names** (`staffNoteNames`: `'off'`, `'letters'`, `'solfa'`; an unknown stored value shows none and stays
  stored). The tutor's option for the reading: `renderStaffView` builds `namesOf`, a callback giving a row's names
  index-aligned with its notes (a rest has none) from `staffNoteNameAt` — the tutor's `noteNameAt` kept page-local,
  because the engine reads no `I18n` and the tutor's copy shares the global scope — and hands it to
  `tropeSplitSystems` (so a system is wrapped at the width it is drawn at once names widen it) and to each
  system's `layoutPhraseStaff`; `renderPhraseStaff` then draws the `<text class="tu-nn">` from the layout and the
  system's height follows `L.lyricY`. Do re mi waits for the dictionary (`staffNoteNamesMode`: `'solfa'` reads
  `'off'` until `trope.notes.solfa_1` is there; `applyI18n`'s re-render brings it, and a language switch moves it —
  except while Chant, a loop or a clip plays, when `applyI18n` skips the re-render and the names, like the rest of
  the reading, follow at the next `renderText`).
  The names are `--muted`, gold while their note sounds (the tune's `.is-sounding`) or is chanted (`.is-hl`), and
  print muted; the SVG stays hidden from assistive tech, so no spoken list is built.
- **Known beta limits** (said in the section's note): a word sits whole under its figure (no syllable
  placement: `docs/tropepatterns.md` → G, *From a figure to a word*, is the rule it will follow and *What the
  syllable data must carry* the data it waits for); a context the chart never prints takes the nearest figure; a
  triplet or slur cut at a
  figure's edge draws by value; a sheet narrower than the print wrap (portrait, wide margins) prints the
  staff smaller than the chosen size, uniformly.

---

## Traditions — the other charts (`docs/trope-traditions.md`)

Twenty more charts a teacher may choose instead of the six: the common (Lithuanian) melody's Torah and haftarah charts
(`cons_torah`, `cons_haftarah`), Spiro's High Holy Day chart (`spiro_hhd`) and seventeen columns of the *Jewish
Encyclopedia*'s cantillation tables (`je_*`: Western Ashkenazi, Spanish & Portuguese, Moroccan, Syrian, Baghdadi and
Reuchlin's 1518 notation; the Torah, the haftarah, the High Holy Days, Esther, Eicha and the festival megillot). They came
from the "Ta'amei HaMikra Trope Atlas", transcribed from scans with AI help; the atlas's six shared charts matched
`docs/tropepatterns.md` note for note and are not repeated.

- **Data.** `docs/trope-traditions.md` is the only hand-kept copy: a ```` ```trope-system <id> ```` block per tradition
  (`group` — the reading: `torah`, `haftarah`, `hhd`, `esther`, `eicha`, `megillot`; `key`; `rows`; `underlay`;
  `accidentals`; `lacks`; its names; `source`; `license`; `note`) and a ```` ```trope-row <id> ```` block per row, in
  tropepatterns.md's grammar with the extensions its *How to read this file* lists (`,opt` a pickup in parentheses,
  `,fermata`, mixed-case syllables, a `src:` line, `3!{ … }` a printed 3 that is not a triplet, `underlay: names` for
  the JE tables, whose sign name the builder writes, spanning its sign). `scripts/build-trope-phrases.mjs` builds them
  into `data/trope/trope_phrases.json` beside the six (schema still `v:1`; the six's objects untouched), each melody
  carrying `group`, its names, `source`, `license`, `underlay`, `chroma` (below) and `fp`, and checks each: its row
  count, the marks it `lacks`, the signs it prints, one spelling per pitch, and that the staff engine (loaded in a vm)
  draws every note as the row writes it. The figure index covers them like the six.
- **Spelling.** `motifPitchPos(p, key, chroma)` spells a chromatic degree by the charts' rule (raised 1st and 4th, lowered
  3rd, 6th and 7th) unless the tradition's `chroma` says otherwise: `{"8":[4,1]}` — the raised fifth, G♯ in C, D♯ in G
  — in six JE columns. The builder derives it from the rows' spellings; `layoutPhraseStaff`'s `opts.chroma`, the tutor's
  `noteNameAt` and the Trainer's `staffNoteNameAt` take it, so a staff moved by the Key setting keeps the degree (G♯ in
  C is B♮ in E♭). Without it every staff is byte-identical to before.
- **The gate.** `data/trope/trope_approvals.json` lists every tradition on a line of its own — `false`, or the 12-digit
  fingerprint the maintainer approved — and the builder fails if it misses one or a value is malformed. The fingerprint
  is the first 12 hex digits of SHA-256 over `{key, chroma, rows}` exactly as the JSON holds them (the builder writes it
  as `fp`; the pages compute it themselves with `tropeSystemFingerprint`, WebCrypto), so an edit to an approved
  tradition's rows hides it again until it is re-approved. A page offers a tradition only while the two agree, or on a
  `?preview=traditions` visit (read once, never saved or synced), which offers the rest marked *Unverified
  transcription* (`shared.trad.unverified`). The approvals file has no `?v=`: `sw.js` serves it network-first, so an
  approval is live once deployed; offline, the last copy fetched (kept in the version-independent data cache, so a
  deploy's `VERSION` bump does not drop it), else nothing (nothing approved).
- **Review.** `trope_review.html` (unlisted, `noindex`, English, in check-i18n's `SKIP_HTML`; not in the sitemap,
  `llms.txt` or `CORE_ASSETS`) draws every row of every tradition on a staff beside its source, its `src`, its doc line and
  what to check (chromatic notes as drawn, `3!` brackets, pickups, fermatas). Its **Approve** names the approvals
  file's line and the text to put there. An approval is the maintainer's commit, never a session's.
- **Trope Tutor.** `registerTraditions` (in `loadData`, after the phrase file and the approvals) appends one
  `MELODY_INFO` row per offered tradition (`trad: true`, `group`, `drillTunes`, `note: 'tuMelodyNoteTrad'`) and its id to
  `MELODY_KEYS`, so `settings.melody`, `setMelody`, `?melody=` (a tradition's id is kept as read and counts once offered)
  and every melody path take it; a stored id the page does not offer shows the year-round chart and stays stored.
  - Both melody selects stay exactly as before while no tradition is offered; with one, `_fillMelodySel` builds an
    `<optgroup>` per reading (`TROPE_TRAD_GROUPS`' order, `trope.melody.group_*`), each opening on its default chart.
  - A Learn card draws the mark's first figure (`tropeFirstFigure` → `tropeFigureRow`) in full notation, class
    `tu-learn-pstaff`, labelled `trope.learn.motif_aria_m` with the tradition's name; its tune is `_phraseTimeline`
    (shared with the Phrases tune; a fermata holds `PHRASE_FERMATA` times its value). A mark the tradition lacks says
    `trope.learn.no_figure_trad_m` and offers, behind a button with `aria-expanded`, the figure of its reading's default
    chart (`TROPE_GROUP_BASE`), else the year-round chart's, captioned (`trope.learn.base_caption_m`); which are open is
    the visit's only.
  - The Phrases tab shows its rows as one group (`trope.phrases.group_all`), with its `chroma`; the drill plays its
    figures (`playDrillTune`, `drillTuneSig`) and asks only the marks it prints.
  - `#tuMelodyNoteTrad` (`fillTradNote`) names it, what it lacks (FSI/PDI-isolated names), the JE tables' sample
    contexts, and its source pinned English, with the badge while unverified; Settings → *Tradition sources*
    (`renderTradSources`) lists every offered one; `#tuPreviewBanner` shows on a preview visit.
- **Torah Trainer.** `ensureStaffData` loads the offered traditions into `STAFF_TRAD` and beside the six in
  `STAFF_SETS` / `STAFF_CTX`. `settings.staffTradition` is `{reading group: id}` (the `staffTuneChoice` model; one writer,
  `setStaffTradition`; travels in a practice link through `_linkTradMap`, shape only); `staffTradChoice()` is the chosen
  one while offered for `staffMelody()`'s group, and `staffSetName()` returns it first.
  - The Trope staff section's Tradition row (`#rowStaffTradition`, `syncStaffTradition`) shows only while the reading's
    group has an offered tradition: its default chart and its traditions, rebuilt only when that list or the language
    changes; the chosen one's source line under it; `#staffTradSources` lists every offered one.
  - A tradition draws with `tropeChooseFigures`' `fallbacks` (its reading's default chart, then the year-round chart)
    and `tropeBuildReadingRow`'s `main`, so a borrowed figure's unit carries `fb` and its bar is drawn dashed
    (`.tu-pbar.is-fb`); the header names those marks (`torah.staff.trad_fallback_chip.*`), shows the unverified chip,
    and the recording chip (`torah.reading.staff_chant_chip`) says Chant sings its own tune. Each verse's
    `.tt-staff-rows` is a `role="group"` named `torah.staff.rows_aria_m`. The verse Tune holds a fermata. The Tutor
    links carry the tradition's id (and `preview=traditions` while it is unverified).
- **Approving one:** open `trope_review.html` (served from the repo root), compare each row with the source, press
  Approve, and make the one-line change it names in `data/trope/trope_approvals.json`. **Correcting a note:** edit its
  row in `docs/trope-traditions.md`, run the builder, bump `trope_phrases.json`'s `?v=` on both pages, the Trope Atlas and the
  review page and `sw.js`'s `VERSION` — the fingerprint changes, so the tradition needs approving again. **Adding a
  tradition:** a new `trope-system` block and its rows, its line in the approvals file (`false`), its
  `shared.trad.<id>` name (EN + HE) in `locales/ui-strings.csv`, its row in the Trope Atlas's `SYSTEMS` with its
  `atlas.sys.<id>.*` strings (*Trope Atlas* below), then the same rebuild and bumps.

## Trope Atlas (`trope_atlas.html`)

A reference page, reached from the hub's *Trope Atlas* tile (in the *Torah & trope* group, beside the Tutor's) and
listed like any tool page (the sitemap, the hub's `ItemList` and
`SiteNavigationElement`, `CORE_ASSETS`, its own `WebApplication` and `BreadcrumbList` JSON-LD): every cantillation sign
of the 21 books with its Hebrew, Ashkenazi and Sephardi names, Unicode, rank and role; one figure per sign in every
offered melody (the melody table, a grid or stacked cards); every row of one melody at a time (the phrase browser,
grouped by clause); the poetic (אמ״ת) signs; how to read the staffs; the sources. It began as the standalone "Ta'amei HaMikra Trope Atlas" the
traditions were imported from, and was rebuilt on the suite's own pieces, so it holds **no notes of its own**:

- **Data and engine.** It fetches `data/trope/trope_phrases.json` with the tutor's `?v=` and the approvals file
  (`cache: no-store`), parses both with `ivritSafeParse`, takes the six charts through `_phraseSetsFrom` and the
  traditions through `_tradSystemsFrom`, and draws every staff with `js/trope-staff.js`'s `renderPhraseStaff`
  (`low: true`, the clause-family bars through `famOf`, a tradition's `chroma`). A melody table figure is the mark's
  first figure on its chart (`tropeFirstFigure` → `tropeFigureRow`), cached per melody and mark. Note names are the
  tutor's `noteNameAt` letters, kept page-local.
- **The gate.** A tradition is shown only while the approvals file holds its fingerprint (`tropeSystemFingerprint`),
  or on a `?preview=traditions` visit (the tutor's `trope.preview.banner`; every unverified melody carries
  `shared.trad.unverified`, its select option `shared.trad.option_unverified_m`). The intro's second sentence
  (`atlas.intro.historical`) shows only while a Jewish Encyclopedia tradition is offered, and a source in the list
  shows only while an offered melody cites it — the `[n]` beside a melody's note counts the shown ones.
- **`SYSTEMS`** is the page's order of the melodies, each with its reading (`group`) and, only for a public-domain
  source, the source it cites (`cite`). **The page names no copyrighted chart, book, author, publisher or teaching
  institution as a melody's source** (the maintainer's call): the Sources list holds only the public-domain *Jewish
  Encyclopedia*, and the other melodies are named and described by community and occasion alone (`atlas.sys.<id>.*`),
  with no `[n]`; a tradition from a copyrighted source joins the same way, without a `cite`. A
  melody the phrase file adds is shown only once it has a row there and its `atlas.sys.<id>.name` / `.trad` / `.sub`
  / `.note` strings (a Jewish Encyclopedia note is followed by `atlas.sys.je_note`). `MARKS` is the sign table's
  order with each sign's glyph and names (taught content, never translated).
- **Key.** *As printed*, or a common key: each melody moves its tonic to the chosen one by the nearest interval
  (`shiftFor`, at most a tritone) and is drawn in `shiftedKey(key, shift)`; a key is named by its note
  (`trope.key.note_*`) and signature (`atlas.key.option_m`), never as major or minor — the haftarah and eicha modes
  are minor-coloured.
- **The singer** sings a staff on the tutor's tune clock (an eighth 0.32 s, grace notes borrowed, ties merged, a
  fermata held `PHRASE_FERMATA` times) in a vowel-like voice (a sawtooth through three formants, gliding inside a
  slur, vibrato on long notes), an octave below the written notes. Each staff's wrapper carries `data-sing`; the
  singer finds the staff afresh on every note, so `applyI18n`'s re-render leaves a tune playing with its highlight
  (`.tu-pn.is-sounding`, `svg.is-playing`) and its button pressed (`aria-pressed`; the name stays `atlas.sing.aria_m`,
  the icon turns to stop). A key, note-name, layout, melody or group change stops it, as do `beforeprint` and a
  hidden tab.
- **Note names has two switches for one setting** (`names`): `#atNames` in the melody table's bar and `#atNamesPhr`
  in the phrase bar, since the names are written under the phrase staffs too and the table's bar is a screen above
  them in the Grid and some thirty in Stacked. `buildAtlas` and `buildPhrases` each set their own switch; the phrase
  bar's listener scrolls the page by what the switch moved, so it stays under the pointer while the table above it
  grows (`scripts/loop/probes/S674-atlas-phrase-bar-note-names.mjs`).
- **Storage:** one blob, `hebrewTropeAtlas_settings` (`key`, `view`, `groups`, `names`, `mel`, `clause`), each
  field read through a validator so an unknown stored value shows the default and stays stored; registered at the
  hub's AllTools sites (export, import, erase, `IVRIT_CFG.gather/apply`) and not synced (no registry row; the page
  offers no account). A `#sys-<id>` address opens that melody without storing it. A contents link is a real
  address: a reading's `#grp-<reading>` opens that reading's first offered melody the same way (what its click
  picks), and a Ctrl / ⌘ / Shift click is left to the browser, so the new tab lands by its address. A plain click (or
  Enter) on a melody's or a reading's link lands where that address does, on the melody's heading (`sys-<id>`,
  `tabindex="-1"`), and moves the focus there, so the next Tab is the melody's own, never the rail's next link.
- **Layout.** A sticky bar (the contents button below 1000px, the title, the Key select), a contents rail (a drawer
  below 1000px: Escape, an outside click and the keyboard focus leaving it for another control close it, focus goes to
  its first link and back to the button, the button itself is hidden at 1000px and up by its id, and pwa.js's
  install hint steps aside while it is open), the
  sections. The melody grid scrolls in its own box so its heading row and sign column both stay (contained sideways;
  on a touch screen a swipe past its first or last row goes on to the page, since the box fills a phone); a Stacked
  card's one column under 560px is `minmax(0, 1fr)`, so a long figure scrolls in its row. The staffs are
  pinned `direction:ltr`, the rest mirrors in Hebrew. The header's wrap gate is the page's measured ceiling.
  **Focus never rests under a sticky edge:** the bar's live height (`--at-bar-h`) is the page's `scroll-padding-top`
  (so no target carries a `scroll-margin-top` of its own — the two would add), and the Grid's box takes its heading
  row's height and its sign column's width as its own scroll padding, written inline on the box by a
  `ResizeObserver` (nothing inherits it). Sideways the browser's focus scroll leaves a partly seen control where it
  is, so `clearSideways` brings a figure focused by keyboard whole into the clear part (a pointer press stays put).
  **A layout change keeps the sign on screen** (`signInView`): the sign the focus was last in (a sign's link, a figure
  played) while any of it shows, else the first row or card more than half in view under the bar and the Grid's
  heading cells (the sticky part — the `thead` itself scrolls away), is shown in the new layout at once and focused, as
  a sign's link does; with the first sign on screen, or the table out of view, nothing moves and the focus stays on the
  button.
- **Paper.** Printing from the Grid prints the Stacked cards (`beforeprint` builds them, never stored; `afterprint`
  gives the Grid back where it was scrolled), in the light palette whatever the theme, with the rail, the chips, the
  Melody select and the Sing buttons off. The bar prints only its Key label and choice, the select as plain text: the
  printed notes say a melody is in its source's key unless a common key is chosen at the top of the page, so the top
  of the sheet says which. The phrase group prints the same way, as one line under the melody's key (the chip row's
  translated `aria-label` and the pressed chip's name; the other chips and every count stay off), so a one-group
  handout says which group its rows are (`scripts/loop/probes/S674-atlas-print-names-its-phrase-group.mjs`). The sign tables wrap to the sheet and a long figure shrinks to its
  column. The cards and phrase rows stack as blocks on paper, not grid rows, so the break rules hold: a heading or a
  card's head stays with what follows it, and a figure, a phrase row and the footer stay whole (Chrome honours none of
  that across a grid's rows, and printed blank sheets with it there). The header prints white under navy ink, its
  links and toggles off (the suite's header-on-paper rule, `shared-components.md`; the title `h1` sets its own white,
  so the rule names it).
- **The hub's tile** is its own link in the *Torah & trope* group (`home.md`); the What's-new card's *Show me* finds
  the tile of the announcement's first item by its `href`, never by position.

## Recording sources — PocketTorah and Total Torah (`torah_trainer.html`)

The Chant buttons play one of two recordings, chosen by `settings.recordingSource` (`'pockettorah'` by default,
`'totaltorah'`; read through `recordingSourceKey()`: any other stored value reads PocketTorah and stays stored). It
rides the settings blob — synced and exported like `karaokeRate`, a teacher's preference, not a per-device fact — and
never a practice link (`LINK_DISPLAY` says how a reading looks, never how it sounds).

- **Total Torah** is Cantor Arianne Brown's *Tricks of the Trope – Total Torah* (Adas Israel Congregation): the whole
  Torah chanted verse by verse, one YouTube video per triennial aliyah, used with her written permission
  (`THIRD_PARTY_LICENSES.md`; `data/totaltorah/LICENSE.txt`). **Per-verse files**, not aliyah files:
  `gen-001-001.mp3` (book code, chapter, verse, zero-padded) served from the Cloudflare R2 bucket
  `totaltorah-audio` (`audio/`, 5,846 files for the whole Torah, ≈ 1 GB — never in this repository) at
  `TT_AUDIO_BASE`, the bucket's custom domain `audio.ivritsuite.com` (Cloudflare-cached; the `r2.dev` development
  URL is rate-limited and for testing only, never `TT_AUDIO_BASE`), which the Trainer's and the Trope Tutor's CSP
  `media-src` carry (the tutor's *Year Round [Conservative]* melody seeks into the same files for its example and
  drill clips, with the same credit and per-verse link — *Trope Tutor* above); the bucket's CORS policy
  allows GET/HEAD from `ivritsuite.com`, `www.ivritsuite.com`, `hbleiberg.github.io` and `localhost:8080` and
  exposes `Content-Length`, `Content-Range`, `Accept-Ranges` (the audio element is `crossorigin` for the pitch
  shifter); the private repository `Hbleiberg/TotalTorahAudio` is the files' master copy; per-verse timings `data/totaltorah/timings/gen-001-001.txt`
  in the PocketTorah label format (comma-separated word onsets, index = word index, one trailing end-of-last-word
  value), and `data/totaltorah/manifest.json`: a top-level `credit` block (names, URLs, the permission, each source
  video's title and upload date) beside one entry per verse, keyed `"Genesis 1:1"` — `{ file, dur, video, parsha,
  year, aliyah, verified, timings, timingsVerified }`. A verse the series never chants (Genesis 28:5–6) is cut from
  a recording Cantor Brown sent directly (`scripts/totaltorah-direct.mjs`, cut by `build-totaltorah-direct.mjs`
  with the same alignment, end rule and timings as a video): its entry carries `video: null, direct: "<id>"`
  (`TT_DIRECT_RE`), the credit's `direct` block names the recording, and the page credits Cantor Brown and Adas
  Israel with no YouTube link (the Audio tab's line is `torah.recsrc.this_reading_direct`). The manifest and the
  timings are fetched with `TT_DATA_V` (`?v=10`; `/data/` is cache-first and exact-URL keyed); the audio is left to the network by `sw.js` (a Range
  request must never be answered from the cache).
- **Verified or nothing.** `ttEntryFor(vk)` returns an entry only while it is `verified: true`, and its timings count
  only while `timingsVerified: true` — the maintainer flips both by listening (`build-totaltorah-audio.mjs verify`),
  the trope motifs' discipline. An unverified verse is a verse with no recording (PocketTorah plays it); verified
  audio with unverified timings plays with a **whole-verse highlight** (`timings = [0]`, `updateKaraokeWordRefs` maps
  every word of the verse to index 0) and the Karaoke section's `#kfTTNote` says word-by-word follow is not there yet.
- **The approval gate.** `TOTALTORAH_PUBLIC = true` offers the option to every visitor (`ttOffered()`), with
  PocketTorah the default (`settings.recordingSource`); `?reader=totaltorah` selects Total Torah for that visit only
  when the stored source is PocketTorah (`_recSrcOverride`, the tutor's `?melody=` idea — never saved; a radio press
  saves a choice and ends it; Reset clears it) — `init` reads the link itself, never `ttOffered()`, or every visit
  would hear Total Torah. With the flag `false` the link alone reveals it, and nothing changes for anyone else: the manifest is not fetched (`ensureTotalTorahManifest` returns
  null), the Recording row (`#optRecSrcRow`) and the controls bar's Chanting picker (`#ttRecSrcCtrl`) stay `hidden`,
  `syncAudioCredit` returns before touching the bar, and every entry point asks `ttEntryFor`, which answers null.
  With the flag `true` every visit fetches the manifest (1.5 MB), but `init` waits for it before the first render
  only when the visit chants from it (`recordingSourceKey()`): on PocketTorah the reading's markup never reads it, and
  `ttManifestLanded` re-syncs the Chanting picker when it lands (re-rendering a reading switched to Total Torah
  meanwhile). Until then the option stays enabled and its *no recording* note hidden — still loading is not "none".
- **Two controls, one writer.** The controls bar's **Chanting** picker (`#ttRecSrcBar`, beside the Translit /
  Translation switches: *PocketTorah (Reform)* / *Total Torah (Conservative)*) is the Audio tab's Recording radios as
  a `<select>`. `setRecordingSource` writes for both; `syncRecSrcControls` sets the picker's value, disables its Total
  Torah option and swaps its title for the *no recording* note exactly as it does for the radio. On a reading neither
  source records — no parsha behind it (`parshahEntry` null: a megillah, a holiday haftarah) and no Total Torah verse —
  the bar's picker is `hidden` (it would name PocketTorah over a reading that plays nothing); the radios stay, as the setting.
- **One engine.** A loaded verse file is a one-verse "aliyah" to the karaoke engine: `loadTotalTorahVerse` sets
  verse-local `currentTimings`, `_holidayKaraoke = { map: { [vk]: 0 } }` (so `updateKaraokeWordRefs` lights only that
  verse's words), `_loadedChantKey = 'tt|' + vk` (so `chantHolidayWord` never matches it) and `_ttLoaded = { vk,
  entry, wordTimed }`, then `attachKaraokeSource({ audioUrl, timings, label })` — the element wiring `loadKaraoke` also
  uses (one `<audio>`, the same `playbackRate` and pitch graph, the bar, the pending seek). `computeVerseAudioBounds`
  answers `{ startIdx: 0, startTime: 0, stopAt: null }` for the loaded verse (the loop wraps at the duration;
  `defaultAudioEnded` restarts it) and null for any other. The entry points: `chantVerse` → `ttChantVerse(vk, 0)`,
  a word click → `ttChantVerse(vk, wordInVerse)`, `loopVerse` (offered on an overlay reading too — the file is the
  verse — through the per-verse `canLoop || ttEntryFor(numLabel)` gate in the three renderers), the boot loop restore
  (`maybeLoadKaraoke` routes a `_pendingLoopVerse` with an entry here), and *Chant all* (`chantAllState.tt`, the
  reading's verse keys; `ttChantAllNext` plays each file, `defaultAudioEnded` chains, and at the first verse without
  an entry `ttChantAllHandover` gives the rest of the reading to the PocketTorah chain from that verse —
  `chantOverlayNext` on an overlay reading, `playNextChant` on an aliyah or full-parasha scope). A verse without an
  entry while a verse file is loaded first calls `ttRelease()` — drops `_ttLoaded`, the map, the key, the timings and
  the element's `src` — so the existing paths see nothing loaded and reload PocketTorah; a haftarah never has an entry
  (`ttBookNow` answers '' for a haftarah or megillah).
- **Credit follows the file.** `syncAudioCredit()` writes the audio bar's `.tt-audio-credit`: the Total Torah credit
  (`torah.recsrc.credit_prefix` + the linked `credit_name`, to the Adas Israel page, and `watch_youtube` to
  `https://youtu.be/<video>` — the id validated by `TT_VIDEO_RE` before it reaches an href, `target=_blank
  rel=noopener`, a link and never an embed) while `_ttLoaded`, else the PocketTorah markup (`pocketCreditHTML`, equal
  to the static HTML). It runs from `attachKaraokeSource`, `teardownKaraokeAudio`, `ttRelease` and `applyI18n` (after
  `applyStaticI18n`, which rewrites the bar's label — it calls `updateAudioBarLoopUi` to put the loaded label back).
  The Audio tab: the Recording radios (`name="optRecSrc"`, one writer `setRecordingSource`, the Total option
  `disabled` with `#optRecSrcNote` while the reading has no verified verse, `ttReadingEntries(true)`), the credit
  block `#optRecCreditTT` with the same links and one `torah.recsrc.this_reading` line per source video (parasha,
  year, aliyah — the triennial aliyah the verses on screen come from), shown instead of `#optRecCreditPocket` while
  the source is on; `syncRecSrcControls()` is the read-only settings → controls half, from `syncFormToSettings`,
  `applyI18n` and the end of every `fetchAndRender`. It also picks the footer's pinned-English audio credit:
  `#ttFooterAudioTT` (Cantor Brown, Adas Israel, "used by permission") while the source is on for the reading,
  `#ttFooterAudioPocket` (PocketTorah, CC BY-SA 4.0) otherwise — and both while some verse on screen has no Total
  Torah recording and so plays PocketTorah (`ttReadingEntries(true).count < currentVerses.length`). The reading header: `torah.recsrc.chip` (its tip says the
  Trainer's staffs show the Avery/Binder chart) while the reading has entries; the PocketTorah chips (`hh_chant_chip`,
  `staff_chant_chip`) stand down then.
- **The data pipeline** (`scripts/build-totaltorah-audio.mjs`, `scripts/build-totaltorah-timings.mjs` with
  `scripts/align_totaltorah.py`): the audio script's `VIDEOS` table is the only list of ids it will fetch (yt-dlp into
  the gitignored `source-data/totaltorah-cache/`, sanity-checked by duration and loudness), `split` cuts by ffmpeg
  `silencedetect` and refuses a segment count that differs from the ref's verse count — which it always does: every
  video opens with a spoken intro, and the cantor's mid-verse pauses at the etnachta and zakef are quieter than her
  breaths between verses, so the usual cut is `--boundaries auto`, the file `build-totaltorah-timings.mjs
  --boundaries <id>` writes after one whole-file alignment (the spoken announcement's end read off an English
  speech model's transcript of the opening — the aliyah number's timestamp, then the first pause after it — with
  the first-silence rule as the flagged fallback, `--intro <s>` to override; a boundary midway through each
  inter-verse gap); `--boundaries "t0,…,tN"` is the hand override, and a guess is never made. It writes the MP3s, a lossless FLAC per verse for
  Adas Israel, the manifest (`verified: false`) and the license; the whitelist both scripts read is
  `scripts/totaltorah-videos.mjs`, and `/addTOTT` (`.claude/skills/addTOTT/SKILL.md`) is the intake recipe for
  the next video; the timings script aligns each verse FLAC against its consonantal text (the Trainer's tokenization,
  ported: split on whitespace and maqaf, a word iff it carries a Hebrew letter) with `torchaudio.functional.forced_align`
  over a Hebrew wav2vec2 model in an isolated venv, writes the timings file and the per-word scores, and stops — no
  heuristic aligner — when the model or torch cannot be had. `scripts/build-leyning-data.mjs`'s `triennial.json` is
  the cross-check for each video's "Year n Aliyah m" range (reported, never fixed).
- **The whole series at once** (`scripts/build-totaltorah-bulk.mjs`; `scripts/totaltorah-lib.mjs` holds what it
  shares with the timings script). `adas` generates the whitelist from the Adas pages' listings, kept as
  `source-data/totaltorah-adas/<book>.tsv` (one row per video link: parasha heading, label, year column, id,
  range as printed): the page's own division wins over hebcal's when it chains with its neighbours, a range that
  breaks the chain or leaves its parasha falls back to hebcal, and the row's `note` says which; a doubled pair is
  one unit on the page and follows its combined table; Ha'azinu and V'Zot HaBerachah carry `year: null` (one set
  for all three years). `meta` checks every id's title through YouTube's oEmbed endpoint (the bot gate refuses
  yt-dlp from a cloud address) and records `check`. `inventory` / `stage` match a dump of the maintainer's downloads
  — by the id in a file name or yt-dlp sidecar, or by the dump's own video list (a `.txt` of "title - YouTube URL"
  lines: the files are named by title, and where two uploads share a title the one on the Adas page wins), else by
  the parasha, year and aliyah in the file and folder names, English in any spelling or Hebrew — and hard-link the
  matched files into the cache with an `<id>.info.json` each.
  `run` drives boundaries → `split --boundaries auto --keep-existing` → timings per video with one aligner process
  (`align_totaltorah.py --serve`; the network runs in 40 s windows, so a long aliyah needs no more memory than a
  short one; the intro end comes from the English transcript as above, and a video it cannot settle is flagged
  `introUnconfirmed` in the ledger for the listening pass;
  `--timings derive` reads each verse's timings off the whole-file alignment — the boundaries file carries every
  word — and `realign` is the per-verse second pass), cuts each verse once (the series repeats some readings; the
  first video in Torah order wins, later ones are `duplicate`), skips maftir and Chazak videos unless asked, and
  logs every failure and goes on; `run --ledger <name>` keeps a run's own ledger so two runs can go at once on
  different books and `--out` folders (two aligners at default threads starve each other — `OMP_NUM_THREADS=2`
  each), `run --only <id> --redo --intro <s>` cuts one video's announcement by hand, and `status` reads every
  ledger (the later run's entry wins) and lists the flagged intros. A verse's cut ends at the first pause after its
  last word (`extendEndsToPauses`: −45 dB held 0.15 s, + 0.1 s), never at the word's aligned end alone — the
  alignment ends a held note early, and an aliyah's closing cadence rang up to 4.7 s past it (the old aligned end
  + 0.4 s clipped the last verse of about a third of the series); a boundary only moves later, only past a 0.1 s
  tolerance, and never within 0.2 s of the next verse's first word. `ends [--apply]` runs that rule on boundaries
  files already written, without the model, and re-cuts what moved. A row's `outro` (seconds) marks a spoken closing
  announcement — the "congregation says chazak" after the last verse of Genesis and of the Torah — and both the
  alignment and the cut stop before it (without it the alignment stretched the last words over the speech). The corpus (≈ 1 GB) never enters this repo: `run`
  refuses more than a parasha into `data/totaltorah/` without `--into-repo`, the series goes `--out
  source-data/totaltorah-out` (gitignored), its manifest and timings move into `data/totaltorah/`, and its MP3s go
  to the private `Hbleiberg/TotalTorahAudio` repository (the master copy) and to the R2 bucket `totaltorah-audio`
  (the serving copy: one `PUT …/r2/buckets/totaltorah-audio/objects/audio/<file>` per file through the Cloudflare
  API, with an account token that is never kept in a file).

---

## Settings drawer (`torah_trainer.html`)

`#settingsModal` is still the overlay it was — `#settingsBackdrop`, the `_settingsTrapKey` focus trap (Tab wraps
inside; an unchecked radio is neither end of the loop), Escape from the page's global keydown handler, focus
back to the opener on close, the shared `sidebar-resize` handle `#settingsResize` and the drawer's own dark
toggle — but nothing inside it collapses any more: the collapsible `.panel`s behind Expand all / Collapse all
became **seven tabs of flat sections**, the Trope Tutor's Settings-tab idiom inside a drawer, with Favorites
(saved readings) first.

- **The tab strip.** `.tt-tabs` is a `role="tablist"` (`torah.tabs.aria`) of seven `role="tab"` buttons —
  `TT_TAB_IDS`: `favorites` / `text` / `colors` / `audio` / `calendar` / `share` / `more` → `#ttTabFavorites` …
  `#ttTabMore` — each an inline SVG from the shared header-icons set (star, book, palette, music, calendar,
  link, gear; the star, `hi-star`, is a snippet of the set that so far lives only here — markup, the
  header-icons CSS block is untouched) over its label on a `.hi-lbl` span keyed `torah.tabs.<name>` (the
  `data-i18n` stays on the span, never the button: `applyStaticI18n` would replace the SVG); the page's own
  `.settings-modal .tt-tab` rule stacks icon above label (0.7rem), `.hi-btn` still supplying the alignment.
  Seven labels share the strip, so `.tt-tabs` is a container (`container-type:inline-size`) and two
  `@container` steps placed *after* the base `.tt-tab` rule (same specificity — source order decides) shrink
  the label to 0.6rem when the strip is 345px or narrower and 0.58rem at 318px or narrower: the drawer is
  resized by hand, so a viewport query would be the wrong lever, and a browser without container queries
  keeps the ellipsis. Each tab `aria-controls` one `.tt-tabpanel`
  (`#ttTabPanel<Name>`, `role="tabpanel"`, `aria-labelledby` its tab, `hidden` unless selected).
- **A section** is a flat `.tt-set` carrying `data-set="<key>"` under a `h3.tt-set-title` — serif over a
  hairline rule, the tutor's `.tu-set-title` idiom, `tabindex="-1"` so it takes programmatic focus without
  joining the Tab loop — keyed by the old `torah.settings.panel_*` keys (the handout's heading is
  `torah.handout.title`, `#ttHandoutTitle`); a sub-block inside one is a `.tt-set-sub` (Display's *Font
  sizes*). The twenty-one sections by tab (`TT_SECTION_TAB`):
  - **Favorites** — `favorites` (Favorite readings; *Favorites* below).
  - **Text** — `display` (Display: the Layout row first — the four `ttLayout` radios, Side by side / Interlinear /
    Page view / Trope staff, a `.form-row.tt-color-row` holding a `.radio-group.tt-color-list`, the Colors tab's
    wrap-whole idiom, so a group that does not fit beside its label drops whole to the next line — then the
    show-toggles, the click action, the Font sizes sub-block), `translation` (Translation, right under the
    Layout section: the *Show translation* switch `#ttShowTranslation` and, only while it is on, the version list
    `#ttVersionWrap` / `#ttVersionSelect`, stacked under its label because version titles run long;
    `syncFormToSettings` and the switch write its `display`), `translit` (Transliteration: the *Show
    transliteration* switch `#ttShowTranslit` first, then the placement and scheme controls), and `font` (Hebrew
    font, last: the picker is the tallest section, so the switches a teacher flips most stay above the fold).
  - **Colors** — `vowel_color`, `trope_color` (the two lists of *Trope color coding* above).
  - **Audio** — `audio` (Audio speeds & pitch), `karaoke` (Karaoke highlighting: the Style and Follow groups
    that used to sit under Display's *Karaoke settings* sub-heading; the `h3` keeps `id="lblKaraokeHdr"`, so
    both groups' `aria-labelledby` still name it), `staff` (Trope staff, the BETA badge in the heading beside
    the `data-i18n` span — `openSettingsAtPanel('staff')` lands by `data-set`, so the split heading costs
    nothing).
  - **Calendar** — `schedule` (Reading schedule), `lookup` (Torah portion lookup; under the parasha it names the
    week's special Shabbat, `torah.lookup.special` — `…special_haftarah` for a haftarah-only entry, `ref:null` — with
    its own Open button `lookupOpenSpecial`), `holiday`
    (Holiday Torah readings: `#ttHolidayPicker`), `special` (Special Shabbatot: `#ttSpecialPicker`) and
    `megillah` (Megillot: `#ttMegillahPicker`) — three `.tt-holiday-list`s of `HOLIDAY_READINGS` buttons, by
    `kind`, that `buildHolidayPicker()` builds once
    (`syncFormToSettings` calls it on every drawer open and it returns when the lists are built; `applyI18n`
    rebuilds them, their text being the dictionary's) and `syncHolidayPickerState()` marks the loaded one
    (`.active` + `aria-pressed`); a press goes through `applyHolidayReading(h, part)`, the same apply path as the
    parsha picker's three `<optgroup>`s; each button, and the loaded reading's `.tt-ref-hdr`, leads with the
    holiday's SVG from the shared `holiday-icons` block — `holidayIconFor(h.name)`, the English name;
    `docs/reference/shared-components.md` → Holiday icons — while the `<optgroup>` stays text). The Custom
    range is not here: it sits in the toolbar (below).
  - **The readings table** (`HOLIDAY_READINGS`, one entry `{ key, kind, name, nameKey, ref, haftarah?, hebcal,
    melody?, tunes? }`): `kind:'holiday'` is one of the seventeen holiday Torah readings, a range inside one
    weekly parsha, with the day's haftarah where it has one; `kind:'special'` is one of the twenty-two special
    Shabbatot — the four parshiyot, HaGadol, Shuva (one entry per parasha it falls with), the Shabbatot of
    Chanukah (one per day that falls on a Shabbat, the Rosh Chodesh one apart), Rosh Chodesh (Masei's own
    variant), Machar Chodesh, and the haftarah replacements of Pinchas, Ki Teitzei and Kedoshim — with its
    maftir as `ref` (null where the day has none) and its haftarah; `kind:'megillah'` is one of the five Megillot
    (`book` is Sefaria's title, `chapters` its count, `melody` its chart: esther, megillot or eicha), whole or a
    chapter at a time. `name` is English (the icon rules and the
    phrases builder's census read it); the page prints `nameKey` (`holidayName`; `torah.reading.name_*`). Every
    ref and haftarah is `@hebcal/leyning`'s `holiday-readings.json`, keyed by `hebcal`, and
    `scripts/build-leyning-data.mjs` fails when an entry differs from the package's (a two-part haftarah is its
    parts joined by `"; "`; `fetchSefariaText` splits them, `splitRefParts`, fetches each and concatenates the
    verses — PocketTorah's own two-part haftarot, Shemot's among them, load the same way).
    **The part on screen** is `settings.holidayPart`: null for the entry's text, whole; `'haftarah'` for its
    haftarah; `'ch:N'` for one chapter of a megillah (`holidayPartFor` validates it against the entry; an entry
    with no Torah text opens on its haftarah; `holidayPartRef` gives the part's ref, a chapter's being
    `"<book> N"`). `resolveRef` returns the haftarah part as its own reading — `{ ref: h.haftarah, isHaftarah:
    true, custom: true, holiday: h, part: 'haftarah', parshahEntry: null }`, so no recording and no overlay
    audio — and a megillah, whole or a chapter, with `megillah: true` (no parsha behind it), each with a label
    in the UI's language (`holidayLabel`: `torah.reading.holiday_haftarah_label`, `holiday_chapter_label`), and
    the Torah part with `holiday: h, part: null`. While an entry is on screen, whole, the Reading box offers its
    parts instead of the weekly scopes (`updateScopeSelectState`: *Full reading · ref*, *Haftarah · ref*,
    *Chapter n*; values `custom`, `custom-haftarah`, `custom-ch-N`; the weekly options are hidden until the
    Parsha box changes; one part only → the box stays disabled with `torah.controls.scope_holiday_note`), and
    the scope handler routes a `custom*` value back through `applyHolidayReading`. The part travels: a practice
    link is `?holiday=<key>&part=haftarah|ch-N` (`practiceLinkURL`; init gates `part` to a value the entry
    has), a favorite is `{kind:'holiday', holidayKey, part?}`, and `readingKey()` differs because `customRef`
    does. A megillah's staff draws its own chart (`readingTutorMelody` → the entry's `melody`), closing every
    chapter's last verse on screen and the book's last verse (`staffMegillahEnd`; the three festival megillot's
    end-of-book row through `closingRow:'39a'`). A haftarah
    ref's book is `bookOfRef(ref)` ("I Kings", "Song of Songs"), which the versions list and the fallback
    translation use; `refToDot` underscores a multi-word title for Sefaria. `prettyRef` prints a ref
    (`Kings_1 4:1 - 4:37` → `I Kings 4:1–4:37`) in the scope box, the labels and the header.
  - **Share** — `print` (Print), `share` (Practice link), `copy` (Copy verses), `handout` (Student handout);
    *The Share tab* below.
  - **More** — `cloud` (Your account: the shared account status line in `#cloudSavesPanel`), `about` (About & FAQ), `reset` (Reset).
- **One writer, two openers.** `setSettingsTab(name)` is the only writer of tab state — `aria-selected`,
  the roving `tabindex` (the selected tab alone is in the Tab sequence), `hidden` on every tab panel, and
  `.settings-body` scrolled to the top; an unknown name reads `favorites`. `openSettings()` calls it with
  `'favorites'` before `syncFormToSettings()`: **the drawer always opens on Favorites** — no tab memory, no
  new key.
  `openSettingsAtPanel(key)` keeps its name: it opens the drawer, maps the section key through
  `TT_SECTION_TAB`, scrolls the section to the top of the body and focuses its heading, so the next Tab
  enters the section's controls. Its callers: the Copy bar's *Copy options…* (`'copy'`) and `scripts/smoke-tools.mjs` (`'cloud'`) — the
  chip's menu no longer opens a section; nothing
  opens it at `'share'` any more — the Share tab is reached through the toolbar's Settings button (`#gearBtn` →
  `openSettings()`) like every other tab.
- **Keyboard.** The tablist's keydown handler is the Trope Tutor's: Left/Right move by **visual** direction
  (the strip mirrors in the Hebrew UI, so under `dir="rtl"` the keys swap), Home/End, wrapping, and moving
  focus activates the tab (automatic activation). Tab inside the drawer is the trap's.
- **The Share tab**, in order: *Print* first — Print this reading → `printReading()`. *Practice link*: `#ttShareWrap` holds Copy link (`#ttShareBtn` → `copyPracticeLink`)
  and the Include my settings switch (`#ttShareSettings` → `settings.shareIncludeDisplay`); `syncShareBtn`,
  re-run per render, hides the wrap and shows the `#ttShareNone` note exactly when `practiceLinkURL()` is
  null. *Copy verses*: a *Select verses to copy…* launcher (`openCopyBarFromDrawer()`: in projector mode —
  `body.fullscreen`, which hides the toolbar and the bars under it — it refuses with the
  `torah.copy.fullscreen_note` toast and stays in the drawer, since it would otherwise open a bar nobody can
  see and arm verse selection on the projected reading; otherwise it closes the drawer — verse selection
  needs the reading clickable and the drawer is modal — opens the inline `#ttCopyBar` through
  `toggleCopyBar` if it is closed, scrolls it into view and focuses `#ttCopyBulkCb`) followed by the
  copy-format options, which `syncFormToSettings` syncs (`syncCopyForm` owns only the bar's own state); the
  three pill rows (Nikkud, Cantillation, Layout) carry the color lists' `.tt-color-row` / `.tt-color-list`
  classes, so a group that does not fit beside its label drops whole. *Student handout*: every control of
  the former `#ttHandoutBar`, same ids, plus Print handout (`printHandout`); `syncFormToSettings` calls
  `syncHandoutForm()`, so the section is synced on every open, reset and cloud re-read, and `cloudReread`
  no longer calls it itself.
- **Favorites** (the `FAVORITES — saved readings` block in the script). A favorite is a reading a teacher
  comes back to — a parsha, an aliyah, a haftarah, a holiday reading or a verse range — saved under a name,
  with a color, optionally with the look it was saved in. The tab holds the *Save current selection as
  favorite* button (`#ttFavAddBtn`, the `hi-plus` glyph) and the list `#ttFavList`.
  - **Store.** `hebrewTorahTrainer_favorites` (`FAV_KEY`) is a flat map `{ [name]: { v:1, ref, color, ts,
    settings? } }` — the name is the identity, as in every preset store of the suite — and
    `hebrewTorahTrainer_favoritesFolders` (`FAV_TREE_KEY`) is its folder tree, owned by the shared folder-tree
    block, which this page now carries (JS + CSS, byte-identical with the other carriers). `color` is one of
    `FAV_PALETTE` (the dashboard's Okabe–Ito preset palette, eight colors; `favColorOf` falls back to grey on
    anything that is not a six-digit hex). `ref` is one of the three forms a practice link carries, never
    `readingCycle` or `triennialYear` (those are how this device reads, not what it reads):
    `{kind:'parsha', parshahKey, scope}` (scope `parsha-full`, `parsha-aliyah-1…7`, `parsha-maftir` or `parsha-haftarah`),
    `{kind:'holiday', holidayKey, part?}` (one of `HOLIDAY_READINGS`, whole — `part:'haftarah'` its haftarah) or
    `{kind:'ref', customRef, holidayKey?}`
    (a verse range; the holiday key only while the range sits inside that reading). `favoriteRefNow()` derives
    it from `settings` (the loaded reading, never the Copy bar's selection) and returns null when nothing is
    loaded — the Save button then only toasts `torah.fav.none_loaded`. `settings` (optional) is the
    `LINK_DISPLAY` vocabulary — exactly what *Include my settings* puts in a link — captured by
    `favoriteSettingsNow()` only when the popup's checkbox is ticked: a look whose coloring switch is off is
    dropped (`LINK_LOOK_SWITCH`), and a My Font is refused by `LINK_DISPLAY.hebFont`, which the popup's
    summary line names (`linkFontLeftOut`, `torah.fav.font_left_out`).
  - **The save popup** `#ttFavDialog` (+ `#ttFavBackdrop`) is a sibling of `#settingsModal` in `<body>`, on
    purpose: z 110/120 over the drawer's 100 (below the tour and the toast), with its own Tab trap
    (`_favDialogKey`) so the drawer's trap never sees its keys, and Escape stopped there so the drawer's
    document-level handler does not also close the drawer. Its fields: the reading's label
    (`currentRangeLabel`, else `resolveRef().label`, else the stored form's label), Name (prefilled with that
    label; Enter anywhere but a button or select saves), Folder (a `<select>` of `ftPaths` — the block's own
    "(top level)" / path labels — and a chosen folder files the new item straight into it through
    `ftFolderArray`, because `syncTree` would otherwise append the new name at the root), eight swatches
    (`buildFavSwatches`; the default is the first palette color no favorite uses yet, then round-robin —
    `favNextFreeColor`, the dashboard's `assignPresetColors` idea), the *Also save my display settings*
    checkbox with its summary line (`#ttFavSummary`, layout / translit / translation / font, plus the
    left-out font), and the inline note `#ttFavNote` (`aria-live`, `aria-disabled` on Save) for an empty or
    duplicate name — never an `alert`. The opener gets focus back on close (else `#ttFavAddBtn`).
  - **The list.** `renderFavorites()` mounts the shared component — `mountFolderTree({ treeKey: FAV_TREE_KEY,
    container: '#ttFavList', noun: 'favorite', listItemNames, buildItemRow })` — so folders, drag-drop, the
    Move ▾ menu and folder CRUD are the block's. Each row's fragment: the color dot (`.tt-fav-dot`, a button
    with a 24px hit box — a press cycles the palette, `recolorFavorite`), Open (`openFavorite`), Rename
    (the pencil, `renameFavorite`: a `prompt`, the map re-keyed in place so the list keeps its order,
    `_ftRenameNode` keeping the item in its folder), Duplicate (⧉, `ftDuplicateName` + `ftInsertAfter`) and
    Delete (`hi-close`, after a `confirm`). The dot comes after the name in DOM order (the block owns the
    row) and is placed between the drag handle and the name by CSS `order`, so the block stays
    byte-identical; `'favorite'` is not one of the block's nouns, so its generic empty placeholder is hidden
    by CSS and the page's own `#ttFavEmpty` note speaks instead. `renderFavorites` runs from `applyI18n`
    (the first paint on `I18n.ready`, then every language switch — the buttons are `I18n.t`'d) and from the
    cloud module's `onLocalChanged` for the two favorites kinds; it re-reads its own keys, so a download or
    an import needs nothing else.
  - **Opening one** (`openFavorite(name)`) re-validates the stored `ref` with the deep-link reader's own
    gates — `parshiyotData` by `en`, the scope regex `/^parsha-(full|aliyah-[1-7]|haftarah)$/`, `holidayByKey`,
    `parseSharedRef`, `refWithin` — and toasts `torah.fav.stale` when the reading no longer resolves. Then,
    when the favorite carries `settings`, the snapshot lands **first** as a real saved change, never a link
    view: `linkViewEnd()`, each field through its `LINK_DISPLAY` check into `settings` (a deep copy — the
    color pickers edit the maps in place), then `syncFormToSettings`, `setHebFont`, both color-picker inits,
    `applyTropeColors`, `applyDisplayClasses` (the `cloudReread` repaint tail). After that the reading writes
    the same fields the `?parsha=` / `?holiday=` / `?ref=` branches write (a range seeds `parshahKey` only
    when the device has none, through `parshaContainingRef`), then `saveSettings(); syncParshaSelect();
    fetchAndRender(); closeSettings()` and a `torah.fav.opened` toast. `clearLoop()` runs before either.
  - **Delete and reset.** Deleting a favorite is a write like any other: signed in it leaves the account and
    every other device at its next load, and the confirm says so while a session is stored
    (`torah.fav.delete_confirm_cloud`). `resetAllSettings` leaves both favorites keys alone (they are not
    settings).
  - **Where they travel.** Two `IVRIT_SYNC_REGISTRY` rows — `favorite` (map / item, `ivritKey`
    `torahTrainerFavorites`, label `shared.cloud.kind_favorite`) and `favoriteFolders` (tree / page, follows
    `favorite`, `torahTrainerFavoriteFolders`) — with `merges: { favoriteFolders: ftMergeTrees }` passed to
    this page's `IvritSaves.attach` (*Your account* below); no migration was needed (`TorahTrainer` is already
    in `saves.tool`'s CHECK and `kind` is free text). The AllTools file on `index.html` carries both keys
    (`ivritSafeAssign` merge for the map, `ftImportTree(key, incoming, false)` for the tree), its inventory
    counts `favorites`, and its cloud `merges` map names `TorahTrainer: { favoriteFolders: ftMergeTrees }`; the
    Torah Trainer still has no `IVRIT_CFG` of its own, so favorites travel only through AllTools and the
    account. `privacy.legal.*` names "favorite Torah readings" in both its local and account segments.
- **The toolbar and the Copy bar.** `.tt-controls` above the reading holds what a teacher changes in front
  of a class and nothing else: the Parsha row — the ‹ › week-step buttons (`#ttWeekPrev` / `#ttWeekNext` →
  `stepParsha`) around `#parshaSelect`, *Jump to this week's parsha* as an icon-only button (`#ttJumpWeekTop`
  → `goToCurrentParshah`; the calendar glyph, its name on `title` + `aria-label` from the same key; the
  full-text button stays on the Calendar tab) and the Reading scope `#scopeSelect` — plus the two **reveal
  switches**, *Translit* and *Translation* (`#ttShowTranslitBar` / `#ttShowTranslationBar`, the stacked
  `.tt-stack-toggles` pair). Those are mirrors of the Text tab's *Show transliteration* / *Show translation*
  rows — one setting shown twice, the way the audio bar's sliders mirror the Audio tab's: `setShowTranslit` /
  `setShowTranslation` are the only writers, and `syncShowSwitches()` (from `syncFormToSettings`) keeps both
  pairs in step. Projector mode (`body.fullscreen`) hides `.tt-controls`, so the presentation bar `#ttFsBar` carries
  a third copy: the toggle buttons `#ttFsTranslit` / `#ttFsTranslation` (`.tt-fs-text`, the visible word as the
  name), through `toggleFsReveal()` into the same writers; `syncShowSwitches()` sets their `aria-pressed`. **The Custom range** is a toolbar button `#ttCustomBtn` (`aria-expanded`, `aria-controls`) that
  unfolds one compact group `#ttCustomWrap` (`.tt-ctrl.tt-custom`, `hidden` until pressed: Book `#ttCustomBook`,
  Chapter `#ttCustomChapter`, Verses `#ttCustomVStart`–`#ttCustomVEnd` and Go → `applyCustomRange()`);
  `toggleCustomRange(force?)` is the one writer of the group's hidden state and focuses the Book select on open;
  `prefillCustomPicker()` runs from `syncParshaSelect`, so Book and Chapter follow the reading on screen after every
  change (the chapter and verse boxes carry aria-labels, their visible text is a placeholder).
  Everything else the toolbar once held lives in the drawer — the Layout radios and the
  Version list on the Text tab; the Holiday Torah readings on the Calendar tab; Print,
  Student handout, Copy and Copy link + Include my settings on the Share tab — and the toolbar's Settings button
  (`#gearBtn`: the gear with its label, primary-styled at the inline end of the Parsha row — the header carries no
  gear any more, so the one door to everything else is in the row a teacher already looks at) is the drawer's one entry. Gone with them: the toolbar's own Share button `#ttShareOpenBtn`,
  `#ttHandoutBar` / `toggleHandoutBar()`, the inline holiday strip's `#ttHolidayBtn` / `toggleHolidayPicker()`
  and the `#ttCustomPicker` bar with `toggleCustomPicker()` (the fullscreen and print hide-lists no longer
  name it). The tour's third step therefore points at `#ttJumpWeekTop`, its text naming the two switches
  beside it and sending the reader to the Text tab for layout and the rest, as the About tab's how-to step 2
  and the JSON-LD how-to do.
  `#ttCopyBar` stays on the page (it is the selection UI), with *Copy options…* → `openSettingsAtPanel('copy')`
  and its own Close button (`closeCopyBar()`: closes through `toggleCopyBar`, which still owns
  `copyBulkRemember` and the bulk mode, then hands focus to the toolbar's Settings button `#gearBtn` — the way back to the
  Share tab — rather than dropping it on `<body>`).
- **Retired.** The panel-collapse memory block, `PANEL_MEM_CFG`, `expandAllMenus` / `collapseAllMenus`,
  `syncPanelTitleAria` and `panelKeyOf` are gone, and `panelsCollapsed` left `DEFAULTS`: an older blob's map
  rides along unread through `ivritSafeAssign`, as on the Trope Tutor, and the cloud row's `'*Collapsed'`
  omit in `js/ivrit-saves.js` is unchanged (it still covers `karaokeBarCollapsed`, the audio bar's own
  state).

---

## Reading schedule, reading cycle & portion lookup (`torah_trainer.html`)

`js/hebrew-calendar.js` also dates the holidays themselves (`holidaysOfYear`, `holidayOccurrence`, `nextHoliday`: the
Holiday Guide's countdown, proved by the same smoke) — `holiday-guide.md` → *The dates and the countdown*. Those
functions are additive; nothing below reads them.

The drawer's *Reading schedule* section (Calendar tab) holds the calendar (`settings.schedule`, `'diaspora'` | `'israel'`), the
reading cycle (`settings.readingCycle`, `'full'` | `'triennial'` | `'weekday'`, read through `cycleKey()`: an unknown
stored value reads Full and stays stored) and the triennial year (`settings.triennialYear`, `'auto'` | 1 | 2 | 3,
`triYearKey()`). All three ride the settings blob (sync, AllTools, reset) and none rides a practice link, so a link
from a Triennial or Weekday reading carries its verses as `?ref=`, never its `?scope=` (the reader would count that
aliyah on their own cycle: other verses).

- **The calendar is local.** `js/hebrew-calendar.js` (`window.HebCal`; loaded before `js/trope-staff.js`, in
  `CORE_ASSETS`; the dashboard loads it too, for its parsha line — `dashboard.md` → *This week's parsha*, which links
  back here through `?parsha=` / `?holiday=` and mirrors `HOLIDAY_KEY_BY_CAL`, so a change to that map changes both)
  carries the dashboard's Reingold-Dershowitz converter and the weekly reading table of a year,
  `sedraForYear(hyear, israel)`: not Hebcal's year-type tables (GPL) but a **count-based fit** — every Shabbat from
  Shabbat Bereshit (the first after 22 Tishrei) to the Shabbat before the next Bereshit, the festival Shabbatot
  dropped (Tishrei 1–2, 10, 15–22, 23 in the Diaspora; Nisan 15–21, 22 in the Diaspora; Sivan 6, 7 in the
  Diaspora), cut by the traditional anchors into segments each fitted on its own: Tishrei after Rosh Hashanah
  (two open Shabbatot → Vayeilech and Ha'azinu, one → Ha'azinu with Nitzavim-Vayeilech doubled), Tisha B'Av →
  Rosh Hashanah (always seven: Va'etchanan … Nitzavim), Bereshit → Pesach (to Tzav, Metzora in a leap year, one
  further to Achrei Mot when the Shabbatot outnumber the parshiyot; short → Vayakhel-Pekudei, then
  Tazria-Metzora), Pesach → Shavuot (to Bamidbar, to Nasso with a spare Shabbat — Israel when Pesach's eighth
  day is one; short → Tazria-Metzora, Achrei Mot-Kedoshim, then Behar-Bechukotai) and Shavuot → Tisha B'Av (to
  Devarim; short → Matot-Masei, then Chukat-Balak). Israel and the Diaspora differ only in their festival
  Shabbatot, so both schedules fall out of the one fit. `parshaForDate(date, {israel})` gives the Shabbat on or
  after a date with its Hebrew date and reading (`kind:'parsha'`, `idx` of one or two parshiyot, or
  `kind:'holiday'` with a key and day); its `hyear` is the *reading year* (a Tishrei Shabbat before Bereshit
  belongs to the year before its date's — the year whose cycle it closes, as the triennial counts).
  **Proof:** `node scripts/smoke-hebrew-calendar.mjs` (converter round-trips over two centuries, known Shabbatot
  on both schedules, every year 5660–5900 placed once each in order) and, with `--hebcal`, every Shabbat of
  5700–5900 on both schedules against `@hebcal/core`'s `getSedra` (installed outside the repo, `HEBCAL_DIR`; the
  oracle is GPL and nothing of it is copied) — 20,976 agree. A change to the rules is not done until both pass.
- **This week** (`goToCurrentParshah`, and the first visit in `init`) reads the local calendar first: a parasha
  opens (a doubled week its first, as the Sefaria path always did), a festival Shabbat whose reading is in
  `HOLIDAY_READINGS` as the table holds it opens it (`holidayKeyForCal`: in Israel Shemini Atzeret is also Simchat
  Torah, so it opens V'Zot HaBerachah), and a Shabbat the table does not hold still asks Sefaria's calendar for the
  day's reading (`fetchCurrentParshah`, the old path, kept as the fallback): Chol HaMoed, and the Diaspora's
  Pesach 8 and Shavuot 2, which on Shabbat read from Deuteronomy 14:22 (the table's entries start at 15:19). Every
  festival Shabbat it opens, 5760–5900 on both calendars (438 of 894), agrees with `@hebcal/leyning`'s Torah
  reading (the oracle, never shipped). An ordinary week therefore needs no network. While the parasha on screen
  is this week's, the reading header names the week's special Shabbat — `weekSpecial()`: `specialShabbat(today)`
  → `specialReadingKey` → the `HOLIDAY_READINGS` entry; a `.tt-special-chip` (`torah.reading.special_chip`,
  its tip `special_tip`, or `special_tip_haftarah` when the entry has no Torah `ref` — the parasha's own maftir
  is read then) and an *Open it* button (`openWeekSpecial` → `applyHolidayReading`); nothing is stored, the chip
  is recomputed on every render — and the date lookup names it under any date's parasha. Another week's parasha names the special Shabbat of the date it is next read (`HebCal.nextOccurrence` → `specialShabbat` of that date, memoized per day, parasha and calendar in `_nextSpecialMemo`), dated: `torah.reading.special_chip_dated` ("Dec 5: Shabbat Chanukah — day 1"), its tip `special_tip_dated` / `special_tip_haftarah_dated`, the same *Open it* button.
- **The special Shabbatot** (`HebCal.specialShabbat(date, {israel})`: what the Shabbat on or after `date` reads
  besides its parasha, or null). The keys (`HebCal.SPECIAL_KEYS`): `shekalim` / `shekalim_rosh_chodesh` (the
  Shabbat on or before 1 Adar — Adar II in a leap year — and whether it is 30 Shevat or 1 Adar), `zachor` (before
  Purim), `parah` (the week before HaChodesh), `hachodesh` / `hachodesh_rosh_chodesh` (on or before 1 Nisan),
  `hagadol` (before Pesach), `shuva_vayeilech` / `shuva_haazinu` (3–9 Tishrei; the haftarah differs by the
  parasha), `chanukah` with `day` 1–8 and `rosh_chodesh_chanukah` (30 Kislev or 1 Tevet, `day` 6 or 7),
  `rosh_chodesh` / `rosh_chodesh_masei` (a Shabbat on the 30th or the 1st; Masei and Matot-Masei read their own
  admonition with the Rosh Chodesh maftir), `machar_chodesh` (the day before Rosh Chodesh, never in Av: Re'eh on
  Erev Rosh Chodesh Elul keeps its own haftarah), and the three haftarah replacements `pinchas_after_17_tammuz`,
  `ki_teitzei_consolation` (14 Elul, when Re'eh was Rosh Chodesh) and `kedoshim_special` (Kedoshim alone on 26
  or 28 Nisan or 6 Iyar). The precedence is `@hebcal/leyning`'s (`specialReadings2`, BSD-2-Clause, read for
  the port): a special Shabbat's haftarah first, then Pinchas, Rosh Chodesh, Ki Teitzei, Kedoshim, Machar
  Chodesh. The module only names them; the Trainer's `HOLIDAY_READINGS` holds the readings. **Proof:** the
  smoke pins one date per key and, with `--hebcal`, compares every parasha Shabbat of 5700–5900 on both
  schedules with `getLeyningOnDate`'s `reason` — 20,000-odd agree.
- **The cycles.** Full is PocketTorah's `aliyah.json`, as before. Triennial and Weekday read `data/leyning/*.json`
  — `weekday.json` (each parasha's Monday/Thursday reading, its first aliyah in three) and `triennial.json` (the
  three-year divisions: every parasha's `variations`, the seven combined entries' `years` and `patterns`) — built
  by `scripts/build-leyning-data.mjs` from `@hebcal/leyning` and `@hebcal/triennial` (BSD-2-Clause; the license
  sits beside them and the builder pins the versions), keyed by parasha number, fetched `?v=1` the first time a
  non-Full cycle is chosen (`loadLeyningData` / `ensureLeyningData`; the full aliyot stand in until they land,
  the section's note says loading or failed with Try again). `aliyahLookup(parshahEn, cycle)` returns the cycle's
  aliyot (`cycle` defaults to `cycleKey()`; **every audio caller asks for `'full'`** — PocketTorah's files are
  the full-kriyah aliyot whatever the cycle); `resolveRef` builds the Full-reading range from the cycle's first
  and last aliyah and marks the result `overlay: true` with `aliyahNum: null`. The triennial year:
  `triennialContext(p)` = the reading year the parasha next falls in (`HebCal.nextOccurrence`) → `triennialYear`
  (`((hyear − 5744) mod 3) + 1`) unless chosen by hand, and for a sometimes-doubled parasha the cycle's
  Together/Separate pattern (`HebCal.doubledPattern`) — a together year reads the combined entry's `Y.n`, a
  separate year the single's `<letter>.n` where the letter is the combined entry's `patterns[pattern]` (`'Y'`
  for never-doubled and `TTT`), `@hebcal/triennial`'s own rule; the section's note names the year and, in a
  together year, the partner. The Weekday cycle offers aliyot 1–3 and no haftarah: `clampScopeToCycle()` (run
  before every resolve) sends any other stored scope, a link's included, back to the whole reading, and
  `updateScopeSelectState` hides the options (`cycleAliyahMax()` also bounds the fullscreen stepper).
- **Maftir** (`parsha-maftir`, between Aliyah 7 and Haftarah) is the division's `M` range — PocketTorah's
  `aliyah.json` on the Full cycle, the year's `M` in `triennial.json` on the Triennial — and `maftirOffered()` says
  whether there is one: never on the Weekday cycle, never for V'Zot HaBerachah (neither file names one). Where it is
  not offered, `updateScopeSelectState` hides the option and `clampScopeToCycle()` sends a stored or linked Maftir
  back to the whole reading. PocketTorah has no maftir file, but the maftir always lies inside aliyah 7, so
  `resolveRef` marks it `overlay: true` on every cycle: Chant plays aliyah 7's recording from the maftir's first
  word, and Loop is not offered (the overlay rule below). The fullscreen ‹ › steppers run 1 → 7 → Maftir.
- **Audio for a cycle range is the holiday overlay.** `readingIsOverlay()` = custom scope or a resolved
  `overlay` reading, `overlayRef()` its range; `chantVerse`, click-to-seek, the Loop guard and the verse controls'
  `canLoop` read it, so a Triennial or Weekday verse chants through `chantHolidayWord` (the containing full
  aliyah's file under the reading, the words mapped by verse). *Chant all* on such a range (`chantOverlayNext`,
  `chantAllState.overlay`) plays the full aliyot the range spans under the reading in turn — the first from the
  range's first word — and on the last sets `_verseEndStopAt` at the first word after the range
  (`chantAllState.stopsAtRange`, which the timeupdate stop turns into `stopChantAll`); a holiday reading keeps
  its old navigate-away chain. *Chant all* on a full parasha ends with aliyah 7: the haftarah is not on screen
  (it is its own reading, one Reading choice away, with its own recording). `readingKey()` adds the cycle (and a
  triennial range) so `lastPos` never crosses cycles.
- **Torah portion lookup** is the Calendar tab's second section: a date field (today by default; never stored) → `lookupRender()`
  writes the Shabbat's civil date (`toLocaleDateString` in the UI's language) and Hebrew date (`torah.lookup.hebdate`
  with the 14 `torah.lookup.month_*` keys), the parasha (`torah.lookup.parsha`, a doubled week joined and noted)
  or the festival (`torah.lookup.holiday_*`, the day for Pesach, Sukkot, Shavuot and Rosh Hashanah) on the chosen
  calendar, and the triennial year while that cycle is on; **Open** (`lookupOpen`) loads the parasha through the
  picker's own writes, or the festival reading when `holidayKeyForCal` names one. Open, Open the special reading and
  the tab's Jump to this week's parsha close the drawer first, as a favorite's Open does (the reading loads behind the
  modal drawer, under all of it on a phone); the holiday lists keep it open, their pressed button being the feedback. The calendar radios, the
  cycle radios and `applyI18n` re-render it — but only while the Calendar tab shows: with the tab hidden (init's call
  among them) `lookupRender()` marks the lookup stale and `setSettingsTab('calendar')` draws it (`_lookupDraw`) before
  unhiding the panel, so its `aria-live` result announces nothing on opening and the date line's first
  `toLocaleDateString` (the locale's date data) never runs before the reading's request goes out.
- **Parasha icons** (`js/parasha-icons.js`, `window.ParashaIcons`; the module and its catalog:
  `docs/reference/shared-components.md` → Parasha icons) lead a weekly reading's `.tt-ref-hdr` and the lookup's
  result line while the Display section's *Show parsha emojis* (`showParshaIcons`, default on, read as `!== false`)
  is on; the switch re-renders both, rides the settings blob and travels in a practice link. The header shows the loaded parasha's icon, or both halves' when a Triennial year reads the pair
  together: `resolveRef()` returns the parshiyot its label names as `named`, and `fetchAndRender` stores their
  indices as `currentRangeIcons` in the same step as `currentRangeLabel`, so a render while another reading loads
  never pairs one reading's icons with another's name. The lookup shows each parasha of the week (a doubled week
  both, in reading order) or the festival's `holidayIconFor` family, which stands in for a parasha's and follows the
  same switch. A custom or holiday range shows no parasha icon: a holiday reading leads with its own, as do the
  holiday buttons, whatever the switch says.
- **The parasha emoji gallery.** In the reading header the parasha icon (one, or both halves of a doubled Triennial
  week) is a bare `<button class="tt-emo-open">` built by `parashaIconsLeadHTML()` with an inline `onclick` (it
  survives every `renderText` rebuild; `onReadingClick` / `onReadingKeydown` leave buttons alone); it lays the
  header out exactly as the bare icon did, and the lookup's icons stay plain. It opens `#ttEmoDialog` (with
  `#ttEmoBackdrop`), a sibling of the favorite popup in `<body>` on the same modal contract: its own Tab trap,
  Escape stopped before the drawer's document handler, focus back to the opener or, when `renderText` replaced it,
  to the new header button; above the fullscreen controls; hidden in print; no transition.
  `renderParashaGallery()` builds all 54 cards from `parshiyotData`, `ParashaIcons` and `ParashaNotes` under sticky
  book headings (`torah.custom.book_*`): the icon, the names in the UI's order (Hebrew carries `lang="he" dir="rtl"`),
  the localized book with its range isolated left to right, the summary and the why-sentence in `I18n.lang` (English
  as a marked fallback). Each index in `currentRangeIcons` is marked with `aria-current`, a gold border and a
  *Current reading* badge; on open the first one is placed at the top of the list under its heading by `scrollTop`
  (never `scrollIntoView`, which would move the page behind) and takes focus. Every other card ends with *Open this
  reading* (`a.tt-emo-go`, its `href` the `?parsha=` deep link, `data-parsha` the `parshiyot.json` `en`): one
  listener on `#ttEmoBody` takes a plain click, closes the gallery and loads that parasha in place by setting
  `#parshaSelect` and dispatching its `change` (the picker's own handler, so every save, sync and fetch path is the
  picker's), while a modified or middle click keeps the link's new tab. `applyI18n` re-renders an open
  gallery. Without `ParashaNotes` the cards show icon, names and range only; without the data nothing opens. The
  same cards are a page of their own, `parsha_emojis.html` (`docs/reference/shared-components.md` → The parsha emojis
  page), whose cards link here through `?parsha=`; the gallery's heading row links there (`a.tt-emo-page`, *Full page
  and coloring sheets ↗*, in a new tab so the reading stays open), between the title and the ✕.

---

## Chant pitch (`torah_trainer.html`)

The chant transposes in whole semitones (`settings.karaokePitch`, −12…12, default 0) without changing its
tempo: the speed slider stays the element's `playbackRate` time-stretch, and the two compose.

- **The graph.** `<audio id="ttAudio" crossorigin="anonymous">` → `MediaElementAudioSourceNode` →
  `AudioWorkletNode('tt-pitch')` → destination, built lazily by `ensurePitchGraph()`. The processor is
  `js/tt-pitch-worklet.js` (same origin, so `script-src 'self'` covers it — no CSP change; the MP3 host
  sends `access-control-allow-origin: *`, which is what lets the graph read the samples): a time-domain
  WSOLA shifter with a constant latency (~61 ms at 48 kHz) whose 0-semitone output is the input exactly, so
  nothing jumps when the slider passes 0 and the word highlight needs no compensation.
- **When it exists.** Never before a non-zero pitch was chosen. `createMediaElementSource` is called once
  per element for the page's lifetime (the element is reused across aliyot; `teardownKaraokeAudio` only
  drops `src`), and only while the context is `running` — a captured element behind a suspended context is
  silent, so `ensurePitchGraph` leaves the element native until a gesture has started the context. The
  slider's `input` is that gesture; a stored pitch waits for the first tap or key (`_pitchKick`, capturing
  on `document`) or the next `play`. `_pitchGuard` pauses and toasts (`torah.audio.pitch_tap_play`) if a
  captured element is playing while the context is not running (an iOS interruption, an autoplay block).
- **Failing soft.** No `AudioWorklet`, a module that will not load, or a host that refused the CORS load
  (the element's `onerror` retries the same source once plainly; when the plain load succeeds the host, not
  the network, refused CORS — `_pitchState = 'cors'` and later loads stay plain) → `pitchUnavailable()`:
  both sliders `disabled`, a status line under the drawer slider, the chip drops the pitch. The stored
  value is kept — the blob syncs, and a browser that cannot shift must never overwrite the pitch the same
  teacher chose on one that can. The chant keeps playing natively, at its recorded pitch.
- **One writer.** `applyKaraokePitch(v)` (both sliders and the reset); `syncPitchControls()` is the
  read-only settings→controls half (sliders, readouts, `aria-valuetext`, the collapsed-bar chip through
  `syncMiniRate`, and the running node's `semitones` param), called from `syncFormToSettings` and
  `applyI18n`.
- **Storage.** `karaokePitch` lives in the settings blob like `karaokeRate` (it syncs and exports) and is
  never in `LINK_DISPLAY` — a link says how a reading looks, never how it sounds.

---

## Transliteration under each word (`torah_trainer.html`)

`settings.translitPlacement` is `'row'` (the verse-level row / column / block that `tokenizeTranslit`
builds) or `'word'`. With `'word'` and the transliteration on, `renderText` drops the separate row and
`tokenizeHebrew(text, ref, opts, underWord)` makes each word a two-item cell:
`<span class="tt-word" data-twi="N"><span class="tt-wh">Hebrew</span><span class="tt-wtl" lang="he-Latn" dir="ltr">latin</span></span>`.

- **The contract.** There is still exactly one `.tt-word` per Hebrew word, and `.tt-wtl` is never a
  `.tt-word` and never carries `data-twi` — every consumer that counts words (`updateKaraokeWordRefs`,
  `paintKaraokeIdx`, click-to-seek, `computeVerseAudioBounds`, `hebWordIndexInVerse`, the rover, the copy
  path) is unchanged. `body.translit-under` is written by `renderText` only, so it is on exactly when the
  cells exist: never with a dead library (the `_translitDead` chip still decides), never on the empty card.
- **Per word, from the raw token.** `translitForWord(raw, maqafAfter)` transliterates one word at a time
  (the verse-level output cannot tell a maqaf from a Simple-stressed syllable hyphen, so it is never split
  for this), from the RAW token so a hidden-nikkud display still transliterates, memoized by style + word
  in `_wtlMemo` (`wireTranslit` clears it on a style change; `''` is never stored, so the
  `translitlibloaded` rebuild fills the cells). A proclitic is tried with its maqaf first, for the
  library's stress and dagesh context, then plainly. Beneath both placements `applyTranslit` memoizes every
  input by style + text in `_tlMemo` (never `''`; the style is in the key, so nothing clears it), so a
  re-render never runs the library again over a reading it has already transliterated.
- **Follow.** `karaokeFollowEffective()` returns `'hebrew'` while the placement is `'word'` (the Latin line
  moves with its Hebrew cell; a stored `'translit'` would otherwise neutralise every highlight) and is what
  `applyKaraokeAppearance` and `updateKaraokeWordRefs` read; the Follow radios keep their value and
  `#kfUnderNote` says so.
- **CSS.** The cell is an `inline-flex` column (its baseline is the Hebrew item's, so the bare maqaf text
  between cells stays on the line). `text-decoration` on the cell would propagate into both items, so the
  karaoke *Under* style and the trope clause underline (screen fallback and print) are re-homed on
  `.tt-wh` — the family colour rides a `--tt-tl` custom property set beside each `text-decoration-color`;
  backgrounds, outline, hover and focus stay on the whole cell. `.tt-wtl` reads `--tt-translit-size`, so
  the Translit size slider sizes it.
- **Storage.** `translitPlacement` is in the settings blob and in `LINK_DISPLAY` (how a reading looks). The
  copy path never receives `underWord`, so a paste never carries the Latin line; the handout forces the
  transliteration off as before.

---

## Side by side — one row per verse (`torah_trainer.html`)

`renderSideBySide` builds one `.tt-grid-col` per text (translation, transliteration, Hebrew) and gives every
cell an explicit `grid-row` (the verse's row; an aliyah divider owns a row of its own and spans `1 / -1`) and
`grid-column`. With a second text beside the Hebrew the grid carries `.tt-print-parallel` and
`data-print-cols`, and the column wrappers become `display:contents` — on screen above the 720px collapse and on
paper alike — so a verse's cells share one row and can never drift apart; the column count comes from
`data-print-cols`, which the explicit column numbers assume. At 720px and below the columns stack; with the
Hebrew alone the wrappers stay plain blocks. Stacked, the Hebrew column comes first, then the transliteration,
then the translation (CSS `order` on the wrappers, `@media screen and (max-width: 720px)`): in source order the
whole translation stood above the Hebrew on a phone. Screen only, since a printed page can be narrower than 720px.

Interlinear on a phone (600px and under, screen only): each `.tt-verse-row` stacks, so its row label sits above its
line and the text takes the full width. The head row (the verse number and its buttons) carries `.tt-verse-head`
in both row builders, Interlinear and Trope staff, and stays a row; the staff layout's rows have no label and one
child, so they lay out as before.

The column ORDER does not mirror: `.tt-grid` is pinned `direction:ltr`, so column 1 (the translation) is on the
left and the Hebrew, the last column, on the right in the English and the Hebrew UI alike, as in a bilingual
Chumash — on screen and on paper. Each column sets its own direction (the Hebrew column `rtl`, the Latin rows
`ltr`), and `[dir="rtl"] .tt-grid-col h3` gives the headers back the Hebrew UI's direction (they are translated
chrome). An RTL sweep must not "fix" the pin.

---

## Practice link — the sender's look (`?s=`, the link view)

`torah_trainer.html`'s Copy link (`copyPracticeLink`, in the settings drawer's Share tab, reached through the
toolbar's Settings button; the readable-param half is in `shared-components.md` → *Share links*) has an **Include my
settings** switch under it in that tab (`#ttShareSettings` → `settings.shareIncludeDisplay`, remembered and
synced with the blob).

- **What travels.** `LINK_DISPLAY` is the one list of carried keys, each with the check a value must
  pass: layout, the four show-toggles (nikkud, te'amim, transliteration, translation), the parsha emojis switch
  (`showParshaIcons`), the transliteration style and placement, the Hebrew font and the three text sizes, vowel coding (on, mode, scheme,
  overrides), trope coding (on, look, overrides, color by, mark colors, unchecked marks), karaoke style and follow, and the Trope staff's words, key,
  voice, direction and note names (`staffWords`, `staffShift` as a whole number of half steps, `staffVoice`,
  `staffDir`, `staffNoteNames`; the layout itself travels as `layout: 'staff'`). Enum lists are read from the
  page's own radios and `<option>`s (a color list's No highlight is left out: it travels as the
  on/off boolean, never as a mode, and a list's look travels only while its coloring is on,
  `LINK_LOOK_SWITCH`), colors must be `#rrggbb` (`TROPE_HEX6_RE`), sizes are clamped to
  their sliders, and a font must be in `HEB_FONTS`. **Both ends run the checks:** the sender, so only
  what this page can re-validate ever leaves, and the reader, because anyone can edit a link. `?s=` is
  base64url JSON `{v: LINK_VIEW_V, …}` holding only what differs from `DEFAULTS`.
- **What never travels:** the reading (the readable params carry it), audio speeds and the click
  action, copy and handout preferences, the schedule (the calendar, the reading cycle and the triennial year),
  and **`translationVersion`**. A version title
  would reach Sefaria, and nothing from a link may. A My Font lives on its own device, so it is
  left out, the toast names it, and the reader gets the standard font.
- **The reader's side is a live view, never a save.** `linkViewApply()` runs right after
  `loadSettings()`. It is silent on garbage: the payload must be an object with the current `v`, at
  most 4096 characters. A key the link leaves out takes `DEFAULTS`, so the reader sees the sender's
  whole look rather than a blend with their own. A key it names but whose value fails its check keeps
  the reader's own. A look (`colorCodingMode`, `tropeCodingMode`, `tropeColorBy`) is taken only when the coloring the
  view will show is on (the link's value, the reader's own where the link's is refused, `DEFAULTS`,
  off for both, where it is left out); otherwise the reader keeps their own look, untracked, so a
  link carrying a look whose coloring is off raises no note and gives Keep nothing to take. The keys that differ become `_linkView = {own, shown}`, and **`storedSettings()`
  is what every write stores**: `saveSettings`, `saveSettingsFlush` (the cloud `flush`) and the
  handout's pending-save flush. It stores the live settings with each still-shown key put back to
  `own`. A key whose live value no longer equals `shown` was changed by the reader and is saved from
  then on (released). A choice that writes several keys releases all of them at once
  (`linkViewClaim`), because its "on" may equal the link's: a color-list look releases the list's
  on/off and look, No highlight the on/off only, the trope chip both.
- **Ending it.** The `#ttLinkView` note offers Keep (`linkViewKeep`: end the view, save) and Use my
  settings (`linkViewRevert`: write the stored form, then `cloudReread()`, which already repaints every
  control and the reading). The view also ends on Reset, on a cloud download (`cloudReread`) and once
  every key has been released. Ending it drops `?s=` from the address bar and keeps the reading
  params, so a later reload shows what the reader chose. Until then, a reload shows the link's look
  again. Print and fullscreen hide the note.

---


## Reading assignments — the student panel and the drawer's Teacher tab (`torah_trainer.html`)

`initAssignments()` (called from `init()` after `initCloudSaves()`) tells the chip to offer the student form
(`IvritAccount.init({ studentSignIn: true })`) and renders two things from `IvritAccount.status()` and `role()`
(`asgRender()`, re-run on every account change): the **Teacher tab** of the settings drawer (`#ttTabPanelTeacher`,
three faces — signed out with a Sign in button that opens the chip's menu, a student's account, a teacher with
*Assign this reading…* and the management link) and the **student's panel** `#ttAssign` above the reading, shown
only for a student's account (`asgPanelSync`). `/js/ivrit-assignments.js` is injected by `asgEnsureModule()` only
once a session is stored, so an anonymous visit downloads nothing and sees nothing above the reading —
`smoke-assignments` case I. The panel's *Hide* collapses it to `#ttAsgTopBtn` in the controls strip
(`aria-expanded`, `aria-controls`), remembered per device in `hebrewTorahTrainer_assignCollapsed` (erase-only); while a
take or an upload runs behind a collapsed panel the button's label mirrors the recorder's state line (the panel's
`aria-live` line stays the announcer). The dialog (`#ttAsgDialog`, on the favorite popup's classes and trap) is the
page's: Assign closes the drawer first (the Copy bar's pattern) and Escape returns the focus to the gear.
`asgApplyI18n()` re-renders the lists and the banner on a language switch (wired from `applyI18n`).

- **Deep link:** `?assignment=<code word>` (`IvritAssignments.deepLink`, the *Copy link* on the success card and on
  the teacher page). Signed out, `#ttAsgLinkNote` above the reading asks for the student sign-in (its button is
  `IvritAccount.openMenu({ stage: 'student' })`); a signed-in student claims the code once the module is loaded
  (`asgClaimCode`, the same walk as the form) and the parameter is dropped from the address bar. A teacher's
  visit ignores it. `?assignTo=<student id>` opens the Assign dialog with that student pre-ticked (the class view's
  *Assign a new reading…*).
- **Teacher:** *Assign this reading…* takes `resolveRef()`'s `ref` — accepted only when it is one Torah range
  (`ASSIGN_REF_RE`, then `parseSharedRef`); a haftarah, a megillah or a multi-part holiday reading is refused with a
  hint toast. The dialog (title, a generated code word with *New code word*, minutes 1–30, due date, class, keep-for
  days, classmates may listen) creates the row through `IvritAssignments.assignments.create` with the Trainer's own
  identifiers in `reading` (`parshahKey`, `scope`, `holidayKey`, `holidayPart`, `readingCycle`), the **Who** choice
  (everyone with the code word; a class, whose students are enrolled on create; chosen students from a checklist
  grouped by class — the enrolment is a second write through `assignments.enrol`, reported on the success card
  and never fatal, since the code word still works), the **Verses** checklist (every verse of `currentVerses`,
  all ticked or the Copy bar's ticks when any; the unticked keys travel as `reading.skip`, and the student's
  page sets those verses aside — `asgMarkSkipped` after every `renderText`, `tt-verse-skipped` + a tag — only
  while the assignment's own ref is on screen) and, while the dialog's
  *Students see this reading with my display settings* box is ticked (on by default whenever the look differs from
  the defaults; disabled with a note when it does not), the teacher's look as `reading.view` — `linkDisplayObject()`,
  the very object the practice link's `?s=` encodes, so the same `LINK_DISPLAY` validators and the same
  My-Font exclusion apply; `syncAsgLookSummary()` writes the dialog's summary line. A look too large for the row's
  2000-byte CHECK (`ASSIGN_READING_MAX`) is refused in the dialog, never trimmed silently. The success card shows
  the code word large. A code word already used by that teacher is refused (`23505` → `assign.error.code_taken`).
- **Student:** `asgClaim` → `IvritAssignments.claim(code)` → `asgSetCurrent(row, true)` → `asgApplyView(row)` (a
  `reading.view` opens as a link view, `linkViewApply(view, 'teacher')`: the values swap in, the controls, font and
  colorings repaint through the cloud-download sequence, and the `#ttLinkView` banner says *your teacher's display
  settings* with Keep / Use my settings — nothing is saved until Keep; a row without a view ends a previous
  teacher's view) → `asgLoadRef(ref, label)`,
  the `?ref=` walk (`parseSharedRef`, `customRef` / `customLabel` / `scope = 'custom'`, the containing parasha seeded,
  `saveSettings(); syncParshaSelect(); fetchAndRender()`), so every reading tool works on the assigned range. The
  recorder (`IvritAssignments.recorder.create`) counts its own clock and stops at the assignment's minutes; states
  idle → starting → recording → stopped → uploading → done / failed are one `aria-live` line (`#ttRecState`), with
  the upload announced at quarter steps only. A failed upload keeps the pending row for *Try the upload again*
  unless the server's answer rules it out (`closed`, `not_accepted`, `too_large`, `unsupported_type`, `not_found`).
  The panel leads with *You have N assignments* (the joined list, open ones counted; the folded top button carries
  the count), each with *Open the reading*, its current take, status and the teacher's comment; *Re-record*
  reloads the range and focuses Record; the code form sits below under *Have a code word from your teacher?*. *Classmates' recordings* appears only while `peers_can_listen`.
- **Strings** are `torah.assign.*`; the management page's are `assign.*`; the module's errors `assign.error.*`; the
  chip's `shared.account.student_*`.

## Your account — what the two pages round-trip

Both pages sync one settings blob (and the Trope Tutor its mastery progress) through the shared module
(`docs/reference/accounts-and-cloud.md`); what matters here is what a download must not change.

- **Torah Trainer's translation version is display-only when it cannot be honoured.** `settings.translationVersion`
  is the teacher's choice and is written only by the Version box (and once, as a first-ever default, by
  `populateVersionDropdown`). When a book's licence-filtered list does not offer it, or the version returns no
  translation for a passage, or Sefaria returns it under a licence that is not open, the substitute (JPS 1917, else
  the first English version by licence rank) lives in `_versionFallback`, `effectiveVersion()` is what the fetch
  asks for and the Version box shows, and the stored choice travels through a sync untouched. The substitute is
  decided anew at the start of every `fetchAndRender` (from the book's list where it is already cached, else by
  trying the stored choice and checking the answer), a new choice clears it, and `populateVersionDropdown` keeps
  the one the text path set — it used to clear it, leaving the box and the footer naming a version not on screen.
  A list that arrives after a newer `populateVersionDropdown` call is ignored (`_versionListSeq`): a haftarah's list
  landing once the teacher is back on the Torah aliyah must not fill the box.
- **Which translations the Torah Trainer may show.** The licence rule is the Tefillah Trainer's `licenseName` /
  `isOpenLicense`, word for word (only Public Domain, CC0, CC BY, CC BY-SA, CC BY-NC, CC BY-NC-SA; NoDerivatives and
  `unknown` refused): keep the two copies alike. It is applied to the book's list (`offeredVersions`) **and to the
  version Sefaria returns** (`fetchSefariaText` drops a translation that is not the one asked for or is not open,
  before the cache, so render, copy and print never see it). A version is requested as `translation|<title>`
  (`english|<title>` is matched against the language family and returned nothing for a French title). The list
  shows the English versions, then an *Other languages* group, split by the title's own `[xx]` tag before
  Sefaria's `actualLanguage` (`versionLangOf`: the field calls a Romanian and two Turkish versions English); the
  default and every automatic substitute are English; while another language is on screen the two "English"
  headings read "Translation" (`transHeading`) and the translation text carries its `lang` in every layout
  (`transLangAttr`, on the text only — the heading is the interface's own word), English included: unmarked, it
  is read under the Hebrew UI's `lang="he"`. A transliteration row, cell or Page view block carries
  `lang="he-Latn"`, as the under-word one does (the Tefillah Trainer alike;
  `scripts/loop/probes/S678-trainer-translation-and-translit-carry-their-language.mjs`).
- **The footer credits what is on screen.** `_shownTrans` / `_shownHeb` are the returned versions of the reading on
  screen (`parseSefariaResponse` keeps `_he` / `_en`): `updateTransFooter` names the translation and the licence it
  came back under, `updateHebFooter` appends the Hebrew edition and its licence to "Hebrew text via Sefaria" (a
  pinned-English credit; the Hebrew is credited, not gated).
- **The install hint steps aside.** `pwa.js`'s hint (fixed at the bottom of a phone) is hidden while the picture gallery, the settings drawer or the copy dock is up: each ends where the hint sits (`scripts/loop/probes/S673-install-hint-clears-drawer-and-dock.mjs`).
- **The reading on screen stays with its tab.** The settings are one row, so a merge with what another tab or another
  device wrote brings that side's reading along (`READING_KEYS`: `parshahKey`, `scope`, `holidayKey`, `holidayPart`,
  `customRef`, `customLabel`). `cloudReread()` keeps the six that are on screen, and saves them again when the store
  holds others, once this load's first sync has landed (`_syncLanded`, set by `ivritsuite:hydrated`) or the reader
  has chosen another reading than the one the page opened on (`_readingAtAttach`, taken in `initCloudSaves`).
  Until then a download is where the teacher left off on another device, and it is shown; a link's reading is kept
  as above. Everything else in the row is re-read as usual, so the look still follows the other tab or device.
  The Tefillah Trainer does the same for its prayer and nusach. Proved by `smoke-sync.mjs` D47 (D46 there).
- **The Torah Trainer's favorites are two rows beside the settings blob** — `favorite` (one row per saved
  reading) and `favoriteFolders` (its tree, merged through the page's `merges: { favoriteFolders: ftMergeTrees }`).
  `onLocalChanged(kind)` branches on the kind: the two favorites kinds only re-render the list
  (`renderFavorites`, which re-reads its keys); everything else takes the handout-guarded `cloudReread`
  below. Deleting a favorite reaches the account like any other write (*Settings drawer → Favorites*).
- **A download during the handout print override waits.** `onLocalChanged` sets `_pendingCloudReread` while
  `_handoutActive` (the module's flush is a no-op then and `paused: () => _handoutActive` postpones write-through,
  so the download stays in the store and the override never goes up) and `_handoutExit`
  runs `cloudReread()` — the `resetAllSettings()` sequence plus `syncParshaSelect` and the fallback reset
  (`syncFormToSettings` re-syncs the handout section too) — afterwards. The Trope Tutor's hook also rebuilds the drill-scope box (`buildDrillScopeSel`),
  which is otherwise built once at init.
- **A tradition chosen but not offered stays chosen.** The Trope Tutor's `settings.melody` and the Torah Trainer's
  `settings.staffTradition` keep a tradition's id on a device where it is not offered (not approved yet, or a preview's
  choice); the page draws the default chart and a round trip leaves the stored choice as it was.
- **A practice link's look never reaches the account.** While a link view is up, every write (the module's
  `flush` included) stores the reader's own display values, so opening a link cannot make the settings row read
  "newer here". A download ends the view (`cloudReread` calls `linkViewEnd` first), except the download of the
  load that opened the link (`_linkLookFirst`, down at that sync's `ivritsuite:hydrated`, as `_linkReading` keeps a
  link's reading): what of the look is still on screen is laid over the downloaded settings, still unsaved, with
  its banner (the link is the newer request); *Use my settings* lowers the flag before its re-read.
- **A font this device lacks stays chosen.** `setHebFont` on an unknown name keeps `settings.hebFont`, clears
  the `.font-opt` highlights and, once `refreshMyFonts()` has answered (`_myFontsLoaded`), shows
  `shared.fonts.missing_note` under `#fontOptions`.
- **A deliberate reset is a write like any other** and reaches the account and every other signed-in device
  at its next load; while a session is stored the confirms say so (`torah.confirm.reset_all_cloud`,
  `trope.confirm.reset_all_cloud`, `trope.confirm.reset_progress_cloud`). *Reset all settings* writes the
  defaults instead of removing the key (the Trainer through `storedSettings()`, skipped while a handout print
  is up; the Tutor its `DEFAULTS` clone; each cancels its pending debounced save first): a settings row gone
  from the account is put back by the next device that still holds one, while a written default travels as
  the newer value. The Trope Tutor's progress reset also
  stamps `resetAt = Date.now()` — the registry's `watermark` for that row — so the lossless merge (max per
  trope) cannot bring older mastery straight back from another device: the side whose watermark is older
  counts as empty, the newest watermark is kept, and `loadProgress()` and the hook's re-read keep the field
  (the hub's `tropeProgressMerge` and the `.ivrit` apply carry it too, and the hub's merge drops the side whose
  watermark is older). Practice on a device that had not yet
  loaded the reset is dropped, and the confirm says so.
- By design: `?parsha=` / `?holiday=` / `?ref=` deep links persist the reading and travel (a bookmark on one
  device is the next device's starting point, and a favorite is the durable form of the same reading); a
  `?ref=` range seeds `parshahKey` only when the device has none, so a teacher's own week survives opening a
  colleague's link; the reading a link opens outlasts the load's own sync: each branch records the fields it wrote
  (`linkReadingMark` → `_linkReading`), and a `cloudReread` while the teacher is still on them puts them back and
  saves, so the account takes the link's reading even where another device moved the same fields since this
  device's last sync (the merge would keep the account's side); the record ends at this load's first successful
  `ivritsuite:hydrated` for the page or once the teacher opens another reading; `lastPos` and `loopVerse` stay per device (omitted — the cross-device memory of *what* to
  read is a favorite, not the scroll position); the Trope merge
  maxes `w` as well as `r` (mastery can read lower after a lossless merge, never higher than either side);
  `progress.v` is maxed and then forced to the current schema version.

## The te'amim fallback face (`'IvritSuite Taamim'`)

Frank Ruhl Libre has no cantillation glyphs, and a browser falls back per grapheme cluster, so a letter
that carries a te'am is drawn whole — letter, nikkud and te'am — from the last face of the stack. That
face is `fonts/IvritSuiteTaamim.woff2`, built by `python3 scripts/build-taamim-font.py` (fontTools +
brotli; the build is byte-reproducible) from two OFL fonts in `fonts/`:

- **Letters, dagesh forms and vowels: Frank Ruhl Libre** at weight 400, with its own anchors, so a letter
  with a te'am is the same outline, at the same size, as the letter beside it.
- **Cantillation marks: the Noto Serif Hebrew subset** (`fonts/NotoSerifHebrew-Taamim.ttf`, kept only as
  this build's source — no page loads it), scaled to Frank Ruhl's letter height.
- **Positioning generated by the script from the outlines:** the marks under a letter form one row in
  reading order (centred where the letter is symmetric; past the leg on qof; beside the stem on a final
  letter), yetiv and dehi stand right of the vowel, accents above stand over the middle of the letter
  (beside lamed's ascender, over it when too wide), move aside or up for a holam, and stand side by side
  when a letter has two; postpositive accents sit over the letter's left end and prepositive ones over
  its right end, moving out when an accent over the middle needs the room. `U+034F` (CGJ, which the MAM
  text uses to keep two marks in order) has an empty glyph, so a mark after it is still placed.

**Never edit the `.woff2`; change the script and rebuild.** `python3 scripts/check-taamim-font.py` is its
proof: it shapes every letter-plus-marks cluster of `scripts/taamim-clusters.txt` (every distinct cluster
of the Torah, the Prophets, the five Megillot and Psalms in Sefaria's *Miqra according to the Masorah*,
with its count) with HarfBuzz, draws each glyph where it lands, and fails on a missing glyph, two marks
that touch, a mark on its letter, or a mark hanging far past it; a second pass proves that each cluster
without its te'amim draws exactly as Frank Ruhl Libre draws it. Run it after every rebuild (about a
minute); `--font fonts/NotoSerifHebrew-Taamim.ttf` shows what the plain subset did. It proves HarfBuzz
(Chrome, Edge, Firefox, Android); Safari's shaper reads the same tables but is not run here.

**Larger letters with trope marks** (`settings.tropeBigLetters`, default on; Torah Trainer, Tefillah
Trainer and Trope Tutor): the three pages declare the same file a second time as `'IvritSuite Taamim
Large'` with `size-adjust:110%` — the size a letter with a te'am had while the fallback was the plain
Noto subset — and `taamimFace()` puts that name before the plain one in the stack unless the setting is
`false`. `applyTaamimFace()` swaps the face in whatever stack is live and syncs the switch; it runs from
`syncFormToSettings()`, so every restore path applies it. The setting travels (presets, `.ivrit`, the
account, a practice link's display fields). A font with te'amim of its own (Ezra SIL, Shlomo, Keter Aram
Tsova…) never reaches the fallback, so the switch changes nothing there; a browser without
`size-adjust` (Safari before 17) shows one size. Every other page uses the plain face only.
