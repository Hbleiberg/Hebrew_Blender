# The TzviScript Family (Block) page

`tzviscript_family.html` previews the eight TzviScript Block fonts and offers them for download. It is reached from
the family card, first in the Resources font gallery (`resources.html?view=fonts`), and is in the sitemap. It is not
precached: the service worker keeps it once it has been opened.

- **Files.** `fonts/tzviscript-block/` holds each font as `.ttf` (the download) and `.woff2` (the preview, made from
  the same `.ttf` with fonttools), and one `LICENSE.txt` that names all eight. When a font changes, replace its `.ttf`, make its
  `.woff2` again, and put the same `.ttf` in the TzviScript repository (`fonts/block/`).
- **The list of fonts is in two places:** `VARIANTS` on the page, and the `variants` of the family entry in `FONTS` on
  `resources.html`. An added font also needs an `@font-face` and a `tzviscript.desc.*` string.
- **Names.** The tab labels are proper names, in English in both languages. `font` is the name the installed font
  shows in Word, which differs ("Ln" for Lined).
- **Tabs.** Home shows all eight and the zip of the family; each font's tab is in the address (`?font=solid-trace`).
- **Downloads** are zips built in the browser from the `.ttf` files and the license. One file that fails to load fails
  the whole download, with a message.
- **Use in IvritSuite** saves a font to My Fonts under its installed name, with the shared `ivritsuite-fonts` block. My
  Fonts keeps ten, so past that it asks before the oldest are dropped, as the Resources gallery does.
- **The Resources card** is a `FONTS` entry with `href`: `renderFonts` draws it with `familyCardHtml`, and the preview's
  stepper skips it (`previewableFonts`).
