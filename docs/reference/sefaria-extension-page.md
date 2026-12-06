# The Sefaria Enhancement Suite page

`sefaria_enhancement_suite.html` is the page of the Sefaria Enhancement Suite, a browser extension that adds
optional reading tools to Sefaria. The extension is a separate project with its own repository
(`Hbleiberg/Sefaria-Enhancement-Suite`); this site carries only this page about it.

## Unlisted

The page is unlisted (`ops.md` → *An unlisted page*): `noindex, follow`, no `<url>` block in `sitemap.xml`, no
tile or link on `index.html` or in any footer, and not in `sw.js` `CORE_ASSETS`. It is reached by its address.
Launching it is that section's list, in reverse.

## What the page holds

- **The header and the footer** are the suite's own (the shared header-icons block, the header gap, the navy
  footer with no tool list). The title is the extension's name and the tagline is "Text Study Redesigned".
- **The store links.** `SES_STORES` in the page's script holds one address per store (`chrome`, `edge`,
  `firefox`), empty until that store has published the extension. A filled `https://` address shows that
  store's button; while all three are empty the page shows the "coming soon" line instead.
- **The example card** (`.ses-card`) is drawn in HTML, not a picture: Genesis 1:1 in Ezra SIL (`fonts/`), each
  letter in the color of its vowel, one word lit, the transliteration and a small player bar. Its colors are
  fixed (it is a picture of a light page in both themes) and are the extension's own default palette, so a
  change of that palette in the extension is a change here. The verse and the transliteration are content and
  are not translated; the card is one image to a screen reader (`role="img"`, `ses.demo.aria`).
- **The pictures** are `ses/*.png`, 1280×736: screenshots of the extension on Sefaria's Genesis 1, cropped
  below Sefaria's own site bar, so no Sefaria logo is in them. Each is lazy-loaded with its size stated and
  carries `?v=N`; a replaced picture bumps that number and `sw.js` `VERSION` (static media is cache-first).
  A caption says what each shows, and one line under them names the text and the translation.
- **The privacy section** (`#privacy`) is the extension's privacy policy, and the address a store listing
  gives for it. Its source is `PRIVACY.md` in the extension's repository: when that file changes, the
  `ses.privacy.*` rows change with it, in English and Hebrew. The line under it sends a reader to
  `privacy.html` for what this site itself stores.
- **The independence statement** (`ses.independent`) stays on the page: the extension is not affiliated with,
  endorsed by, or produced by Sefaria. The page shows no Sefaria logo.

## Text

Every string is a `ses.*` row in `locales/ui-strings.csv`. The extension's name is one row, `ses.name`, used
by the header title and the page's `<h1>`, and it is the same in both languages; `<title>`, the meta
description and the JSON-LD name it too (SEO text, not translated). The store's name may still change, and
those are the places to change it. In Hebrew, "Sefaria" stays in Latin letters, as elsewhere on the site.

## The header's gates

The title is longer than a tool page's, so the buttons take a row of their own up to 780px (790px under a
finger): the widths at which the one-row header is taller than the two-row one, measured in the real UI
fonts. Re-measure when the title, the tagline or a header control changes, then run
`node scripts/smoke-kintsugi.mjs --only sefaria_enhancement_suite.html`.

## Checks

`node scripts/check-i18n.js`, `node --experimental-vm-modules scripts/check-inline-js.mjs`,
`node scripts/build-kintsugi.mjs --check`, the kintsugi smoke above, and the Playwright recipe (`ops.md`):
English and Hebrew, light and dark, a desktop, a tablet and a phone, with no sideways scroll.
