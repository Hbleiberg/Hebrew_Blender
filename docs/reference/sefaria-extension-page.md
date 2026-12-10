# The Sefaria Enhancement Suite page

`sefaria_enhancement_suite.html` is the page of the Sefaria Enhancement Suite, a browser extension that adds
optional reading tools to Sefaria. The extension is a separate project with its own repository
(`Hbleiberg/Sefaria-Enhancement-Suite`); this site carries only this page about it.

## In search, off the hub's grid

The page is listed for search: `index, follow`, a `<url>` block in `sitemap.xml` (so `llms.txt` lists it among
the other pages, from its `<title>` and description), and its own structured data. It deliberately stays off the
hub's grid: no tile and no `ItemList` entry on `index.html`, no footer link, and not in `sw.js` `CORE_ASSETS` (it
is a page about an extension, not a tool somebody needs offline).

What search reads, and what has to stay in step:

- **`<title>` and the description** name the extension, say "browser extension" and name IvritSuite (`ops.md` →
  *Search snippets*). A change to either means `node scripts/update-llms-txt.mjs`.
- **The structured data** is three blocks: the `BreadcrumbList`, a `SoftwareApplication` (the extension: free,
  its store address as `installUrl`, its pictures as `screenshot`) and a `FAQPage`. No rating or review is ever
  written there unless a store shows one.
- **Questions and answers** (`#faq`, `.ses-faq`, the `ses.faq.*` rows) is the visible twin of the `FAQPage`
  block: the same questions and answers, word for word, in the same order. The section is open text, not
  fold-outs: this is a page to read, not a tool.
- **The stores are named in five places:** `SES_STORES`, the FAQ's third answer (`ses.faq.a3` and its JSON-LD
  twin), the `SoftwareApplication` block (`operatingSystem`, `installUrl`, `sameAs`), the social card's
  "Free for Chrome and Firefox", and the home page's What's-new line (`home.whatsnew.item_ses`). When another
  store publishes the extension, all five change together.
- **The social card** is `og-ses.png` (1200×630, `?v=N` in the `og:image`, `twitter:image` and
  `SoftwareApplication.image` addresses): the lockup, the extension's icon and name, a crop of
  `ses/vowel-colors.png`, the five tools and the independence sentence. It shows no Sefaria logo.
  The gold pill names the stores (Fira Sans Bold 24px in navy on `#c9922a`, 58px tall, 30px of padding each
  side, starting 44px from the left edge); a new label is drawn over the old one and nothing else on the card
  changes.
- **Each picture has its own description** (`alt`, the `ses.shots.alt.*` rows): the English is in the markup
  for a crawler, and `applyI18n` sets the description in the UI's language from the picture's `data-alt-key`.
- **One paragraph links out to the two trainers** (`ses.class.also`), under the two side-by-side sections.

## Linked from three places

The site points to it from three places, and from nowhere else:

- **The home page's What's-new card** (`index.html`, `whatsNewInit`; `storage-and-backup.md`): the current
  announcement is the extension, and the card's "Show me" opens this page.
- **The trainers' one-time card** (`torah_trainer.html`, `tefillah_trainer.html`): the shared `ses-promo` block
  (`shared-components.md` → *The extension card*).
- **The trainers' More tab**: a section of the settings drawer (`data-set="ses"`, after About & FAQ) with the
  extension's logo (`ses/icon.svg`, sized by the card's `.sesp-icon` rule), one sentence and a link.

The card and the More section share the `shared.ses.*` strings; the product name in them is not translated.

## What the page holds

- **The header and the footer** are the suite's own (the shared header-icons block, the header gap, the navy
  footer with no tool list). The title is the extension's name and the tagline is "Text Study Redesigned".
- **The store links.** `SES_STORES` in the page's script holds one address per store (`chrome`, `edge`,
  `firefox`), empty until that store has published the extension. A filled `https://` address shows that
  store's link; while all three are empty the page shows the "coming soon" bubble instead, and one line under
  the links names what is still coming: Edge and Firefox while Chrome's alone is filled (`ses.hero.soon_rest`),
  Edge once Chrome's and Firefox's are (`ses.hero.soon_edge`).
- **Chrome's link is Google's badge** (`ses/chrome-web-store-badge.png`, Google's own bordered file from its
  Chrome Web Store branding page, unmodified, shown 60px tall with its proportions kept). Google's rules for
  it: nothing changed but the size, it links to the extension's own store page, it is not the main element of
  the page, and it is used only while the extension is in the store. The picture's words are not translated
  (the badge may not be altered); the link's name is `ses.get.chrome_badge`.
- **Firefox's link is Mozilla's badge** (`ses/firefox-get-the-addon.svg`, the "Get the add-on" button from
  Mozilla's Extension Workshop page on promoting an extension, unmodified, at its drawn 172×60px, so it stands
  as tall as Chrome's). Mozilla asks only that it links to the extension's listing on addons.mozilla.org. Its
  words are not translated either; the link's name is `ses.get.firefox_badge`. Edge's link is a plain navy
  button until that store's own badge is wanted.
- **The example card** (`.ses-card`) is drawn in HTML, not a picture: Genesis 1:1 in Ezra SIL (`fonts/`), each
  letter in the color of its vowel, one word lit, the transliteration and a small player bar. Its colors are
  fixed (it is a picture of a light page in both themes) and are the extension's own default palette, so a
  change of that palette in the extension is a change here. The verse and the transliteration are content and
  are not translated; the card is one image to a screen reader (`role="img"`, `ses.demo.aria`).
- **The pictures** are `ses/*.png`, 1280×736: screenshots of the extension on Sefaria's Genesis 1, cropped
  below Sefaria's own site bar, so no Sefaria logo is in them. Each is lazy-loaded with its size stated and
  carries `?v=N`; a replaced picture bumps that number and `sw.js` `VERSION` (static media is cache-first).
  They are shown one at a time in a carousel (`.ses-car`), the settings list first, each with its caption
  under it, and one line under the carousel names the text and the translation.
- **The carousel** is the browser's own sideways scroller with snap points (`.ses-car-view`, focusable, named
  by `ses.shots.region`), so a swipe, a trackpad and the arrow keys move it with no script, and in the Hebrew
  UI it runs right to left by itself. The page's script only shows and wires the row under it: a Previous and
  a Next button (the shared `hi-arrow`, which the shared block flips in Hebrew) and one dot per picture, built
  from the figures. An `IntersectionObserver` keeps the dots and the buttons in step with the picture that is
  showing; a press reads the picture's number and caption out through an `aria-live` line (`ses.shots.status`);
  at the first and the last picture the button with nowhere to go is `aria-disabled`. Nothing advances by
  itself (no timer). Until the script has run the controls stay hidden and the scroller keeps its scrollbar
  (`.is-js` hides it). On paper the pictures follow one another with no controls. A new picture is one
  more `<figure>` in the scroller; the dots and the counts follow.
- **"Made for the classroom" and "Sefaria keeps working"** sit side by side (`.ses-pair`) on the page's full
  width, and stack up to 820px, the width at which the top of the page becomes one column too. The sections
  after them stay in the reading column (`.ses-prose`).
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
English and Hebrew, light and dark, a desktop, a tablet and a phone, with no sideways scroll. A clipped full-page
screenshot draws the carousel at the wrong place in Hebrew although its measured position is right: photograph
it in a viewport tall enough to hold it instead.
