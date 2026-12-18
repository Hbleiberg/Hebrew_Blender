# Dictionary — `hebrew_dictionary.html`

This file covers one part of the page: **the *Hide adult words* switch and the word list every tool reads**. The rest
of the page (the filters, the everyday-spelling search, the Shoresh view, word lists) is documented beside its code.

## Hide adult words

The dictionary's source data holds rude words — swearing, slurs, crude slang about sex and drugs — and three tools
read it: the dictionary, the Blend Generator's *Real Words* and the Flash Cards' whole-dictionary source (two of them
print or project what they draw, in front of a class). So the split is made **in the data, not in a page**:

| File | Read by | Holds |
|---|---|---|
| `data/hebrew_words.json` | the dictionary, the generator, the Flash Cards | every entry **except** the hidden ones; an ordinary word whose one stored meaning was a rude or adult sense shows its everyday meaning |
| `data/hebrew_words_adult.json` | the dictionary alone, and only once the switch is unticked | the hidden entries, each with `at` (its place in its full list); `plain` — each ordinary word's earlier meaning (`was`) and what the dictionary shows for it while adult words are shown (`shown`); `emojis` — the hidden pictures, each with `at` |
| `data/hebrew_emojis.json` | the dictionary's and the Flash Cards' emoji modes, the generator's Matching | every picture except the hidden ones |

A worksheet or a deck therefore cannot draw a hidden word whatever its page does: the word is not in the file it
fetches. Neither other tool has, or needs, a switch. The reverse holds too: a word that is not hidden is in the list
those two tools draw from, so narrowing the list returns words to worksheets and decks as well as to the dictionary.

### The list — `source-data/adult-words.json`
The only hand-edited copy of the choice. `hide` names entries by their `word` exactly as the word list spells it (with
its vowels), under three headings that only organise the list for a reader; `plain` gives an ordinary word its
everyday meaning (`plain`, plus `pos` where that sense is another part of speech, plus `shown` to replace the text the
dictionary shows while adult words are shown — otherwise it is the everyday meaning, ` / `, the earlier meaning);
`emojis` names pictures by their emoji.

**The rule for `hide`, which the maintainer chose: rude words only** — swearing, slurs and rude slang, the most
explicit words about sex (sex acts, pornography) and drug slang. **Deliberately not hidden:** words for body parts and
health (the sexual anatomy and the sexually transmitted diseases among them), sex education (sexual intercourse, a
condom), the standard names of drugs (hashish, marijuana), words about sexual violence, words of Torah and halacha
(adultery, forbidden relations, a mamzer, a eunuch), words about identity, and mild insults (idiot, "go to hell").
Three entries the source dictionary itself labels *vulgar* were not among the words chosen and stay visible too:
פָאק, חְמָאר, שָׁגַל. A `plain` word is different: an ordinary word whose one stored meaning was a rude or adult sense
keeps its entry and shows its everyday meaning (two words left visible, the root א־נ־ס and בְּתוּלָה, carry a plainer
wording the same way). Moving the line is a change of the list, never of a page — and it is the maintainer's decision.

### The builder — `scripts/build-adult-words.mjs`
`node scripts/build-adult-words.mjs` makes the three data files agree with the list; `--check` writes nothing and
exits 1 when one differs (the improvement loop's close-out runs it). Each run first puts the full lists back together
— every hidden entry at the place its `at` records, every plain word's earlier meaning restored — and then splits them
again, so:

- the result never depends on what the files held before, and an entry taken off the list returns to exactly where it
  was (an empty list reproduces the unsplit files byte for byte);
- **a hidden entry is never put into, or taken out of, the word list or the emoji list by hand, and a plain word's
  everyday meaning is never changed there** — the next run would undo it; both are changes of the list. (A correction
  to a hidden entry's own text is made in its entry in `data/hebrew_words_adult.json`, which a run keeps.) Every other
  entry of the word list is still edited in place, as before;
- a listed word must name exactly one entry (the script stops otherwise), and the word list must be in the compact
  one-line form the script writes (its letter-count keys are not in number order, and the script keeps their order).
- a word list rebuilt whole (from its CSV, say) holds the hidden entries again, and the script stops rather than double
  them: set `words` and `plain` in `data/hebrew_words_adult.json` to `{}` (keep `emojis` — the hidden picture exists
  nowhere else) and run it again.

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
  the main list as fetched and is never changed), shows each plain word's `shown` text, adds the hidden pictures to the
  emoji list at their places, and re-derives what is computed once over the list (`dictReindex`: the alphabetical
  ranks, the theme counts, the Shoresh view's two root indexes). A chip, *Showing adult words*, stands above the
  results in the Words and Emojis views, and the toolbar's Reset filters shows.
- **Ticked again**, they leave at once: by the checkbox, the chip's ✕, *Reset all* or Reset filters. Hidden entries
  leave the Bulk Copy picks; a plain word picked there is written again with its everyday meaning.
- **A file that cannot be fetched** (offline, never fetched before) ticks the box again and says so under it and
  through the page's live region — the page never claims to show what it could not load. A later untick tries again.
- Unticked before the word list has arrived, the entries join when it does (`finishLoad` syncs).

### What must stay true
`node scripts/loop/probes/S833-dictionary-hide-adult-words.mjs` holds all of it: the files against the list and
against the source's *vulgar* labels (it names the three such entries left visible, so a word list rebuilt with
another one fails there until somebody decides about it), the rude terms no meaning of the main list may show, the
switch's every path (default, untick, re-tick, chip, both resets, Emojis, Shoresh — with a made-up hidden root, since
the list hides none —, state and reload, Bulk Copy, failure, loading, an early untick, the Hebrew interface), and that
the generator and the Flash Cards read the main list alone. Run it after any change to the list, the builder, the
three files or the switch; a change of the rule re-trues its terms and its three names.

- A new tool that fetches `data/hebrew_words.json` or `data/hebrew_emojis.json` gets the safe list by fetching it; it
  must never fetch `data/hebrew_words_adult.json` (the probe's `fetchers` cell names the three pages — a new fetcher
  joins it).
- A new word added to the word list is not on the list by itself: a word that belongs there is added to
  `source-data/adult-words.json` in the same change.
- The switch must not become part of the state, a preset or a synced setting: a class device would then stay unticked.
