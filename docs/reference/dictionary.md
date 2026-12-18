# Dictionary — `hebrew_dictionary.html`

This file covers one part of the page: **the *Hide adult words* switch, the dictionary-only words and the word list
every tool reads**. The rest of the page (the filters, the everyday-spelling search, the Shoresh view, word lists) is
documented beside its code.

## Hide adult words

The dictionary's source data holds rude words — swearing, slurs, crude slang about sex and drugs — and adult words a
dictionary should still answer for (the names of private parts, of drugs, of sexual health), and three tools read it:
the dictionary, the Blend Generator's *Real Words* and the Flash Cards' whole-dictionary source (two of them print or
project what they draw, in front of a class). So the split is made **in the data, not in a page**:

| File | Read by | Holds |
|---|---|---|
| `data/hebrew_words.json` | the dictionary, the generator, the Flash Cards | every entry **except** the hidden and the dictionary-only ones; an ordinary word whose one stored meaning was a rude or adult sense shows its everyday meaning |
| `data/hebrew_words_dictionary_only.json` | the dictionary alone, at every page load | the dictionary-only entries, each with `at` (its place in its letter-count list as the dictionary shows it with the switch on: the hidden entries are not counted) |
| `data/hebrew_words_adult.json` | the dictionary alone, and only once the switch is unticked | the hidden entries, each with `at` (its place in its full list); `plain` — each ordinary word's earlier meaning (`was`) and what the dictionary shows for it while adult words are shown (`shown`); `emojis` — the hidden pictures, each with `at` |
| `data/hebrew_emojis.json` | the dictionary's and the Flash Cards' emoji modes, the generator's Matching | every picture except the hidden ones |

A worksheet or a deck therefore cannot draw a hidden or a dictionary-only word whatever its page does: the word is not
in the file it fetches. Neither other tool has, or needs, a switch. The reverse holds too: a word on neither list is in
the list those two tools draw from, so taking a word off both lists returns it to worksheets and decks as well as to the
dictionary. And a failure is harmless in the one direction that matters: without the dictionary-only file the
dictionary lacks those words for a visit, and no other page ever has them.

### The list — `source-data/adult-words.json`
The only hand-edited copy of both choices. `hide` names entries by their `word` exactly as the word list spells it (with
its vowels), under three headings that only organise the list for a reader; `dictionaryOnly` names entries the same
way, under five; `plain` gives an ordinary word its everyday meaning (`plain`, plus `pos` where that sense is another
part of speech, plus `shown` to replace the text the dictionary shows while adult words are shown — otherwise it is the
everyday meaning, ` / `, the earlier meaning); `emojis` names pictures by their emoji. A word stands under one section
only.

**The rule for `hide`, which the maintainer chose: rude words only** — swearing, slurs and rude slang, the most
explicit words about sex (sex acts, pornography) and drug slang.

**The rule for `dictionaryOnly`, which the maintainer chose too: the adult words the switch does not hide** — the
dictionary shows them, and no worksheet or deck may draw one. They are the words for private parts, the words of sex
education and sexual health (sexual intercourse, a condom, the sexually transmitted diseases), the standard names of
drugs (hashish, marijuana), the words about sexual violence, and the three entries the source dictionary itself labels
*vulgar* that were not among the words chosen for `hide`: פָאק, חְמָאר, שָׁגַל.

**Deliberately on neither list — every tool reads them:** words of Torah and halacha (adultery, forbidden relations, a
mamzer, a eunuch), the other words of the body and of health, words about identity, the two entries about suicide, and
mild insults (idiot, "go to hell"). A `plain` word is different again: an ordinary word whose one stored meaning was a
rude or adult sense keeps its entry and shows its everyday meaning (two words left visible, the root א־נ־ס and
בְּתוּלָה, carry a plainer wording the same way). Moving either line is a change of the list, never of a page — and it
is the maintainer's decision.

### The builder — `scripts/build-adult-words.mjs`
`node scripts/build-adult-words.mjs` makes the four data files agree with the list; `--check` writes nothing and
exits 1 when one differs (the improvement loop's close-out runs it). Each run first puts the full lists back together
— every dictionary-only entry at the place its `at` records, then every hidden entry at its own (the two `at`s count
in different lists, so the order matters), every plain word's earlier meaning restored — and then splits them again,
so:

- the result never depends on what the files held before, and an entry taken off the list returns to exactly where it
  was (an empty list reproduces the unsplit files byte for byte);
- **a hidden or dictionary-only entry is never put into, or taken out of, the word list or the emoji list by hand,
  and a plain word's everyday meaning is never changed there** — the next run would undo it; both are changes of the
  list. (A correction to such an entry's own text is made in its entry in its side file, which a run keeps.) Every
  other entry of the word list is still edited in place, as before;
- a listed word must name exactly one entry and stand under one section (the script stops otherwise), and the word
  list must be in the compact one-line form the script writes (its letter-count keys are not in number order, and the
  script keeps their order);
- a word list rebuilt whole (from its CSV, say) holds the side files' entries again, and the script stops rather than
  double them: set `words` in `data/hebrew_words_dictionary_only.json` to `{}`, and `words` and `plain` in
  `data/hebrew_words_adult.json` to `{}` (keep `emojis` — the hidden picture exists nowhere else), and run it again.

After a run that wrote a file: bump that file's `?v=` on every page that fetches it (`docs/reference/ops.md` → the
`/data/` cache), run `node scripts/build-kern-pairs.mjs --check` if the word list changed (the Font Maker's Common
pairs are counted from it), and bump `VERSION` in `sw.js`.

### The switch
A checkbox, **Hide adult words**, in the last row of the sidebar's Advanced panel (out of the way on a class device),
with a one-line hint. Its code is the block marked *Adult words* in the page's first script.

- **Ticked at every page load, and no part of the dictionary's state.** `getDictState()` does not carry it, so no
  share link, remembered search, preset, `.ivrit` file or account row does; it writes no localStorage key. A device
  somebody unticked it on hides the words again at its next visit, and a link copied while they were shown opens with
  them hidden. Anyone can untick it — it is a filter for a classroom, not a lock.
- **Unticked**, the page fetches `data/hebrew_words_adult.json` (once per page load; the service worker's `/data/`
  cache keeps it afterwards, so it then works offline too), adds the hidden entries to `ALL_WORDS` (`BASE_WORDS` is
  the list as loaded — the word list with the dictionary-only entries — and is never changed), shows each plain word's
  `shown` text, adds the hidden pictures to the emoji list at their places, and re-derives what is computed once over
  the list (`dictReindex`: the alphabetical ranks, the theme counts, the Shoresh view's two root indexes). A chip,
  *Showing adult words*, stands above the results in the Words and Emojis views, and the toolbar's Reset filters
  shows.
- **Ticked again**, they leave at once: by the checkbox, the chip's ✕, *Reset all* or Reset filters. Hidden entries
  leave the Bulk Copy picks; a plain word picked there is written again with its everyday meaning.
- **A file that cannot be fetched** (offline, never fetched before) ticks the box again and says so under it and
  through the page's live region — the page never claims to show what it could not load. A later untick tries again.
- Unticked before the word list has arrived, the entries join when it does (`finishLoad` syncs).

### The dictionary-only words
The block marked *Dictionary-only words* in the page's first script.

- **Loaded with the word list, at every page load.** `loadWordCorpus()` asks for both files at once and puts each
  dictionary-only entry back at its `at`, so the list the dictionary shows is in the order it had before the split;
  each such entry carries `dictOnly`, and its card `data-dict-only`. They are part of `BASE_WORDS` (the list the switch
  adds the hidden entries to), found, filtered, sorted and printed like any other word.
- **A file that cannot be fetched changes nothing but those words.** The small file has normally arrived long before
  the word list; one still on its way when the word list arrives is waited for a moment (`DICT_ONLY_WAIT`), then left
  out for that visit, and a late answer is ignored. The dictionary then shows the word list alone and says nothing —
  nobody is told that adult words are missing. *Try again* on a failed load asks for both files again.
- **The two bulk picks leave them out.** A word list, an Anki or Quizlet file or a copied text made from *Select page*
  or *Select all matching* feeds worksheets and decks, so neither button picks a dictionary-only word (the theme →
  word list button goes through *Select all matching*). A note under the buttons says how many the press left out and
  the live region speaks it after the count; it goes when the picks change, on *Clear*, on leaving Bulk Copy, and when
  other results are showing than the ones the press acted on. **A card's own box still picks such a word** — one
  deliberate click, as do the word window's two *Add* buttons — and a pick made that way survives the next press.
- **Both buttons act on the view that is showing.** The Words view's page stays in the document, hidden, while the
  Shoresh view shows a family: *Select page* picks only cards that are laid out, and *Select all matching* ticks a word
  card's box only when that word is picked.
- **Not covered, on purpose:** the dictionary's own *Print* prints what the screen shows; a word list a teacher saved,
  typed or imported is hers (a list holds its own words, and both tools print it whole); and a word list loaded as the
  dictionary's view shows its words as ordinary cards.

### What must stay true
`node scripts/loop/probes/S833-dictionary-hide-adult-words.mjs` holds the switch: the files against the list and
against the source's *vulgar* labels (it names the three such entries kept out of `hide`, so a word list rebuilt with
another one fails there until somebody decides about it), the rude terms no meaning of the main list may show, the
switch's every path (default, untick, re-tick, chip, both resets, Emojis, Shoresh — with a made-up hidden root, since
the list hides none —, state and reload, Bulk Copy, failure, loading, an early untick, the Hebrew interface), and that
the generator and the Flash Cards read the main list alone.
`node scripts/loop/probes/S833-dictionary-only-words-stay-off-worksheets.mjs` holds the dictionary-only words: the
files against the list, the dictionary's list and its order at load, the file refused, late and later than the wait,
*Try again*, the switch on top, both bulk picks and their note in the Words and Shoresh views (English and Hebrew), what
a saved list or an export then holds, and that the generator's and the Flash Cards' pools, wide open, hold none of them
and ask for neither side file. Run both after any change to the list, the builder, the four files, the switch or the
bulk picks; a change of a rule re-trues the first one's terms and its three names.

- A new tool that fetches `data/hebrew_words.json` or `data/hebrew_emojis.json` gets the safe list by fetching it; it
  must never fetch `data/hebrew_words_adult.json` or `data/hebrew_words_dictionary_only.json` (each probe's `fetchers`
  cell names the three pages — a new fetcher joins both).
- A new word added to the word list is on neither list by itself: a word that belongs on one is added to
  `source-data/adult-words.json` in the same change.
- A new way out of the dictionary for many words at once (another bulk pick, another export) leaves the
  dictionary-only words out the way the two buttons do, or goes through them.
- The switch must not become part of the state, a preset or a synced setting: a class device would then stay unticked.
