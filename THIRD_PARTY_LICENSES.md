# Third-Party Licenses

This project uses the following third-party libraries, data sources, and fonts. Their licenses are reproduced (or referenced) below in compliance with their terms.

---

## hebrew-transliteration

- **Project:** https://github.com/charlesLoder/hebrew-transliteration
- **Author:** Charles Loder
- **License:** MIT

```
MIT License

Copyright 2022 Charles Loder

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
```

---

## JavaScript & Python Libraries

The tools load these at runtime from public CDNs (jsDelivr, cdnjs, esm.sh) — all but one: *qrcode-generator* is vendored (a minified copy, inline) into `hebrew_blend_generator.html` so the worksheet's answer-key QR code works offline, and it is the only library this repository redistributes. Each is credited below with its copyright holder, license, and project home. (*hebrew-transliteration* is the same library whose full MIT text appears in the section above; it is repeated here for a complete inventory.)

| Library | Used by | Copyright | License | Project |
|---|---|---|---|---|
| html2canvas 1.4.1 | Worksheet, Font Maker (PNG / PDF capture) | © 2012 Niklas von Hertzen | MIT | https://github.com/niklasvh/html2canvas |
| jsPDF 2.5.1 | Worksheet, Font Maker (PDF export) | © 2010–2021 James Hall; © 2015–2021 yWorks GmbH | MIT | https://github.com/parallax/jsPDF |
| opentype.js 1.3.4 | Font Maker (reading an existing font) | © Frederik De Bleser | MIT | https://github.com/opentypejs/opentype.js |
| Pyodide 0.26.2 | Font Maker (in-browser Python runtime) | © Pyodide contributors | Mozilla Public License 2.0 | https://github.com/pyodide/pyodide |
| fontTools | Font Maker (builds the TTF / UFO / WOFF2 via Pyodide) | © Just van Rossum & the fontTools Authors | MIT | https://github.com/fonttools/fonttools |
| Brotli | Font Maker (WOFF2 compression via Pyodide) | © the Brotli Authors (Google) | MIT | https://github.com/google/brotli |
| HarfBuzz / harfbuzzjs 0.4.6 | Font Maker (QA shaping check) | © the HarfBuzz Project authors | "Old MIT" (permissive) | https://github.com/harfbuzz/harfbuzzjs |
| hebrew-transliteration 2.9.1 | Worksheet, Dictionary, Flash Cards, Torah Trainer, Tefillah Trainer, Name Tags | © 2022 Charles Loder | MIT | https://github.com/charlesLoder/hebrew-transliteration |
| @supabase/supabase-js 2.116.0 | Accounts / cloud saves — the home page, `account.html` and each tool page that offers an account; loaded lazily from the pinned UMD build, so a visitor who never signs in never downloads it | © 2020 Supabase | MIT | https://github.com/supabase/supabase-js |
| qrcode-generator 2.0.4 | Worksheet (the answer-key QR code in a worksheet's footer) — vendored inline (minified), not loaded from a CDN | © 2009 Kazuhiko Arase | MIT | https://github.com/kazuhikoarase/qrcode-generator |

**The MIT-licensed libraries above** (html2canvas, jsPDF, opentype.js, fontTools, Brotli, hebrew-transliteration, @supabase/supabase-js, qrcode-generator) are governed by the MIT License below — each project's own copyright notice, as listed in the table, applies:

```
MIT License

Copyright (c) <the respective holder listed above, per library>

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
```

- **Pyodide** is licensed under the **Mozilla Public License 2.0** — full text at https://www.mozilla.org/MPL/2.0/. The Pyodide distribution it loads from the CDN also bundles CPython (Python Software Foundation License) and assorted packages; their notices ship within that distribution.
- **HarfBuzz / harfbuzzjs** use the permissive "Old MIT" license — full text at https://github.com/harfbuzz/harfbuzz/blob/main/COPYING.
- **qrcode-generator** carries its author's notice, kept here as upstream states it: the word "QR Code" is a registered trademark of DENSO WAVE INCORPORATED.

### Analytics

The site loads **Google Analytics 4** (`gtag.js`) from `googletagmanager.com` on each page. This is a proprietary Google service governed by the [Google Analytics Terms of Service](https://marketingplatform.google.com/about/analytics/terms/us/) — not an open-source library — and the data it collects is described in `privacy.html`.

---

## PocketTorah (chanted Torah audio + word-level timings)

- **Project:** https://pockettorah.com
- **Source repo:** https://github.com/rneiss/PocketTorah
- **Authors:** Russel Neiss & Rabbi Charlie Schwartz
- **License:** Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0) — https://creativecommons.org/licenses/by-sa/4.0/

**Used by `torah_trainer.html` and `trope_tutor.html`:**
- Word-timing label files (`data/torah/labels/*.txt`) are mirrored into `/data/pockettorah/timings/` in this repository.
- MP3 cantillation audio files (`data/audio/*.mp3`) are streamed on demand from `raw.githubusercontent.com/rneiss/PocketTorah/master/data/audio/`. They are not redistributed in this repository.
- `data/pockettorah/aliyah.json` is mirrored from upstream `data/aliyah.json`.
- `data/trope/trope_index.json` (the Trope Tutor's example index, built by `scripts/build-trope-index.mjs`) contains per-word audio **clip boundaries derived from the PocketTorah timing files** — it is adapted material and is redistributed under CC BY-SA 4.0.
- `data/trope/trope_phrase_examples.json` (real examples of each chart row, built by `scripts/build-trope-phrases.mjs --census`) likewise carries **clip boundaries derived from the PocketTorah timing files**, one span of words per example, and is redistributed under CC BY-SA 4.0. Its `--audit-audio` check downloads the recordings at build time to listen for misplaced taps; it keeps only a loudness envelope in a gitignored cache and redistributes no audio.

**Per the CC BY-SA 4.0 license:** any IvritSuite material that incorporates PocketTorah audio or timings (the karaoke feature in `torah_trainer.html`, and the example clips, the derived index and the phrase examples in `trope_tutor.html`) inherits the CC BY-SA 4.0 license. Visible attribution is shown in the karaoke audio bar, on the Torah Trainer page footer, and on the Trope Tutor page footer.

---

## Total Torah — Cantor Arianne Brown / Adas Israel Congregation (chanted Torah audio, by permission)

- **Series:** "Tricks of the Trope – Total Torah" — https://www.adasisrael.org/trope (one YouTube video per triennial aliyah)
- **Reader:** Cantor Arianne Brown, Adas Israel Congregation (Washington, DC)
- **Rights:** © Cantor Arianne Brown / Adas Israel Congregation. **All rights reserved — not a Creative Commons work.** Used in IvritSuite under written permission (email, October 2026): free access for the suite's users, full credit to the cantor and to Adas Israel with links back, no modification beyond cutting the audio into verses, Adas Israel retains the rights to the verse-cut files, and every verse links to the complete video on YouTube.

**Used by `torah_trainer.html` (the *Total Torah* recording source) and `trope_tutor.html` (the *Year Round [Conservative]* melody: the Learn cards' example clips and the Drill's Hear and Melody questions, cut by seek and stop in the browser from the same per-verse files, each with its link to the complete video):**
- The per-verse MP3s (cuts of the videos' audio made by `scripts/build-totaltorah-audio.mjs`; nothing else is changed: mono, padded by 150 ms, re-encoded for the web) are served to the Trainer and the Trope Tutor from the Cloudflare R2 bucket `totaltorah-audio` (`audio/*.mp3`, with the same `LICENSE.txt`); their master copy is the private repository https://github.com/Hbleiberg/TotalTorahAudio. `data/totaltorah/timings/*.txt` are word-onset lists derived from those cuts by forced alignment (`scripts/build-totaltorah-timings.mjs`). Genesis 28:5–28:6, which no video of the series chants, are cut the same way from a recording Cantor Brown made and sent directly (October 2026; `scripts/build-totaltorah-direct.mjs`) and carry her credit and the Adas Israel link with no video link (there is none). `data/totaltorah/manifest.json` names each verse's source video (or that direct recording) and the credit; `data/totaltorah/LICENSE.txt` sits beside the files.
- The files are served to the Torah Trainer and the Trope Tutor only; they are **not** redistributable under this repository's license. Do not copy them into another project.
- Attribution is shown in the audio bar whenever a Total Torah verse plays (the credit links the Adas Israel page and the verse's complete video on YouTube), in the Audio tab's recording credit, and as a chip in the reading header. On the Trope Tutor, the melody note under the key bar and the footer credit name the cantor and Adas Israel while the *Year Round [Conservative]* melody is chosen, and every example row links its verse's complete video.
- `data/trope/trope_index_totaltorah.json` (built by `scripts/build-trope-totaltorah-index.mjs`) holds clip bounds into those files only — no audio — and carries the permission notice in its `license`; unlike the PocketTorah-derived data files it is not CC BY-SA.
- No YouTube embed, iframe or API is used — only a link (`frame-src 'none'` stays).

---

## Sefaria

- **Project:** https://www.sefaria.org
- **API:** https://developers.sefaria.org
- **Hebrew Tanakh text:** the edition Sefaria serves by default, *Miqra according to the Masorah* (MAM, from Hebrew Wikisource), which Sefaria lists as CC BY-SA. The Torah Trainer's footer names the edition and license Sefaria returns for the reading on screen.
- **Translations:** Each Sefaria version has its own license (Public Domain, CC0, CC BY, CC BY-SA, CC BY-NC, CC BY-NC-SA, a NoDerivatives license, or proprietary "Copyright: …" for publisher-licensed editions such as Robert Alter's and Everett Fox's translations).

**Used by `torah_trainer.html`:** Hebrew text and translations (English, and the openly licensed ones into other languages, listed in their own group) are fetched at runtime via Sefaria's REST API (`/api/v3/texts/...` for text, `/api/texts/versions/...` for the per-book version list, and `/api/calendars` for a festival Shabbat whose reading the page's own calendar does not hold — the weekly parasha itself is computed locally).

**Used by `scripts/build-trope-index.mjs` (build-time only):** the Trope Tutor's index extracts individual Hebrew Torah words (the Masoretic Text with cantillation, in the export's *Miqra according to the Masorah* edition described below) from Sefaria's public text export bucket (`storage.googleapis.com/sefaria-export`) or the same v3 API. `trope_tutor.html` itself never calls Sefaria at runtime.

**Used by `scripts/build-trope-phrases.mjs --census` (build-time only):** it reads the same export to count which cantillation contexts the Torah text uses. The export's Torah text is the *Miqra according to the Masorah* edition (MAM, from Hebrew Wikisource), which Sefaria lists as CC BY-SA, and the census refuses any other edition. `docs/trope_contexts_report.md` names that edition and quotes a few of its words as examples. The same run writes `data/trope/trope_phrase_examples.json`, which quotes a few words of the text for each example and is CC BY-SA 4.0 in turn; the Trope Tutor fetches that file from this site, never from Sefaria.

**Translation filtering:** the page filters the version list by the `license` field of each version, and checks the license of the version Sefaria actually returns before showing it. Only translations licensed Public Domain, CC0, CC BY, CC BY-SA, CC BY-NC, or CC BY-NC-SA are offered. Versions with a "Copyright: …" license (e.g. Everett Fox's *The Five Books of Moses*; *The Kehot Chumash*), an `unknown` license or a NoDerivatives license are excluded so that text is not republished on ivritsuite.com without permission. (Sefaria now lists *Tanakh: The Holy Scriptures* (JPS 1985) and the JPS *Contemporary Torah, 2006* as CC BY-NC, so both are offered.) The default selection is *The Holy Scriptures: A New Translation (JPS 1917)* (Public Domain) when present.

The active translation's title and license are displayed in the page footer per the attribution requirement of CC BY / CC BY-SA / CC BY-NC / CC BY-NC-SA.

**Used by `tefillah_trainer.html`:** siddur texts (Sefaria's *Siddur Ashkenaz*, *Siddur Sefard* and *Siddur Edot HaMizrach*, *The Koren Shalem Siddur; Ashkenaz* — Hebrew and English editions, Koren Publishers Jerusalem, 2017, CC BY-NC, offered as a choice of its own, "Ashkenaz (Koren)", and for the Ashkenaz prayers the first holds no open translation of — and, for the Sefard prayers in the same case, the Metsudah linear siddurim *Weekday Siddur Sefard Linear* and *Shabbat Siddur Sefard Linear*, CC BY) and their translations, the Tanakh verses of the Shema, and the open translations of the Psalms that Hallel's lines hold (JPS 1917, Public Domain; JPS 1985, the JPS Gender-Sensitive Edition and the Koren Jerusalem Bible, CC BY-NC; the Rashi Ketuvim by Rabbi Shraga Silverstein, CC BY), are fetched at runtime via `/api/v3/texts/...`; no text is stored in this repository. Each edition has its own license. The page offers only Public Domain, CC0, CC BY, CC BY-SA, CC BY-NC and CC BY-NC-SA editions (checked on the version Sefaria returns; `unknown` and NoDerivatives are refused), and shows each text's edition title and license under the prayer, on the print-out and the handout, and under a copied heading. The editions its catalog draws on today: *The Metsudah siddur, 1981* and the *Translation based on the Metsudah linear siddur, by Avrohom Davis, 1981* (CC BY), *Daat Siddur Ashkenaz* (Public Domain), *Torat Emet 357* (Public Domain), the *Shaliehsaboo Edition* (CC0) and the *Sefaria Community Translation* (CC0); the Shema's Torah text shows *Miqra according to the Masorah* (CC BY-SA) with JPS 1917 (Public Domain). `docs/tefillah-refs-report.md` lists the edition and license of every prayer.

**Open Siddur Project texts — `tefillah_trainer.html`:** none are in the repository yet. `data/tefillah/opensiddur/` will hold snapshot files written by `scripts/build-tefillah-opensiddur.mjs`, each carrying its own license (Public Domain, CC0, CC BY or CC BY-SA), its contributors and its page, all shown beside the text; a text is never relabelled with this site's license.

**Sefaria logo (attribution mark) — `index.html`, `torah_trainer.html` and `tefillah_trainer.html`:** these pages display Sefaria's
wordmark as the visible attribution next to the link to https://www.sefaria.org — on the home page beside
the Torah Trainer and Tefillah Trainer cards, in the Torah Trainer's "Hebrew text via …" footer line and in the Tefillah Trainer's "Texts via …" one. Two variants are used
(`sefaria-light` / `sefaria-dark`, swapped by theme) and both are **hot-linked**, not redistributed:
`https://files.readme.io/87c5652-image.png` and `https://files.readme.io/dcee0a8-image.png`, served from
the CDN behind Sefaria's developer documentation. `files.readme.io` is allowlisted in the `img-src`
directive of those three pages' CSP meta tags, and nowhere else.

The logo is Sefaria's **trademark**, used here nominatively to credit the source of the text. That is a
separate question from the text licenses above: the CC / public-domain terms covering Sefaria's *content*
grant no rights in the mark. If you fork or re-host this project, review Sefaria's brand guidance before
reusing the wordmark, and note that hot-linking depends on a third-party host neither project controls —
self-hosting a permitted copy, or falling back to the plain text "Sefaria", is the safer option.

If you re-host or fork this page, double-check Sefaria's version metadata yourself before relaxing the license filter.

---

## Hebrew word data (Kaikki.org / Wiktionary)

- **Source:** https://kaikki.org/dictionary/Hebrew/index.html
- **Derived from:** Wiktionary (English) contributors
- **License:** Creative Commons Attribution-ShareAlike 3.0 (CC BY-SA 3.0) — https://creativecommons.org/licenses/by-sa/3.0/

**Used by `hebrew_blend_generator.html` and `hebrew_dictionary.html`:** the Hebrew word list in `data/hebrew_words.json` — built from `source-data/hebrew_dictionary_4_19_2026.csv` — is derived from **[Kaikki.org](https://kaikki.org/dictionary/Hebrew/index.html)**, a freely available structured dictionary extracted from Wiktionary. Kaikki's underlying data is Wiktionary content, licensed **CC BY-SA 3.0**.

The curation, filtering, transliteration fields, era classification, and JSON structure layered on top are original project work under CC BY-NC-SA 4.0 (see `LICENSE`). Visible attribution to Kaikki.org is shown in the Dictionary and in page footers.

**If you adapt or redistribute:** credit Kaikki.org (derived from Wiktionary contributors under CC BY-SA 3.0) alongside the project author, per the guidance in `README.md`.

---

## Torah reading divisions (Hebcal: `@hebcal/leyning`, `@hebcal/triennial`)

- **Project:** https://github.com/hebcal
- **License:** BSD 2-Clause — Copyright (c) 2020, hebcal. The full notice ships beside the data as `data/leyning/LICENSE.txt`.

**Used by `torah_trainer.html`:** the Weekday and Triennial reading cycles read `data/leyning/weekday.json` (each parasha's Monday/Thursday reading) and `data/leyning/triennial.json` (the three-year divisions). `scripts/build-leyning-data.mjs` builds both from `@hebcal/leyning` 10.0.2 and `@hebcal/triennial` 6.3.3 (the versions are pinned in the script), and this repository redistributes them. Hebcal's calendar code, `@hebcal/core` (GPL-2.0-or-later), is neither shipped nor copied: the weekly parasha comes from the page's own calendar, `js/hebrew-calendar.js` (`scripts/smoke-hebrew-calendar.mjs --hebcal` can check it against a locally installed copy, never committed). That module's special-Shabbat rules (`specialShabbat`: the four parshiyot, Shabbat HaGadol and Shuva, the Shabbatot of Chanukah, Shabbat Rosh Chodesh and Machar Chodesh, and the haftarah replacements of Pinchas, Ki Teitzei and Kedoshim) re-derive the precedence of `@hebcal/leyning` (BSD-2-Clause) on the module's own arithmetic; the same smoke checks them against that package.

---

## Printed cantillation charts (the trope melodies)

The staffs of `trope_tutor.html` and of the Torah Trainer's Trope staff layout draw the standard Ashkenazi melodies as two printed sources teach them:

- the teacher's cantillation chart — *Torah Cantillation* (Appendix H) and *High Holiday Torah Cantillation* — the year-round and High Holiday charts, which the maintainer identifies as the Avery/Binder (Reform) melody;
- *The Art of Cantillation, Volume 2* by Marshall Portnoy and Josée Wolff (UAHC Press, New York, 2001) — its Haftarah, Esther, Shir HaShirim / Ruth / Kohelet and Eicha charts (appendices D–G).

The melodies themselves are traditional and belong to no one. What this repository holds is a transcription of the charts' notes — `docs/tropepatterns.md`, the only hand-kept copy, and the `data/trope/*.json` files built from it — released under CC BY-SA 4.0 like the rest of the trope data. No page image, lesson text, exercise, blessing or any other part of either book is reproduced, and the scans the transcription was read from stay outside the repository (`source-data/charts/`, gitignored).

**The other traditions** (`docs/trope-traditions.md`, built into the same `data/trope/trope_phrases.json`; shown to students only once the maintainer approves each one) are transcriptions of the notes of:

- the cantillation tables of *The Jewish Encyclopedia* (Funk & Wagnalls, New York, 1901–1906), article "Cantillation" by Francis L. Cohen — seventeen columns (Western Ashkenazi, Spanish & Portuguese, Moroccan, Syrian, Baghdadi, and Reuchlin's 1518 notation as the table re-sets it). The Encyclopedia is in the public domain;
- the common (Lithuanian) Torah and haftarah melodies, from a Conservative congregation's printed learner's charts;
- Hazzan Pinchas Spiro's High Holy Day Torah trope chart.

Each tradition names its own source and terms in the JSON (`source`, `license`) and in the Trope Tutor's sources list; the Trope Atlas cites only its public-domain source, the *Jewish Encyclopedia*. The melodies are traditional; the transcriptions are CC BY-SA 4.0, like the rest of the trope data, and reproduce no page image or text of their sources.

---

## Third-Party Web Services & APIs

The Classroom Dashboard and the contact / resources forms call these external services at runtime. They
are hosted services and public APIs — no code from them is bundled or redistributed in this repository;
each is governed by its own terms, linked below. (Google Analytics 4, also a runtime service, is
documented under *Analytics* above.)

### Hebcal

- **Service:** https://www.hebcal.com
- **Developer APIs:** https://www.hebcal.com/home/developer-apis
- **Terms:** Hebcal's Jewish-calendar data is free to use under the [Hebcal Terms of Use](https://www.hebcal.com/home/about); the underlying `@hebcal/core` library is licensed GPL-2.0-or-later.

**Used by `classroom_dashboard.html`:** candle-lighting / Shabbat times, Jewish-holiday dates and
countdowns, and the Omer count are fetched at runtime from the Hebcal REST API (`/hebcal` and
`/shabbat`). No Hebcal code is redistributed here; the Torah Trainer's reading-cycle data is, under its own
license (*Torah reading divisions* above).

### Open-Meteo

- **Service:** https://open-meteo.com
- **License:** Weather and geocoding data are licensed **Creative Commons Attribution 4.0 International (CC BY 4.0)** — https://open-meteo.com/en/license. The non-commercial API tier requires no key.

**Used by `classroom_dashboard.html`:** the weather widget's current conditions + daily high/low
(`api.open-meteo.com/v1/forecast`) and city-name geocoding (`geocoding-api.open-meteo.com/v1/search`).
**Attribution:** CC BY 4.0 requires crediting Open-Meteo as the data source.

### Nominatim / OpenStreetMap

- **Service:** https://nominatim.openstreetmap.org (OpenStreetMap Foundation)
- **License:** The underlying map data is **© OpenStreetMap contributors**, licensed under the **Open Database License (ODbL) 1.0** — https://www.openstreetmap.org/copyright. Use is subject to the [Nominatim Usage Policy](https://operations.osmfoundation.org/policies/nominatim/).

**Used by `classroom_dashboard.html`:** reverse-geocoding a "use my location" latitude/longitude to a
place name (`nominatim.openstreetmap.org/reverse`). **Attribution:** ODbL requires the credit
"© OpenStreetMap contributors".

### YouTube

- **Service:** https://www.youtube.com (Google LLC)
- **Terms:** Proprietary hosted video service — [YouTube Terms of Service](https://www.youtube.com/t/terms). Embedded playback is additionally governed by the [YouTube API Services Terms](https://developers.google.com/youtube/terms/api-services-terms-of-service) and Google's [Privacy Policy](https://policies.google.com/privacy).

**Used by `classroom_dashboard.html`:** when a teacher pastes a video URL into the dashboard settings,
`applyVideoEmbed` extracts the 11-character id and points the video panel's `<iframe>` at
`https://www.youtube.com/embed/<id>`. Nothing is embedded until a teacher supplies a URL, and no
YouTube code is redistributed here. The page's CSP `frame-src` allows both `www.youtube.com` and
`www.youtube-nocookie.com`; the shipped code emits the former.

### Web3Forms

- **Service:** https://web3forms.com
- **Terms:** Proprietary hosted form-submission service — https://web3forms.com/terms. Its client script and submit endpoint load from `web3forms.com` / `api.web3forms.com`.

**Used by `contact.html` and `resources.html`:** delivers the contact and resource-suggestion form
submissions by email without a backend server. No Web3Forms code is redistributed here.

### hCaptcha

- **Service:** https://www.hcaptcha.com (Intuition Machines, Inc.)
- **Terms:** Proprietary bot-protection service — https://www.hcaptcha.com/terms. Its widget script loads from `js.hcaptcha.com`; the data it collects is described in `privacy.html`.

**Used by `contact.html` and `resources.html`:** protects the Web3Forms form submission from automated
abuse.

---

## Fonts

IvritSuite displays Hebrew and Latin text in a number of openly-licensed typefaces. **Most are loaded at runtime from Google Fonts; eight are self-hosted in `fonts/` as the WOFF2 web editions published by the OpenSiddur Project in [`aharonium/opensiddur.org`](https://github.com/aharonium/opensiddur.org/tree/master/fonts) (originally collected in [`aharonium/fonts`](https://github.com/aharonium/fonts)).** The font binaries redistributed in this repository are:

- `splash/fonts/` — **Libre Baskerville** (OFL 1.1; license text at `splash/fonts/OFL.txt`), bundled so `splash/gen_splash.py` can render the app launch screens offline.
- `fonts/EzraSIL-SR.woff2`, `fonts/Shlomo.woff2`, `fonts/ShlomoSemiStam.woff2`, `fonts/ShlomoStam.woff2`, `fonts/DyslexiaHebrew.woff2`, `fonts/ShmulikCLM.woff2`, `fonts/KeterAramTsova.woff2`, `fonts/Shofar.woff2` — the font pickers' OpenSiddur faces, each beside its own licence as shipped by the partner (`fonts/<name>-LICENSE.txt`, the same text the Font Maker's Starting Fonts carry).
- `fonts/FrankRuhlLibre-Regular.ttf` — **Frank Ruhl Libre** (OFL 1.1; license text at `fonts/OFL.txt`), self-hosted and precached by the service worker as the suite's default Hebrew face.
- `fonts/IvritSuiteTaamim.woff2` — **IvritSuite Taamim** (OFL 1.1; license text and both copyright notices at `fonts/IvritSuiteTaamim-LICENSE.txt`), a Modified Version of two OFL fonts, neither with a Reserved Font Name: the Hebrew letters, dagesh forms and vowels of **Frank Ruhl Libre** and the cantillation marks (U+0591–05AF), dotted circle and inverted nun of **Noto Serif Hebrew**, with mark positioning generated by `scripts/build-taamim-font.py`. Self-hosted and precached as the `'IvritSuite Taamim'` fallback family that every Hebrew font stack ends with, because Frank Ruhl Libre itself has no te'amim glyphs.
- `fonts/NotoSerifHebrew-Taamim.ttf` — **Noto Serif Hebrew** (OFL 1.1; license text at `fonts/NotoSerifHebrew-Taamim-LICENSE.txt`), a Hebrew-block subset (letters, nikkud, the cantillation range U+0591–05AF and the U+25CC dotted circle), kept as the source of the cantillation marks in `fonts/IvritSuiteTaamim.woff2`; no page loads it.
- `fonts/Reuben.ttf` — **Reuben** by Baruch Sienna (CC0), made with the IvritSuite Hebrew Font Maker and offered for download in the Resources gallery; its CC0 dedication is declared in the gallery entry and in the notice generated with each download.
- `fonts/LakhishBold.ttf` — **Lakhish Bold** by Baruch Sienna (OFL 1.1; full text at `fonts/LakhishBold-LICENSE.txt`), made with the IvritSuite Hebrew Font Maker and offered for download in the Resources gallery.
- `fonts/PlaypenSansHebrew-Ktav.ttf` — **Playpen Sans Hebrew** by TypeTogether (OFL 1.1; license text at `fonts/PlaypenSansHebrew-Ktav-LICENSE.txt`), a static Hebrew-block subset (letters, nikkud, the presentation forms; instanced at weight 500) self-hosted and declared as the `'IvritSuite Ktav'` family — the Letter Learner's cursive face for its Cursive mode and its Fonts tab. Not precached: it joins the service worker's `CORE_ASSETS` together with `letter_learner.html` when that page is linked from the hub.
- `fonts/Akoderf-Regular.ttf` and `fonts/Akoderf-Bold.ttf` — **Akoderf** by Cantor Yakov Hadash (https://cantoryakov.com), his remix of Fredoka (original Latin letters by Milena Brandão, original Hebrew letters by Ben Nathan of Hafontia) (OFL 1.1, Reserved Font Name "Akoderf"; full text at `fonts/Akoderf-LICENSE.txt`), shipped unmodified and offered on `akoderf_family.html`.
- `fonts/TzviScript.ttf` and `fonts/TzviScriptStrokeGuide.ttf` — **TzviScript** / **TzviScript Stroke Guide** by Harrison Bleiberg (OFL 1.1; full texts at `fonts/TzviScript-LICENSE.txt` and `fonts/TzviScriptStrokeGuide-LICENSE.txt`), made with the Hebrew Font Maker and no longer offered in the Resources gallery: the TzviScript Block family below replaced them.
- `fonts/tzviscript-block/` — the **TzviScript Block** family (eight fonts) by Harrison Bleiberg (OFL 1.1, the eight names reserved; full text at `fonts/tzviscript-block/LICENSE.txt`), made with the Hebrew Font Maker and offered on `tzviscript_family.html`. The `.ttf` files are the downloads; the `.woff2` files are the same fonts compressed for the previews.
- `fonts/tzviscript-cursive/` — the **TzviScript Cursive** family (eight fonts) by Harrison Bleiberg (OFL 1.1, the eight names reserved; full text at `fonts/tzviscript-cursive/LICENSE.txt`), made with the Hebrew Font Maker and offered on `tzviscript_cursive_family.html`, with the same two kinds of file.

Other fonts a user creates with the Hebrew Font Maker are that user's own work and are not covered here.

Every typeface the site requests is listed below, grouped by license. The two licenses in use — the **SIL Open Font License 1.1** and the **GNU GPL v2 with the Font Exception** (the Culmus Project fonts) — follow the tables.

### Fonts under the SIL Open Font License 1.1

| Font | Designer / Author | Loaded via | More info |
|---|---|---|---|
| Libre Baskerville | Pablo Impallari, Rodrigo Fuenzalida | Google Fonts (also bundled in `splash/fonts/`) | https://github.com/impallari/Libre-Baskerville |
| Source Sans 3 | Paul D. Hunt — Adobe | Google Fonts | https://github.com/adobe-fonts/source-sans |
| Frank Ruhl Libre | Yanek Iontef | Google Fonts (also bundled in `fonts/`) | https://github.com/fontef/frankruhllibre |
| David Libre | Yanek Iontef | Google Fonts | https://fonts.google.com/specimen/David+Libre |
| Noto Sans Hebrew | Google / Noto Project | Google Fonts | https://fonts.google.com/noto/specimen/Noto+Sans+Hebrew |
| Noto Serif Hebrew | Google / Noto Project | Google Fonts (a Hebrew-block subset is also bundled in `fonts/`) | https://fonts.google.com/noto/specimen/Noto+Serif+Hebrew |
| Noto Rashi Hebrew | Google / Noto Project | Google Fonts | https://fonts.google.com/noto/specimen/Noto+Rashi+Hebrew |
| Alef | HaGilda & Mushon Zer-Aviv | Google Fonts | https://alef.hagilda.com/ |
| Solitreo | Nathan Gross & Bryan Kirschen | Google Fonts | https://fonts.google.com/specimen/Solitreo |
| Gveret Levin | Gili Levin | Google Fonts | https://fonts.google.com/specimen/Gveret+Levin |
| Playpen Sans Hebrew | TypeTogether | Google Fonts (a Hebrew-block subset is also bundled in `fonts/`) | https://fonts.google.com/specimen/Playpen+Sans+Hebrew |
| Heebo | Oded Ezer | Google Fonts | https://fonts.google.com/specimen/Heebo |
| Assistant | Ben Nathan | Google Fonts | https://fonts.google.com/specimen/Assistant |
| Ezra SIL | SIL International | self-hosted (`fonts/`, from OpenSiddur) | https://software.sil.org/ezra/ |
| Shlomo | Shlomo Orbach | self-hosted (`fonts/`, from OpenSiddur) | https://github.com/aharonium/fonts |
| Shlomo SemiStam | Shlomo Orbach | self-hosted (`fonts/`, from OpenSiddur) | https://github.com/aharonium/fonts |
| Shlomo Stam | Shlomo Orbach | self-hosted (`fonts/`, from OpenSiddur) | https://github.com/aharonium/fonts |
| Dyslexia Hebrew | Jake Shoag | self-hosted (`fonts/`, from OpenSiddur) | https://github.com/aharonium/fonts |
| Nunito | Vernon Adams, Cyreal, Jacques Le Bailly | Google Fonts | https://fonts.google.com/specimen/Nunito |
| Quicksand | Andrew Paglinawan | Google Fonts | https://fonts.google.com/specimen/Quicksand |
| Merriweather | Eben Sorkin — Sorkin Type | Google Fonts | https://fonts.google.com/specimen/Merriweather |
| Lora | Cyreal | Google Fonts | https://fonts.google.com/specimen/Lora |
| Patrick Hand | Patrick Wagesreiter | Google Fonts | https://fonts.google.com/specimen/Patrick+Hand |
| Schoolbell | Font Diner (Stuart Sandler) | Google Fonts | https://fonts.google.com/specimen/Schoolbell |
| Comic Neue | Craig Rozynski | Google Fonts | https://fonts.google.com/specimen/Comic+Neue |
| Atkinson Hyperlegible | Braille Institute of America | Google Fonts | https://fonts.google.com/specimen/Atkinson+Hyperlegible |
| Lexend | Bonnie Shaver-Troup, Thomas Jockin | Google Fonts | https://fonts.google.com/specimen/Lexend |

Each OFL font is © its respective authors, with its own Reserved Font Name as stated in its distribution. The full license text (identical for all of the above; a copy also ships at `splash/fonts/OFL.txt`) follows:

```
-----------------------------------------------------------
SIL OPEN FONT LICENSE Version 1.1 - 26 February 2007
-----------------------------------------------------------

PREAMBLE
The goals of the Open Font License (OFL) are to stimulate worldwide
development of collaborative font projects, to support the font creation
efforts of academic and linguistic communities, and to provide a free and
open framework in which fonts may be shared and improved in partnership
with others.

The OFL allows the licensed fonts to be used, studied, modified and
redistributed freely as long as they are not sold by themselves. The
fonts, including any derivative works, can be bundled, embedded, 
redistributed and/or sold with any software provided that any reserved
names are not used by derivative works. The fonts and derivatives,
however, cannot be released under any other type of license. The
requirement for fonts to remain under this license does not apply
to any document created using the fonts or their derivatives.

DEFINITIONS
"Font Software" refers to the set of files released by the Copyright
Holder(s) under this license and clearly marked as such. This may
include source files, build scripts and documentation.

"Reserved Font Name" refers to any names specified as such after the
copyright statement(s).

"Original Version" refers to the collection of Font Software components as
distributed by the Copyright Holder(s).

"Modified Version" refers to any derivative made by adding to, deleting,
or substituting -- in part or in whole -- any of the components of the
Original Version, by changing formats or by porting the Font Software to a
new environment.

"Author" refers to any designer, engineer, programmer, technical
writer or other person who contributed to the Font Software.

PERMISSION & CONDITIONS
Permission is hereby granted, free of charge, to any person obtaining
a copy of the Font Software, to use, study, copy, merge, embed, modify,
redistribute, and sell modified and unmodified copies of the Font
Software, subject to the following conditions:

1) Neither the Font Software nor any of its individual components,
in Original or Modified Versions, may be sold by itself.

2) Original or Modified Versions of the Font Software may be bundled,
redistributed and/or sold with any software, provided that each copy
contains the above copyright notice and this license. These can be
included either as stand-alone text files, human-readable headers or
in the appropriate machine-readable metadata fields within text or
binary files as long as those fields can be easily viewed by the user.

3) No Modified Version of the Font Software may use the Reserved Font
Name(s) unless explicit written permission is granted by the corresponding
Copyright Holder. This restriction only applies to the primary font name as
presented to the users.

4) The name(s) of the Copyright Holder(s) or the Author(s) of the Font
Software shall not be used to promote, endorse or advertise any
Modified Version, except to acknowledge the contribution(s) of the
Copyright Holder(s) and the Author(s) or with their explicit written
permission.

5) The Font Software, modified or unmodified, in part or in whole,
must be distributed entirely under this license, and must not be
distributed under any other license. The requirement for fonts to
remain under this license does not apply to any document created
using the Font Software.

TERMINATION
This license becomes null and void if any of the above conditions are
not met.

DISCLAIMER
THE FONT SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO ANY WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT
OF COPYRIGHT, PATENT, TRADEMARK, OR OTHER RIGHT. IN NO EVENT SHALL THE
COPYRIGHT HOLDER BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY,
INCLUDING ANY GENERAL, SPECIAL, INDIRECT, INCIDENTAL, OR CONSEQUENTIAL
DAMAGES, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
FROM, OUT OF THE USE OR INABILITY TO USE THE FONT SOFTWARE OR FROM
OTHER DEALINGS IN THE FONT SOFTWARE.
```

### Fonts under the GNU GPL v2 with Font Exception (Culmus Project)

These three Hebrew typefaces are by **Yoram Gnat**, part of the **Culmus Project** (https://culmus.sourceforge.io/), and are self-hosted in `fonts/` as OpenSiddur's WOFF2 web editions, each beside its licence notice.

| Font | Designer / Author | Loaded via | More info |
|---|---|---|---|
| Shmulik CLM | Yoram Gnat — Culmus Project | self-hosted (`fonts/`, from OpenSiddur) | https://culmus.sourceforge.io/ |
| Keter Aram Sova | Yoram Gnat — Culmus Project | self-hosted (`fonts/`, from OpenSiddur) | https://culmus.sourceforge.io/ |
| Shofar | Yoram Gnat — Culmus Project | self-hosted (`fonts/`, from OpenSiddur) | https://culmus.sourceforge.io/ |

They are licensed under the **GNU General Public License, version 2** (or, at your option, any later version) — full text at https://www.gnu.org/licenses/old-licenses/gpl-2.0.html — **with the following Font Exception**, which allows the fonts to be embedded in a document without that document becoming subject to the GPL:

```
As a special exception, if you create a document which uses this font, and
embed this font or unaltered portions of this font into the document, this
font does not by itself cause the resulting document to be covered by the
GNU General Public License. This exception does not however invalidate any
other reasons why the document might be covered by the GNU General Public
License. If you modify this font, you may extend this exception to your
version of the font, but you are not obligated to do so. If you do not wish
to do so, delete this exception statement from your version.
```
