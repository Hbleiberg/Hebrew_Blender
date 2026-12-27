# Making a font family page

A font family page previews every font of one family and offers them for download, at the repo root as
`<family>_family.html`. Read this before adding one or changing what they share. What is particular to each existing
page (files, names, license) is in `tzviscript-family-page.md`.

Start from a copy of the page that is closer: `tzviscript_family.html` (Hebrew only, many variants, `.woff2` previews)
or `akoderf_family.html` (Hebrew and English, vowel and English charts, previews drawn from the `.ttf`). The script is
the same on all of them, so a fix to one belongs in the others.

## What every family page has

1. **Tabs:** Home Preview with a card for every font, then one tab per font, kept in the address (`?font=<id>`).
2. **A typing box** (`#tzInput`) whose text every preview on the page shows.
3. **Sample buttons** under the box: one click fills it with ready-made Hebrew.
4. **The on-screen Hebrew keyboard** under those, closed until its button is pressed, for a teacher with no Hebrew
   keyboard, and for vowels and trope marks.
5. **On a font's tab:** a large sample, a chart of all the letters, and the sample at three sizes; also a chart of the
   vowels and of the English letters where the fonts have more than Hebrew to show.
6. **Downloads** (the family, or one font, as a zip with its license) and **Use in IvritSuite**.
7. How to install the font, who made it, and its license.

## Sample buttons and keyboard

Both are shared blocks, pasted verbatim: `test-phrases` and `hebrew-keyboard`, CSS and JS each. Their contracts are in
`shared-components.md` (*On-Screen Hebrew Keyboard*, *Test-phrase chips*). They need no new strings and no CSP change.

**Markup**, inside `.tz-try` directly after `#tzInput`, so that print hides them with the box:

```html
<div class="tp-row" id="tzPhrases"></div>
<button type="button" class="hk-toggle hi-btn" id="tzKbdToggle" aria-expanded="false" aria-controls="tzKbdPanel">…icon…Show Hebrew Keyboard</button>
<div class="hk-panel" id="tzKbdPanel" hidden></div>
```

The toggle has no `data-i18n`: the block writes its label.

**Wiring**, below the blocks' end markers. Both fill the same box and redraw through `fillSamples`, because a scripted
change fires no `input` event:

```js
let _hk = null, _tp = null;
function initTyping() {
  const field = { getInput: () => $('tzInput'), onChange: fillSamples };
  _tp = mountTestPhrases(Object.assign({ container: $('tzPhrases') }, field));
  _hk = mountHebrewKeyboard(Object.assign({ container: $('tzKbdPanel'), toggleBtn: $('tzKbdToggle'),
    getFontFlags: () => ({ nikkud: true, trop: false, name: 'Akoderf' }) }, field));
}
```

- Call `initTyping()` in `DOMContentLoaded` before the `I18n` lines, and `_tp.applyI18n()` and `_hk.applyI18n()` at the
  end of `applyI18n()`.
- **The page's click handler finds its own tabs by `.tz-tab`, never by `[data-tab]`:** the keyboard's tabs carry
  `data-tab` too, and a press on one would send the page back to Home.
- **`getFontFlags` tells the truth about the fonts.** With `trop: false` (or `nikkud: false`) the keyboard's tab says
  that the font does not have those marks.
- **Leave out a sample that the fonts cannot draw.** The browser would draw the missing characters in another font, and
  a teacher would take them for this one. Check the fonts' character maps (fontTools `getBestCmap()`), then hide the
  button in the page's own CSS, below the block's end marker, never by editing the block:
  `#tzPhrases [data-tp="trop"]{display:none;}`. Now hidden: *Mixed* on both TzviScript pages (no digits or Latin letters), *Trop* on
  Akoderf (no trope marks).
- **A new sample** goes in `TP_PHRASES` in every carrier at once, with its two `shared.phrases.*` strings, and is then
  checked against the fonts of every family page.
- **Carriers:** add the page to the lists in the marker comments of all four blocks, in every file that carries them,
  and compare the blocks by sha.

## Adding a page: the rest of the list

- **Fonts:** the `.ttf` downloads and the license file under `fonts/`. Make `.woff2` previews only if the license allows
  a converted copy (a Reserved Font Name does not). Name the fonts in `THIRD_PARTY_LICENSES.md`.
- **On the page:** the `@font-face` rules, `VARIANTS`, the zip's name, the title, description and structured data.
- **Strings:** the page's own as `<family>.*`; one that says the same thing on every page stays `tzviscript.*`.
- **Resources:** a `FONTS` entry with `href`, `nameKey`, `openKey` and `variants` in `resources.html`, in place of any
  cards the single fonts had.
- **Lists that name the pages:** the carriers of `ivritsuite-fonts`, the header icons and the two blocks above
  (`shared-components.md`), the CSP and splash lists in `ops.md`, and the index row in `CLAUDE.md`.
- **Its facts** (files, names, how it differs) as a section of `tzviscript-family-page.md`.
- **Then** the Definition of done in `CLAUDE.md`: locales, `sw.js`, sitemap, `llms.txt`, the checks. In the browser,
  press every sample button and type with the keyboard on Home and on a font's tab, light and dark, desktop and phone,
  English and Hebrew.
