# Name Tags (`name_tags.html`)

Printable student name tags from a class list. The page is **public**: the home page links it (the *Name Tags* tile in the *Teach & print* group, beside the
Classroom Dashboard's — the two tools show the same class lists, below),
it is `index, follow` with its own social tags (the shared `og-card.png`) and JSON-LD, and it is in `sitemap.xml`,
`llms*.txt`, `sw.js` `CORE_ASSETS` and the 404 page's tool list. It is a full tool page: CSP, i18n (`nametags.*`),
the account chip and sync, `.ivrit` files, the AllTools registration of its keys, a tour, and the backend smokes.

- **The hub's Name Tags tile** is `.tool-tile[href="name_tags.html"]` (`home.md`). Every tool page's *Related Hebrew Tools*
  footer links it (`shared.nav.link_nametags`) right after the classroom display, and first on the Dashboard's own
  list (its class lists' companion); the parsha and holiday pages carry it through their builders' copied footer.
  The Trope Atlas's short trope-only list leaves it out, as it leaves out the Dashboard. Name Tags' own footer carries
  the same *Related Hebrew Tools* list (after its FAQ and How-To fold-outs), the Dashboard first.
  The hub's one-time What's-new card announces it with the Holiday Guide (`WN_ID` `2026-11-name-tags`,
  `home.whatsnew.item_nametags` first); its *Show me* scrolls to the Name Tags tile, rings it once and focuses it.

## Storage

| Key | Synced as | What it holds |
|---|---|---|
| `ivritSuite_classes` | `Classes` / `class` (one row per class) and `retired` — the suite's shared classes | The class lists: written only by `js/ivrit-classes.js` (`docs/reference/class-roster.md`), shared with the Classroom Dashboard and Flash Cards. A student is `{ id, he, en, tr?, ex? }`; `tr` is stored only when typed (the automatic transliteration is computed at render and never stored, so it cannot differ between devices); `ex` overrides the class's `extra` for one student |
| `hebrewNameTags_lists` | `NameTags` / `list`, map/item — still registered, **no longer written by this page** | The lists as they were before the shared classes (`{ "<list name>": { v: 1, rows, extra } }`): read by `js/ivrit-classes.js`, which shows each as a class under an id computed from its name, and never rewritten |
| `hebrewNameTags_settings` | `NameTags` / `settings`, single/assign, no `omit` | The design and print options (`NT_DEFAULTS` is the field list and order) |
| `hebrewNameTags_activeClass` | never (per device, erase-only) | Which class (its id) this device last had open. The older `hebrewNameTags_activeList` (a list name) is read once, to find that list's class |
| `hebrewNameTags_panels` | never (AllTools only) | The shared panel-collapse map: the sidebar panels and the class list's fold (`nametags.list.heading`) |
| `hebrewNameTags_sidebarW`, `hebrewNameTags_tourSeen` | never (erase-only) | The sidebar width and the tour's pulse flag |

- **Nothing is written on load.** A first visit shows an unsaved class named by `nametags.list.default_name`; it is
  made (`ntEnsureClass`) the moment the teacher types into it, so no seed ever reaches an account. A class that is
  still only a view of an old list or Dashboard roster is copied into the shared store by its first edit.
- **Classes:** only the open class is held in memory — `ntCur = { id, name, val: { rows, extra }, stored }`, a view of
  `IvritClasses.get(id)` built by `ntAdoptClass`, which **keeps a row object for as long as its student is in the
  class** (the Print boxes and a focused cell survive a re-read). Every change is one of the shared file's operations
  through `ntOp` (`setStudentField` on each keystroke, `addStudent` for the blank row, `removeStudent` /
  `restoreStudent` + `moveStudent` for Remove and its Undo, `moveStudent`, `setClassExtra`, `renameClass`, `addClass`,
  `duplicateClass`, `deleteClass`); each re-reads the store, so a class another tab or device sent is never overwritten.
  `_ntSelf` marks the page's own operation: the page has already drawn its change, so `IvritClasses.onChange` re-reads
  (`ntListsAdopt`) only for a change from elsewhere — another tab, the account, the roster editor. A rename keeps the
  class's id and its one account row, and refuses a name another class has; Duplicate uses the suite's "X" → "X 1" rule;
  the menu follows the shared classes' order.
- **Edit classes** (`#ntClassesEdit`) opens the shared roster editor on the open class, handing it the page's
  automatic transliteration (`host.autoTranslit`) and the shared on-screen Hebrew keyboard (`host.mountKeyboard`).
- **Settings:** the Parsha Emojis pattern — the stored object (`ntSetRaw`) is edited in place and `ntSet` is its
  normalized view; sliders and colour wells update the look on `input` and write on `change` (the sliders are 24px
  tall, the suite's slider floor — a native range is ~16px).
- **`ntFlush`** (the module's `flush`) only applies the two-tab rule to the settings key: a store that moved under this
  tab is adopted. `onLocalChanged('settings')` adopts and writes back; a landed `class`, `retired` or old `list` row
  calls `IvritClasses.landed()`, which re-reads and re-renders, keeping the focused cell and caret, and never writes
  back. The page attaches with `alsoPull: ['Classes']` and `merges.class`.
- **Limits:** the shared classes' — 40 classes, 200 students a class, 120 characters a field or class name — and a CSV
  of 1 MB; each refusal is an inline note, never an `alert()`.
- **Row order is the `rows` array**, so the save, the sync, the CSV, the `.ivrit` file and the printed sheets all follow
  it (a tag's pastel follows its place). Each row ends in a grip (`[data-move]`): a drag uses pointer events, never
  HTML5 drag-and-drop (which does not fire on touch), with the pointer captured on the `<tbody>` (it never moves, so
  the capture survives the rows being reordered under it) and `touch-action:none` on the grip; the carried `<tr>`
  moves live, the page scrolls near the window's edge but never past the table's ends, and the drop commits through
  `ntMoveRow` (which also keeps the on-screen keyboard on the same student and drops a remove-Undo from the old
  order), saved as one `moveStudent`. A focused grip moves its row with ↑/↓; Escape, a cancelled pointer or a re-render mid-drag (a sync's
  `onLocalChanged('list')`) puts the order back.
- **Naming a new list puts the cursor in its first student's Hebrew name** (Save or Enter, a changed name or not), never on
  the Class list menu: a name typed there would pick another class by its first letter. A rename, and Escape, go back to the menu.
- **Enter in a name field moves down to the same field of the next student** (nothing in the blank last row), and a
  phone's Return key says so: every field of a real row carries `enterkeyhint="next"`, the Rename field (where Enter
  saves the name) `enterkeyhint="done"`.
- **The Class list menu reads the way its class's name does:** `ntRenderListPicker` sets the menu's `dir` from the first
  letter of the open class's name (Latin or Hebrew; a name with neither keeps the page's direction), so a name wider
  than a phone's box loses its end, never its first letters — the same rule as the Dashboard drawer's Class menu.
- **The table is rebuilt only when its rows change.** A change to how the rows read — the transliteration's mode or
  style, the extra column, the header's Print box — updates each row in place (`ntRefreshTable`, which finds a row by
  its own `data-r`, so a row carried mid-drag keeps its student); a move redraws only the rows from its old place to its
  new one (a drag put back, or a table whose row count is not the list's, rebuilds). A new row, Remove, Undo, a list
  switch, an import and a language switch rebuild the table (`ntRenderTable`); a rebuild of 200 rows is a few hundred
  milliseconds on a slow machine, so a new control that changes only what a row shows takes the in-place path.

## Layout: the class list's fold and the hidden sidebar
- **The class list folds** from its heading (`#ntListToggle`, a real button) so the preview rises beside the options;
  folded, the heading shows the open list's menu text. It rides the shared panel-collapse memory unchanged: the
  section is a `.panel` to that engine only (an override drops the sidebar panels' look) and `PANEL_MEM_CFG.scope`
  names the toggle.
- **The options sidebar hides** from the generator's pair of edge tabs on `.nt-app.sidebar-hidden`, per visit only
  (`docs/reference/shared-components.md` → *Collapse / close interplay*). The hide tab is placed by
  `ntPositionSidebarTab` (the seam's `onChange`, window resize, `applyI18n`); at ≤800px there are no tabs and the
  sidebar always shows. The tab glyphs are plain `‹ ›` with no `.dir-arrow` flip: they are bidi-mirrored characters,
  so the Hebrew UI already turns them.
- **The status lines are live regions before their first message** (`.nt-note` and `#ntFontMissing`, `role=status`):
  empty, one leaves the flow (`position:absolute`, `margin:0` — in flow it would still take its panel's gap) but never
  the accessibility tree; `display:none` or `hidden` on an empty one drops it from the tree, and its first message can
  go unheard. A writer sets `textContent` only.
- **The Tour button runs `ntTourStart`**, which shows the sidebar and opens a folded class list on screen (no memory
  save) before the shared engine, which skips any step whose target is hidden.

- **The class list's headings follow their columns' script.** Each cell's own `dir` places its text — a Hebrew name at the
  cell's right edge, a transliteration or English name at the left — in both UIs, so the headings take the same physical
  side (`th.nt-col-he` right, `th.nt-col-tr` / `th.nt-col-en` left): the page's one alignment by script rather than by the
  UI's direction, like the sheets' pinned LTR. The extra line is `dir="auto"`, so its heading keeps `start`.

## Transliteration

The Dictionary's lazy loader (`window.HebrewTransliterator`, `hebrew-transliteration@2.9.1` from esm.sh, jsDelivr as
the fallback; the "Keep in sync" copies, and the Torah Trainer's compact variant) supplies the library. Each copy must
pass `translitWorks` (a known word comes back as plain Latin letters) before it is used: jsDelivr's `+esm` build carries
havarotjs's word classes twice and answers every word with `[object Object]`, so today that fallback always counts as a
failed load and each page's offline path takes over. The page builds its own two schemes from
`HebrewTransliterator.lib.SBL` in `ntSchemas()` (`NT_TR_BASE`): **ch** for ח and כ, **tz** for צ, a final kamatz-he
as a plain *a* (Shira, Rivka), no doubled letters (`DAGESH_CHAZAQ: false`), tzere-yod as *ei* (Eitan), vocal sheva
*e*. **Modern** reads kamatz as *a* and ת as *t*; **Ashkenazi** reads kamatz as *o* and a ת without a dagesh as *s*
(Dovid, Avrohom, Rus). Before the library reads a name, `ntTrPrep` drops a word-initial sheva unless the letter is
י ל מ נ ר or the next one is א ה ח ע צ (Yehuda, Menachem, Betzalel — but Shmuel, Tzvi, Dvora); `ntTrClean` strips
the library's diacritics, drops a word-final *h* after a vowel, and capitalizes each word. A name with no vowel points
gets no automatic transliteration (the library would return consonants), and the note under the table says how
many. The library loads only when an automatic transliteration is needed; offline, the note says so and typed
transliterations still print.

## Rendering and layouts

- **Every line is an SVG `<text>`** sized in inches: its slot is the slider's share of the tag's inner height, its
  `viewBox` the text's canvas-measured box (`ntMeasure`, in the same face at 100 px, the vertical extent widened to a
  reference string so every tag's letters share one size); a line wider than its tag keeps its slot and scales down
  (`preserveAspectRatio` meet). The memo is cleared and the preview re-rendered when a face finishes loading.
- **A tag missing a line lets its own lines grow.** `ntFullLines(list)` collects the kinds of line (`he`, `tr`, `en`,
  `ex` — each line object's `kind`) that any tag in the rendered list carries; a tag with fewer scales its slots up
  together into the height the full set would take (capped at the inner height), at most 2½ times their slider size,
  so a one-name student's tag (a Dashboard roster line, a Hebrew name without nikkud for the transliteration) is not
  half empty. A list whose tags all carry the same lines prints at the slider sizes. **A transliteration that spells the
  English name** (David / David — most of a class; letters only, case and accents ignored, so Dovid / David both print), or spells the
  English name's first words, as many as it has (David / David Cohen — an office file's first and last name), **is
  left off the tag** (`omit` on its line in `ntLinesFor`): the line still counts as present, so that tag keeps the slider
  sizes rather than growing, and the set stays uniform.
- **Bubble letters** are two layers of the same text: a round-joined stroke of `2 × (puff + edge)` in the ink colour,
  then a stroke and fill of `2 × puff` in the inside colour (white to colour in, or a chosen colour). Puff is in font
  units (`2 + slider × 0.05`); past about 7 the letters' counters fill in. The nikkud is left out in bubble mode.
- **Plain paper:** Letter or A4 at a 0.35 in `@page` margin, a 0.3 in gutter with a dashed cut line down its middle;
  1 and 4 a page turn the paper (`NT_PLAIN`); 30 a page is three columns of ten small tags. **Desk tent cards** (plain paper, 1 or 2 a page) split each cell at a
  dashed fold line and turn the top face 180°.
- **Avery labels** (`NT_AVERY`, Letter, `@page` margin 0, labels placed from the paper's edge): 5165 (1), 5126 (2),
  5168 (4 — its labels are taller than wide, so the tag is laid out turned 90°, placed at the label's centre by its own offsets
  in inches: a percent translate on that bordered, turned box made Chrome's print draw a phantom border side down to the
  paper's edge and shift the lower labels), 5164 (6), 5395 (8, name badges),
  5163 (10), 5160 (30, the 2⅝ × 1 in address label). Sizes, first-label offsets and pitches are the gLabels template
  database's — except the 5160's columns, which follow Avery's own template (3⁄16 in at each side, 1⁄8 in between
  columns; gLabels sets both at 5⁄32 in, moving the outer columns 1⁄32 in); measured from a printed PDF
  the label corners land within the pixel and corner-radius tolerance. *Print the label outlines too* adds the
  label shapes to the print (a test page on plain paper).
- **Print only the students chosen.** Each row has a Print box (ticked by default; the header's box ticks or clears every row and reads mixed while some are out): an unticked student is left out of the preview and the print (`ntPrintableRows`), and the preview's status line says "Printing n of m". With every student unticked the preview shows the sample with no count beside it, and the note — and a Print press — says no student is ticked (`nametags.preview.print_none`), never an empty list's "type a name" / "Add a student" (those stay the empty list's). A ticked student whose tag would carry no line under *On each tag* (an English name alone with the English name off, an extra line alone with the extra line off) gets no tag, and the same note counts them (`nametags.preview.no_line`); "of m" counts the whole list (`ntPrintWhy`). The choice is held on the row object in memory (`_ntSkip`, a WeakSet) for this session only — it is deliberately not a setting, never saved, synced or carried in a file, so a reload prints everyone again. It follows its student: a row object lives as long as its student does, so a re-read of the class (a change from another tab or the account, a restore, a corrected name) keeps it, and while another class is open it is held by student id (`_ntSkipMem`); a new student prints.
- **The preview is the print.** Each sheet is drawn at its real size in a frame scaled by `--nt-k`; print CSS drops
  the scale and everything around the sheets, and `#ntPageSize` holds the `@page` rule `ntPageStyle` writes on every
  render. On paper each sheet's box is a hair (0.02in) shorter than the printable area so rounding never adds a blank
  page, and its clip reaches that hair back (`overflow:clip` with `overflow-clip-margin`), so the last row's bottom
  border prints as whole as the first row's top; a browser without the clip margin keeps the sliver. The sheet is laid out in physical coordinates (pinned `direction: ltr`, like the keyboard's qwerty rows),
  and its ink and paper are literal light colours in either theme.
- **One render a frame, and a pause while typing into a long list.** Every change queues one rebuild of all the
  sheets on the next frame (`ntQueuePreview`); a keystroke in a list of more than 40 students — in a cell or in the
  extra line, which sits on every tag — waits for a 250 ms pause in the typing instead (`ntQueuePreviewTyping`), so each
  keystroke on a phone stays cheap. Print and a browser print (`beforeprint`) draw a pending render at once.
- **A sheet off-screen costs nothing to rebuild.** `.nt-frame` carries `content-visibility:auto`, so only the sheets near
  the viewport are styled, laid out and painted after a rebuild (a slider drag on a long list otherwise laid out every
  tag on every frame); the frame's own size is explicit, so the column's height and scroll never change, and the print
  block pins `content-visibility:visible` so every sheet prints. The frame's contents are paint-contained, so their
  screen pixels sit on the frame's own raster alignment (glyph edges differ from an uncontained sheet by a sub-pixel
  phase; the markup, the print and the geometry do not).

## The Classroom Dashboard's classes

The two pages show **the same classes** (the shared class roster), so nothing is copied between them: a class made on
the Dashboard is in this page's menu, and a name corrected here is corrected there. The Dashboard's *Open Name Tags ↗*
opens **`?from=dashboard`**: `ntFromDashboard()` (after `I18n.ready`) opens the class that is live on the dashboard
(`activeRosterId`), unfolding the class list for the visit without rewriting its remembered fold, and drops the param
with `history.replaceState` (the others and the hash stay).

## CSV

The parser, the header table, the script sorter and the add-by-name match now live in `js/ivrit-classes.js`
(`IvritClasses.csv.*`), so the roster editor on any page reads a file the same way; this page's `ntParseDelimited` and
`ntImportRows` are thin calls into it. The parser is `scripts/build-locales.js`'s RFC-4180 one with the delimiter
sniffed (tab, semicolon, comma). `importRows` finds columns by an English or Hebrew header (`NT_HEADERS`: Hebrew/עברית, English/Name/First
plus Last, Transliteration/Pronunciation/תעתיק, Extra/Class/Grade/כיתה) and, when no header names a name column
(no header row, or "Full Name" / "שם מלא" / "תלמיד" beside a class), by content among the columns left: a class or
room column — every value short and holding a digit and a letter ("3B", "Room 12", "ג1"; a name or a transliteration
carries no digit), or one value on three or more rows ("Kindergarten") — is the extra line; then the column of Hebrew
letters, then the first and second Latin columns (a column of bare numbers, an ID, is not read). A column named for the language (English / שם באנגלית /
אנגלית, `NT_EN_NAMED`) beside a first-name column (Name / First / שם פרטי, either order) is the English name, and the
first-name column becomes the name's first half: with the last name it fills the field of its own script. A name in the other script's column — Hebrew first and last
names under שם פרטי / שם משפחה, "דָּוִד David" in one Name column, the two columns swapped — is sorted by script with
`csv.splitName`; a row with no name and no transliteration (a class column alone) is not a
student. A file is decoded as UTF-16 when it carries a byte-order mark or its NULs sit on one side of every byte pair (Excel's
"Unicode Text"), else as UTF-8, falling back to windows-1255.
The import offers Add (`addStudents`) / New list (`addClass`, named from the file) / Replace (`replaceStudents`, after a
`confirm()` naming the account-wide effect when signed in; the students it takes out stay in the class's
removed-students record); an import that brings extra-line values turns the extra line on. **A class's one extra line is the list's:** an import into an empty list without a line of its own, whose every row carries the same value (a Homeroom column of "3B"), sets the list's extra line instead of each row's, and a row repeating the list's line carries none — so the box above the table (*Extra line on every tag in this list*) still changes every tag; a row's own different line stays its own. Export writes each row's printed line in the Extra column (its own, else the list's), so the file round-trips.

**Add matches by name** (`csv.mergeRows`, every Add: a file or a paste). Names are compared by
`csv.matchKey` — capitals, spacing and nikkud ignored, a maqaf read as a hyphen and a geresh as an apostrophe. An
incoming row names a student already on the list when every name both have agrees and they share at least one
(so "David" matches "דָּוִד / David", and "רבקה" never matches "Rivka" — they share no name); pairs agreeing on both
names are matched first, and each student on the list is matched at most once, so two students who share a name stay
two. A match only fills what the list lacks: a blank Hebrew name, English name, transliteration or extra line, and the
nikkud of an unpointed Hebrew name with the same letters; nothing typed is replaced. The note counts the students
added, those already on the list and those filled in (`nametags.csv.added` / `.already` / `.filled`, or
`.all_there` when nobody was new). New list and Replace start empty, so they match nothing. Export and the template write a UTF-8
BOM (Excel) and prefix a cell that starts like a formula with `'`.
