# IvritSuite Improvement Log

The memory of the continuous-improvement loop. **Read this first every session.** One concern per
iteration, one commit per iteration. Prioritization: P1 (data loss/security/broken core/export
corruption) > P2 (silently wrong output/undo holes/a11y blockers) > P3 (perf/dead UI/confusing
copy/consistency) > P4 (polish). Tie-breakers: (1) affects teachers' saved work, (2) affects the
printed/exported artifact a student receives, (3) dual-audience (Hebrew + secular) wins, (4) smallest diff.

## Candidates (prioritized, top = next)

- [ ] P2 (**NEW S559 H — the FM at the cap; S593: the order half FIXED `55e45af`**) | Hebrew_Font_Maker.html | **Auto-detect matches a printed template page only when every row's box count is exact, and rows group by the box's top edge**: lamed's ascender splits its row (4,4,4,3,1,4), a letter in two strokes or a ה in two pieces adds a box (5,4,4,4,4; 21 for 20), and every later letter shifts one …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] P2 (**NEW S559 H; S593 root-caused, BenOr Rashi FIXED `cd875c6`**) | Hebrew_Font_Maker.html | **4 of 132 untouched starting fonts still fail the export's shaping check**: Miriam CLM (9 units) and Shuneet Square / Classic (25) pin their vowels, and `uniE0B1` attaches at the shared below anchor, not the qamats's pin (riding the meteg's pin put it on the wrong side: findings S593; Shuneet's …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] P2 (**S567 P; S573 P root-caused — a shared module, not small**) | js/ivrit-saves.js | **A page write made after a hydration planned its uploads, before it ends, is not sent, and the tab's next sync downloads the account's copy over it**: the hook is not armed yet, and step 4's `snapshotNames` takes the post-write hash as the tab's seen view, so `actionFor` reads it as another tab's write. …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] P3 (**NEW S823 D — not small: chunk the derivation behind a progress note**) | hebrew_dictionary.html | **With a library Transliteration Style and a Copy Mode that prints the transliteration, a whole-corpus selection runs the library over all 13,081 words in one task**: Select all matching, a change of Copy Mode or of style freeze the page 4–6 s (24–28 s @4×; the library is 0.35–0.48 ms a word, unchanged by the plain styles). | found S823

- [ ] P3 (**NEW S688 N — D-shaped, the FM at the cap**) | Hebrew_Font_Maker.html | **On a phone the whole-font Width / Scale / Slant dialog freezes ~1.9 s after each settle**: `scaleAllScan` walks every glyph as one task 130 ms after the last input (1,917 / 1,951 ms @4× on FreeSans, iPhone 13 / Pixel 7); a second drag waits it out. | found S688

- [ ] P3 (**NEW S676 G — not small**) | tefillah_trainer.html | **Side by side with a translation leaves a sheet up to 47% blank before a long line**: the print grid keeps a `data-long` row whole (Chrome splits a grid row only past a full sheet; Hallel Sefard on Letter). | found S676

- [ ] P3 (**NEW S644 H — not small**) | Hebrew_Font_Maker.html | **Below 1181px the fullscreen Draw canvas window (`100vh − 300px`) clips its drawing**: at 1024×768 the baseline sits 16px under its edge. | found S644

- [ ] P3 (**NEW S593 G — verify on a Mac first**) | Hebrew_Font_Maker.html | **Every font named only in Hebrew exports with nameID 6 `MyHebrewFont-Regular` (and `MyHebrewFont.ttf`)**: two such fonts share one PostScript name, which Font Book and Mac apps key fonts by; a stem from the name (a short hash or a transliteration) would keep them apart. | found S593

- [ ] P3 (**NEW S574 M — verify paper first**) | hebrew_blend_generator.html | **The crossword's grid is never cropped to its words**: a 10-word puzzle in a 12×12 black square (~70% black). | found S574

- [ ] P3 (**NEW S571 C — not small**) | hebrew_dictionary.html | **A word card is one `role=button` holding its select box, Copy, Hear and Google controls** (a button's children are presentational): move the details action onto the headword, the card a group. S656: the 8 Filter by Letter headers hold their Clear the same way. | found S571

- [ ] P3 (**NEW S559 H — gate 2, copy**) | Hebrew_Font_Maker.html | **Help (Uploading, Download Templates) and the after-upload status still say "drag a box around each glyph"**: Auto-detect letters and Trace all (v5.59) are never named in the instructions, so the one-sheet path reads as 27 hand-drawn boxes. | found S559

- [ ] P3 (**NEW S512 H — gate 2**) | hebrew_blend_generator.html | **Nothing says a preset, the remembered setup or an `.ivrit` file made under "Imported List" keeps no words** (memory-only; *Save as Word List* exists for this): the reopen shows an empty pool + the "No words match" note. A share link does carry them. | found S512

- [ ] P3 (**NEW S480 D — verify first; S576: 13/200 on Chromium 153**) | torah_trainer.html | **Off-screen verses (`content-visibility:auto`) leave Chromium's accessibility tree** (test page 37/200): a screen reader may stop at the rendered ones; check with a real one (findings S480). | found S480

- [ ] P3 (**S440 H, gate 2**) | hebrew_dictionary.html | **A theme saved over 200 words drops its A→Z tail** (Animals loses fox, octopus, chicken…). | found S440

- [ ] P3 (**S440 H, gate 2**) | hebrew_dictionary.html | **"Words from this root" calls the word's letters its root** on 9,321 words (findings S440). | found S440

- [ ] P3 (**NEW S436 M — layout, gate 3/4**) | hebrew_blend_generator.html | **The bingo preview is unreadable in a narrow window**: at 800px a 4-up card is ~120px and its blends overrun their cells (print/PDF fine since `141aa8f7`). | found S436

- [ ] P3 (**S410 D; S480 re-measured; `content-visibility` reverted**) | Hebrew_Font_Maker.html | **The Spacing tab rebuilds all kerning rows on each show, pair click, add and delete**: 2,000 pairs 213–251ms @1×, 1.0–1.2s @4× (S565: 302–502 @1×). Next: a pair click rebuilds the editor only (findings S480). | found S410

- [ ] P3 (**NEW S672 P — a shared module, not small**) | js/ivrit-saves.js | **Two tabs that change the same settings field: the tab in use does not win, though the reference says it does**: a page write to a stale kind rewrites the memory to that tab's view (`persistStaleView`), so `actionFor` takes `keepMine`, never `tabMerge`'s focus rule; the other tab's value comes back with the both-changed …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] P3 (**NEW S657 N; S662: not small — the Hebrew zoom conflicts; pattern `overflow-past-a-scrollers-start-edge`**) | hebrew_blend_generator.html | **In the Hebrew UI a left-to-right grid wider than its window runs off the right edge, out of reach** (Word Search 15 × 15 71–163 px on phones, 18 × 18 161–253; the Bingo caller list 3–139). `.main-content { direction: ltr }` would undo S657's …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] P3 (**NEW S648 G — what `6a06d1fe`'s columns leave**) | hebrew_blend_generator.html | **Real Words in landscape still runs on where cards are tall or the sheet is not a card grid**: Reverse's long definitions (HE 4 sheets for 2), the Word Search key's and the Crossword sheet's word banks, Gematria by its words, a long-definition key (Reading 3 for 2), Letter and A4 (findings S648). | found …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] P3 (**NEW S618 D — not small: the cache's contract is "another tab wrote"**) | flash_cards.html | **`readProfiles()` compares the whole stored profiles string on every call** (about twice per profile per render): with 12 students × 100 results (4 MB) one switch of the active student holds the page 1.1–1.7 s @4× (`readProfiles` 700–1,100 ms self); a write counter or the `storage` event could …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] P3 (**NEW S618 D — a shared module + the shared engine block, not small**) | js/ivrit-saves.js, .ivrit engine | **A large profiles store is reviver-parsed twice at every Flash Cards load, signed out too**: `attach()`'s `snapshotLocal` (`safeParse`, 410 ms @4×) and `readProfiles` (`ivritSafeParse`, 665) on the 4 MB class; a fast path (plain `JSON.parse` when the text holds no `__proto__` / …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] P3 (**NEW S595 N — needs the tour-engine extraction, UX rule 1**) | Hebrew_Font_Maker.html, hebrew_dictionary.html, tour engine | **On a landscape phone (750×342) the tour card falls back onto its own target**: the starting-font tour's steps 2, 3, 7 covered 93–100%; the shared engine shares the fallback; the dictionary's own engine (S601 N) covers 31–54% of steps 2–5 at 750×342 and 863×360. …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] P3 (**NEW S570 D — not small: yield per verse or a worker; S678: the Tefillah Trainer the same, a cold Amidah with Translit on 525–632 ms @1× / 2.5–2.8 s @4×, Under each word, a style, another prayer 1.2–1.9 s @4× (findings S678); S794: the Trainer 316–333 ms @1× on Vayeshev's 112 verses**) | torah_trainer.html, tefillah_trainer.html | **Turning Translit on freezes the page for the …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] P3 (**NEW S565 D — the intake half is gate 2**) | Hebrew_Font_Maker.html | **The Trace step still freezes 1.5–1.9 s on a 12 MP phone photo** (3.1–3.3 s before `6ef102d`; 16 s @4×): `flatCanvasFor` flattens the whole 3024×4032 photo (decode + `getImageData` ~1 s, the blur 0.55 s). Keeping intake photos near 2,000 px (`prepImageForItem`) would cut it ~4× and shrink every snapshot and file — a …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] P3 (**NEW S563 G — gate 3, the sheet's layout**) | hebrew_blend_generator.html | **Name the Letter with QR Answer Key prints the code alone on page 2** (Letter and A4, 4/4 cells; Export PDF fits it): the 40-letter sheet is 977 of the page's 989 px and the QR block needs 109, so every student copy costs an extra sheet and loses its code. No small fix keeps both: tighter cells in print when …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] P3 (**NEW S563 G — gate 3 or a shorter payload**) | hebrew_blend_generator.html | **The printed answer-key QR is 2.2 cm for 81–125 modules, 0.18–0.27 mm a module** (below the ~0.33 mm print guidance): decoded from the Print PDF at 300 dpi only 3/10 shapes, at 600 dpi 10/10, so an ordinary phone at reading distance may fail. Larger box (layout) or a shorter `?ak=` payload (findings S563). | …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] P3 (**NEW S492 N — needs the tour-engine extraction, UX rule 1**) | 7 tools' tour engines | **A tour does not follow a rotation**: `resize` re-places the card but never scrolls its target back; 4 of 7 dictionary steps strand it off-screen (findings S492; S562's census, not the clamp's: the dictionary 4/4, the generator EN 7/7, the dashboard's last step — `n562/tourflip-suite.mjs`). | found …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] P3 (**NEW S557 H — gate 2, the Trainer's deep-link contract**) | trope_tutor.html → torah_trainer.html | **A Learn card's "See it in the parsha →" replaces the Trainer's saved reading**: `?parsha=` saves the parsha with `scope:'parsha-full'` and drops a holiday, so a student on aliyah 3 of Ki Tavo or on Rosh Hashanah day 1 reopens the Trainer on Bereshit (both measured, 2 cells); a …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] P3 (**NEW 2026-09-26**) | trope_tutor.html (trope_index.json) | **8 Learn example clips sit where PocketTorah's taps slip by a word** (`build-trope-phrases.mjs` TIMING_SLIPS), so each likely plays a neighbouring word; the index builder could skip those verses. **S454: not small** (findings S454). | found 2026-09-26

- [ ] P3 (**NEW 2026-09-26**) | torah_trainer.html | **The karaoke highlight likely runs a word off in the 19 TIMING_SLIPS stretches** (Shemini 6 from Leviticus 11:8 on), where a timing file slips while its count still matches. | found 2026-09-26

- [ ] P4 (**NEW S823 D — read in the code, not rendered: render it first; a display choice, gate 2 if it is one**) | hebrew_dictionary.html | **Emoji mode's cards, word window and Bulk Copy lines print the corpus's built-in transliteration under every Transliteration Style**, while an emoji's Anki / Quizlet export and saved word list follow the style (`emojiVisibleForms` hands back `translit_masculine` / `_feminine` raw; the export goes through `translitDisplayOf`). | found S823

- [ ] P4 (**S684 G, re-found S813 — not small**) | torah_trainer.html | **A printed reading can end on a sheet holding only the credits strip** (34 verses in Line by line on Letter, 36 on A4; Page view 36–40: the credits add a sheet in 5 of 40 fixture cells; findings S813): flattening `main`, `.tt-page` and `#ttReading` with the footer's `break-before:avoid` saved 4, cost 2 others and widened the …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] P4 (**S563 G, re-found S779 — attempted, reverted**) | hebrew_blend_generator.html | **A long Real Words sheet or key can print its footer alone on a page** (16 of 484 seeded pages, Letter: Reverse, Reading, ID Parts of Speech, Gematria; findings S779): `break-before: avoid` on the footer makes Chrome move the whole `.rw-grid` over, leaving page 1 the header alone — fit the sheet instead. | …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] P4 | hebrew_blend_generator.html | Real Words Bingo's too-few-words note reads "Only 8 match your filters" for an imported list or a saved word list (no filter was set) and does not name the smaller grid that would fit (3 × 3 needs 8): a wording change, gate 2 | found S772

- [ ] P4 (**NEW S766 H — gate 2, internal links: the footers are curated per page**) | 12 tool pages' `.sf-tools` | **The Trope Atlas is in no footer's Related Hebrew Tools but the Trope Tutor's**: the Torah and Tefillah Trainers' lists, the nearest readers, never link it (the string `shared.nav.link_tropeatlas` exists); adding it changes a footer link on each page (`smoke-kintsugi`). | found S766

- [ ] P4 (**NEW S821 G — the dictionary's transliteration arm**) | hebrew_dictionary.html, hebrew_blend_generator.html, flash_cards.html, name_tags.html, torah_trainer.html, tefillah_trainer.html | **Brill Academic writes a stressed hiriq male with two macrons** (`mayī̄m`, `dāwī̄ḏ`: a precomposed ī followed by U+0304) — the upstream `brillAcademic` schema, passed through untouched; on screen and …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] P4 (**NEW S807 — probe or product, not yet known; re-seen S822, 1 load in 5**) | Hebrew_Font_Maker.html, scripts/loop/probes/S806-fontmaker-browse-picks-a-file-by-keyboard.mjs | **Enter on the letter zone's focused "browse" sometimes opens no file chooser** (1 fresh load in 6, both trees: the focus on the button, no rebuild, no dialog open; Space and a click always do), so the S806 probe's …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] P4 (**S806 A; S807: a suite convention, F-shaped — not one arrow**) | flash_cards.html, hebrew_dictionary.html, every fold arrow | **In the Hebrew interface every shut fold arrow but one points right**, away from where its list reads (the emoji ▾, the panel, advanced-section, part-of-speech, vowel-group and folder-tree twisties: `rotate(-90deg)` with no RTL twin; only the dashboard's …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] P4 (**NEW S769 M — gate 2 (a shorter label) or the page's `.radio-group` (every segmented control)**) | classroom_dashboard.html | **The drawer's Group Maker mode wraps "Groups of N" onto two lines in both UIs** (קבוצות של / N): the two labels share a 169–181 px group beside a 156–168 px row label, "Groups of N" needs 78–84 px of text in an 80–86 px button with its padding; S701's shot …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] P4 (**NEW S685 D**) | js/i18n.js, 10 tool pages | **A failed locale fetch leaves every JS-built string a raw key until a retry lands** (the census's failed arm: 25 cells on the tool pages — quick-start chips, nusach names, filter heads; static text keeps its English, the retry heals on `online` / a visible tab / 3 tries): an English fallback for JS strings is a shared-script question …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] P4 (**NEW S575 G — pattern `print-block-split-at-a-sheet-foot`; whole cards cost a sheet here; S591: its dead buttons FIXED `61d3a8ab`; S661 re-measured: 3 sheets in every cell once the What's-new band FIXED `22ea650b`, cards still cut**) | index.html | **Printed, the hub cuts a tool card across sheets (EN Letter, HE A4)**; whole cards alone added a footer-only sheet (EN Letter). | found …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] P4 (**NEW S649 H — GATE 3: a default placement; `h649/out/st-en-light-1280-windowed-1366x768-01.png`**) | classroom_dashboard.html | **A Student Picker turned on lands under Weather and Timer in the end rail**: at 1366×768 its chips and both buttons are below the fold (814–944 of 768), at 1280×900 the buttons; Full Screen's strip has Pick, and the start rail has room under the days. | found …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] P4 (**NEW S549 D; S635: a translit mode, the extra toggle and the header Print box FIXED `577019e1`, a move `f620a674`**) | name_tags.html | **A structural edit rebuilds the 200-row table** (S635 @4×: 98–168 ms of script + 147–196 of layout; @1× 66–113: the first key in the new row, Remove, Undo, a list switch, a paste or import) — its three icon buttons are parsed from `innerHTML` 600 …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] P4 (**NEW S627 — found verifying the micro-feature; HEAD alike; S632 measured: gate 2/3, findings S632**) | hebrew_dictionary.html | **In the English UI every Filter by Letter grid is 265px in its 245px box** (`repeat(7,1fr)` cannot go under "Samech" / "Shin/Sin" at the 11.2px floor), so its alef column spills ~7px past the panel's edge; the Hebrew UI fits. How the names wrap is M's call. | …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] P4 (**NEW S624 P — a shared module + every carrier, not small**) | js/ivrit-account.js (+ 38 `_cloud` confirms on 11 pages, the restore dialogs) | **A stored student session counts as a syncing teacher's**: every `_cloud` confirm and the `.ivrit` / AllTools restore's Merge-only rule read `hasStoredSession()`, though a student account never syncs (Name Tags' delete says "removed from your …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] P4 (**NEW S621 E — the loop's tooling**) | scripts/loop/ | **E's shape-drift arm has no fixtures or static check yet** (`scripts/loop/fixtures/` was never created; the arm has been defined in loop-passes.md since S543's jsDelivr hit): lift the smokes' canned Sefaria / Hebcal / Open-Meteo / Nominatim / Web3Forms responses with a dropped-field control and check each parser reads only fields …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] P4 (**NEW S596 P — the "only if they have students" half of gate 2**) | account.html | **The account page lists and downloads none of a teacher's reading-assignment data** (classes, student logins, assignments, recordings): the listing and the .zip cover saves and Font Maker projects only; counting them needs `js/ivrit-assignments.js` on that page (CLAUDE.md accounts rule 2 names its …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] P4 (**NEW S573 P; S596: alone 1 of 3 green**) | scripts/smoke-sync.mjs, js/ivrit-saves.js | **D31 (the Trope merge after a button sign-out) fails more often**: the S596 full run red and alone 1 of 3 green (S592: alone 3/3), always "neither side merged" with `settled` true — the shape of the S567 P2 above (a page write after the hydration planned is not sent; the Trope Learn tab saves on its …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] P4 (**NEW S590 D — not small: `content-visibility` on off-screen sheets, a11y + print first**) | hebrew_blend_generator.html | **Dragging the sidebar seam over a 40-version Class Set reflows all 40 sheets per move**: one forced layout of ~134 ms @4× per pointer move (`positionSidebarTab` reads the sidebar's rect after the width write), 7 s for a 150px drag; 11 ms with one sheet (findings …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] P4 (**NEW S565 D; S567 re-measured**) | Hebrew_Font_Maker.html | **Auto-detect on a phone photo of a sheet makes three long tasks @4× (431 / 695 / 338 ms; @1× its top is 134 ms, not S565's 556)**: `adBinarize` (lumPlane → estimateBackground → flatten → Otsu) has no yield inside, but splitting it in `adRunDetection` takes the 695 only to ~400, since the first task is the 1800 px canvas's …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] P4 (**NEW S550 G — a shared-block change: the `.ivrit` engine's six carriers + the hub; pattern `fixed-surface-missing-from-the-print-hide-list`**) | the `.ivrit` engine, js/ivrit-account.js, js/ivrit-saves.js | **The Merge/Replace ask overlay (an inline-styled fixed div with no id) and the account and saves modals have no print rule**: Ctrl+P with one open prints it over every sheet …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] P4 (**NEW PR #313**) | torah_trainer.html | **Sephardi haftarot and the holidays' maftirim are not offered**: `holiday-readings.json` carries `seph` and `fullkriyah.M` for every entry the table keys (the leyning builder's check could carry them). | found PR #313

- [ ] P4 (**NEW PR #313**) | torah_trainer.html | **Shabbat Chazon's haftarah (Isaiah 1) is drawn in the Haftarah chart throughout**; the verses customarily chanted to Eicha's tune need a per-verse tune. | found PR #313

- [ ] P4 (**NEW PR #313**) | classroom_dashboard.html | **The dashboard's parsha line never names a special Shabbat** (Zachor, Parah, Shekalim…) though `HebCal.specialShabbat` now answers by date. | found PR #313

- [ ] P4 (**NEW S412 Pass H — five small ones; (1) FIXED S446 `c6c509ed`, (3) FIXED S448 `c54897da`, (4) FIXED S491 `adce6574`, (2) FIXED S497 `591a11ef`**) | flash_cards.html | **(5)** gate 2: the printed card …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] P4 (**NEW S414 Pass F — gates 2/3 + K**) | chrome pages, the 7 tools, 404, CSV | gate 2: **(1)** dark mode's visible "Light", and FM's fullscreen "Show/Hide Panels" (S415), are not in their fixed toggle names (2.5.3); **(2)** "Back" goes to the home page (tools say "Home"); **(3)** 404 lists 4 of 8 tools. Gate 3: **(4)** Tour / Dark / Full Screen / Settings order differs per tool. K: …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] P4 (**S394 census, retuned S395 — `04892f3` took the three SHADOWED ones that were accidents; what is left here is judgement, not dead code**) | hebrew_blend_generator.html | **The `.bingo-card-num` / `.bingo-grid` IDENTICAL twins and the `.bingo-card` SHADOWED one sit inside a deliberate later layer that re-declares the bingo shapes in print-safe literals, and `body.dark …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] P4 (**NEW S394 — the non-generator half of the same census; all DIVERGENT, i.e. the earlier rule still contributes, so each needs reading rather than deleting**) | Hebrew_Font_Maker.html, classroom_dashboard.html, hebrew_dictionary.html, privacy.html, terms.html | **5 selectors declared twice with overlapping properties: FM `#fsPanelsBtn`; dashboard `textarea` and `.fr-tour`; dictionary …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] P4 (**NEW S390 Pass P — a real gap, shippable, but it is a new control + copy so it was not taken unattended-of-gate-1**) | js/ivrit-account.js + account.html | **`signOut({ scope: 'local' })` ends the session on this device only and no UI offers "sign out everywhere", so a teacher who loses a school laptop cannot revoke that device.** Supabase supports `scope: 'global'`; the shape is one …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] P4 (**NEW S380 Pass H — dead copy or a hint-logic choice; the copy half is gate 2**) | Hebrew_Font_Maker.html | **`nexthint_nikkud` ("Letters done! Place nikkud on {name} — {count} to go.") and the `export_nikkud_*` guard can never fire in the trace flow: `finalizeWithOutline` seeds `l.anchors` on every trace, so `coreLetterStats().unanchored` is always empty and the hint jumps from the …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] P4 (**NEW S377 Pass G — a CONTENT question (gate 2), so logged not shipped; if stray, one regex over `data/hebrew_words.json` + `?v=6→7` on the three fetching pages**) | data/hebrew_words.json | **Phrase entries …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] P4 (**NEW S363 Pass H — GATE 2: Hebrew wording for the printed teacher copy; the sites are in loop-findings**) | hebrew_blend_generator.html | **With Header Labels = עברית the printed answer-key banner, `Answer …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] P4 (**NEW S327 Pass C — the one tile grid `41679da` could not lift; needs a layout decision**) | hebrew_blend_generator.html | **The real-words letter grid's names render at 7.2px** (`.rw-letter-tile .name` …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] P4 (**S311 Pass O — filed out of O; S335 M re-measured both M halves**) | `Hebrew_Font_Maker.html`, the help popup | **The help tab strip is 14 chips over 3 rows, 96px, crossed before any content on every tab at every width (the modal is max 640px, so 800 = 1280)** — a restructure (grouped tabs or a select) is gate 3; screenshots `m335/1280-light-en-help.png`, `m335/800-light-en-help.png`. …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] P4 (**NEW S285 Pass C — a cross-tool DIVERGENCE, filed for F rather than as a defect**) | classroom_dashboard.html vs the other four tooltip carriers | **The dashboard binds its tooltip to the `.tip-icon`; the other four bind the `.tip-wrap`.** `wire()` sets `tabIndex`/`role`/`aria-expanded`/`aria-describedby` on the inner icon, while `bindTip` sets them on the wrapper. Both are …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] P4 (**NEW S258** - re-logged from the S257 candidate with the reason it was not taken; a geometry change, so **gate 3** if ever pursued) | Hebrew_Font_Maker.html | **`#rulerCorner.rl-corner` is 22x22, under the 24px touch floor, and cannot be fixed with a `min-height`.** Its `width`/`height` are both `var(--rl-w)` - the ruler thickness declared on `.rl-layer` (22px) - so the corner is the …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] P4 (**NEW S246 Pass M** — the FOURTH page with this exact shape, so it is now a suite-wide convergence question rather than a per-page note) | index.html (+ Hebrew_Font_Maker S225, hebrew_dictionary S237, trope_tutor S245, name_tags S552) | **Four text sizes inside a 2.08px band: 12 / 12.8 / 13.12 / 14.08px.** `button.ie-btn`+`footer` at 12, `#darkBtn`+`.card-attr` at 12.8, …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] P4 (**NEW S230 Pass K**, arm 1 — the corpus's one genuine placeholder gap, recorded rather than fixed because the reason it exists is linguistic, not an oversight) | `locales/ui-strings.csv` | …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] P4 (**NEW S218 Pass K** — needs 4 newly authored Hebrew terms, so it is gate-2 work, not wiring) | hebrew_dictionary.html (`locales/ui-strings.csv`) | **Four part-of-speech values have no filter row and so still print English in the Hebrew UI.** `ce75604` wired 19 of the corpus's 23 values by reusing the filter panel's existing keys; the remaining four — **proverb (19 entries), definite …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] P4 (needs a gate — it is a mapping decision, not wiring) | hebrew_dictionary.html | **The part-of-speech badge prints raw corpus vocabulary** (`noun`, `verb`, `adjective`, … from `w.pos`, ~L2768) and stays English in the Hebrew UI. Unlike the rest of the S192 haul this is **not** authored-but-unreferenced: the string match to `dictionary.shoresh.pattern_noun` is coincidental (that key …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] P4 (needs a gate — same mapping-decision class as the pos badge above) | flash_cards.html | **The Colors-mode selection tiles label their swatches in raw English** (`.color-tile-label` renders `c.name` — …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] P4 (**NEW S283**) | Hebrew_Font_Maker.html | **Holam+rafe and shin-dot+rafe collision anchors** — `AddHebrewContextualGPOS.py`'s collision-avoidance anchors for above-mark pairs; today both attach at the shared above anchor and can overlap. Same contextual single-pos device the meteg pair uses, above class. | found: 2026-08-29, S283

- [ ] P4 (**NEW S283**) | Hebrew_Font_Maker.html | **The Yerushalam lamed-patah-hiriq rule and `jalt` wide-letter justification alternates** — `AddHebrewContextualGPOS.py` / `WideLetters.fea`. The jalt half overlaps the shipped ss02 wide forms (v5.33): the glyphs exist, only the `jalt` feature registration is missing. | found: 2026-08-29, S283

## Feature seeds (micro-features only; see the Micro-feature track in the session prompt)

- [ ] S | resources.html | **Resources' Links has no search box**: 46 cards filter only by category and age, so a teacher after "Chanukah", "songs" or "siddur" reads every card; a text filter over name, description and category (with the existing chips) would find them. | found S697

- [ ] S | torah_trainer.html | **The weekday Chanukah readings of days 2–8 (and Rosh Chodesh Tevet's) are not offered**: the picker's holidays hold only *Chanukah — Day 1* (Numbers 7:1-17) beside the Shabbat entries, so a teacher preparing the second day's reading builds a Custom range by hand. | found S691

- [ ] S | tefillah_trainer.html, data/tefillah/catalog.json | **The search finds a prayer by its other common names**: "shma", "sh'ma", "ashray", "grace after meals", "bentching", "shmoneh esrei", "psalm 145" and "candles" find nothing (only the listed name, its Hebrew and its key match); an `aka` list per catalog entry, searched with the names. | found S674 H

- [ ] S | tefillah_trainer.html | **Show a paragraph one verse to a row**: Ashrei is one 173-word line in Ashkenaz and Sefard (two in Edot HaMizrach, three in Koren) and Hallel's Psalm 118 holds a 160-word line, so "the first five verses" cannot be selected, copied or printed; a display option that starts a new row after each sof pasuk (display only: the source's lines stay the addresses). | …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] S | trope_atlas.html | **From a melody-table figure to its phrases**: a teacher at Haftarah's zakef katon scrolls to the phrase browser, picks Haftarah and then the zakef clause by hand; a link on the figure (or its column heading) opening that melody at the clause that holds the sign would make it one click. | found S583 H

- [ ] S | trope_atlas.html | **Print one melody's phrases as a handout**: printing is all or nothing (Stacked 79–84 pages; filtered to Torah + Haftarah still 48), so a one-melody sheet means a PDF and a page range; a "Print these phrases" on the phrase browser that prints its melody and group alone. | found S583 H

- [ ] S | trope_atlas.html | **A link to a melody carries its phrase group and key**: `#sys-<id>` (the address a tutor copies) brings only the melody, so a student opens it on its first group in its printed key, not the zakef katon patterns in D the tutor chose; a `?s=` diff (UX rule 3) or `#sys-<id>&clause=` would carry both, never stored. | found S671 H

- [ ] S | trope_atlas.html → trope_tutor.html | **From the phrase browser to the Trope Tutor on that melody**: the Tutor already takes `?melody=<key>` for one visit (the Trainer's links); a "Practise these in the Trope Tutor" link beside the Melody select, where the Tutor offers the melody, saves finding it again in the Tutor's settings. | found S671 H

- [ ] S | Hebrew_Font_Maker.html | **Auto-detect and the template link for the other alphabets**: the English, Cyrillic, Phoenician, Aramaic and Samaritan tabs have printed templates (`TEMPLATE_SPECS`) and sheet sizing already knows Latin and Cyrillic descenders, but Auto-detect matches and assigns Hebrew only, and the wizard's "Print a template sheet" prints the Hebrew sheet even with English …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] S | name_tags.html | **The English line in the class font**: a Font Maker font with English letters draws only the Hebrew line of a tag (the picker is "Hebrew font"); an "also for the English name" box when the font has Latin letters. | found S559 H

- [ ] S | trope_tutor.html | **A staff size for the projector**: the Learn staff stays 182×52 px (about 5 px between lines) at every width and Hebrew size while the example word grows to 69 px; a size setting, or one card shown big, lets the class read the melody from the back. | found S557 H

- [ ] S–M | parsha_emojis.html (reads the dashboard's class lists) | **Each child's name on their coloring sheet's Name line, from a class list**: a teacher printing 22 copies of this week's sheet writes 22 names by hand; a class choice beside Copies would print one sheet per child, named (the generator's Class Set names seed is its twin). | found S629 H

- [ ] S | resources.html | **The Links filters live in the address** (`?cat=&age=`): bookmarkable, kept on reload. | found S454 H

- [ ] S | flash_cards.html | **The code box takes a pasted link too**: a whole link pasted into "Got a code from your teacher?" reads "Invalid code". | found: S651 Pass H

- [ ] S | flash_cards.html | **Find a child in Save Results' profile list.** With 25 profiles the picker opens scrolled to its new-name box (its title out of view) and a child is a scroll away; typing could filter the list (typing an existing name already saves to that child, unsaid). | found: S566 Pass H

- [ ] S–M | classroom_dashboard.html | **One-deep undo in the week editor.** `applyCalendarImport` replaces `settings.scheduleWeek` wholesale, `clearWeekDay` / `copyWeekDayToWeekdays` / `removeWeekPeriod` guard with a native `confirm()` at most, and `weekChanged()` (the choke point) saves immediately with no history. A `weekSnapshot()` at the head of the ~8 mutators + `undoWeek()` + one toolbar …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] M | resources.html | **"Submit a font" is a `mailto:` while "Suggest a Resource" is a real form.** Measured 2026-09-01: `openSubmitFont` builds a `mailto:` with a pre-filled subject and body and sets `window.location.href`; the sibling flow one view away is a Web3Forms POST with 5 required fields, 18 choice pills and hCaptcha. So the contribution pat …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] S | index.html | **Show which tools already hold your saved work, on the tool cards.** A returning teacher scanning eight cards has no way to see where their presets live; measured 2026-08-31, index has **no** per-card data indicator and no recency affordance at all — the only `badge` in the file is the flash-cards *Beta* tag, and the two `recent` hits are Font Maker key comments inside …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] M (dual) | classroom_dashboard.html | **Per-day period-time overrides** (early-dismissal Friday). The locked v1 model is ONE shared bell schedule across all days; an `overrides: {fri: [{start,end}…]}` sidecar on `scheduleWeek` could relax that without touching the cells model. The engine already resolves times per-day at one point (`computeWeekState`'s `timed` build). | found: 2026-08-06, …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] S | trope_tutor.html | **Calmer Learn cards for young grades: examples per card (2/3/4) and a primary-name-only switch.** | found: 2026-09-24, maintainer …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] M | trope_tutor.html | **The mark in its phrase on its Learn card, and the chart's clause order as a family order.** | found: 2026-09-24, maintainer …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] S | trope_tutor.html | **A second chance before a miss counts** (the seed's other half, the answer count, shipped S629 `97b5fa86`): mark and disable the first wrong pick, allow one more try, and decide what a second-try right answer records. | found: 2026-09-24, maintainer …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] S–M | trope_tutor.html | **Drill sounds and a finish celebration**, each switchable and still under reduced motion. | found: 2026-09-24, maintainer …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] S | trope_tutor.html | **Kid mode preset**: one switch for 2 answers, a second chance, the slow tune, 2 examples and bigger Hebrew. | found: 2026-09-24, maintainer …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] S–M | trope_tutor.html | **Share this setup as a `?s=` link** (length, scope, question types, melody) for a teacher to send the class. | found: 2026-09-24, maintainer …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] L | trope_tutor.html | **Student profiles: per-child mastery** on a shared class device (flash cards' model) — not micro. | found: 2026-09-24, maintainer …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] S–M | trope_tutor.html | **Printable mastery report**: the mastery grid, personal best and missed marks on one sheet. | found: 2026-09-24, maintainer …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] S | trope_tutor.html | **A typed confirmation before “Reset mastery & personal best”** so a curious student can't wipe a class record. | found: 2026-09-24, maintainer …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] M | trope_tutor.html | **A "what comes next?" drill**: a chart phrase with one mark hidden to pick, or its marks to put in order. | found: 2026-09-24, maintainer …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] M | trope_tutor.html | **Context variants on the Learn card**: munach's shapes and the tevir-context mercha and kadma, each a small staff with its phrase. | found: 2026-09-24, maintainer …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] S–M | trope_tutor.html | **The end-of-aliyah sof pasuk on the sof pasuk card** (Torah row 41, High Holiday rows 30–33; row 41 settled from clean scans). | found: 2026-09-24, maintainer …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] S–M | torah_trainer.html | **Mark each aliyah's last verse** as the one sung to the end-of-aliyah sof pasuk, linking to that card. | found: 2026-09-24, maintainer …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] M | trope_tutor.html | **A munach legarmeh card** (munach + the legarmeh line) with its own figure and examples. | found: 2026-09-24, maintainer …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] M | trope_tutor.html | **A one-sheet printable phrase chart** in the teacher's chosen key: the phrases, their marks and a staff each. | found: 2026-09-24, maintainer …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] L | torah_trainer.html | **High Holiday recordings for the Rosh Hashanah and Yom Kippur readings** — needs a licensed recording source; not micro. | found: 2026-09-24, maintainer …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] L | torah_trainer.html (+ trope_tutor.html) | **A staff for a whole reading** (verse → parasha) drawn and played under the Hebrew, from `trope_phrases.json`; `docs/tropepatterns.md` § G is the design and `docs/trope_contexts_report.md` the gaps. | found: 2026-09-25, maintainer

- [ ] S–M | hebrew_blend_generator.html | **Print only the student pages, or only the answer keys** — a Class Set with keys prints its pages interleaved. | found: 2026-10-03, maintainer …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] S–M | hebrew_blend_generator.html | **1-Letter: every chosen letter once, in alef-bet order, with or without vowels** (a bare א–ת sheet). | found: 2026-10-03, maintainer …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] S–M | hebrew_blend_generator.html | **A "Previous sheet" button after Regenerate.** | found: 2026-10-03, maintainer …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] M (dual) | hebrew_blend_generator.html | **Trace your own lines: students' names or this week's words, in Hebrew or English.** | found: 2026-10-03, maintainer …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] M | hebrew_blend_generator.html (reads the dashboard's class lists) | **Each child's name on their Class Set version, from a dashboard class list.** | found: 2026-10-03, maintainer …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] S–M (dual) | classroom_dashboard.html | **Today's whole schedule as a strip on the board**, not just Now and Next. | found: 2026-10-03, maintainer …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] S–M | flash_cards.html | **"All N words, once each" for a word-list deck.** | found: 2026-10-03, maintainer …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] S | flash_cards.html | **Print the card sheet in the drill's vowel colours.** | found: 2026-10-03, maintainer …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] M | flash_cards.html | **Paste this week's words into a new word list from inside Words mode.** | found: 2026-10-03, maintainer …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] L (dual) | flash_cards.html | **Two-sided cards the teacher types, in any language** (English sight words) — not micro. | found: 2026-10-03, maintainer …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] S–M (dual) | hebrew_dictionary.html | **A search typed in everyday spelling finds the pointed word** (כיתה → כִּתָּה). | found: 2026-10-03, maintainer …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] S–M | hebrew_dictionary.html | **"Every word must have: [vowel]"** for this week's vowel. | found: 2026-10-03, maintainer …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] M | hebrew_dictionary.html | **"Letters taught so far": words made only from allowed letters.** | found: 2026-10-03, maintainer …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] S–M (dual) | Hebrew_Font_Maker.html | **Auto-detect reads the English (and other-alphabet) template sheets.** | found: 2026-10-03, maintainer …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] S (dual) | Hebrew_Font_Maker.html | **The preview PDF's cover prints the teacher's own sample text.** | found: 2026-10-03, maintainer …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] L | Hebrew_Font_Maker.html | **Export an English-only handwriting font** — not micro. | found: 2026-10-03, maintainer …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] S | classroom_dashboard.html | **The full-screen timer offers no Custom duration**: the strip's timer pop-up holds only 1 / 3 / 5 / 10 min, so a teacher presenting who wants 2:30 (or to resume a time set before going full screen) leaves full screen to type it in the Timer card; a Custom entry in the pop-up (the card's own MM:SS field and its inline note) would keep the lesson on the board. …[full text: IMPROVEMENT_ARCHIVE.md]

## Awaiting the maintainer (an action or an answer only the maintainer can give; a session that resolves one moves it to Done)

- [ ] P2 (**NEW S681 H — GATE 2, a corpus content call; logged, not asked**) | data/hebrew_words.json, source-data/hebrew_dictionary_4_19_2026.csv | **3,818 of the corpus's 13,081 words have several senses in the source CSV, whose rows run in alphabetical order of their gloss, and the corpus kept each word's first row**: שָׁלוֹם reads "goodbye", בַּיִת "byte", עֵץ "heads (a coin's side)", סוּס "a …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] P3 (**NEW S653 M — GATE 2 asked, unanswered; deferred**) | torah_trainer.html | **With Chanting set to Total Torah, the audio bar's own ▶ plays PocketTorah's Reform recording** (the bar is pre-loaded with it; Chant all and the verse chips play Cantor Brown). Proposed: the bar's ▶ starts the Total Torah chant, or the bar stays closed until a chant starts (not small). | found S653

- [ ] P4 (**NEW S653 M — GATE 3 asked, unanswered; deferred; `m653/out/deliver/gate3-drawer-tabs.png`**) | torah_trainer.html | **The Settings drawer's eight tab labels are 9.6px at its default width** (sized on purpose). Proposed: keep, or open the drawer at 420px (11.2px). | found S653

- [ ] P4 (**NEW S631 B — a licence fact, the maintainer's call**) | the 9 font pickers (generator, dictionary, flash, torah, trope, dashboard, fontmaker, letter_learner, name_tags) | **Shlomo's own file says "You may not use this font for commercial purposes." (nameID 13), while every picker credits it "Shlomo Orbach — OFL"** (the upstream aharonium/fonts folder is named "(OFL)"): confirm the …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] P4 (**NEW S598 D — GATE 2/3 ASKED, the maintainer chose "log it only"**) | trope_tutor.html | **A tradition's Phrases tab draws all its rows at once ("All rows", by design), so on the two long ones (cons_torah 31, cons_haftarah 36 rows, 77 staves) a key step, a melody choice or a language switch is one task of 216–475 ms @4× (56–108 @1×)**; the seven melodies page ~4 rows a group (≤127 …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] P3 (**NEW S585 H — a corpus content call**) | data/hebrew_words.json, hebrew_dictionary.html | **The word corpus carries adult and explicit terms that an elementary search surfaces** (a child's search for "ילד" listed one 4th on HEAD, below the word and its phrases after `9b6b2a7d`); nothing in the page filters content. Dropping or hiding a list of entries (with the corpus `?v=` bump on …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] P1 (**NEW — the reading-assignments build's live actions; BACKEND BOUNDARY**) | workers/audio/ | **Backend live: 0008, both functions, the Worker on `recordings.ivritsuite.com` (secret, cron, lifecycle rules), the null-MX + SPF records. Left: the Supabase Auth password settings (dashboard), the merge, the iPad hand test (PWA mic, `audio/mp4`, WebM on Safari < 17.4).** | found this build

- [ ] P4 (**NEW S652 P — GATE 2 asked, unanswered; deferred**) | classroom_dashboard.html | **On a new signed-in device the empty starter "My class (0)" stays listed beside the account's classes** (by rule; smoke-sync check 2). Proposal: drop it when they land. | found S652

- [ ] P4 (**NEW S577 N — GATE 2: a phone's default layout; S662 re-measured, asked, unanswered; `n662/gate-atlas-phone-grid-vs-stacked.png`**) | trope_atlas.html | **On a phone the melody table opens as the Grid; since `e325fbf2` a row's first figure shows whole in 14 / 26 rows on an iPhone 13 (SE 2 / 26, the rest 33–98 %), while Stacked shows every figure whole**: open Stacked under 560px while …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] P3 (**NEW — the maintainer's review, by design**) | trope_review.html, data/trope/trope_approvals.json | **All 20 trope traditions approved; 19 (2026-10-28, at the maintainer's request) without the row-by-row check against their scans.** Still worth checking on `trope_review.html`: the 14 printed 3s kept as written and the raised-fifth spellings of six JE columns; a corrected row hides its …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] P4 (**NEW S571 C — GATE 4, not asked (flash's S560 twin waits); `c571/shots/zoom400-*.png`**) | hebrew_dictionary.html | **At 400% zoom (320×256) the sticky phone bar holds 127 of the window's 256 px.** | found S571

- [ ] P3 (**NEW S560 C — GATE 4: short windows; deferred unattended; `c560/shots/short-zoom400-en-light.png`, `short-zoom400-he-dark.png`, `short-i13L-en-light.png`**) | flash_cards.html | **At 400% zoom (1280×1024 → 320×256) the sticky header (112–121px) and Start bar (136–138) leave the setup screen 8px in EN and none in HE** (1366×768 at 200%: 181–184 of 384; iPhone 13 landscape 140 of 342). …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] P4 (**NEW S556 M — GATE 3: the suite's default vowel palette, four tools; deferred unattended; `m556/shots/1280-light-en-color.png`**) | hebrew_dictionary.html (+ dashboard, generator, flash, torah) | **The default scheme's cholam gold (#bb8800) reads 2.99:1 on the cream** — under 3.0 for the 32px headwords it colours and 4.5 for the picker's 17.6px examples (teal 3.16, tzere's purple 3.97, …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] P4 (**NEW S553 V — precache size vs offline completeness, the maintainer's call**) | resources.html, sw.js | **The Resources page's four partner fonts (Reuben, TzviScript, its Stroke Guide, Lakhish Bold; 56 KB) are not precached**, so offline the Fonts section's specimens render in a fallback face until the page was visited online once (every other same-origin file the 17 precached pages …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] P4 (**NEW S638 V — joins the S553 precache-size call above**) | letter_learner.html, parsha_emojis.html, sw.js | **The two coloring-sheet illustrations (41 + 49 KB, lazy) are not precached**: on a first offline visit each is a 380×200 broken box with its alt text (`v638/out/sheets-offline-letter_learner.png`); precache them, or accept it. | found S638

- [ ] P4 (**NEW S549 D — an architecture choice, the maintainer's call**) | js/i18n.js, locales/*.json | **Every page downloads the whole suite's locale**: `en.json` 610 KB raw / 166 KB gzip, `he.json` 769 / 184, for a page's own tenth of the 6,789 keys (a first visit's largest file; the SW caches it once). A per-page split or a lazily fetched second half changes the build (`build-locales.js`) …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] P2 (**NEW S465 G — maintainer**) | starting-fonts/manifest.json | **14 fonts' `copyright` is empty**: re-stage with `/addOSFont --force` (detector fixed `3609c19`; ids: findings S465). | found S465

- [ ] P3 (**NEW S510 D; shared sw.js — the maintainer's call**) | sw.js | **Pages, scripts and /locales/ are fetched with cache:'no-store', so a returning visitor re-downloads ~370 KB per page view although GitHub Pages answers 304**; `'no-cache'` keeps always-revalidate and made the same reload 0 B (findings S510). | found S510

- [ ] P3 (**NEW S451 G — gate 2, the maintainer's call**) | torah_trainer.html | **In the Trope staff layout the student handout ignores Font size and "Hide cantillation"**: the staff prints at screen scale (Hebrew 27.4pt, Large and Extra large alike) and its notes carry every trope; either print a text layout or say so beside the options. | found S451

- [ ] P3 (**NEW S292 Pass H — the pass's headline finding; GATE 2 ASKED, maintainer chose "log it only, change nothing"**) | hebrew_dictionary.html | **"⭑ Save as Word List…" is discoverable only from a theme.** Word …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] P4 (**NEW S543 B — maintainer**) | the 5 loader carriers | **The translit library has no working second source** (jsDelivr needs an import map, or self-host it). | found S543

- [ ] P4 (**S430 A — the maintainer's call**) | torah_trainer.html | **The reading header keeps "Aliyah {n}" English in the Hebrew UI** beside a translated cycle label (also the copy heading, the handout). | found S430

- [ ] P4 (**NEW S418 — the maintainer's dashboard**) | Supabase project | **Security advisor: leaked-password protection is off**; passwords are never used (e-mail code + Google), so enable the toggle or accept it as moot. | found S418

- [ ] P4 (**NEW S378 Pass D — GATE 2: a preview-size choice, deferred unattended**) | hebrew_dictionary.html | **"Select all matching" on the unfiltered corpus is a 339 + 274ms block @1× (1.7s @4×) and only 27ms of it is JS: the browser lays out the 13,081-line bulk textarea.** Proposal: cap the textarea preview (first 500 lines + "…and N more") while copy/export keep the full set. | found S378

- [ ] P4 (**NEW S361 Pass N — GATE 4 (phone layout), deferred unattended; screens `n361/shot-setup-*.png`**) | flash_cards.html | **The sticky Start bar also carries the Print card sheet button: 136px = 24% of an iPhone SE, 20% of an iPhone 13, 40% in landscape (the S244 header precedent was 21.5%, approved).** Proposal: at ≤440px only Start stays sticky; Print flows below. | found S361

- [ ] P4 (**NEW S361 Pass N arm 1 — GATE 4 (landscape phone), deferred unattended; `n361/shotL-card-*.png`**) | flash_cards.html | **In iPhone 13 landscape (750×342) the card screen shows 137px of the 330px card: sticky header 64 + progress + stats bar (136–191) push it to y=205.** Proposal: a landscape height query hides the stats bar or shrinks the card. | found S361

- [ ] P4 (**NEW S360 Pass K — `authored-but-unreferenced i18n key`; wire or prune: maintainer's call**) | torah + trope (`ui-strings.csv`) | **5 credit rows (`torah.footer.sefaria_credit`/`cantillation_credit`, `torah.audio.speeds_credit`, `trope.footer.sefaria_credit`/`cantillation_credit`): translated, referenced nowhere; markup has anchors → `data-i18n-html` cells.** | found S360

- [ ] P4 (**NEW S364 Pass G — GATE 2: a default-output choice, deferred unattended; numbers + screens in loop-findings (`g364/out/board-print-en-dark.png`)**) | classroom_dashboard.html | **With background graphics ON, the board's day plates print in their screen colours under the print block's navy ink (`.day-item.colored { color: var(--text) }`): 1.12:1 on Friday's indigo, 1.58 purple, 2.58 …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] P4 (**NEW S337 Pass G — GATE 2: a default-behaviour choice, deferred unattended**) | Hebrew_Font_Maker.html | **The tool's two PDFs print on different paper: the Preview PDF specimen is hardcoded A4 (595×842 pt, `format:'a4'`) while the five template sheets are hardcoded Letter (612×792 pt, `format:'letter'`, and the generator's PDFs are Letter too).** A US teacher's specimen comes out …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] P4 (**NEW S332 Pass L — GATE 2 / maintainer fact; deferred unattended**) | index.html | **The hub's Organization `sameAs` and the visible "Created by" link both point at `https://harrisonbleiberg.wpcomstaging.com/`, a WordPress.com staging address.** If a public author URL exists (or the site has moved), both should carry it; if the staging address IS the intended public home, waive this. …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] P4 (**NEW S323 Pass H — GATE 2 copy; deferred unattended**) | index.html (`locales/ui-strings.csv`) | **The Manual-input import's confirm and success copy still describe the pre-AllTools dashboard-only import:** `home.alltools.import_confirm` "This will overwrite your current dashboard settings and merge all imported presets and schedules" and `home.alltools.import_success` "Import …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] P4 (**NEW S319 Pass L — the inverse arm's whole-corpus hit; GATE 2 (copy), deferred unattended**) | index.html (+ every tool page) | **The Hebrew-language interface is claimed NOWHERE a crawler can see.** `js/i18n.js` landed 2026-07-11 and every page ships a visible EN/HE switcher, yet 0 of 14 pages carry interface/bilingual/"in Hebrew or English" vocabulary in `<title>`, description, OG, …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] P3 (**NEW S546 P — a shared-module rule, the maintainer's call before a loop fix**) | js/ivrit-saves.js (flash_cards, torah_trainer, trope_tutor, classroom_dashboard, index) | **A brand-new device's first sign-in says "Your account's … settings replaced the ones this device had before you signed in" and offers a download of nothing but the page's defaults** on those five pages (each writes …[full text: IMPROVEMENT_ARCHIVE.md]

- [ ] P4 (**NEW S642 M — the maintainer's view only**) | trope_tutor.html | **The `?preview=traditions` banner sits between the tabs and their panel**, so the active tab no longer joins its panel (it floats over a dashed box); placed inside the panel's top, or above the tabs, the join stays. | found S642

- [ ] P4 (**NEW S666 A — the maintainer's own review page**) | trope_review.html | **The page scrolls sideways below 340px** (320–339, EN and HE, mouse and touch; `a666/sweep.mjs`). | found S666

- [ ] P4 (**NEW S724 M — gate 3: a look**) | hebrew_dictionary.html | **The header's Home and Tour buttons are gold-filled**, where Name Tags', the Font Maker's and Flash Cards' are outlined on navy: a deliberate page accent or drift — the maintainer's call. | found S724

## In progress

_(none)_

## Done

- [x] 2026-12-10 | (S823 close-out) | branch/deploy note | **S823 = D on `hebrew_dictionary.html` + `trope_tutor.html` (S763 → S823): the dictionary 2 found and FIXED (Select all matching ran the transliteration library over the whole corpus for copy modes that print none: 4.0 s → 0.16 s; the Bulk Copy box kept the old style after a change of Transliteration Style), 1 P3 + 1 P4 queued; the Trope Tutor clean; from the queue, the Font Maker's Help and QA Check windows on a small phone FIXED (the pattern's last carriers).** Branch `claude/affectionate-ride-8l84cz` (a fresh branch off `origin/main` after PR #446 merged; draft PR opened at close-out); `sw.js` v1665 → v1668; FM 6.1 unchanged (fixes, no feature); no gate asked, nothing deferred; no backend file touched; a fourth fix not taken (the dictionary at its cap, the rest of the queue gated or not small).

- [x] 2026-12-10 | e1ce0671 | Hebrew_Font_Maker.html | **P3 ×2 (S822 N) on a phone the Help text and the QA Check grid keep their place under the tab strip: a floor on `#helpBody` and `#qaGrid` under the existing phone query, so the window scrolls instead of squeezing them** (pattern `capped-window-squeezes-its-scroller`, its last two carriers) | `n823/squeeze.mjs` by real taps, 7 cells (iPhone SE EN light / HE dark, iPhone 13 landscape HE light / EN dark, Pixel 7, 1280 desktop, 800 tablet HE dark): Help's text 32 / 102 → 280 px on the SE and 13 → 205 in landscape (squeezed on 14 of 14 tabs before, 0 after), the QA grid 148 → 280 and 55 → 205, Close in reach, 0 sideways; Pixel 7, the tablet and the desktop equal to before; the shortcuts list untouched; 0 page errors.

- [x] 2026-12-10 | 97c0305a | hebrew_dictionary.html, scripts/loop/probes/S823-dictionary-bulk-box-and-the-transliteration-style.mjs | **P2 (NEW S823 D) the Bulk Copy box follows a change of Transliteration Style: the picked lines are rewritten in the two Copy Modes that print a transliteration (they kept the style the words were picked in, so Copy All handed over what the cards no longer showed)** | the committed probe with a counted stand-in for the library, real clicks × EN light 1280 / HE dark 800: 18 / 18, the tree before fails steps 4, 5 and 6 (and 2 before `374df425`); with the real library the box read Simple Stressed after the change (Ashkenazi before); `d823/inter-dict.mjs` 41 steps × 2 cells 0 page errors.

- [x] 2026-12-10 | 374df425 | hebrew_dictionary.html | **P3 (NEW S823 D) Select all matching no longer runs the transliteration library for copy modes that print none: the copy-text builder derives a transliteration only in Word — Transliteration — Definition and All info** | `d823/fixB.mjs` with the real library (esm.sh from a mirror), a library style stored: Word mode's Select all matching 4,021 → 155 ms @1× and 26,189 → 699 ms @4×, 13,080 selected in both; every mode's text for every word one SHA-1 before and after (2.76 MB, the default style over the corpus + a library style over 400 words); the probe's step 2: 12,982 library calls → 0.

- [x] 2026-12-09 | (S822 close-out) | branch/deploy note | **S822 = N on `Hebrew_Font_Maker.html` (S762 → S822): 2 found and FIXED (on a phone the Auto-detect window squeezed its sheet to 8–48 px; the upload zone's "browse" was an 18 px target), 2 more of the first shape queued (Help, QA); from the queue, the Trainers' Sefaria badge on paper FIXED.** Branch `claude/funny-allen-0bzgm5` (draft PR …[full text: IMPROVEMENT_ARCHIVE.md]

- [x] 2026-12-09 | 1cfe0403 | torah_trainer.html, tefillah_trainer.html, scripts/loop/detect-new-page-print-block-without-the-ink-remap.mjs | **P4 (S820 G) paper carries the light-ground Sefaria badge from a dark screen too: the pages' own `body.dark .sefaria-attr` pair removed (it outranked the footer's print rule), the detector's `KNOWN` entry with it** (pattern …[full text: IMPROVEMENT_ARCHIVE.md]

- [x] 2026-12-09 | 4bc4f0b1 | Hebrew_Font_Maker.html | **P3 (NEW S822 N) under a finger the upload zone's "browse" (39×18 px, 22×18 in Hebrew; the letter zone's only way to a file on a phone) gets a 44 px hit box by the page's `::after` convention** | taps 10 px above / below and 16 px above: missed before (4 cells), hit after (7 / 7; a far tap still 0); desktop: no `::after`, a click and Enter …[full text: IMPROVEMENT_ARCHIVE.md]

- [x] 2026-12-09 | c419f30f | Hebrew_Font_Maker.html | **P3 (NEW S822 N) on a phone the Auto-detect window keeps its sheet in view: `#adStage` gets a floor under the phone query, so the window scrolls instead of squeezing it** (pattern `capped-window-squeezes-its-scroller`, NEW) | sheet area before → after: 8 → 158 px with the letter picker open on a 320×568 phone, 8 → 135 in landscape, 48 → 158 …[full text: IMPROVEMENT_ARCHIVE.md]

- [x] 2026-12-09 | (S821 close-out) | branch/deploy note | **S821 = G on `Hebrew_Font_Maker.html` (S761 → S821, clean: every export, the project file, the Preview PDF and 10 templates) + `hebrew_dictionary.html` (S765 → S821): 2 found (a Shoresh sheet's tiles paler from dark mode, FIXED; Brill Academic's doubled macron, P4 queued); from the queue, the Dashboard's and the letter study page's …[full text: IMPROVEMENT_ARCHIVE.md]

- [x] 2026-12-09 | 68e4b00f | letter_discrimination.html | **P4 (S820 G) printed from dark mode the letter study page takes the light palette: the dark theme's tokens restated, its two plates named, the outline button kept an outline** (pattern `new-page-print-block-without-the-ink-remap`) | `g821/ld.mjs` setup, a seeded round (`?seed=`) and the results × EN / HE × backgrounds on / off: dark = …[full text: IMPROVEMENT_ARCHIVE.md]

- [x] 2026-12-09 | 1d7597f6 | classroom_dashboard.html | **P4 (S820 G) a board printed from dark mode takes the light theme's ink for the clock, the weather, Now / Next, the Omer line, the holiday line and a text link** (pattern `dark-literal-escapes-the-print-tokens`) | `g821/dash.mjs` six accents under print media × EN / HE: dark = light 14 / 14 (before: 14 differ); the board PDF × Letter / A4 …[full text: IMPROVEMENT_ARCHIVE.md]

- [x] 2026-12-09 | f052e542 | hebrew_dictionary.html | **P4 (NEW S821 G) a Shoresh sheet printed from dark mode with Background graphics on keeps the filled pattern tiles' light plate** (pattern `dark-literal-escapes-the-print-tokens`; the dark rule's 5% gold outranked the remapped tokens, so the tiles printed paler) | `g821/shfix.mjs` + `dcmp.py`: the Shoresh sheet × EN / HE × Letter / A4 × …[full text: IMPROVEMENT_ARCHIVE.md]

- [x] 2026-12-09 | (S820 close-out) | branch/deploy note | **S820 = G on `trope_tutor.html` (S761 → S820, clean) + a drift arm over the pages that changed outside the loop: 6 found (a page printed from dark mode differs from light), 3 FIXED, 3 P4 queued; the queued staff print race (S813) refuted.** Branch `claude/funny-allen-0bzgm5` (a fresh branch off `main`, which holds S808–S819); `sw.js` …[full text: IMPROVEMENT_ARCHIVE.md]

- [x] 2026-12-09 | b243285d | reading_assignments.html | **P4 (S820 G) printed from dark mode the page takes the light palette: every token restated, the buttons and a submission row named** (pattern `dark-literal-escapes-the-print-tokens`; a link was pale gold at 2.1:1, a badge in the dark inks, a row a dark slab) | `g820/ra.mjs` the signed-in parts × EN / HE: dark ≠ light 16 → 0 (the tree …[full text: IMPROVEMENT_ARCHIVE.md]

- [x] 2026-12-09 | 960743aa | trope_atlas.html | **P3 (S820 G) printed from dark mode with Background graphics on, the sign tables, their heads and the cards are white: `--navy-deep` joins the print palette** (pattern `dark-literal-escapes-the-print-tokens`) | `g820/atlas.mjs` Grid / Stacked × EN Letter / HE A4 × backgrounds on / off: dark = light on 8 / 8 PDF pairs (the tree before: 76% of a …[full text: IMPROVEMENT_ARCHIVE.md]

- [x] 2026-12-09 | 0138d12e | jewish-coloring-pages.html, scripts/build-coloring-hub.mjs | **P3 (S820 G) printed from dark mode the coloring pages hub takes the light palette** (pattern `new-page-print-block-without-the-ink-remap`; the title, text and letters were pale on white, the tiles dark with backgrounds on) | the detector 0 hits (35 kinds of difference before); 4 cells × backgrounds on / …[full text: IMPROVEMENT_ARCHIVE.md]

- [x] 2026-12-04 | (S819 close-out) | branch/deploy note | **S819 = C on `trope_tutor.html` (clean) + `classroom_dashboard.html` (S760 → S819): 1 found (Escape from the account menu a drawer's Sign in opened left the focus behind the drawer; a shared script) and FIXED; from the queue, full screen's keyboard focus FIXED on the Font Maker (the pattern's last carrier).** Branch …[full text: IMPROVEMENT_ARCHIVE.md]

- [x] 2026-12-04 | ffc9eb0 | js/ivrit-account.js | **P3 (S819 C) Escape from the account menu that a settings drawer's own Sign in button opened put the focus on the header chip, under the backdrop and outside the drawer's Tab loop; it returns to the button that opened the menu while that button is shown** (the Dashboard and both Trainers) | probe …[full text: IMPROVEMENT_ARCHIVE.md]

- [x] 2026-12-04 | (S818 close-out) | branch/deploy note | **S818 = M on `flash_cards.html` + the chrome bundle (S759 → S818): 0 found; from the queue, full screen's keyboard focus FIXED on the dashboard and the generator (the Font Maker waits on the pattern cap).** Branch `claude/beautiful-maxwell-87za5h` (draft PR #438, S808–S818); `sw.js` v1646 → v1648; no gate asked, nothing deferred; no …[full text: IMPROVEMENT_ARCHIVE.md]

## Metrics

### Per-session log (one line per session)

- 2026-12-03 | **S809** | iters: 3 | tools: dictionary ×2, flash_cards ×2, generator ×2, tefillah_trainer, torah_trainer | patterns fixed: none | pass run: H (atlas + dictionary; FOUND 0 + 1) | gates: none

- 2026-12-03 | **S810** | iters: 2 | tools: torah_trainer | patterns fixed: none | pass run: P (torah + tefillah, then dictionary + trope; FOUND 0 + 0) | gates: none

- 2026-12-03 | **S811** | iters: 2 | tools: hebrew_dictionary | patterns fixed: none | pass run: N (tefillah + trope, then dictionary; FOUND 0 + 0 + 1) | gates: none

- 2026-12-03 | **S812** | iters: 1 | tools: none | patterns fixed: none | pass run: C (tefillah, then generator; FOUND 0 + 0) | gates: none

- 2026-12-03 | **S813** | iters: 1 | tools: none | patterns fixed: none | pass run: G (torah + tefillah; FOUND 1 + 0, 1 re-found) | gates: none

- 2026-12-03 | **S814** | iters: 1 | tools: none | patterns fixed: none | pass run: D (tefillah, then chrome; FOUND 0 + 0) | gates: none

- 2026-12-04 | **S815** | iters: 2 | tools: tefillah_trainer | patterns fixed: none | pass run: M (tefillah + atlas; FOUND 1 + 0, FIXED 1) | gates: none

- 2026-12-04 | **S816** | iters: 2 | tools: torah_trainer | patterns fixed: none | pass run: H (torah; FOUND 1, FIXED 1) | gates: none

- 2026-12-04 | **S817** | iters: 3 | tools: torah_trainer, tefillah_trainer | patterns fixed: button-focus-lost-to-its-own-rebuild (2 of 5 carriers) | pass run: C (torah; FOUND 1, FIXED 1 + its twin) | gates: none

- 2026-12-04 | **S818** | iters: 3 | tools: classroom_dashboard, hebrew_blend_generator | patterns fixed: button-focus-lost-to-its-own-rebuild (4 of 5 carriers) | pass run: M (flash + chrome; FOUND 0) | gates: none

- 2026-12-09 | **S820** | iters: 5 | tools: jewish-coloring-pages (generated), trope_atlas, reading_assignments | patterns fixed: new-page-print-block-without-the-ink-remap (1 carrier; its detector committed), dark-literal-escapes-the-print-tokens (2 carriers) | pass run: G (trope clean + the drift …[full text: IMPROVEMENT_ARCHIVE.md]

- 2026-12-09 | **S821** | iters: 4 | tools: hebrew_dictionary, classroom_dashboard, letter_discrimination | patterns fixed: dark-literal-escapes-the-print-tokens (2 carriers), new-page-print-block-without-the-ink-remap (1 carrier) | pass run: G (fontmaker clean + dictionary; FOUND 2, FIXED 1, 1 P4 …[full text: IMPROVEMENT_ARCHIVE.md]

- 2026-12-09 | **S822** | iters: 4 | tools: Hebrew_Font_Maker ×2, torah_trainer, tefillah_trainer | patterns fixed: capped-window-squeezes-its-scroller (NEW; 1 of 3 carriers), dark-literal-escapes-the-print-tokens (2 carriers) | pass run: N (fontmaker; FOUND 2 + 2 queued, FIXED 2) | gates: none

- 2026-12-10 | **S823** | iters: 4 | tools: hebrew_dictionary ×2, Hebrew_Font_Maker | patterns fixed: capped-window-squeezes-its-scroller (its last 2 carriers) | pass run: D (dictionary + trope; FOUND 2 + 0, FIXED 2, 2 queued) | gates: none

- 2026-12-04 | **S819** | iters: 3 | tools: js/ivrit-account.js (shared script), Hebrew_Font_Maker | patterns fixed: button-focus-lost-to-its-own-rebuild (5 of 5 carriers) | pass run: C (trope + dashboard; FOUND 1, FIXED 1) | gates: none

- 2026-12-03 | **S808** | iters: 3 | tools: tefillah_trainer ×2, torah_trainer, dictionary, flash_cards, generator | patterns fixed: none | pass run: H (tefillah; FOUND 3 + 1 gate) | gates: 2 → shva as e, no doubles (queued P2)

- 2026-12-03 | **S807** | iters: 5 | tools: dictionary ×2, dashboard, fontmaker, flash_cards | patterns fixed: symbol-only accessible name (a transient carrier), sub-floor touch target (2 twins) | pass run: N (atlas + chrome; FOUND 0) | gates: none

- 2026-12-03 | **S806** | iters: 5 | tools: flash_cards, fontmaker, torah_trainer, tefillah_trainer, dashboard | patterns fixed: pointer-only-control (NEW; 2 carriers), parse-per-call on a growing store (2 carriers), popup-closed-by-scroll-drops-focus (its third carrier) | pass run: A (45th; 5 …[full text: IMPROVEMENT_ARCHIVE.md]

- 2026-12-03 | **S805** | iters: 3 | tools: flash_cards ×2, index, generator, dashboard, tefillah_trainer, torah_trainer | patterns fixed: popup-closed-by-scroll-drops-focus (NEW; 2 of 3 carriers) | pass run: C (atlas + flash; FOUND 0 + 1, FIXED) | gates: none

- 2026-12-02 | **S804** | iters: 2 | tools: trope_atlas | patterns fixed: none | pass run: D (generator + atlas; FOUND 1, FIXED 1) | gates: none

- 2026-12-02 | **S803** | iters: 4 | tools: torah_trainer ×2, tefillah_trainer, generator, dictionary, flash_cards, parsha_emojis ×2 | patterns fixed: copy-claims-success-on-a-refused-clipboard (its silent twin, 5 carriers) | pass run: P (atlas + chrome; FOUND 0) | gates: 1 + 2 + 2 answered (the …[full text: IMPROVEMENT_ARCHIVE.md]

### Tool coverage (last-touched date per tool)

- **Snapshot S823 (2026-12-10):** hebrew_dictionary, Hebrew_Font_Maker (pass D on dictionary + trope: Select all matching and the Bulk Copy box under a transliteration style FIXED; the Help and QA windows on a phone FIXED) · S822: Hebrew_Font_Maker, torah_trainer, tefillah_trainer (pass N on fontmaker: the Auto-detect sheet and the "browse" target FIXED on a phone; the Trainers' badge on paper FIXED) · S821: hebrew_dictionary, classroom_dashboard, letter_discrimination (pass G on fontmaker + dictionary: three dark-mode prints FIXED) · S820: jewish-coloring-pages, trope_atlas, reading_assignments (pass G on trope + the drift arm: three dark-mode prints FIXED) · S819: js/ivrit-account.js, Hebrew_Font_Maker (pass C on trope + dashboard: …[full text: IMPROVEMENT_ARCHIVE.md]

### Pattern health (one status line per pattern — shape, owner, detection and record: docs/reference/loop-patterns.md)

- `capped-window-squeezes-its-scroller` | ACTIVE | owner N | det: recipe | last S823 | streak 0 | hits 2

- `pointer-only-control` | ACTIVE | owner A | det: recipe | last S807 | streak 0 | hits 2

- `popup-closed-by-scroll-drops-focus` | ACTIVE | owner C | det: recipe | last S806 | streak 0 | hits 3

- `jump-through-unrendered-rows-lands-off` | ACTIVE | owner N | det: recipe | last S802 | streak 0 | hits 2

- `reading-named-in-english-in-the-hebrew-ui` | ACTIVE | owner K | det: recipe | last S776 | streak 0 | hits 2

- `translated-text-in-a-pinned-ltr-box` | ACTIVE | owner M | det: recipe | last S680 | streak 0 | hits 3

- `stray-text-in-a-style-block` | ACTIVE | owner E | det: scripts/loop/detect-stray-text-in-a-style-block.mjs | last S680 | streak 0 | hits 1

- `viewport-height-fit-without-a-floor` | ACTIVE | owner N | det: recipe | last S667 | streak 0 | hits 1

- `svg-ink-keeps-the-page-theme-in-forced-colors` | ACTIVE | owner C | det: scripts/loop/probes/S666-staff-ink-follows-forced-colours.mjs | last S666 | streak 0

- `skip-target-rings-the-whole-column` | ACTIVE | owner C | det: scripts/loop/detect-skip-target-rings-the-whole-column.mjs | last S666 | streak 0 | hits 18

- `restore-step-undoes-a-saved-choice` | ACTIVE | owner P | det: scripts/loop/detect-restore-step-undoes-a-saved-choice.mjs | last S666 | streak 1 | hits 3

- `synced-reading-follows-the-other-tab` | ACTIVE | owner P | det: recipe | last S777 | streak 0 | hits 3

- `async-export-runs-twice-on-a-second-press` | ACTIVE | owner F | det: recipe | last S631 | streak 0 | hits 3

- `print-block-split-at-a-sheet-foot` | ACTIVE | owner G | det: scripts/loop/probes/S575-chrome-print-whole-blocks.mjs | last S669 | streak 0

- `auto-hidden-bar-takes-focus-unseen` | ACTIVE | owner C | det: scripts/loop/probes/S675-fullscreen-bar-wakes-for-the-keyboard.mjs | last S675 | streak 0

- `focus-hidden-under-a-sticky-bar` | ACTIVE | owner C | det: recipe | last S686 | streak 0

- `hover-tip-not-dismissible-or-hoverable` | ACTIVE | owner C | det: recipe | last S594 | streak 0

- `tour-step-in-a-hidden-view` | ACTIVE | owner A | det: recipe | last S558 | streak 0

- `dark-hover-resolves-to-the-rest-colour` | ACTIVE | owner A | det: recipe | last S637 | streak 0 | hits 1

- `latin-sentence-boundary-in-hebrew-prose` | ACTIVE | owner M | det: scripts/loop/detect-latin-sentence-boundary-in-hebrew-prose.mjs | last S554 | streak 0

- `offscreen-sheets-laid-out-on-every-rebuild` | ACTIVE | owner D | det: recipe | last S612 | streak 0

- `dated-surface-walk` | DRAFT | owner A | det: none | last S544 | streak 0

- `defaults-filed-as-the-device's-own-at-first-sign-in` | ACTIVE | owner P | det: recipe | last S546 | streak 0 | hits 6

- `selected-state-lost-in-forced-colors` | ACTIVE | owner C | det: recipe | last S692 | streak 0

- `live-region-shown-with-its-text` | ACTIVE | owner G | det: recipe | last S553 | streak 0

- `abs-child-escapes-its-scroller` | ACTIVE | owner N | det: recipe | last S595 | streak 3

- `empty-result-not-announced` | ACTIVE | owner F | det: recipe | last S530 | streak 1

- `print-trailing-padding-adds-a-sheet` | ACTIVE | owner H | det: scripts/loop/probes/S661-chrome-print-no-stray-sheet.mjs | last S669 | streak 0

- `unseen-hit-box-over-controls` | ACTIVE | owner C | det: recipe | last S530 | streak 1

- `layout-read-per-grid-at-build` | ACTIVE | owner D | det: recipe | last S605 | streak 0

- `dark-palette-baked-into-paper` | ACTIVE | owner G | det: recipe | last S604 | streak 0

- `tour-not-following-a-live-switch` | ACTIVE | owner K | det: recipe | last S623 | streak 1

- `overlay-scoped-dialog-keys` | ACTIVE | owner F | det: recipe | last S530 | streak 1

- `group-toggle-wipes-a-sibling-group` | ACTIVE | owner H | det: recipe | last S551 | streak 1

- `infinite-box-shadow-pulse-repaints-every-frame` | ACTIVE | owner D | det: recipe | last S511 | streak 0

- `new-page-print-block-without-the-ink-remap` | ACTIVE | owner G | det: recipe | last S821 | streak 0 | hits 1

- `header-ink-on-a-plate-print-drops` | ACTIVE | owner G | det: scripts/loop/probes/S669-header-title-prints-in-ink.mjs | last S670 | streak 0 | hits 8

- `page-drops-a-field-it-cannot-apply` | ACTIVE | owner P | det: recipe | last S700 | streak 1 | hits 2

- `theme-token-on-an-always-dark-surface` | ACTIVE | owner N | det: recipe | last S572 | streak 2

- `data-edit-under-an-unchanged-buster` | ACTIVE | owner E | det: recipe | last S621 | streak 1

- `root-var-per-input` | ACTIVE | owner D | det: recipe | last S497 | streak 1

- `dark-palette-on-the-element` | ACTIVE | owner G | det: recipe | last S495 | streak 0

- `count-noun-without-a-one-form` | DRAFT | owner I | det: none | last S533 | streak 0

- `busy-disabled-button-drops-focus` | ACTIVE | owner H | det: recipe | last S551 | streak 1

- `hidden-input-anchored-outside-its-scroller` | ACTIVE | owner C | det: recipe | last S499 | streak 0

- `hebrew-faux-italic` | ACTIVE | owner M | det: recipe | last S660 | streak 1

- `flex-box-drops-a-sentence-space` | ACTIVE | owner M | det: scripts/loop/probes/S588-flex-box-keeps-its-sentence-spaces.mjs | last S588 | streak 0 | hits 1

- `fixed-toast-duration-shorter-than-its-text` | ACTIVE | owner F | det: recipe | last S487 | streak 0

- `centred-fixed-box-shrinks-to-half-the-viewport` | ACTIVE | owner F | det: recipe | last S484 | streak 0

- `shared-module-fallback-literal-without-a-dark-twin` | ACTIVE | owner C | det: recipe | last S483 | streak 0

- `rtl-copy-names-the-english-side` | ACTIVE | owner I | det: recipe | last S481 | streak 0

- `copy-names-a-control-by-a-label-it-lacks` | ACTIVE | owner I | det: recipe | last S481 | streak 0

- `screen-frame-prints-as-rails` | ACTIVE | owner D | det: recipe | last S480 | streak 0

- `enter-ignored-beside-its-own-button` | ACTIVE | owner B | det: recipe | last S472 | streak 0

- `placeholder-keeps-the-browser-gray` | ACTIVE | owner F | det: scripts/loop/detect-placeholder-keeps-the-browser-gray.mjs | last S654 | streak 0

- `header-wrap-gate-below-its-ceiling` | ACTIVE | owner M | det: recipe | last S666 | streak 0

- `latin-tracking-on-hebrew-labels` | ACTIVE | owner H | det: recipe | last S611 | streak 0

- `forward-arrow-points-back-in-rtl-copy` | ACTIVE | owner N | det: recipe | last S555 | streak 3

- `share-link-writes-the-teachers-saved-preferences` | ACTIVE | owner P | det: recipe | last S472 | streak 1

- `link-undone-by-its-loads-first-sync` | ACTIVE | owner P | det: scripts/smoke-sync.mjs | last S663 | streak 1 | hits 1

- `bulk-apply-skips-a-renderer-the-control-runs` | ACTIVE | owner K | det: recipe | last S472 | streak 1

- `radio-set-without-a-question` | ACTIVE | owner B | det: recipe | last S527 | streak 0

- `native-input-display-none-under-its-label` | ACTIVE | owner A | det: recipe | last S666 | streak 1

- `stale-tab-flush-writes-its-old-copy` | ACTIVE | owner A | det: recipe | last S493 | streak 0

- `flex-range-keeps-its-min-content-width` | ACTIVE | owner B | det: recipe | last S577 | streak 0

- `slider-value-announced-as-its-position` | ACTIVE | owner F | det: recipe | last S456 | streak 0

- `ltr-machine-text-field-typed-rtl` | ACTIVE | owner H | det: recipe | last S551 | streak 1

- `pre-ready-interpolated-write-never-healed` | ACTIVE | owner I | det: recipe | last S454 | streak 0

- `cdn-library-parser-blocking-for-one-action` | ACTIVE | owner D | det: recipe | last S590 | streak 0

- `dark-navy-fill-matches-its-ground` | ACTIVE | owner M | det: recipe | last S702 | streak 0 | hits 3

- `ring-below-3-on-light` | ACTIVE | owner F | det: recipe | last S443 | streak 0

- `tip-escape-drops-focus` | ACTIVE | owner C | det: recipe | last S441 | streak 0

- `account-wide-delete-confirm-without-signed-in-wording` | ACTIVE | owner P | det: recipe | last S663 | streak 1

- `logical-inset-mirrors-onto-pinned-content` | ACTIVE | owner H | det: recipe | last S802 | streak 0 | hits 7

- `tip-name-joins-its-field's-name` | ACTIVE | owner A | det: recipe | last S607 | streak 0

- `panel-title-keyed-on-an-inner-span` | ACTIVE | owner B | det: recipe | last S439 | streak 0

- `copy-claims-success-on-a-refused-clipboard` | ACTIVE | owner F | det: recipe | last S803 | streak 0

- `button-focus-lost-to-its-own-rebuild` | ACTIVE | owner F | det: recipe | last S819 | streak 0

- `dark-literal-escapes-the-print-tokens` | ACTIVE | owner G | det: recipe | last S822 | streak 0 | hits 3

- `editor-re-parse-caps-a-merged-list` | ACTIVE | owner P | det: recipe | last S421 | streak 0

- `window-taller-than-a-phone-without-a-scroll` | ACTIVE | owner N | det: recipe | last S595 | streak 4

- `install-banner-over-a-sheet's-bottom-controls` | ACTIVE | owner N | det: scripts/loop/probes/S572-install-hint-tours.mjs | last S673 | streak 0

- `flash-restores-captured-text-not-its-key` | ACTIVE | owner E | det: recipe | last S417 | streak 0

- `visible-label-missing-from-the-accessible-name` | ACTIVE | owner B | det: recipe | last S531 | streak 0

- `designed-key-miss-probed-through-t` | ACTIVE | owner B | det: recipe | last S533 | streak 2

- `pinned-english-without-lang` | ACTIVE | owner B | det: recipe | last S683 | streak 0

- `toggle-name-flips-with-its-pressed-state` | ACTIVE | owner F | det: recipe | last S431 | streak 0

- `author-display-defeats-the-hidden-attribute` | ACTIVE | owner F | det: recipe | last S601 | streak 0 | hits 1

- `button-group-label-not-programmatic` | ACTIVE | owner C | det: recipe | last S413 | streak 0

- `settings-lost-across-a-load` | ACTIVE | owner H | det: recipe | last S551 | streak 1

- `live-region-display-none-while-empty` | ACTIVE | owner M | det: recipe | last S679 | streak 2

- `dark-base-rule-outranks-variant` | ACTIVE | owner M | det: recipe | last S641 | streak 0

- `aria-disabled-lock-no-handler-checks` | ACTIVE | owner P | det: recipe | last S407 | streak 0

- `text-field-under-16px-zooms-on-ios-focus` | ACTIVE | owner N | det: recipe | last S706 | streak 0 | hits 2

- `textContent-rewrite-erases-a-control-icon` | ACTIVE | owner K | det: recipe | last S623 | streak 1

- `english-literal-passed-to-a-message-helper` | ACTIVE | owner K | det: recipe | last S623 | streak 2

- `translated-key-exists-page-hardcodes-english` | ACTIVE | owner K | det: recipe | last S623 | streak 2

- `per-page-code-inside-a-shared-block` | DRAFT | owner E | det: none | last S416 | streak 0

- `icon-markup-into-a-textContent-writer` | DRAFT | owner E | det: none | last S403 | streak 0

- `cached-rejected-loader-promise-blocks-every-retry` | ACTIVE | owner A | det: recipe | last S399 | streak 0

- `cdn-dependency-absent-and-unguarded` | ACTIVE | owner B | det: recipe | last S399 | streak 0

- `selector-declared-twice-in-one-stylesheet` | ACTIVE | owner A | det: recipe | last S399 | streak 0

- `untrusted-card-field-interpolated-unescaped` | ACTIVE | owner D | det: recipe | last S393 | streak 0

- `auth-param-read-before-its-cleanup-runs` | ACTIVE | owner P | det: recipe | last S596 | streak 1

- `hover-feedback-survives-the-disabled-state` | ACTIVE | owner F | det: recipe | last S394 | streak 0

- `physical-property-that-never-mirrors` | ACTIVE | owner K | det: recipe | last S670 | streak 0

- `tile-grid-built-hidden-never-roved` | DRAFT | owner P | det: none | last S382 | streak 0

- `stored-json-of-the-wrong-shape-trusted` | ACTIVE | owner A | det: recipe | last S502 | streak 0

- `validation-note-stores-rendered-text` | DRAFT | owner A | det: none | last S371 | streak 0 | hits 0

- `popup-without-a-keyboard-contract` | ACTIVE | owner A | det: recipe | last S371 | streak 2 | hits 0

- `stale-validation-note-after-its-input-changes` | DRAFT | owner A | det: none | last S371 | streak 0 | hits 0

- `apply-settings-trusts-collection-members` | ACTIVE | owner L | det: recipe | last S387 | streak 0

- `save-over-an-existing-name-without-confirm` | ACTIVE | owner A | det: recipe | last S371 | streak 0

- `fixed-surface-missing-from-the-print-hide-list` | ACTIVE | owner G | det: recipe | last S661 | streak 0

- `control-class-without-a-hover-state` | ACTIVE | owner L | det: recipe | last S373 | streak 0

- `false-clean-from-a-literal-only-pattern-match` | ACTIVE | owner O | det: recipe | last S309 | streak 0

- `false-clean-from-an-unverified-probe-handle` | ACTIVE | owner A | det: recipe | last S502 | streak 0

- `light-literal-text-on-the-gold-token` | ACTIVE | owner A | det: recipe | last S399 | streak 0

- `sub-floor touch target` | ACTIVE | owner E | det: recipe | last S807 | streak 0

- `vh-capped-sheet-without-dvh-twin` | ACTIVE | owner A | det: recipe | last S668 | streak 0

- `ledger-section-loss` | ACTIVE | owner F | det: recipe | last S296 | streak 0

- `dark-mode-token-as-text-on-a-light-ground` | ACTIVE | owner C | det: recipe | last S534 | streak 0

- `non-finite-number-from-a-loaded-file` | ACTIVE | owner A | det: recipe | last S666 | streak 1

- `slider-focus-lost-to-its-own-rebuild` | DRAFT | owner A | det: none | last S286 | streak 0 | hits 6

- `class-only-selected-state` | ACTIVE | owner A | det: recipe | last S666 | streak 1 | hits 0

- `animation-outside-its-reduced-motion-block` | ACTIVE | owner A | det: recipe | last S746 | streak 4 | hits 0

- `help-affordance-inside-a-label-forwards-its-tap` | ACTIVE | owner A | det: recipe | last S594 | streak 0

- `csv-cell-quoting-integrity` | ACTIVE | owner I | det: recipe | last S281 | streak 0

- `dark-print-shadow-slab` | DRAFT | owner A | det: none | last S385 | streak 0

- `pinned-english-prose-in-rtl-paragraph` | ACTIVE | owner M | det: recipe | last S584 | streak 7

- `fixed-width-third-party-embed-inflates-phone-layout` | ACTIVE | owner N | det: recipe | last S276 | streak 0 | hits 2

- `stale-html-fallback-behind-its-csv-value` | ACTIVE | owner K | det: recipe | last S623 | streak 0 | hits 4

- `undocumented-global-keyboard-shortcut` | ACTIVE | owner A | det: recipe | last S746 | streak 4 | hits 0

- `fixed-size-control-holding-translatable-text` | ACTIVE | owner A | det: recipe | last S264 | streak 1 | hits 0

- `legibility-destroyed-by-a-second-dimming-layer` | ACTIVE | owner A | det: recipe | last S263 | streak 0 | hits 1

- `fixed-control-positioned-outside-the-viewport` | ACTIVE | owner N | det: recipe | last S660 | streak 0 | hits 7

- `executable-javascript-in-a-localization-cell` | ACTIVE | owner A | det: recipe | last S357 | streak 1 | hits 0

- `i18n-html-markup-only-in-fallback` | ACTIVE | owner A | det: recipe | last S357 | streak 1 | hits 0

- `global-keydown-preventDefault-without-target-guard` | DRAFT | owner A | det: none | last S272 | streak 0

- `row-siblings-with-mismatched-heights` | ACTIVE | owner A | det: recipe | last S556 | streak 1

- `debounced-persistence-with-no-page-hide-flush` | ACTIVE | owner A | det: recipe | last S258 | streak 0 | hits 1

- `state-mutation-that-never-arms-its-persistence` | ACTIVE | owner A | det: recipe | last S257 | streak 0 | hits 1

- `flex-column-crushing-its-own-rows` | ACTIVE | owner N | det: recipe | last S773 | streak 0

- `translated-sibling stray` | DRAFT | owner H | det: none | last S336 | streak 0

- `mobile-input-hints` | ACTIVE | owner I | det: recipe | last S640 | streak 0

- `i18n cross-column parity (placeholders, plurals, inline markup)` | ACTIVE | owner K | det: recipe | last S623 | streak 3 | hits 0

- `horizontal-overflow-at-narrow-widths` | ACTIVE | owner N | det: recipe | last S673 | streak 2 | hits 7

- `fixed-columns-crush-a-narrow-sheet` | ACTIVE | owner N | det: scripts/loop/probes/S572-generator-realwords-narrow-cards.mjs | last S572 | streak 0 | hits 1

- `hover-only-affordance-under-a-synthetic-mouse-event` | ACTIVE | owner N | det: recipe | last S657 | streak 5 | hits 1

- `overflow-past-a-scrollers-start-edge` | ACTIVE | owner N | det: recipe | last S662 | streak 1 | hits 2

- `contrast-inverted-by-a-hover-or-active-state` | ACTIVE | owner C | det: recipe | last S653 | streak 0

- `dark-override-outranks-hover` | ACTIVE | owner A | det: recipe | last S357 | streak 1 | hits 0

- `contrast-below-AA-on-a-tinted-or-coloured-plate` | ACTIVE | owner M | det: recipe | last S685 | streak 0

- `native-control-outside-the-field-rule` | ACTIVE | owner M | det: recipe | last S660 | streak 1 | hits 2

- `async-store-backed-choice-clobbered-by-a-sync-fallback` | ACTIVE | owner A | det: recipe | last S226 | streak 1

- `rebuild-where-a-class-swap-would-do` | ACTIVE | owner A | det: recipe | last S635 | streak 0 | hits 2

- `decorative-glyph-carrier-exposed-to-assistive-tech` | ACTIVE | owner A | det: recipe | last S702 | streak 0 | hits 4

- `error-status-clobbered-by-a-later-routine-write` | DRAFT | owner A | det: none | last S411 | streak 0

- `content-dependent-tour-step-miscounts-the-tour` | DRAFT | owner A | det: none | last S197 | streak 0

- `per-sample-repaint-of-an-O(n)-live-preview` | DRAFT | owner A | det: none | last S196 | streak 0

- `false-positive-validator-on-the-app's-own-content` | ACTIVE | owner A | det: recipe | last S194 | streak 0

- `JSON-LD ↔ visible-content parity` | ACTIVE | owner L | det: recipe | last S658 | streak 0

- `wired-then-clobbered label` | ACTIVE | owner A | det: recipe | last S371 | streak 0

- `theme-flipping-token-on-a-fixed-colour-plate` | ACTIVE | owner A | det: recipe | last S191 | streak 0

- `two-state-ready-flag-for-a-three-state-load` | DRAFT | owner F | det: none | last S542 | streak 0

- `invalid-SVG-geometry-from-an-unclamped-difference` | DRAFT | owner A | det: none | last S187 | streak 0

- `RTL-inheritance-on-a-Latin-script-container` | ACTIVE | owner A | det: recipe | last S664 | streak 0 | hits 7

- `silent-external-media-failure` | ACTIVE | owner A | det: recipe | last S806 | streak 1

- `print-trailing-dead-space` | DRAFT | owner A | det: none | last S0 | streak 0

- `lazily-loaded-dependency-renders-an-empty-shell` | DRAFT | owner A | det: none | last S416 | streak 0

- `print-media-leak / var-chain-overridden-by-a-literal` | ACTIVE | owner A | det: recipe | last S661 | streak 0 | hits 2

- `incomplete-print-token-reset` | ACTIVE | owner A | det: recipe | last S569 | streak 0

- `referenced-but-unauthored i18n key` | DRAFT | owner A | det: none | last S0 | streak 0

- `untrusted-shape-on-read` | DRAFT | owner A | det: none | last S0 | streak 0

- `blocking-alert-for-a-routine-path` | ACTIVE | owner A | det: recipe | last S746 | streak 2

- `double-localization` | DRAFT | owner A | det: none | last S0 | streak 0

- `parse-per-call on a growing store` | ACTIVE | owner A | det: recipe | last S806 | streak 0 | hits 2

- `authored-but-unreferenced i18n key family` | DRAFT | owner D | det: none | last S365 | streak 0

- `browser-locale-date-in-a-localized-sentence` | DRAFT | owner A | det: none | last S533 | streak 0 | hits 0

- `sub-floor touch target on a shared small-button class` | ACTIVE | owner A | det: recipe | last S410 | streak 0

- `localStorage-vs-AllTools` | ACTIVE | owner A | det: recipe | last S746 | streak 2

- `unescaped-input / unsafe-parse` | ACTIVE | owner A | det: recipe | last S746 | streak 2 | hits 0

- `destructive-bulk` | ACTIVE | owner A | det: recipe | last S272 | streak 0 | hits 0

- `ivrit-gather-gap` | DRAFT | owner A | det: none | last S185 | streak 0

- `symbol-only accessible name` | ACTIVE | owner A | det: recipe | last S807 | streak 0

- `nameless-adjacent-text-labeled control` | ACTIVE | owner A | det: recipe | last S806 | streak 1

- `dead-feature-guard` | ACTIVE | owner A | det: recipe | last S666 | streak 1

- `modal-focus-trap` | ACTIVE | owner H | det: recipe | last S426 | streak 0

- `pre-ready-i18n / never-re-rendered` | ACTIVE | owner D | det: recipe | last S776 | streak 0

- `placeholder-as-only-accessible-name` | DRAFT | owner A | det: none | last S0 | streak 0

### Discovery-pass rotation (run one per session, stalest first)

- P accounts & cloud (one surface): 2026-12-03 (**S810 — `torah_trainer.html` + `tefillah_trainer.html` (S751 → S810) + `hebrew_dictionary.html` + `trope_tutor.html` (S768 → S810)**: with the 2.116.0 `--sdk` fixture (SRI equal to the pin) `smoke-tools` torah 27 / 27, tefillah 16 / 16, dictionary 22 / 22, trope 14 / 14, `smoke-assignments` 150 / 150, `smoke-migration` 63 / 63, `smoke-sync` 264 / …[full text: IMPROVEMENT_ARCHIVE.md]

- O deslop — AI-design-tell sweep (one surface): SKIP since S403 — the sandbox refuses to execute the third-party detector ("Code from External"); runs again once the maintainer commits a `.claude/settings.json` permission rule for it (`docs/reference/deslop-detector.md`). Last run 2026-09-08 (S346, `flash_cards.html`, 6th O; the S399/S403 refusals are in the archive).

- N mobile & touch (one tool): 2026-12-09 (**S822 — `Hebrew_Font_Maker.html` (S762 → S822)**: `n822/` six real descriptors by taps (320 SE EN light / HE dark, iPhone 13 EN dark + landscape HE light, Pixel 7 HE dark / EN light), 71 views each: over 0, unfit 0 (a planted 120vw element fired). **FOUND 2, FIXED 2:** the Auto-detect sheet squeezed to 8–48 px (`c419f30f`, pattern …[full text: IMPROVEMENT_ARCHIVE.md]

- M aesthetics (one tool): 2026-12-04 (**S818 — `flash_cards.html` (S759 → S818, 9 page commits: the emoji category tree's arrows and rows, the card-sheet menu, Copy link's refusal, plain transliteration) + the chrome bundle (index, resources, contact, privacy, terms, 404, account; S759 → S818)**: `m818/shots.mjs` × EN light 1280 / HE dark 800 / EN dark 1280 / HE light 800 — setup, every panel …[full text: IMPROVEMENT_ARCHIVE.md]

- K i18n / localization audit: 2026-11-30 (**S776 — 39th K, `0b0632a6..50cfc4cc` (88 commits, 9 CSV lines)**: `check-i18n` A–E clean (A's 17 baselined; the one C warning by design since S623); the 9 new keys referenced, in Hebrew with `{name}` filled; the blind arm over the added lines 0 (the Real Words titles are paper); `k776/live.mjs` 25 pages × cold EN light 1280 / HE dark 800 + a switch the …[full text: IMPROVEMENT_ARCHIVE.md]

- C accessibility (one tool): 2026-12-04 (**S819 — `trope_tutor.html` (S760 → S819) + `classroom_dashboard.html` (S760 → S819)**: `c819/tut.mjs` × EN light 1280 / HE dark 800 / EN dark 390 / HE light 1280 — Learn, Phrases, Drill, Settings and a drill in progress: 0 nameless, 0 low contrast, Tab walks 71 / 42 stops clean, text spacing (WCAG 1.4.12) 0 new clips in 20 views, every kind of control …[full text: IMPROVEMENT_ARCHIVE.md]

- A recurring-pattern sweep: 2026-12-03 (**S806 — 45th A, `b5774d1a..c7680346` (S746 → S805: 94 commits, 52 files, nearly all loop fixes), so the four ACTIVE recipe patterns never swept, suite-wide**: `a806/ax.mjs` the AX census, 25 pages × EN light 1280 / HE dark 800 — `symbol-only accessible name` 0 (the FM's disabled separator option exempt; the static arm's 42 sites named or hidden), …[full text: IMPROVEMENT_ARCHIVE.md]

- G print & export fidelity (one tool): 2026-12-09 (**S821 — `Hebrew_Font_Maker.html` (S761 → S821) + `hebrew_dictionary.html` (S765 → S821)**: the Font Maker CLEAN — TTF, WOFF2, the zip and UFO by real clicks on two starting fonts (411 / 283 glyphs = cmap, 0 without ink, the tables as S761), the project file out and back (0 diffs), the Preview PDF and 10 templates × EN / HE × light / dark (48 / …[full text: IMPROVEMENT_ARCHIVE.md]

- D performance (one tool): 2026-12-10 (**S823 — `hebrew_dictionary.html` + `trope_tutor.html` (S763 → S823)**: `d823/` (S690's harness rebuilt: an in-process server, the worker blocked, esm.sh / jsDelivr / Google Fonts from a curl mirror, a buffered `longtask` observer, CDP throttling). **Dictionary cold** 1× / 4× × EN light 1280, EN dark 800, HE: 0 tasks over 200 ms (worst 0 / 134–182), ready 299–373 / 1,502–1,714, as S690. **Interactions** (41 real-input steps × EN light 1280 / HE dark 800 @4×): the search, sorts, modes, the emoji tree, Shoresh, Load more, dark and the language as S690 (≤ 250 by three runs); **FOUND 2 under a library Transliteration Style, both FIXED** — Select all matching ran the library over the corpus in every copy mode (`374df425`), and the Bulk Copy box kept the old style (`97c0305a`); 1 P3 (the whole-corpus derivation where it is needed, 4–6 s) and 1 P4 (emoji mode ignores the style) queued. **Trope Tutor** clean: cold 0 over 200 (≤ 69 @4×), ready 218–230 / 897–1,016; 57 steps × 3 cells (27 melodies on Phrases, the keys, both prints, a drill) worst 52 @1×, 200–205 @4× on the Conservative Torah's Phrases (S598's awaiting item). Receipts: findings S823. D-next: `flash_cards.html` + `letter_learner.html` (S771).)

- I first-load & empty-state: 2026-12-01 (**S781 — 43rd I, S715 → S780 (97 commits; 9 pages and 9 CSV lines changed, no new storage key)**: `i781/gates.mjs` 29 pages (25 root + `parsha/bereshit`, `parsha/index`, `holidays/chanukah`, `holidays/index`) × EN light 1280 / HE dark 800 / EN dark 390 in a virgin context: 0 page errors, 0 same-origin ≥ 400, 0 SDK or project calls, 0 raw keys, `lang` / …[full text: IMPROVEMENT_ARCHIVE.md]

- B console/error audit: 2026-12-01 (**S784 — 44th B, S718 → S783 (S718's B-next: the controls behind folds and first-run screens)**: `b784/crawl.mjs` the generator with every panel opened and a sheet generated, the dashboard after `frSkip()` with its panels open, the Tefillah Trainer with Ashrei loaded and the settings drawer open × EN light 1280 / HE dark 800: 331 presses by real clicks, 0 page …[full text: IMPROVEMENT_ARCHIVE.md]

- J metrics-informed: never run — SKIP in rotation until the impact-metrics dashboard/Worker is live (not live)

- V offline & service-worker runtime (suite): 2026-12-01 (**S788 — 4th V, S722 → S787**: `v788/off.mjs` one context with a live worker (DNS-dead foreign origins, an in-process server): 52 / 52 CORE_ASSETS precached, the data cache seeded (`hebrew_words.json?v=9`, the catalog), the server stopped: all 22 precached pages open offline with their heading and 0 page errors, the dictionary's 100 cards …[full text: IMPROVEMENT_ARCHIVE.md]

- L SEO & discoverability audit: 2026-12-01 (**S799 — 33rd L, S738 → S798 (85 commits; 9 crawler files: 4 pages' scripts, the 404's tool list, the sitemap's lastmods, 3 CSV lines — no title, description, canonical, JSON-LD or fold-out changed)**: `l799/static.py` over 103 files (102 pages + the generated `splash/apple-startup-links.html` fragment) — 91 indexable = the sitemap's 91, every one …[full text: IMPROVEMENT_ARCHIVE.md]

- H teacher walkthrough / paper-cuts (one tool): 2026-12-04 (**S816 — `torah_trainer.html` (S757 → S816)**: `h816/lesson.mjs` a Chanukah lesson × EN light 1366×768 / HE dark 1024×768 — the Calendar tab's holiday list (17), Chanukah day 1 by a click, the Colors tab, a favorite saved (its name prefilled), the practice link copied (`?holiday=chanukah-1&v=7:1`) and opened in a fresh profile, a reload …[full text: IMPROVEMENT_ARCHIVE.md]

- E freshness/site-health: 2026-11-30 (**S775 — 44th E, `fc7ff2d7..cd1a51d8` (87 commits, 21 files outside the ledger)**: `e775/arms.py` (52 CORE_ASSETS on disk, every indexable root page and its scripts precached, 18 busted corpora agree, 5,327 same-origin refs resolve, CSP first on 102 / 102, 16 account loaders with both origins and no other page with the project origin, 296 external loads …[full text: IMPROVEMENT_ARCHIVE.md]

- F cross-tool consistency: 2026-12-01 (**S783 — 43rd F, share buttons and their links (S717's F-next)**: 6 carriers — the generator `#shareBtn`, the dictionary `#dictShareBtn`, Flash Cards `#copyShareLinkBtn` (+ the results' `#shareDeckBtn`, the same writer), the Torah and Tefillah Trainers' `#ttShareBtn`, `letter_discrimination.html` `#ldLinkBtn`; `f783/share.mjs` by real clicks × clipboard …[full text: IMPROVEMENT_ARCHIVE.md]

_(prior)_ **Next session (S823):** **Branch `claude/funny-allen-0bzgm5` (S820–S822, draft PR #446): open → continue; merged → fresh branch off `origin/main`.** `sw.js` **v1663**, FM **6.1**, corpus ?v=**10**, catalog ?v=**9**. ⚑ drift: main=de9181f sw=v1663 fm=6.1 migration=0014_saves_tool_tefillah_trainer.sql live=yes functions=eb3e7ad sdk=2.116.0 config=58edf33 keepalive=aed4e7b (main = the S808–S819 merge and the extension page, sw v1656 there; the branch adds S820–S822) ⚑ Stalest next (coverage): D dictionary + trope (S763); C fontmaker + chrome (S764); G dashboard (S765); H chrome (S766); N dashboard + name_tags (S767); the oldest suite pass is E (S775). ⚑ `sefaria_enhancement_suite.html` landed outside the loop (S820 printed it: clean): its first N by S833 (it offers no accounts, so no P). ⚑ `detect-new-page-print-block-without-the-ink-remap.mjs` runs at every close-out (about 70 s); its `KNOWN` list is down to the Font Maker and `trope_review.html`. ⚑ `scripts/loop/regress.mjs` (session-start step 4) does not exist yet: skip it. ⚑ Queue: the Font Maker's Help and QA windows on a small phone (S822 P3; the `#adStage` floor is the fix shape), Brill Academic's doubled macron (S821 P4, six carriers of the transliteration loader), the RTL fold-arrow convention (F), the FM Enter flake (S807 P4, re-seen S822), the generator's footer-alone page (S779 P4), the Translit first pass (S570 P3), the FM Width dialog's scan (S688 P3). ⚑ Awaiting: S681, S662, S653, S652.

**Next session (S824):** **Branch `claude/affectionate-ride-8l84cz` (S823, its draft PR): open → continue; merged → fresh branch off `origin/main`.** `sw.js` **v1668**, FM **6.1**, corpus ?v=**10**, catalog ?v=**9**. ⚑ drift: main=6e0e0f8 sw=v1668 fm=6.1 migration=0014_saves_tool_tefillah_trainer.sql live=yes functions=eb3e7ad sdk=2.116.0 config=58edf33 keepalive=aed4e7b (main = the S820–S822 merge and the extension page's Firefox link and sitemap dates, sw v1665 there; the branch adds S823) ⚑ Stalest next (coverage): C fontmaker + chrome (S764); G dashboard (S765); H chrome (S766); N dashboard + name_tags (S767); M dashboard (S769); the oldest suite pass is E (S775). ⚑ `sefaria_enhancement_suite.html` landed outside the loop (S820 printed it: clean; its Firefox link and badge changed on main since): its first N by S833 (it offers no accounts, so no P). ⚑ `detect-new-page-print-block-without-the-ink-remap.mjs` runs at every close-out (about 70 s); its `KNOWN` list is down to the Font Maker and `trope_review.html`. ⚑ `scripts/loop/regress.mjs` (session-start step 4) does not exist yet: skip it. ⚑ A fresh container's clone is shallow: `git fetch --unshallow origin` before any commit-range read or `update-sitemap`. ⚑ Queue: the dictionary's whole-corpus transliteration freeze (S823 P3, chunk it), Brill Academic's doubled macron (S821 P4, six carriers of the transliteration loader), the RTL fold-arrow convention (F), the FM Enter flake (S807 P4), the generator's footer-alone page (S779 P4), the Translit first pass (S570 P3), the FM Width dialog's scan (S688 P3). ⚑ Awaiting: S681, S662, S653, S652.
