# The TzviScript Family (Block) page

`tzviscript_family.html` previews the eight TzviScript Block fonts and offers them for download. It is reached from
the family card, first in the Resources font gallery (`resources.html?view=fonts`), and is in the sitemap. It is not
precached: the service worker keeps it once it has been opened. What every family page shares, and how to add one:
`fontfamily.md`.

- **Files.** `fonts/tzviscript-block/` holds each font as `.ttf` (the download) and `.woff2` (the preview, made from
  the same `.ttf` with fonttools), and one `LICENSE.txt` that names all eight. When a font changes, replace its `.ttf`, make its
  `.woff2` again, and put the same `.ttf` in the TzviScript repository (`fonts/block/`).
- **The list of fonts is in two places:** `VARIANTS` on the page, and the `variants` of the family entry in `FONTS` on
  `resources.html`. An added font also needs an `@font-face` and a `tzviscript.desc.*` string.
- **Names.** The tab labels are proper names, in English in both languages. `font` is the name the installed font
  shows in Word, which differs ("Ln" for Lined).
- **Tabs.** Home shows all eight and the zip of the family; each font's tab is in the address (`?font=solid-trace`).
- **Typing box.** The sample buttons and the on-screen Hebrew keyboard fill it (`fontfamily.md`). The *Mixed* sample is
  hidden: the fonts have no digits or Latin letters.
- **Downloads** are zips built in the browser from the `.ttf` files and the license. One file that fails to load fails
  the whole download, with a message.
- **Use in IvritSuite** saves a font to My Fonts under its installed name, with the shared `ivritsuite-fonts` block. My
  Fonts keeps ten, so past that it asks before the oldest are dropped, as the Resources gallery does.
- **The Resources card** is a `FONTS` entry with `href`: `renderFonts` draws it with `familyCardHtml`, and the preview's
  stepper skips it (`previewableFonts`).

## The TzviScript Cursive family page

`tzviscript_cursive_family.html` is the same page for the eight TzviScript Cursive fonts, the script-letter twins of
the Block ones: the same eight tabs and ids, so a fix to one page belongs in the other. What differs:

- **Files** are in `fonts/tzviscript-cursive/`, with their own `LICENSE.txt`, and the zip is `TzviScript-Cursive-Fonts.zip`.
- **Names.** Installed, the two lined trace fonts are "TzviScript Cursive SolidLnTrace" and "TzviScript Cursive
  GuideLnTrace", written without the spaces their Block twins have.
- **Strings.** Its own are `tzviscript_cursive.*` (name, tagline, lead, license); the rest are the `tzviscript.*` keys.
- **Its Resources card** comes right after the Block one, with `type: 'cursive'`, so the gallery's Cursive filter finds it.

## The Akoderf family page

`akoderf_family.html` is the same page for Akoderf, Cantor Yakov Hadash's font (Regular and Bold): the same tabs,
downloads and "Use in IvritSuite", so a fix to one page's script belongs in the other. It also differs:

- **No `.woff2`.** Its license reserves the name Akoderf, and a converted file is a modified one, so the previews use
  the `.ttf` downloads in `fonts/`.
- **English too.** The fonts have Latin letters and digits: each font's tab charts them, with a chart of the vowels,
  and the typing box and the samples take their direction from the text (`dir="auto"`). There are no trope marks, so the *Trop*
  sample is hidden and the keyboard's Trop tab says so.
- **Names.** Installed, the two are one font, Akoderf, and its bold; in My Fonts they are "Akoderf" and "Akoderf Bold",
  the names the gallery's own cards saved them under.
- **Strings.** Its own are `akoderf.*`; the ones that say the same thing on both pages are the `tzviscript.*` keys.
- **Its Resources card** is one column wide (`family-wide` is for a family of more than two).
