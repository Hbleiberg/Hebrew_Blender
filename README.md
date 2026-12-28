# IvritSuite (Hebrew Blender)

A suite of browser-based tools for Hebrew literacy instruction — no installation, no build step, no server required (accounts are optional; signed in, the account is where saves live). Open any HTML file directly in a browser or serve the folder statically.

**IvritSuite** is the brand the live site carries (every page's `<title>`); **Hebrew Blender** is the repository/project name and the name in the license credit. They refer to the same thing.

**Live site:** [ivritsuite.com](https://ivritsuite.com)

---

## Tools

### Worksheet Generator (`hebrew_blend_generator.html`)
Creates printable Hebrew decoding worksheets, bingo cards, and vocabulary drills. 

- **Blend mode** — generate 1-, 2-, or **3-letter** (Beta) syllable grids from a custom letter + vowel selection, plus a **Vowels Only** mode, with a live "X possible combinations" counter and a pool-size readout
- **Worksheet types** — Reading, Inverse, Fill Vowels, **Bingo**, **Gematria**, **Name the Letter**, and **Tracing** layouts
- **Real Words drills** — draw from the full word list to build **Word Search**, **Crossword** (with word bank + answer key), and **Number Practice** (0–9999) worksheets
- **Class Sets** — generate multiple unique versions (Version A / B / …) of one worksheet in a single pass
- Phonotactically valid output only — illegal sofit placements, mater lectionis conflicts, and shva-nucleus sequences are filtered out automatically (see `docs/phonotactic_blending_filter_spec.md`)
- **Nikkud color-coding** with **Default and TaL AM** vowel-color schemes; three styles (color / highlight / underline)
- **Share links** — copy a shareable `?s=` URL that reconstructs the current setup on the recipient's screen
- Save/load presets in nested folders, live preview, guided tour, dark mode, print stylesheet, mobile-collapsing sidebar

### Word Lookup / Dictionary (`hebrew_dictionary.html`)
Browse, filter, and export from the full Hebrew word list.

- Full-text search across Hebrew, transliteration, and English translation, with filters for word length, part of speech, era, and a **position-based letter filter**
- **Vowel filters** — grouped vowel-chip filter grid to narrow results by vowel
- **Shoresh (root) Explorer** — look up a three-letter root and see related words and patterns
- **Emoji vocabulary mode** — browse a categorized emoji↔word tree with a masculine / feminine / both gender toggle
- **Gematria** — show each word's gematria value, filter by a gematria range, and sort ascending/descending
- **Bulk copy + export** — multi-select words and export decks formatted for **Anki** or **Quizlet**
- **Text-to-speech** — per-word `he-IL` speech with an audio-enabled toggle and adjustable rate
- Shareable `?s=` filtered-view links that restore the last filters, Hebrew font/size picker, transliteration-style setting, guided tour, dark mode

### Flash Cards (`flash_cards.html`) — Beta
Interactive, mobile-first flash cards for practicing Hebrew reading.

- **Syllable modes** — drill 1-, 2-, or 3-letter syllables generated from the same letter + vowel pools as the generator, with configurable vowel position and letter/vowel locking
- **Other modes** — Numbers, Colors, and an **Emoji** mode with its own category tree and gender toggle
- **Profiles + weakness tracking** — save named student profiles, keep a results history, and use **Practice My Weaknesses** / **View Weaknesses** to re-drill the cards a student misses most
- **Streaks + personal best** — running streak counter with a persisted personal-best
- **Teacher share codes** — generate a code a teacher can hand out, and paste a code from your teacher to load their deck
- **Skip / re-queue** — skipped cards come back once so the whole set is seen; re-queued slots are excluded from scoring
- Inverse mode, **custom card count**, scoring + results review, presets in nested folders, **Hebrew and English/Latin font pickers**, nikkud color-coding, TTS, dark mode, and a **Present/fullscreen mode** for projectors

### Classroom Dashboard (`classroom_dashboard.html`)
A live display board designed for classroom projectors and SmartBoards.

- **Live Hebrew date + clock** (Reingold-Dershowitz calendar, 12/24-hr, Hebrew/English formats) and **Hebrew days of the week** with today / yesterday / tomorrow markers
- **Live weather** — Open-Meteo geocoded weather (no API key), 30-minute refresh, °F/°C, Hebrew or English labels
- **Jewish-calendar widgets** — Shabbat candle-lighting times, an **Omer counter** (Hebrew/English + progress bar), a holiday countdown line, and **this week's parsha** under the Hebrew date (Diaspora or Israel; a click opens the week's parsha emojis with their summaries, linking on to the Torah Trainer and the Parsha Emojis page — on a festival week, or with the emojis off, it opens the Torah Trainer directly)
- **Schedule Sync** — assign a preset + end time per period; the board auto-switches configurations with a live Now/Next display and countdown
- **Classroom timer** with warn / urgent / done states, and a **video embed** sidebar card
- **Rich-text board message** — bold, italic, RTL/LTR, color, size — edited in place
- **Keep-screen-awake** wake lock, fullscreen mode, projector zoom, first-run setup card with starter layouts
- Full 13-font Hebrew picker (Block + Cursive), nikkud color-coding (Default/TaL AM), presets in nested folders, guided tour, no-flash dark mode

### Torah Trainer (`torah_trainer.html`)
A reader for the weekly Torah portion (parsha) with toggleable translit, translation, vowel coloring, cantillation, TTS, and chanted-audio karaoke.

- **All 54 parshiyot** + Haftarot, with this week's parasha and special Shabbat worked out from the Hebrew calendar on the page (Diaspora or Israel schedule; Sefaria's calendar only for a few festival weeks) and a custom chapter/verse range picker
- **Holiday readings** — the festival Torah readings with their haftarot, and the **special Shabbatot** (Shekalim, Zachor, Parah, HaChodesh, HaGadol, Shuva, Chanukah, Rosh Chodesh, Machar Chodesh and the rest: maftir and haftarah, named in the reading header on their week and in the date lookup); the Rosh Hashanah and Yom Kippur readings link to the Trope Tutor on its High Holiday melody, every haftarah to its Haftarah melody, and the Tisha B'Av haftarah is drawn in the Eicha melody unless you choose the Haftarah one
- **The five Megillot** — Esther, Shir HaShirim, Ruth, Eicha and Kohelet, whole or a chapter at a time, each drawn on the Trope staff in its own melody (the chart's closing at every chapter's end)
- **A Melody dropdown in the Trope staff panel** — draws any of the six printed charts on any text (*Follow the reading* is the default), so a class can practise the Esther or Haftarah melody on this week's parasha; a **Tradition** dropdown beside it offers another tradition's chart for the reading (the Common melody, Spiro's High Holy Day chart, the Jewish Encyclopedia's Sephardi, Mizrahi and Western Ashkenazi tables) once each has been checked against its source
- **Aliyah navigation** — aliyah picker, sticky jump-chip nav, "you are here" readout, and inline aliyah dividers
- **Layouts** — interlinear (Hebrew / translit / translation stacked) or side-by-side columns; mobile collapses to one column
- **Translations** — version dropdown from Sefaria, filtered to openly-licensed editions (defaults to JPS 1917 Public Domain)
- **Cantillation + nikkud toggles** — strip te'amim (U+0591–U+05AF) independently of vowel points
- **Vowel color coding** with per-vowel pickers, three modes, and Default/TaL AM schemes
- **Chanted-audio karaoke** — streams [PocketTorah](https://pockettorah.com) audio on demand with word-level highlighting synced to playback, a speed slider and a pitch slider (transpose the chant into your own voice, tempo unchanged)
- **Verse looping** — loop a single verse for practice (with configurable silence between repeats) plus an audio-bar loop-stop control
- Hebrew TTS (per-verse + read-all), transliteration styles (on their own line or under each word), Hebrew font picker, fullscreen for projection

### Tefillah Trainer (`tefillah_trainer.html`)
Practice reading the siddur: pick a prayer and a nusach, then read it with toggleable transliteration, translation and vowel coloring. No audio yet.

- **A curated list of prayers**, from the morning blessings to the bedtime Shema, each in the nusachim whose text Sefaria holds under an open license — Ashkenaz, Sefard and Edot HaMizrach — with a search box and Service and Day filters. A nusach that lacks a prayer is simply not offered for it.
- **Every word is its source's own** — texts and translations come verbatim from Sefaria, and each is shown under the prayer with its edition and its license. Only openly licensed editions are offered (Public Domain, CC0, CC BY, CC BY-SA, CC BY-NC, CC BY-NC-SA).
- **The Shema from the Torah text** — with te'amim and trope color coding, the siddur's added lines marked, and links that open each passage in the Torah Trainer.
- **Side by side, interlinear or page view**, line numbers, the siddur's instructions as small print (or hidden), per-vowel color coding (Default / TaL AM), every transliteration scheme, and the Hebrew font picker with My Fonts.
- **Favorites with folders, print, a student handout, a practice link and rich-text copy** — a copied passage carries its source and license.
- **Open Siddur texts**, with masculine / feminine / both forms where a text gives them, are read from snapshot files; none ship yet (`data/tefillah/opensiddur/README.md`).

### Trope Tutor (`trope_tutor.html`)
An interactive tutor for the Torah cantillation marks (trope / te'amim) — the companion to the Torah Trainer's trope color coding.

- **Learn mode** — the marks taught one clause family at a time: symbol, **Ashkenazi and Sephardi names** (switchable primary tradition), a teaching note, a **play-the-tune button** that sounds the mark's melody as tones while each note on its staff lights up (the year-round melody, or the **High Holiday**, **Haftarah**, **Esther**, **Shir HaShirim / Ruth / Kohelet** or **Eicha** melody chosen in the Key bar's Melody dropdown — six printed charts — or **Year Round [Conservative]**, Cantor Arianne Brown's melody heard in her Total Torah recordings, whose cards and drill play those recordings while its staffs wait to be transcribed), a **key control** that redraws every staff and its tune a half step at a time so it sits in your voice (plus a **Low voices** choice an octave down), **note names** under every note that light up as the tune plays (letters, or do re mi counted from the key's home note), **tune practice** (the tunes' own speed with a *Slow for learning* switch, each tune played up to three times, and a **sing-back pause** whose notes light up again in time for the class to answer), and 3–4 **real chanted examples** per mark with one-tap playback
- **Phrases** — every line of the printed cantillation chart, grouped by clause: the Hebrew, a chip per mark (it opens that mark's card), the whole melody on a **full music staff** (every value, beam, slur, triplet and grace note, in the key the key bar sets) with a play-the-tune button, and up to four **real Torah verses** that sing the phrase, playable from PocketTorah (words only for the High Holiday melody, which has no recordings; none yet for the four Portnoy and Wolff charts); the whole chart prints on paper
- **Drill mode** — 5-, 10- or 20-question sessions in the **melody you choose** on its start screen (the two year-round melodies play real recordings; the High Holiday, Haftarah, Esther, Shir HaShirim / Ruth / Kohelet and Eicha melodies play each mark's tune from its printed chart, and leave out the marks it does not print), in three directions: see a marked word → name the trope; hear a melody → pick the symbol; see a symbol → pick the matching melody
- **Other traditions** — beside the Binder–Avery and Portnoy & Wolff charts, the Melody dropdown groups by reading the traditions of `docs/trope-traditions.md` that the maintainer has approved (each checked against its source on the unlisted `trope_review.html`; `?preview=traditions` shows the rest, marked unverified); a mark a tradition does not print says so and offers the default chart's figure
- **Per-trope mastery + personal-best streak** — misses resurface more often, and distractors lean into same-shape confusables (pashta vs. kadma) as you improve
- **Real audio, zero live dependencies** — every example is clipped from [PocketTorah](https://pockettorah.com)'s recordings using their word-level timings, via a pre-built static index (`data/trope/trope_index.json`, generated offline by `scripts/build-trope-index.mjs` from Sefaria's Hebrew text) — or, under the Conservative melody, from Cantor Arianne Brown's Total Torah verse recordings (Adas Israel Congregation, used by permission) through `data/trope/trope_index_totaltorah.json`, built by `scripts/build-trope-totaltorah-index.mjs` from the Total Torah timings, each clip linked to its complete video
- Hebrew font picker (incl. My Fonts), dark mode, guided tour, playback-speed control

### Trope Atlas (`trope_atlas.html`)
A side-by-side reference to the cantillation signs (ta'amei hamikra) and the melodies they carry — the Trope Tutor's companion chart.

- **Every sign on one page** — its names, rank (emperor, king, duke, connector) and role, with the poetic signs (טעמי אמ״ת) in a section of their own and a Contents list (a drawer on narrow screens)
- **A melody table** — each sign written out on a staff in every reading tradition on the page (the Torah, Haftarah, High Holy Day and megillot melodies most American Reform and Conservative congregations use), as a grid or stacked per sign; every staff plays aloud, and a Key select moves them all into a common key for comparison
- **Phrases** — the printed charts' phrases by melody and clause group: the sign names above the staff and the names sung syllable by syllable beneath it
- Keyboard-first table (one Tab stop per sign, arrow keys between the figures); dark mode

### Letter Learner (`letter_learner.html`)
An alef-bet learner for kindergarten and Mechina: every letter as a card to open, hear and print.

- **Three ways in** — Letters (Block), Letters (Cursive) in Israeli handwriting, and Vowels, switched by the buttons under the header
- **Letter cards** — a picture hint drawn on the letter's own shape, four illustrated words, the letter with every vowel read aloud, its special forms and five fonts; a cursive card adds the printed and handwritten forms, the trick for remembering it and its look-alikes; ←/→ step through the cards
- **Vowel cards** — every vowel sign with its sound family's shape, gesture, colour and story
- **Coloring sheets** — print a letter's picture or the letter itself to colour in (Letter or A4, portrait or landscape, 1, 2 or 4 pages per sheet, with the name line, words and translation you choose); **Print several letters…** prints a whole set at once, with copies grouped or collated
- Options sync to your account when signed in; guided tour, dark mode

### Parsha Emojis (`parsha_emojis.html`)
A picture for every weekly Torah portion.

- **All 54 parshiyot** — each card has its emoji drawing, English and Hebrew names, the verses, a one-sentence summary and why that emoji was chosen, with a link to the parasha in the Torah Trainer
- **This week, one book or all five** — the page opens on this week's parasha (both halves of a doubled week; the Torah Trainer's Diaspora or Israel choice)
- **Print coloring sheets** — choose parshiyot and print their drawings to colour in, with the same paper, page and copies choices as the Letter Learner; the options sync to your account when signed in
- Prints the cards on screen as well; dark mode. The old address `emoji_torah.html` forwards here

### Holiday Guide (`holiday_guide.html`)
Jewish holiday coloring pages and a picture guide to the holidays, a tile in the home page's *Explore* group.

- **The next holiday first** — the page opens on the next holiday on the calendar with the days left until the evening it begins ("Chanukah is in 17 days — it begins at sundown on Friday, December 4"), computed on the device with no network; Shabbat and Havdalah come every week and are never counted down to
- **Seventeen entries** — Shabbat, Havdalah and the fifteen holidays of the year from Rosh Hashanah to Tisha B'Av, each with its own symbol, when it falls and a short description in English and Hebrew
- **Six symbols a holiday** — 102 drawings in the parsha emojis' style, named in Hebrew (with nikkud) and English, each with a sentence about what it means; a holiday's own symbol can be added as a seventh picture or printed alone as one big one
- **Make a coloring sheet** — *Make its coloring sheet* on the next holiday's box or on any holiday's card opens the sheet maker in a popup: choose the holiday and its symbols, one, two, four or six to a page, a line each for the Hebrew name, its transliteration and the English name, size sliders for the pictures and each line, a short row centred, nikkud on or off, the holiday's name in hollow letters to color, a dashed dividing line, a name line, what each symbol stands for (Sukkot's four species), to color or colored in, Letter or A4
- **A page per holiday** — `holidays/<slug>.html` for each of the seventeen, generated from `HolidayGuide.md`, with its coloring sheet as a picture and its symbols as vocabulary

### Name Tags (`name_tags.html`)
Printable name tags for a class, a tile in the home page's *Teach & print* group, beside the Classroom Dashboard (the two copy class lists to each other).

- **Class lists** — one list per class (new, rename, duplicate, delete): each student's Hebrew name (with the on-screen keyboard and its nikkud), English name, an optional transliteration and an optional extra line (class, grade or school, for the whole list or one student)
- **Transliteration** — automatic from the Hebrew's nikkud (the dictionary's `hebrew-transliteration` loader with two name-tuned schemes, Modern or Ashkenazi), typed by hand, or off; a typed one always wins
- **From the Classroom Dashboard** — bring in one of the dashboard's class lists (a line's Hebrew words become the Hebrew name, the rest the English name); the dashboard can likewise make a class from a Name Tags list (English, Hebrew or both). One-time copies; bringing a class into a list that already has it adds only the students not yet on it and fills in a missing name for the rest
- **CSV import and export** — a file or rows pasted from a spreadsheet, columns found by their English or Hebrew header (or by content), UTF-8 or the Windows Hebrew code page; added to the open list (students already on it, matched by name, only get their blanks filled in), made into a new list, or replacing it; a downloadable template
- **The look** — the Hebrew font picker (with My Fonts), bubble letters (two outlined layers of the same text, white to colour in or a colour), a size and colour per line, a border, and a plain, tinted or rainbow background
- **Printing** — 1, 2, 4, 6, 8, 10 or 30 tags per page on plain Letter or A4 paper with cut lines, on the matching Avery label sheet (5165, 5126, 5168, 5164, 5395, 5163, 5160 — Letter, placed from the paper's edge, with an outlines-only test page), or as desk tent cards folded in half (1 or 2 to a page); a long name shrinks to its own tag, and a tag missing a line the others have (a student with only one name) lets its other lines grow into the space
- Class lists and the design sync to your account when signed in, and travel in `.ivrit` files; guided tour, dark mode

### Hebrew Font Maker (`Hebrew_Font_Maker.html`) — Beta
Turn your own handwritten Hebrew letters into a real, installable font — entirely in the browser. (The current version is shown in the tool's About tab.)

- **Trace from images** — upload one letter per image, one sheet of all letters (marquee-crop each), or import an existing TTF/OTF; sub-pixel marching-squares tracing with cubic-Bézier fitting and a point editor
- **Nikkud & trop anchors** — place vowel and cantillation marks per letter; exports real GPOS mark-to-base (nikkud) and mark-to-mark (trop) positioning, plus pair kerning
- **Printable handwriting templates** — letters, vowels, trop, and punctuation/digit worksheets to fill in and scan back
- **QA Check** — a collision grid flags any letter × mark overlaps before you export
- **Export** — TrueType (TTF), WOFF2, or editable UFO source, each with a license of your choice (CC0 / OFL / MIT / CC-BY / All Rights Reserved)
- **Use in IvritSuite** — save a finished font in the browser and pick it from any other tool's font picker
- **Save to your account** — with a free account, keep whole projects (photos included) in the cloud and open them on any device; see *Accounts* below
- Recent-projects list + autosave, guided tour, changelog in the About tab; built client-side with Pyodide + fontTools (loaded on first export)

### Teaching Resources (`resources.html`)
A curated, filterable directory of external Hebrew and Jewish-education resources.

- **Category filter** — Lesson Planning, Printables, Tanakh, Hebrew, Culture, Miscellaneous
- **Age-group filter** — Early Learners (K–2), Elementary (3–5), Middle/High (6–12), Adult/Teacher
- Each resource has a title, short description, age-range label, and outbound link
- All entries live in a single `RESOURCES` array inside the file — easy to add to or curate

### Contact (`contact.html`)
A contact form (web3forms + hCaptcha) for feedback and support, plus a support/donation link.

### Landing Page (`index.html`)
Home page with every tool on one screen: sixteen tiles (an icon, a name, one sentence) in five groups named for who each serves — teachers, students and families, b'nai mitzvah and Torah readers, creators, everyone. Its navy footer holds the settings links (your account, My Fonts, Import / Export, Bookmark), the About links and the social accounts, and thin gold "kintsugi" cracks run through the navy header and footer. Every other page ends in the same navy footer, with its own Related Hebrew Tools list and source credits, and shows the cracks in its header too. Also hosts the global **Import / Export / Erase All Settings** modal (the footer's *Import / Export All Settings* link) that round-trips every tool's `localStorage` data — either as a single **`.ivrit` save file** or as a copy-and-paste JSON blob — and a **My Fonts** manager for fonts built in the Font Maker (the *My Fonts* tile). How it is built: `docs/reference/home.md`.

---

## Suite-wide features

These work the same across the tools (all pages are served from one origin, so shared browser storage is visible everywhere):

- **Dark mode** — a no-flash dark theme remembered site-wide (`localStorage`), toggled from any page.
- **Hebrew interface** — every page has an EN / עברית switcher (`js/i18n.js` + `locales/`); in Hebrew the UI mirrors to right-to-left, while worksheets, cards and projected content keep their own language settings.
- **`.ivrit` save files** — portable backups (see the next section).
- **AllTools backup** — the *Import / Export All Settings* modal on the landing page (its footer link) bundles every tool's settings into one export/import/erase, either as an `.ivrit` file or a JSON blob.
- **My Fonts** — custom fonts made (or uploaded) in the Hebrew Font Maker are stored in the browser and appear in **every** tool's font picker automatically; you can upload your own `.ttf`/`.otf`/`.woff`/`.woff2` from any picker.
- **Nikkud color-coding** — vowel-by-color rendering with two selectable schemes, **Default** and **TaL AM** (matching the TaL AM curriculum poster), in three styles (color / highlight / underline).
- **Guided tours** — ten tools (Generator, Dictionary, Dashboard, Flash Cards, Torah Trainer, Tefillah Trainer, Trope Tutor, Letter Learner, Name Tags, Font Maker) have a **Tour** button (it pulses once on a first visit; a tour never starts by itself) whose walk-through never changes your data.
- **Share links** — the Generator and Dictionary produce shareable `?s=` URLs; Flash Cards uses a paste-in teacher share code.
- **Installable PWA + offline shell** — `manifest.webmanifest` + `sw.js` let the suite install to a home screen and run its app shell offline; iOS launch/splash screens live in `splash/`. (Remote resources — Google Fonts, Sefaria, PocketTorah audio — are not available offline.)

---

## Backups & Save Files (`.ivrit`)

Every tool that stores presets — the **Worksheet Generator**, **Classroom Dashboard**, and **Flash Cards** — plus the global modal on the **landing page**, lets you back up and restore your work as a portable **save file** with an `.ivrit` extension. (It's plain JSON text under the hood, so it's universally readable and safe to email or store anywhere.)

In each tool's **Backup** area there's an **Automatic Input / Manual Input** toggle:

- **Automatic Input** (the default) — click **Save to .ivrit file** to download a save file, or **drag-and-drop** (or browse for) an `.ivrit` file to restore. The download is named for today's date and the tool, e.g. `May_30_2026_Worksheet.ivrit`, `August_15_1994_Dashboard.ivrit`, or `April_27_2008_AllTools.ivrit`.
- **Manual Input** — the classic copy-and-paste text box, for anyone who already keeps text backups.

How it works:

- A save file stores **both** your full collection of named presets **and** your current on-screen settings, so restoring brings everything back.
- The landing-page **AllTools** save file bundles *every* tool at once (Generator, Dashboard, Flash Cards, Dictionary, Torah Trainer, Tefillah Trainer, and Trope Tutor settings/progress — plus any fonts you built in the Hebrew Font Maker).
- Each file knows which tool it came from (recorded inside the file, so it still works even if you rename it). Dropping the wrong kind of file onto a tool warns you first.
- On restore you choose **Merge** (add to what you have) or **Replace** (start fresh from the file).

---

## Accounts (optional, Supabase)

Accounts are optional: signed out, everything works anonymously exactly as before and the device is its own;
signed in, the account is where saves live — every tool's presets, decks, settings, lists, profiles and class
lists follow you to any device, with the browser's own storage as that device's copy and `.ivrit` files as
your own backups. The whole account layer is four shared files — `js/supabase-config.js` (public project
settings), `js/ivrit-account.js` (sign-in, sign-out, the header chip, the required-name step),
`js/ivrit-saves.js` (bringing the account onto a device at load, writing changes through, the status line) and
`js/ivrit-projects.js` (Font Maker projects) — plus two throwaway pages for trying it out,
`account-test.html` and `saves-test.html`. The chip and the status line are on the home page, the Worksheet
Generator, Flash Cards, the Dictionary, the Torah Trainer, the Tefillah Trainer, the Trope Tutor and the Classroom Dashboard;
the Font Maker keeps whole projects instead (next paragraph) and, like the account page, takes the
suite-wide preferences and My Fonts from the account.
How it works inside: `docs/reference/accounts-and-cloud.md`.

**Where the config values come from** (Supabase dashboard → project *IvritSuite*):
- `url` — Project Settings → API → Project URL.
- `anonKey` — Project Settings → API Keys → the *publishable* key (`sb_publishable_…`). It is safe to
  commit: it only names the project, and Row Level Security keeps every user's rows private. To
  rotate it: create a new publishable key in the dashboard, paste it into `js/supabase-config.js`, bump
  `VERSION` in `sw.js`, deploy, then disable the old key. **Keep `url:` and `anonKey:` at the start of their
  lines, in single quotes** — the keep-alive workflow reads them out of the file with a plain text search, so
  double quotes, a template literal or a one-line object break it with "Could not read url / anonKey".
- `sdk` / `sdkIntegrity` — the pinned `@supabase/supabase-js` build on jsDelivr and its integrity hash
  (the file header explains how to recompute it when upgrading).
- `enabled: false` switches accounts off site-wide (no chip, no downloads, no network calls).

**One-time dashboard setup** (Authentication section unless noted):
1. *URL Configuration* — Site URL `https://ivritsuite.com`; Redirect URLs `https://ivritsuite.com/**`,
   `http://localhost:8080/**`, `http://127.0.0.1:8080/**` (the last two are for local testing). The
   delete-account and manage-students Edge Functions keep their own hardcoded copy of the two production
   origins — changing one means changing all three; they answer no localhost origin, so a local server can
   neither delete an account nor manage student logins.
2. *Sign In / Providers → Email* — enabled, sign-ups allowed, Email OTP length 6. Passwords are never
   used; people get an email with a sign-in code (6 digits by default; *Email OTP Length* in the dashboard sets 6–10), and a link that opens the site with the code filled in.
3. *Emails → Templates* — for **both** *Confirm signup* (a person's first email) and *Magic Link*
   (every later one): open it, set the subject to **Your IvritSuite sign-in code**, replace the whole
   body with the whole of `db/email-templates/sign-in-code.html` (the same text in both), and save. The
   body shows the code (`{{ .Token }}`) and one link back to the page it was asked from,
   `{{ .RedirectTo }}#ivsignin={{ .Token }}`, which only fills the code in; it has **no**
   `{{ .ConfirmationURL }}`. Supabase's own defaults hold only that link, so until this step is done every
   sign-in email is a link with no code. School mail filters open every link in an incoming email to scan
   it, which spends Supabase's one-time link seconds after it is sent (seen in the auth logs: two scanners
   hit the link before the teacher could); the site's link and the code cannot be spent that way. A push
   never changes these templates — only pasting does (`db/README.md` → *The sign-in email*).
4. *Emails → SMTP Settings* — **required before anyone but the project's team members can sign in**:
   Supabase's built-in sender refuses other addresses ("Email address not authorized") and allows only a
   few messages per hour. The project sends through **Resend**:
   - *Enable custom SMTP* on; sender email **`no-reply@ivritsuite.com`**, sender name **IvritSuite**;
     host **`smtp.resend.com`**, port **`465`** (implicit TLS), username **`resend`**, password = a Resend
     API key with sending access only. The key lives in this dashboard field and nowhere else — never in
     the repository, a page or a chat.
   - In Resend, add the domain `ivritsuite.com` and copy its records into Cloudflare DNS (every one
     *DNS only*, never proxied; names without the domain, as Cloudflare adds it):
     `TXT resend._domainkey` = the `p=…` key Resend shows (DKIM); `MX send` = the
     feedback host Resend shows, priority 10; `TXT send` = the return path's SPF Resend shows. Copy
     Resend's values, not the docs' examples: `ivritsuite.com` was given Resend's own servers
     (`feedback.forge.rmta.net`, `v=spf1 include:_spf.forge.rmta.net ~all`), where the docs print Amazon
     SES ones (`feedback-smtp.<region>.amazonses.com`, `include:amazonses.com`); the check accepts both. Add `TXT _dmarc` =
     `v=DMARC1; p=none;`. **Leave the root SPF (`v=spf1 include:_spf.mx.cloudflare.net ~all`, Cloudflare
     Email Routing's, for incoming mail) alone** — the return path has its own, and a second root SPF
     record breaks both.
   - Wait for Resend to mark the domain *Verified*, then run `node scripts/check-email-dns.mjs` (exit 0 = all
     five records present; exit 2 means that machine's resolver could not answer, so try another network or
     `--server 1.1.1.1`). Send yourself a code at a Yahoo or AOL address: Yahoo, AOL and Verizon refuse mail
     without a DKIM signature (`550 5.7.9 … requires this sender to authenticate with DKIM`).
   - **Revoke the Gmail app password** the old SMTP setting used (Google Account → *Security* → *App
     passwords*): sending from a personal Gmail as `@ivritsuite.com` is what failed DKIM.
   - Then raise *Rate Limits → emails per hour* above the default 30.
5. *Sign In / Providers → Google* — in Google Cloud Console (Google Auth Platform) create the consent
   screen (External, app name IvritSuite, authorized domains `ivritsuite.com` and
   `hhkmqwpjsyxdeuhvcyis.supabase.co`, basic scopes only, then **Publish**; with no logo and only basic
   scopes Google needs no verification review) and a *Web application* OAuth client with redirect URI
   `https://hhkmqwpjsyxdeuhvcyis.supabase.co/auth/v1/callback`; paste the client id + secret into
   Supabase and enable the provider.

**Trying it:** `python3 -m http.server 8080` from the repo root and open
`http://localhost:8080/account-test.html` — or, without a local server, merge and open
`https://ivritsuite.com/account-test.html` (the page is `noindex` and loads nothing on any tool page).
Use the chip (or the buttons) to sign in with your email or Google, watch the state box and the
console, sign out. `node scripts/smoke-account.mjs` runs the
headless checks (with `--sdk <path to dist/umd/supabase.js>` it also exercises the loaded SDK).

**Privacy, in one paragraph:** unless you sign in, nothing is stored on a server. An account holds the email
address (and a Google name when Google is used), a display name you give when you first sign in, and — while
you are signed in — the items the tools save, automatically: presets, decks, settings, word lists, practice
progress and fonts, which can include student names and practice results from Flash Cards and class lists
from the Classroom Dashboard; using the tools signed out keeps everything on the device. Accounts are for
teachers and other adults; students never need one. The first time you sign in on a device that already holds
saved items you choose whether to add them to the account or remove them from the device; signing out with the
account button removes the account's items from that device (they stay in the account), and a session that
ends by itself removes nothing. Everything in the account can be downloaded as one zip or deleted from the
account page. The full wording lives in `privacy.html` and `terms.html` (the
`privacy.legal.*` / `terms.legal.*` rows of `locales/ui-strings.csv`, English and Hebrew); a change to
what an account can store updates that text in the same commit.

**Database:** the tables, buckets and Row Level Security policies are plain SQL files under
`db/migrations/`, applied once per file; `db/README.md` explains how to apply one and how to check the
live project. The one server-side function (delete my account) lives under `db/functions/`, in the same README.

**Signed in:** the account is where every tool's saved items live. Opening a tool while signed in brings the
account's copies to that device (one listing, then only what differs), and every save, rename, delete or reset
reaches the account two seconds after your last change and every other signed-in device at its next load — no
Sync, Upload or Download buttons anywhere. Where the old panels sat, one status line says *Saved in your
account · just now*, *Saving…*, *Couldn't save — will retry* (with Retry) or *Offline — your changes are saved to your
account when you are back online*: the Generator and Flash Cards under *Advanced* next to the `.ivrit` backup, the
Dictionary inside the Word Lists manager, the Torah Trainer, Tefillah Trainer, Trope Tutor and Classroom Dashboard in their
settings drawer, and the home page's *Import / Export All Settings* modal under *Your account*. Nothing asks you
to choose between two versions: an item changed in two places is kept twice (the other copy named "… (from
another device)"), a tool's settings take the account's copy the first time a device syncs them (the device's
earlier settings stay downloadable from the status line until you dismiss the note) and merge setting by setting
afterwards — a setting changed on one device keeps that change; one changed on both keeps the account's value, and this
device's version stays downloadable from the status line — and
practice progress, class lists, word lists and folder layouts merge without losing anything. The first time you sign in on a device that already holds saved items, one card asks what to do with
them — **Add to my account**, **Download a backup (.ivrit)** or **Remove from this device** — and a sign-in
without a name (an emailed code) asks for one first. The chip's menu has **Account…** (the account page) and
**Sign out**, which sends the last edits, removes the account's items from that device and keeps your
suite-wide preferences and My Fonts. The site-wide preferences — language, theme, keyboard layout, the Hebrew
font and size, the Font Maker author name, the Dictionary's romanization, speech rate, emoji choices and nikkud
colours — travel as one row, and the language and theme switch live when they land. Fonts you made or uploaded
travel too, one row each, so a font chosen on the laptop actually renders on the phone; a device already holding
the ten My Fonts allows skips the eleventh quietly and the account keeps it. `.ivrit` files and the AllTools
export work as before (a backup is still yours to keep); while signed in, a restore offers *Merge* only, since a
Replace would delete account items on every device. `saves-test.html` exercises the module on a set of
throwaway test items; `node scripts/smoke-saves.mjs` and `node scripts/smoke-tools.mjs` run the headless checks,
and `node scripts/smoke-sync.mjs --sdk <supabase.js>` replays the signed-in model — hydration, write-through,
deletions, fonts, the card, the sign-out cases — against a fake cloud.

**Font Maker projects:** *Save Project ▾ → Save to my account* keeps a whole project — the outlines, the
settings, and the photos you traced from, at full size — in your account, and *Load Project ▾ → In your
account* opens it on any device. From then on changes keep saving by themselves (a ☁ badge next to Save
shows Saved, Saving or Unsaved); a change made on another device is never overwritten without asking
(Overwrite / Keep both / Not now); an exported font can be kept with the project. Your `.hebrewfont` files
and the browser's Recent copies are untouched. Photo projects are large (often 20–40 MB), so the Load menu
and the account page show each project's size; an account holds up to 25 projects.
`node scripts/smoke-fontmaker.mjs --sdk <supabase.js>` replays the whole flow against a fake cloud.
**Your account page** (`account.html`, the chip's **Account…** item; also linked from the home page's account
block and the privacy policy): who the
account is and its display name; everything it holds tool by tool (counts, sizes, the names of presets and
student profiles); **Download everything** — one zip with an `.ivrit` of every saved item plus each Font
Maker project as a `.hebrewfont` with its photos and its exported font; and **Delete my account**, which
first offers the *Download everything* zip (the only copy once the account is gone), then asks for a checkbox
and the account's email address, then removes the account with everything in it through
the one piece of code that runs outside the browser (`db/functions/delete-account/`, a Supabase Edge
Function — it needs the project's secret key, which never ships in a page). A deletion touches nothing on any
device: this one keeps its copies as its own data. `node scripts/smoke-account-page.mjs --sdk <supabase.js>` replays the page against a fake cloud.

`node scripts/smoke-migration.mjs --sdk <supabase.js>` is the golden migration replay: a device A built from the
tools' real defaults (every setting changed, folders, students, word lists, classes, a weekly grid, the suite-wide
preferences) signs in and adds its items to the account from the first-sign-in card, a fresh device B brings it
all down, and every difference left between the two is classified — anything unexplained fails the run. It also
replays deletions made on B reaching A, a second device that opened every tool before signing in, and the
upgrade of an older device's sync memory (nothing deleted, nothing removed from it).

**Keeping it running (operations):**
- **The free project must stay awake.** Supabase pauses a Free-plan project after about a week with too little
  *database* activity, and a paused project refuses every sign-in until someone presses *Restore* in the Supabase
  dashboard (local saves, `.ivrit` files and everything anonymous keep working; the chip looks normal, but every
  sign-in and sync fails with one error line). `.github/workflows/supabase-keepalive.yml` makes one tiny database
  request a day with the publishable key (`rpc/keepalive`, the function from `db/migrations/0003_keepalive.sql`)
  and, with the same key, checks that the three account tables still refuse an anonymous read. A failed run opens
  one tracking issue (the next green run closes it), and a new issue notifies you like any other; GitHub's own
  e-mail for a failed scheduled run goes only to whoever last edited the schedule line of the workflow, so edit
  that line once from your own GitHub account after merging (any change to the minute will do — the commits so
  far carry no GitHub identity). The schedule runs only from `main`; a push that touches the workflow or
  `js/supabase-config.js` runs it once on any branch. GitHub switches a scheduled workflow off after 60 days
  without commits — the Actions tab then shows *Enable workflow*. If the project was paused anyway: Supabase
  dashboard → the project → *Restore* (possible within Supabase's restore window — 90 days at the time of writing;
  check the current policy); nothing in the repository changes.
- **Before other people sign in** (once): custom SMTP configured and proven with a sign-in from an address that is
  not on the project's team (dashboard step 4 above — the built-in sender refuses other addresses); both email
  templates pasted (step 3), proven by a sign-in email that shows a code and a *Sign in to IvritSuite*
  button that opens the page with the code filled in; *Rate Limits →
  emails per hour* raised; the Google consent screen published (step 5); the redirect URLs (step 1); a
  scheduled run of the keep-alive on `main` green (Actions → *Supabase keep-alive*).
- **Rotating the publishable key:** create the new key in the dashboard (*Project Settings → API Keys*), paste it
  into `js/supabase-config.js`, bump `VERSION` in `sw.js`, deploy, confirm a sign-in, then disable the old key. The
  workflow reads the key from that file and runs once on that push, so the new key is proven at once. The key is public by design; rotating it is
  housekeeping, not an emergency.
- **Upgrading the pinned SDK:** change the version in the `sdk` URL and recompute `sdkIntegrity` as the file's
  header shows, bump `VERSION` in `sw.js`, then run **all seven** smokes with the new file —
  `smoke-account`, `smoke-saves`, `smoke-tools` (port 8080, one at a time), then `smoke-sync` (8081),
  `smoke-fontmaker` (8082), `smoke-account-page` (8083) and `smoke-migration` (8084), each as
  `node scripts/<name>.mjs --sdk <path>`. The last four refuse to run without `--sdk`; the first three
  quietly skip their signed-in scenarios instead, so a pass without it is only a partial pass. The fixture
  is `npm pack @supabase/supabase-js@<version>` → `package/dist/umd/supabase.js`, and it must be the
  version you just pinned. Full table: `docs/reference/ops.md` → *Backend smokes*.
- **A database change** is a new `db/migrations/NNNN_<name>.sql` applied once; **a change to an Edge Function**
  (`delete-account`, `manage-students`) is a redeploy — both in `db/README.md`. Never a `supabase/` folder (the
  GitHub integration would open a paid preview branch).
- **Torah Trainer reading assignments** (student logins, recordings): the recordings live in the private Cloudflare
  R2 bucket `torahtrainer-recordings` behind the Worker `recordings.ivritsuite.com` (`workers/audio/`); the setup —
  the bucket, the sign-in (`wrangler login`, or an API token where no browser is), the one secret, the deploy (which also creates the custom domain), the bucket's two lifecycle rules, the
  `students.ivritsuite.com` null-MX and SPF records, the Supabase password settings — is `workers/audio/README.md`,
  step by step. A change to `worker.js` is live only after `npx wrangler deploy` there; `npx wrangler tail` watches
  it, and its nightly tidy-up prints one `reconcile {…}` line. The eighth smoke, `node scripts/smoke-assignments.mjs
  --sdk <supabase.js>` (port 8086), replays both pages end to end; `node scripts/test-rls-assignments.mjs` proves the
  policies on a throwaway local Postgres; `cd workers/audio && npm test` the Worker. The teacher's how-to:
  `docs/reading-assignments-teacher-guide.md`.
- **Restoring a person's data from their *Download everything* zip:** the `.ivrit` inside goes through the home
  page's *Import / Export All Settings → Import* (choose *Merge*; it restores every tool's saved items on that
  device); each `font-projects/<name>/<name>.hebrewfont` opens in the Font Maker through *Load Project ▾ → 📂 Load
  from computer…*; an exported `.ttf` (unzip a zip export first) can be added to *My Fonts* through the *Upload
  your own font* control under any tool's Hebrew font picker. Do the import while signed in and choose *Merge* (the only choice offered then): the
  merge writes through, so the account is refilled as the items land; *Save to my account* in the Font Maker
  refills the projects. A deleted account cannot be recovered on the
  server side — the zip is the only copy.
- **When something fails:** the browser console first (the modules log one line per failure and never throw into
  the page); then the Supabase dashboard → *Logs* (API, Auth, Postgres, Storage, and Edge Functions →
  delete-account), *Advisors* (security + performance; should stay clean), *Authentication → Users*;
  `account-test.html` and `saves-test.html` reproduce a sign-in and a sync without a tool page; the smokes replay
  every flow against a fake cloud. The plain-language map of what talks to what: `docs/backend-architecture.md`.
- **Free-plan limits that matter** (check the numbers on Supabase's pricing page — they change): roughly 500 MB
  of database, 1 GB of file storage, 5 GB of egress a month, 50,000 monthly active users, two free projects per
  person, no backups. Saved items are small (a preset is about 2 KB); Font Maker photo projects are what fill
  storage (often 20–40 MB each, sent again to every device that opens them), so glance at *Storage* and *Usage*
  in the dashboard first. Upgrading the organization to Pro removes the pausing rule and adds daily backups.

## Files

| File / directory | Description |
|---|---|
| `index.html` | Landing page — navigation hub, AllTools backup modal, My Fonts manager |
| `hebrew_blend_generator.html` | Worksheet / bingo / drill generator (main app) |
| `hebrew_dictionary.html` | Interactive word lookup, filters, Shoresh Explorer, and Anki/Quizlet export |
| `flash_cards.html` | Interactive flash cards with profiles and weakness tracking — Beta |
| `classroom_dashboard.html` | Live classroom projector / SmartBoard dashboard |
| `torah_trainer.html` | Weekly parsha reader with translit, vowel coloring, cantillation, TTS, PocketTorah karaoke, and verse looping |
| `tefillah_trainer.html` (+ `data/tefillah/catalog.json`, `data/tefillah/opensiddur/`, `scripts/tefillah-sefaria.mjs`, `scripts/walk-tefillah-index.mjs`, `scripts/check-tefillah-refs.mjs`, `scripts/build-tefillah-opensiddur.mjs`, `scripts/smoke-tefillah.mjs`, `docs/tefillah-refs-report.md`) | Siddur reading practice: a curated catalog of prayers by nusach, read live from Sefaria (each text shown with its edition and license), the Shema from the Torah text, favorites, print, handout and copy. The scripts walk Sefaria's siddur indexes, check every catalog ref, build Open Siddur snapshot files and prove the reading model against fixtures |
| `trope_tutor.html` | Learn + drill the Torah cantillation marks with real chanted examples (PocketTorah clips via a pre-built index) |
| `trope_atlas.html` | Side-by-side reference to the cantillation signs: each sign's names, rank and role, its melody on a staff in every reading tradition (playable, movable into a common key), and the chart phrases by clause |
| `letter_learner.html` | Alef-bet learner for kindergarten / Mechina: every letter as a card that opens a picture hint, four illustrated words, the letter with every vowel read aloud and five fonts; options sync to the account. Three buttons under the header switch the page: Letters (Block), Letters (Cursive) — the same cards in Israeli handwriting (the self-hosted `'IvritSuite Ktav'` face), each opening the printed and handwritten forms, a picture built on the handwritten shape with its trick (the "Hebrew Cursive Letter Tricks" write-up), the look-alike pairs and the same words in cursive (`?mode=cursive`; `?letter=<id>` serves both letter modes, and `&tab=coloring` — any of the card's tabs — opens it on that tab) — and Vowels: every vowel sign as a card that opens its sound family's shape, gesture, colour and story (`?mode=vowels`, `?vowel=<id>`). Under the grid, *Free aleph bet coloring sheets* links every letter card — the pairs and the five finals too — straight to its coloring sheet (`?letter=<id>&tab=coloring`; the pair tiles hide while the pairs are folded) — the page's crawlable text for alef-bet coloring-sheet searches. Linked from the hub's *Discover* card (all six block batches and the three cursive batches are in; the review sheets in `docs/letter_learner_review/` are rendered from the page itself by `scripts/letter-learner-review-sheet.mjs`; the block hints are drawn on Frank Ruhl Libre outlines traced by `scripts/letter-learner-trace-glyph.py`, and the cursive letterforms were traced from the TaL AM alef-bet frieze by `scripts/letter-learner-trace-chart.py` — dev tools the page never loads) |
| `parsha_emojis.html` | The parsha emojis as a page of their own: all 54 weekly parshiyot, each with its emoji drawing, names, range, summary and why that emoji was chosen (English and Hebrew), shown as this week's parasha, one book or all five, each card linking to its parasha in the Torah Trainer; printable, with coloring sheets of every drawing. Under the cards, *Parsha coloring pages for every Torah portion* names all 54 by book, each linking to that parasha's coloring page (`parsha/<slug>.html`); `?parsha=<name>` (the Trainer's letters-only, any-case matching) opens that parasha's coloring sheet ready to print, which is where a coloring page's Print button lands. Linked from the hub's *Discover* card; the old address `emoji_torah.html` is a forwarding stub |
| `parsha/<slug>.html` ×54, `parsha/index.html`, `parsha/img/` (+ `scripts/build-parsha-pages.mjs`, `scripts/parasha-catalog.mjs`, `js/parsha-page.js`, `scripts/smoke-parsha-pages.mjs`) | **Generated** — one indexable coloring page per parasha, for searches like "Parshat Noach coloring page": its sheet as a picture, a Print button into the Parsha Emojis popup, the Torah Trainer link, other spellings of its name, the summary and why the picture was chosen (English and Hebrew), the next Shabbat it is read and the previous / next parasha. `node scripts/build-parsha-pages.mjs` writes them from `ParashaEmojis.md` (after `build-parasha-icons.mjs`; the catalog parser both share is `scripts/parasha-catalog.mjs`), renders the pictures and keeps their block of `sitemap.xml`; the folder is the one place pages live outside the root (absolute paths only). `parsha/index.html` forwards to the list |
| `name_tags.html` | Printable Hebrew name tags from a class list (Hebrew, an automatic or typed transliteration, English, an extra line), with CSV import, bubble letters, Avery label sheets and desk tent cards; the lists and the design sync to the account. A tile in the hub's *Teach & print* group |
| `holiday_guide.html` | The Holiday Guide: the next holiday with the days left until it begins, every holiday's symbol and description, six symbols for each holiday and a builder that prints them as a coloring sheet (1 / 2 / 4 / 6 to a page, Hebrew and English labels, nikkud, hollow title letters, a dividing line). Linked from the hub's Discover card |
| `holidays/<slug>.html`, `holidays/index.html`, `holidays/img/` (+ `HolidayGuide.md`, `scripts/holiday-catalog.mjs`, `scripts/build-holiday-guide.mjs`, `scripts/build-holiday-pages.mjs`, `scripts/holiday-coloring-review.mjs`, `js/holiday-guide-data.js`, `js/holiday-page.js`, `scripts/smoke-holiday-pages.mjs`) | **Generated** from `HolidayGuide.md`, the Holiday Guide's catalog — one coloring page per holiday (each of the seventeen has its six symbols; its sheet as a picture, its description and its symbols in Hebrew and English), public with the guide; the `PUBLISHED` switch in `build-holiday-pages.mjs` would hide both |
| `jewish-coloring-pages.html`, `jewish-coloring-pages.png` (+ `scripts/build-coloring-hub.mjs`) | **Generated** — the one page that lists every coloring page, for searches like "Jewish coloring pages" and "Hebrew coloring pages": the alef bet (each letter linking to its sheet in the Letter Learner), the 54 parsha pages one book of the Torah at a time (five tabs, opening on the book being read now) and the holiday pages, each as its sheet's picture, with this week's parasha and the next holiday first. Built from the Letter Learner's list of sheets, `ParashaEmojis.md` and `HolidayGuide.md`; never edit it. Linked from the hub's Discover card and every footer |
| `js/coloring-art.js` | The line-art engine: redraws a 48×48 palette drawing for paper, as outlines to color or in the light palette. Loaded by the Parsha Emojis page and the Holiday Guide; precached |
| `Hebrew_Font_Maker.html` | Make a real installable Hebrew font from your handwriting — trace, anchor nikkud/trop, export TTF/WOFF2/UFO — Beta |
| `resources.html` | Curated directory of external Hebrew / Jewish-education resources |
| `tzviscript_family.html`, `tzviscript_cursive_family.html`, `akoderf_family.html` | One page per font family (TzviScript Block, TzviScript Cursive, Akoderf): previews every font in typed text, with the on-screen Hebrew keyboard, and offers each as a zip or straight into My Fonts. Reached from the family cards in the Resources font gallery |
| `sefaria_enhancement_suite.html` (+ `ses/`, `og-ses.png`) | The page of the Sefaria Enhancement Suite browser extension (a separate project): what it does, questions and answers, store links, privacy |
| `letter_discrimination.html` | **Unlisted** — a research beta: a grid of look-alike Hebrew letters colored by a key, one font per round, scored for accuracy and time, with a CSV download (no analytics, no account, nothing stored) |
| `contact.html` | Contact / feedback form (web3forms + hCaptcha) |
| `account.html` | Your account (optional accounts): what it holds, download everything as one zip, delete the account |
| `privacy.html` | Privacy policy |
| `terms.html` | Terms of use |
| `404.html` | Custom not-found page |
| `i18n-test.html` | Developer harness for the i18n runtime (not indexed, not precached) |
| `account-test.html`, `saves-test.html` | Developer harnesses for the account and saves modules — each exercises one `js/ivrit-*.js` module on its own, away from a real tool page (not linked, not indexed, not precached) |
| `pwa.js` | Service-worker registration + install-prompt handling |
| `sw.js` | Service worker — precaches the app shell for offline use (cache `ivritsuite-v<VERSION>`) |
| `manifest.webmanifest` | PWA manifest (name, icons, theme/background color) |
| `js/i18n.js` | Shared i18n runtime (`window.I18n`) loaded by every page — the EN / עברית switcher, `data-i18n*` filling, RTL flip |
| `js/supabase-config.js`, `js/ivrit-account.js`, `js/ivrit-saves.js`, `js/ivrit-projects.js`, `js/ivrit-assignments.js` | The optional account layer — public project settings; sign-in, the header chip and the required-name step (and the student username + password form the Torah Trainer's chip offers); the account's saves (brought onto the device at load, written through two seconds after an edit, one status line, the sign-out removal); Font Maker cloud projects; Torah Trainer reading assignments (the tables, the `manage-students` function, the audio Worker, the recorder); the only files that talk to Supabase (see *Accounts*) |
| `reading_assignments.html` (+ `workers/audio/`, `db/functions/manage-students/`, `db/tests/`, `scripts/test-rls-assignments.mjs`, `scripts/smoke-assignments.mjs`, `docs/reading-assignments-teacher-guide.md`) | **Unlisted while new** — a teacher's page for Torah Trainer reading assignments: student logins (printable cards), classes, assignments under a code word, the recordings students submit with feedback, re-record requests, approval, deletion and a zip. The Worker in `workers/audio/` (its README is the setup guide) stands in front of the private R2 bucket the recordings live in; the function creates the logins; the two test runners prove the policies and the Worker without the live project; the smoke replays both pages end to end |
| `js/tt-pitch-worklet.js` | The Torah Trainer's chant pitch shifter — an AudioWorklet processor (time-domain WSOLA) that transposes the PocketTorah recording by whole semitones without changing its tempo; same-origin, precached and served cache-first, so an edit needs the `sw.js` `VERSION` bump |
| `js/hebrew-calendar.js` (+ `scripts/smoke-hebrew-calendar.mjs`) | The Torah Trainer's Hebrew calendar (`window.HebCal`): the date converter, the weekly parasha for any Shabbat on the Israel and Diaspora schedules, and the triennial-cycle helpers — no network, so finding an ordinary week's parasha asks Sefaria nothing. The smoke proves it without a browser (`--hebcal` adds a check against Hebcal, installed for the check and never committed). It also dates the fifteen holidays of a year and names the next one, for the Holiday Guide's countdown |
| `js/trope-staff.js` (+ `scripts/smoke-trope-staff.mjs`) | The one trope staff engine, loaded by the Trope Tutor (Learn cards, Phrases tab) and the Torah Trainer (the Trope staff layout): the `TROPES` taxonomy (kept identical with `build-trope-index.mjs`'s), the pitch model and the staff drawing. The smoke checks the Torah Trainer's reading-staff half without a browser |
| `js/parasha-icons.js`, `js/parasha-notes.js` (+ `scripts/build-parasha-icons.mjs`, `ParashaEmojis.md`) | The 54 weekly parasha icons (`window.ParashaIcons`) on the dashboard's parsha line and in the Torah Trainer's reading header and date lookup, and their summaries and reasons in English and Hebrew (`window.ParashaNotes`) for the Trainer's emoji gallery, which the reading header's icon opens, and for `parsha_emojis.html`, the same cards as a page. Generated: `ParashaEmojis.md` is the catalog (each parasha's summary, what its picture shows and why, both again in Hebrew, and the drawing) and the only hand-edited copy; the script checks it and rebuilds both modules and the `docs/parasha-emojis/` previews (`--check` reports a stale file, `--catalog=<path>` checks a copy) |
| `locales/ui-strings.csv`, `locales/<lang>.json` | UI strings — the CSV is the single source of truth; `scripts/build-locales.js` compiles the committed per-language JSON |
| `scripts/check-i18n.js` (+ `check-i18n-baseline.txt`) | Gate for hardcoded UI strings, physical CSS and CSV quoting; the baseline lists accepted findings |
| `scripts/check-inline-js.mjs` | Parses every inline `<script>` in every root page — one syntax error kills a page's whole app while the HTML still renders |
| `THIRD_PARTY_LICENSES.md` | License terms for bundled/streamed third-party data (PocketTorah, Sefaria, fonts, etc.) |
| `CNAME`, `robots.txt`, `sitemap.xml`, `.nojekyll` | Static-site plumbing (custom domain, crawler hints, sitemap, Jekyll opt-out) |
| `favicon.svg`, `icon-192.png`, `icon-512.png` (+ `scripts/render-tab-icons.mjs`) | The browser-tab icon: the cube alone. `favicon.svg` is the source (it takes the header cube's colours under a dark browser theme); the two root PNGs are its transparent copies for a browser that takes no SVG icon, rendered from it by the script (`docs/reference/ops.md` → *Tab icon*) |
| `llms.txt`, `llms-full.txt` | Curated plain-text site map for LLMs / fetching agents ([llmstxt.org](https://llmstxt.org)) — the short index and its expanded companion (how-to steps + Q&A). **Generated**, never hand-edited |
| `scripts/update-llms-txt.mjs` | Regenerates both from `sitemap.xml` + each page's JSON-LD and `<head>` metadata (plain Node, zero deps; `--check` reports staleness) |
| `scripts/update-sitemap.mjs` | Refreshes every `<lastmod>` in `sitemap.xml` from each page's last git commit (refuses to run on a shallow clone) |
| `.github/workflows/os-fonts-audit.yml`, `.github/workflows/supabase-keepalive.yml` | The two authored GitHub Actions workflows: the weekly OpenSiddur font-list audit + intake, and the daily Supabase keep-alive (one database query with the publishable key, plus a check that the account tables refuse an anonymous read) |
| `data/hebrew_words.json` | Structured word data (~2.9 MB, 12,995 entries) loaded by the generator, dictionary and flash cards via `fetch()` — every entry but the adult words in the two files below |
| `data/hebrew_words_dictionary_only.json` | The 41 adult words the dictionary shows like any other word but no worksheet or deck may draw (words for private parts, sex education and sexual health, the standard names of drugs, words about sexual violence). Fetched by the dictionary alone, at every load |
| `data/hebrew_words_adult.json` | The 45 entries that switch hides (swearing, slurs and rude slang, explicit words about sex, drug slang), the earlier meaning of 21 ordinary words the main list shows with an everyday meaning, and one emoji. Fetched by the dictionary alone, and only once the switch is unticked |
| `source-data/adult-words.json`, `scripts/build-adult-words.mjs` | The hand-kept list of what is hidden and of what only the dictionary shows, and the script that keeps `data/hebrew_words.json`, `data/hebrew_words_dictionary_only.json`, `data/hebrew_words_adult.json` and `data/hebrew_emojis.json` in step with it (`--check` proves they agree). How it works and how to change the list: `docs/reference/dictionary.md` |
| `scripts/build-kern-pairs.mjs` | Counts the letter pairs that stand next to each other in `data/hebrew_words.json` (each different `bare` spelling once) and writes the 60 most common into `Hebrew_Font_Maker.html` between its `kern-pairs` markers — the Font Maker's *Common pairs* chips, so that page never fetches the word list. Plain Node, zero deps. `--check` exits 1 when the block is out of date; run it after an edit that changes a word's `bare` spelling or adds / removes a word (an edit of `themes` or a translation changes nothing), then bump `sw.js` |
| `source-data/hebrew_dictionary_4_19_2026.csv` | Pipeline-input CSV used to build `data/hebrew_words.json` (Hebrew w/ nikkud, transliteration, translation, POS, era); not served at runtime |
| `data/hebrew_emojis.json` (+ `source-data/hebrew_emojis.csv` pipeline input) | Hebrew word ↔ emoji mappings used by the dictionary's and flash cards' emoji modes and the generator's Matching worksheet (its emoji targets) |
| `data/parshiyot.json` | All 54 parshiyot with Hebrew/English names, Sefaria refs, and PocketTorah keys |
| `data/pockettorah/aliyah.json` | Mirrored from [PocketTorah](https://github.com/rneiss/PocketTorah) — full kriyah verse ranges per parsha |
| `data/pockettorah/manifest.json` | Maps each parsha+aliyah to its actual upstream label filename |
| `data/pockettorah/timings/*.txt` | Mirrored PocketTorah word-level timing files (432 files, ~1 MB) |
| `data/leyning/weekday.json`, `data/leyning/triennial.json` (+ `LICENSE.txt`) | The Torah Trainer's Weekday (each parasha's Monday/Thursday reading) and Triennial (the three-year divisions) cycles, fetched the first time one is chosen — Hebcal's data, BSD 2-Clause, with its notice beside it; never hand-edited |
| `scripts/build-leyning-data.mjs` | Builds the two leyning files from pinned `@hebcal/leyning` and `@hebcal/triennial` releases (plain Node, zero deps; the tarballs cache in the gitignored `source-data/leyning-cache/`); a rebuild bumps both fetches' `?v=` |
| `data/totaltorah/` (`manifest.json`, `timings/*.txt`, `LICENSE.txt`; the verse MP3s are served from the R2 bucket `totaltorah-audio`, their master copy in the private `Hbleiberg/TotalTorahAudio` repository) | The Torah Trainer's second recording source, *Total Torah* — Cantor Arianne Brown's verse-by-verse chant (Adas Israel Congregation), one MP3 per verse with optional word timings; used by written permission and **not** redistributable under this repository's license (`THIRD_PARTY_LICENSES.md`); offered to every visitor (PocketTorah stays the default; `?reader=totaltorah` preselects it for one visit); an edit bumps the page's `TT_DATA_V` |
| `scripts/build-totaltorah-audio.mjs`, `scripts/build-totaltorah-timings.mjs`, `scripts/build-totaltorah-bulk.mjs` (+ `scripts/align_totaltorah.py`, `scripts/totaltorah-lib.mjs`, `scripts/totaltorah-videos.mjs`, `source-data/totaltorah-adas/`) | Cut and time those files: the audio script touches only the videos listed in `totaltorah-videos.mjs` (generated from the Adas pages' listings in `source-data/totaltorah-adas/` by the bulk script's `adas`), cuts one MP3 per verse, merges the manifest and flips `verified` after listening (`verify`); the timings script reads each video's spoken announcement with an English speech model to find where the chant starts, then finds the verse boundaries and each word's onset by forced alignment (`align_totaltorah.py`, in an isolated venv); the bulk script takes a dump of the whole series through the same steps (`inventory`, `stage`, `run`, `status`); all cache in the gitignored `source-data/totaltorah-cache/`, a single video comes in through the `/addTOTT` skill, and the corpus itself is never committed |
| `data/trope/trope_index.json` | Pre-built Trope Tutor index — example words + audio clip bounds per cantillation mark (~75 KB) |
| `scripts/build-trope-index.mjs` | Offline builder for the trope index (plain Node, zero deps); writes `docs/trope_index_report.md` |
| `docs/trope_index_report.md` | Build report for the trope index — per-trope counts, excluded aliyot, zarka codepoint finding |
| `data/trope/trope_index_totaltorah.json` | The Trope Tutor's Total Torah clip index — example words + clip bounds into the per-verse Total Torah files per cantillation mark, the Year Round [Conservative] melody's examples and drill clips (~100 KB; clip bounds only, no audio; carries the permission notice, not CC BY-SA) |
| `scripts/build-trope-totaltorah-index.mjs` | Offline builder for that index (plain Node, zero deps; reads the Total Torah manifest and timings, the Sefaria export and `js/trope-staff.js`'s verse split; `--check` proves the committed file is a fresh build); writes `docs/trope_totaltorah_index_report.md` |
| `docs/trope_totaltorah_index_report.md` | Build report for the Total Torah clip index — verse census, per-trope counts and the clip-length ceilings behind them |
| `data/trope/trope_motifs.json` | The melodic motif (Western notation) per cantillation mark, shown on the Trope Tutor's Learn cards — hand-transcribed from a printed Ashkenazi cantillation chart and marked verified |
| `data/trope/trope_motifs_hh.json` | The same for the High Holiday melody (Rosh Hashanah and Yom Kippur) — 21 marks, from the same book's High Holiday chart; drawn when the Melody dropdown says *High Holidays* |
| `data/trope/trope_motifs_haftarah.json` | The same for the Haftarah melody — derived by `build-trope-phrases.mjs` from `docs/tropepatterns.md` section H, Portnoy and Wolff's chart transcribed note for note (never hand-edited); drawn when the Melody dropdown says *Haftarah* |
| `data/trope/trope_motifs_esther.json` | The same for the Esther melody (Purim) — derived from section I (Portnoy and Wolff, Appendix E); drawn when the Melody dropdown says *Esther* |
| `data/trope/trope_motifs_megillot.json` | The same for the Shir HaShirim / Ruth / Kohelet melody — derived from section J (Appendix F); drawn when the Melody dropdown says *Shir HaShirim · Ruth · Kohelet* |
| `data/trope/trope_motifs_eicha.json` | The same for the Eicha melody (Tisha B'Av) — derived from section K (Appendix G); drawn when the Melody dropdown says *Eicha* |
| `scripts/build-trope-motifs.mjs` | Offline builder for the motifs — pitch-tracks the same PocketTorah clips; writes `docs/trope_motifs_report.md` (`--force` discards human-verified motifs; prefer `--only=<key>`) |
| `docs/trope_motifs_report.md` | Build report for the motif builder — the machine drafts' per-mark contours; verified entries are kept verbatim |
| `docs/tropepatterns.md` | The printed cantillation charts transcribed note for note from clean scans: the teacher's 41 Torah and 33 High Holiday phrase patterns (sections B and C) and *The Art of Cantillation, Vol. 2*'s 40 Haftarah, 41 Esther, 39 Shir HaShirim / Ruth / Kohelet and 38 Eicha patterns (Portnoy and Wolff, 2001; sections H–K) as machine-read row blocks — the source of `trope_phrases.json` and of every derived motif file — plus what the chart teaches about context and what a staff of a whole parasha needs |
| `data/trope/trope_phrases.json` | Every row of the six printed charts as data — notes, syllables, triplets, ties and slurs — plus each mark's figures by context; drawn by the Trope Tutor's Phrases tab (all six, the Melody dropdown's choice) and the Torah Trainer's Trope staff layout (all six: the reading's own melody, or any chart from the panel's Melody dropdown) |
| `data/trope/trope_phrase_examples.json` | Up to four real Torah examples of each chart row for the Phrases tab — the words, and PocketTorah clip times for the year-round melody (~32 KB, CC BY-SA 4.0) |
| `scripts/build-trope-phrases.mjs` | Builds `trope_phrases.json` from the row blocks in `docs/tropepatterns.md` (plain Node, zero deps) and checks every Trope Tutor staff against its chart row; `--census` counts which mark contexts the Torah text needs against what the chart prints and writes `trope_phrase_examples.json`; `--census --audit-audio` listens to the PocketTorah recordings for timing slips (needs `mpg123-decoder`) |
| `docs/trope_phrases_report.md` | Build report for the phrases file — every figure of every mark in every printed context, and the staff check |
| `docs/trope_contexts_report.md` | The `--census` report — coverage of the Torah text and the High Holiday readings by the chart, the contexts it does not print, and the end-of-aliyah closings |
| `docs/phonotactic_blending_filter_spec.md` | Linguistic specification for the phonotactic validity filter used by the generator |
| `docs/theme_tagging_report.md` | Build report for the dictionary's `themes` tags (an offline, LLM-assisted pipeline with adversarial review); the spot-check surface — to fix a word, edit its `themes` array in `data/hebrew_words.json` and bump the `?v=` |
| `docs/reference/` | How each component works (storage, i18n, shared blocks, Font Maker, dashboard, generator, Torah/trope, ops) — indexed from `CLAUDE.md` |
| `docs/backend-architecture.md` | The plain-language map of the account layer — what talks to what, the keys, where the data lives, what runs on a schedule, where to look when something fails |
| `db/migrations/`, `db/functions/`, `db/README.md` | The database side of accounts: one SQL file per change (applied once), the delete-account Edge Function, and how to apply and check them |
| `docs/IMPROVEMENT_LOG.md`, `docs/IMPROVEMENT_ARCHIVE.md`, `docs/reference/loop-findings.md`, `docs/reference/loop-patterns.md`, `docs/reference/loop-passes.md`, `scripts/loop/` | The improvement loop's ledger (current state), its history, its measurements, its pattern catalog and its pass definitions; guarded by `scripts/check-ledger.mjs`, compacted by `scripts/compact-ledger.mjs`, limits in `scripts/ledger-rules.mjs`; `scripts/loop/` holds its drift line, coverage matrix and close-out runner |
| `splash/` | iOS launch/splash screens + `gen_splash.py` generator (its bundled Libre Baskerville fonts, and the logo rasters `logo-cube.png` / `logo-wordmark.png` that `scripts/render-splash-logo.mjs` cuts from the brand lockup) |
| `brand/` | The IvritSuite lockup (cube + wordmark): `ivritsuite-lockup-english-dark.svg`, drawn for dark grounds, leads every page's navy header; `ivritsuite-lockup-english.svg`, the standard one with a navy wordmark, is what a printed header shows |
| `brand/kintsugi/` (+ `scripts/build-kintsugi.mjs`, `scripts/smoke-kintsugi.mjs`) | The gold "kintsugi" cracks in the navy bars: every page's header (the home page's from the bar's edges, every other page's in the gap between its title and its buttons, from 1280px) and every page's navy footer. `fractures.json` is the only hand-kept copy (each crack's centre-line points and widths, and how the header drawings sit in a gap); the builder writes one **generated** `<id>.svg` per fracture and prints the markup and rules the pages carry; the smoke measures on every page that a crack stays 6px from text and controls wherever it shows (`docs/reference/home.md`) |
| `starting-fonts/` + `scripts/add_os_font.py`, `scripts/audit-os-fonts.mjs`, `scripts/stage_os_fonts.py` | Partner "starting fonts" behind `Hebrew_Font_Maker.html?start=<id>` (manifest + each font's upstream license). Staged either by hand through the `/addOSFont` skill or by the weekly workflow, which audits the partner's published list and runs the same license gate on whatever is new |
| `partners/` | Partner marks shown inside a tool — currently the Open Siddur Project's logo beside the Font Maker's starting-font picker, vendored unmodified with its provenance and license terms in `NOTICE.md` (not precached) |
| `icons/`, `apple-touch-icon.png`, `og-card.png`, `og-fontmaker.png`, `og-trope.png`, `aleph-bet-coloring-sheets.png`, `parsha-coloring-sheets.png`, `jewish-coloring-pages.png` | PWA / home-screen icons (the cube on its cream plate — separate files from the tab icon, because a phone fills a transparent home-screen icon with black) and the social cards (the suite's, the Font Maker's own, the Trope Tutor + Torah Trainer's shared one, the Letter Learner's and Parsha Emojis' — three real coloring sheets each, also shown on the page beside its coloring-sheets list — and the coloring pages hub's, one sheet of each set, rendered by `scripts/build-coloring-hub.mjs --og`) |
| `zelle-qr.jpg` | Donation QR code shown on the contact page |
| `fonts/` | Bundled Hebrew fonts + their license files: the display faces (Frank Ruhl Libre, Lakhish Bold, Reuben, TzviScript, TzviScript Stroke Guide; the eight TzviScript Block fonts of `tzviscript_family.html` in `fonts/tzviscript-block/`; the eight TzviScript Cursive fonts of `tzviscript_cursive_family.html` in `fonts/tzviscript-cursive/`; Akoderf Regular and Bold, of `akoderf_family.html`), `IvritSuiteTaamim.woff2`, declared as `'IvritSuite Taamim'` — the te'amim fallback every Hebrew font stack ends with, because Frank Ruhl Libre has no cantillation glyphs: Frank Ruhl Libre's own letters and vowels with the cantillation marks of Noto Serif Hebrew, built by `scripts/build-taamim-font.py` from `FrankRuhlLibre-Regular.ttf` and `NotoSerifHebrew-Taamim.ttf` (the Noto subset, kept as that build's source) and proved by `scripts/check-taamim-font.py` — the eight OpenSiddur web faces the font pickers offer (`EzraSIL-SR`, `Shlomo`, `ShlomoSemiStam`, `ShlomoStam`, `DyslexiaHebrew`, `ShmulikCLM`, `KeterAramTsova`, `Shofar` — `.woff2`, runtime-cached by the service worker, not precached), and `PlaypenSansHebrew-Ktav.ttf`, the Hebrew-block subset of Playpen Sans Hebrew (weight 500) declared as `'IvritSuite Ktav'`, the Letter Learner's cursive face (it joins the service worker's `CORE_ASSETS` together with that page) |
| `LICENSE` | CC BY-NC-SA 4.0 |
| `CLAUDE.md` | Instructions for the AI coding assistant used during development |

### `data/hebrew_words.json` structure

```json
{
  "2": [
    {
      "word": "אָב",
      "bare": "אב",
      "letters": ["א", "ב"],
      "uniqueLetters": ["א", "ב"],
      "translation": "father",
      "pos": "noun",
      "translit": "av",
      "era": "Both"
    }
  ],
  "3": [ ]
}
```

Top-level keys are consonant counts. There are **12,995 entries** (another 41, which the dictionary shows but no worksheet or deck draws, are in `data/hebrew_words_dictionary_only.json`, and another 45, hidden by the dictionary's *Hide adult words* switch, in `data/hebrew_words_adult.json` — both under the same keys) across keys ranging from `"1"` to `"42"` (the buckets are sparse above `"6"` — most words are 2–6 consonants, and only a handful are longer). Each entry has:

- `word` — Hebrew with nikkud (vowel points)
- `bare` — Hebrew consonants only (no nikkud)
- `letters` — ordered array of consonants in the word
- `uniqueLetters` — deduplicated consonant set
- `translation` — English gloss
- `pos` — part of speech (`noun`, `proper noun`, `verb`, `adjective`, `adverb`, `pronoun`, etc.)
- `translit` — romanized transliteration
- `era` — `"Biblical"`, `"Modern"`, or `"Both"` (and one entry each of `"Mishnaic"` and `"Aramaic"`)
- `themes` — optional; thematic tags (`animals`, `food`, `body`, `colors`, …) on about 1,400 nouns, used by the dictionary's theme filter (see `docs/theme_tagging_report.md`)

---

## Attribution

### Word data
The word data in `data/hebrew_words.json` and `source-data/hebrew_dictionary_4_19_2026.csv` is derived from **[Kaikki.org](https://kaikki.org/dictionary/Hebrew/index.html)**, a freely available structured dictionary extracted from Wiktionary.

**If you adapt or redistribute this project**, please credit Kaikki.org alongside the project author:

> Word data sourced from [Kaikki.org](https://kaikki.org/dictionary/Hebrew/index.html), derived from Wiktionary contributors under [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).

Kaikki's underlying data is Wiktionary content, which is licensed CC BY-SA 3.0. The curation, filtering, transliteration fields, era classification, and JSON structure in this project are original work licensed under CC BY-NC-SA 4.0 (see below).

### Torah audio & timings
The Torah Trainer's chanted-audio karaoke and the Trope Tutor's example clips use **[PocketTorah](https://pockettorah.com)** by Russel Neiss & Rabbi Charlie Schwartz — word-level timing files (mirrored into `data/pockettorah/`) and cantillation audio (streamed on demand) — licensed **[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)**. Sefaria translations are shown under their individual licenses, and only openly-licensed versions are offered. See [`THIRD_PARTY_LICENSES.md`](THIRD_PARTY_LICENSES.md) for the full terms.

---

## License

**CC BY-NC-SA 4.0** — Free to use and adapt for non-commercial educational purposes with attribution.

- Share and adapt freely for educational, non-commercial use
- Credit required: *Hebrew Blender by Harrison Bleiberg*
- Derivatives must carry the same license
- Commercial use is not permitted

Full license text: [creativecommons.org/licenses/by-nc-sa/4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/)

**Special permission — Good Egg LLC.** As a special privilege, the author grants Good Egg LLC permission to use, adapt and distribute this repository free of the CC BY-NC-SA 4.0 terms: without attribution, for commercial purposes, and without sharing adaptations under the same license. This covers the author's own work here; third-party material (see `THIRD_PARTY_LICENSES.md`) keeps its own licence and attribution terms.

---

## Running Locally

No build step needed. Clone the repo and open `index.html` in a browser — **or** serve the folder over HTTP so that the `fetch()` calls for `data/*.json` work without CORS issues:

```bash
# Python 3
python3 -m http.server 8080
# then open http://localhost:8080
```

```bash
# Node (npx)
npx serve .
```

---

## Updating the Word Data

1. Edit `source-data/hebrew_dictionary_4_19_2026.csv` (or replace with a new export)
2. Run whatever processing script converts the CSV to `data/hebrew_words.json`
3. Run `node scripts/build-adult-words.mjs`, which moves the entries the dictionary hides by default, and the ones it alone shows, out of that file (a list rebuilt whole holds them again, and the script says what to do first; a new rude or adult word is added to `source-data/adult-words.json` — `docs/reference/dictionary.md`), then `node scripts/build-kern-pairs.mjs`
4. Bump the cache-busting version in **all three** files that fetch the JSON — `hebrew_blend_generator.html`, `hebrew_dictionary.html`, and `flash_cards.html` (and `hebrew_words_dictionary_only.json`'s or `hebrew_words_adult.json`'s in the dictionary, if that file changed):
   ```js
   fetch('data/hebrew_words.json?v=13')   // increment v= each time the JSON changes
   ```
5. Commit both the new JSON and the HTML version bumps together. (If you edited any precached file, also bump `VERSION` in `sw.js` — see `CLAUDE.md`.)

---

## Author

Created by **[Harrison Bleiberg](https://harrisonbleiberg.wpcomstaging.com/)**

Feedback and contributions welcome — open an issue or pull request.
