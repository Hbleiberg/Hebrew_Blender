# Classroom Dashboard — reference

> Binding rules live in `CLAUDE.md`; this file is how the dashboard's UI systems work (several are copied by the other tools).

## Dark Mode (`classroom_dashboard.html`)

### No-flash IIFE
A small inline `<script>` at the top of `<head>` adds `dark-early` to `<html>` before the page renders.
It is **OS-aware** (suite-wide): an explicit saved choice always wins, and when there is no
saved preference it falls back to `prefers-color-scheme: dark`.
```js
(function(){try{var s=localStorage.getItem('hebrewBlender_darkMode');if(s==='1'||(s===null&&window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches)){document.documentElement.classList.add('dark-early');}}catch(e){}})()
```
The CSS selector `html.dark-early body, body.dark` applies the dark token overrides for both the initial
load and runtime toggle. The page's on-load init must use the **same** OS-aware condition (otherwise a
`dark-early` `<html>` with a light-only init would flash to light). `classroom_dashboard.html` and
`hebrew_blend_generator.html` carry an equivalent multi-line form of this IIFE. Every dark toggle also
carries `aria-pressed` (synced in both `toggleDark` and the on-load init), and the icon-only toggles
carry `aria-label="Toggle dark mode"`.

### CSS tokens (light → dark)
```css
:root {
  --navy: #1a2744;   --navy-deep: #0d1220;
  --gold: #c9922a;   --gold-light: #f0d080;
  --cream: #fdf8ef;  --warm-gray: #e8e0d0;
  --text: #1a2744;   --muted: #6b6050;
  --border: #c8bfa8; --white: #ffffff;
  --heb-font: 'Frank Ruhl Libre', serif;
}
html.dark-early body, body.dark {
  --gold: #e0a832;   --gold-light: #f5d97a;
  --cream: #161c2a;  --warm-gray: #1e2535;
  --text: #dde4f0;   --muted: #8a94a8;
  --border: #2a3349; --white: #1e2535;  /* ← dark surface color, NOT white */
}
```

### Key pitfall: `--white` is NOT white in dark mode
`--white` becomes `#1e2535` (dark surface). Any text using `color: var(--white)` on a navy background will be **invisible** in dark mode.

**Rule:** Use `color: #fff` (literal) for text that sits on `--navy` / `--navy-deep` surfaces (headers, panel titles, buttons). Reserve `var(--white)` for backgrounds only.

### Toggle function
```js
function toggleDark() {
  document.documentElement.classList.remove('dark-early');
  document.body.classList.toggle('dark');
  const isDark = document.body.classList.contains('dark');
  localStorage.setItem('hebrewBlender_darkMode', isDark ? '1' : '0');
  const _db = document.getElementById('darkBtn');
  _db.textContent = isDark ? '☀️' : '🌙';
  _db.setAttribute('aria-pressed', isDark ? 'true' : 'false');   // toggle exposes on/off state (suite-wide)
  if (settings.colorCodeNikkud) { updateDateTimeDisplay(); renderDaysList(); renderWeather(); }
}
```
After toggling, any nikkud-colorized content must be re-rendered because `getNikudColor()` reads `document.body.classList.contains('dark')` at call time.

**Every control that changes how nikkud shows repaints every Hebrew surface, the script-built ones included.** The
form's `refreshAll` (Show nikkud, Color-code nikkud, the colour mode) and the four colour paths (a vowel's picker,
Reset, the scheme buttons, the colour-coded dark toggle) each end with `updateColTitles()` and
`renderStudentPicker()` after the date, the days and the weather — the four Hebrew column titles and the Student
Picker's name chips are built through `hebDisplay` / `pickerNameHTML` once and would otherwise keep the old
display until a reload. A new surface that draws Hebrew through `hebDisplay` joins these five sites.

---

## Hebrew Font UI (`classroom_dashboard.html`)

### `HEB_FONTS` array
Each entry: `{ section, name, family, load }`. `load` is `null` for pre-loaded fonts, or:
```js
{ type: 'gfonts', url: 'https://fonts.googleapis.com/...' }
{ type: 'face',   css: '@font-face { ... }' }
```
Sections: `'Block'` (8 fonts) and `'Cursive'` (5 fonts).

### `loadHebFont(font)`
Injects a `<link>` (gfonts) or `<style>` (@font-face) into `<head>`. Deduplicates by element ID derived from `font.name`. Called at init for all fonts (preloads them) and again on selection.

### `initFontSelector()`
Builds the font picker UI inside `#fontOptions`. Groups fonts under section headers (`Block Fonts` / `Cursive / Script`). Each button shows:
- A preview span styled with `font.family` displaying `אֶרֶץ`
- The font name

Frank Ruhl Libre is the default font (`settings.hebFont` default). Its button appends the `shared.fonts.default_marker` tag (`[DEFAULT]`) in small muted text after the name, as a `.font-opt-default` span — the generator's and dictionary's class, whose dark rule (`#adb6c9`) keeps it readable on the dark active plate, where `--muted` is not (the Torah Trainer's picker carries the same class):
```js
`${font.name}${font.name === cfg.defaultName ? ' <span class="font-opt-default">' + ivEsc(I18n.t('shared.fonts.default_marker')) + '</span>' : ''}`
```

### `setHebFont(name)`
```js
function setHebFont(name) {
  const f = HEB_FONTS.find(x => x.name === name) || HEB_FONTS[0];
  settings.hebFont = f.name;
  loadHebFont(f);
  document.documentElement.style.setProperty('--heb-font', f.family);
  document.querySelectorAll('.font-opt').forEach(el =>
    el.classList.toggle('active', el.dataset.fontName === f.name));
}
```
The active font is applied via the CSS custom property `--heb-font` on `:root`. All Hebrew text elements use `font-family: var(--heb-font)`.

---

## Nikkud Color Coding UI (`classroom_dashboard.html`)

### Constants

**`NIKUD_CHAR_TO_KEY`** — maps Hebrew nikkud characters to semantic color keys:
```js
{ 'ָ':'a','ַ':'patah','ֲ':'hpatah','ֳ':'hkamatz',
  'ֶ':'e','ֱ':'hsegol','ֵ':'tzere','ִ':'i',
  'ֹ':'o','ֻ':'u','ְ':'sh' }
```
Vav + holam (`וֹ`) → `'vcholam'` and vav + dagesh (`וּ`) → `'shuruk'` are handled as special cases in `colorizeHebrew()`.

**`NIKUD_DEFAULTS_LIGHT` / `NIKUD_DEFAULTS_DARK`** — default colors per key for each mode:
```js
// light                          // dark
a:'#0099bb'  patah/hpatah/hkamatz  a:'#33ccee'
e:'#cc3333'  hsegol                e:'#ee5555'
tzere:'#7777aa'                    tzere:'#aaaadd'
i:'#228833'                        i:'#44cc66'
o:'#bb8800'  vcholam               o:'#ddaa00'
u:'#3355cc'  shuruk                u:'#6688ff'
sh:'#8833bb'                       sh:'#bb66ee'
```

**`VOWEL_COLOR_DEFS`** — ordered list of `{ key, name, example }` used to build the color picker rows. 13 entries (kamatz through shva), including vav-holam and shuruk.

### `getNikudColor(key, paper)`
```js
function getNikudColor(key, paper) {
  // a valid hex override (what the colour picker produces) wins
  return activeNikudDefaults(!paper && document.body.classList.contains('dark'))[key] || '#888';
}
```
Checks `settings.nikudColorOverrides` first (user customizations), then falls back to the scheme's light/dark defaults;
`paper` asks for the light palette whatever the theme, and a third argument `onDark` the dark palette whatever the theme
(text on a ground that is dark in both themes).

### `colorizeHebrew(text, mode)`
Walks the string character by character. For each Hebrew letter, collects the following nikkud marks, determines the color key (with special-case logic for vav-holam and shuruk; skips bare dagesh), then wraps the letter+marks in a `<span>`:
- `'letter'` mode → `style="color:…"`
- `'highlight'` mode → `style="background-color:…50"` (50 = 31% opacity hex)
- `'underline'` mode → `style="text-decoration:underline solid …"`

Each span also carries a `nik-lt` / `nik-hl` / `nik-ul` class and `--nik-paper` (the syllable's light-palette colour, or
the override), read only by the print block: paper takes the light palette from either theme, and Highlight, a tint the
print dialog drops by default, prints as the Underline mode's line (the dictionary's and the generator's shape).

### `hebDisplay(s)`
```js
function hebDisplay(s) {
  if (!settings.showNikkud) return stripNikkud(s);
  if (settings.colorCodeNikkud) return colorizeHebrew(s, settings.colorCodingMode);
  return s;
}
```
Single entry point for all Hebrew text rendering. Call this everywhere instead of using the raw string.
`hebDisplay(s, true)` passes `onDark` through `colorizeHebrew(text, mode, onDark)`: the board's column titles and the
video panel's label sit on the navy bands, dark in both themes, so `updateColTitles()` asks for the dark palette there
(the light palette measured 2.3:1 on them). On a coloured day plate (`.day-item.colored`, `colorDays` on) the day name
and its badge words take the plate's own ink instead of the vowel colours — a screen-only rule beside `.ink-dark` that
neutralizes `.nik-lt` / `.nik-hl` / `.nik-ul` there (the maintainer's choice: two taught colour conventions on top of
each other left most syllables under 3:1); paper keeps the colour-coding through the print block's `--nik-paper`.

### `initColorPickers()`
Dynamically builds `<div class="color-pick-row">` entries inside `#colorPickerList`. Each row: example glyph · vowel name · `<input type="color">`. On `input` event, writes to `settings.nikudColorOverrides[key]` and re-renders all Hebrew content.

### `resetNikudColors()`
Clears `settings.nikudColorOverrides = {}` then calls `initColorPickers()` (which re-reads defaults) and re-renders if color coding is active.

### Settings keys
```js
showNikkud: true,          // strip all nikkud when false
colorCodeNikkud: false,    // enable color coding
colorCodingMode: 'letter', // 'letter' | 'highlight' | 'underline'
nikudColorOverrides: {},   // key → hex string
```
When toggling `colorCodeNikkud` on, always call `initColorPickers()` to populate the picker inputs with current colors.

---

### Panel-width lock (`settings.lockPanelWidths`)
An opt-in teacher guard, off by default: **Settings → Display Options → Lock panel widths**.
`applyPanelWidthLock()` puts `body.widths-locked` on, flips every `.sbr-split` to
`aria-disabled="true" tabindex="-1"` with the locked tooltip, and blurs a focused handle; one
capture-phase document listener (`pointerdown`/`click`/`dblclick`/`keydown`) swallows the
interaction before the handle's own listeners see it — **the shared sidebar-resize block is never
forked or modified**, and the mounts keep serving their stored widths. `click` is in that list so
a press on the drawer's edge handle still can't fall through to the backdrop's click-to-close.
Being a `settings` field it rides presets, share codes and `.ivrit` files; `applyI18n` re-calls
the apply so a language switch can't restore an unlocked tooltip on a locked seam.

### The board on paper
On screen a rail (`.zone-col`) is a column flex box of cards and each card (`.dash-col`) is a column flex box that clips
for its rounded corners. In the print block a rail is a plain block, its cards spaced by margins (with the same negative
margin on the rail, so a hidden last card leaves no hole), and in the below zone — whose `display` is an inline style
`updateDashboardGrid` writes — the card is the block. Keep it that way: Chrome sizes a flex box nested in a flex box
before it breaks the page, so a block that `break-inside: avoid` moves to the next sheet would be cut off by its card
(`display: grid` on the rail does not help). A card's title carries `break-after: avoid`, so it follows a block that moves
to the next sheet, and the picker's body — a column flex box on screen, which breaks before whatever its title asks — is a
plain block on paper for the same reason. The picker card prints its class switcher as the class's name, leaves out
its round and attendance buttons and the empty card's *Edit classes…*, and lets a long class run past the screen's
scrolling box. The week sheet's time cells drop their ground on paper: on screen it hides
the cells scrolling under the sticky column, and the dark theme's is a literal the print remap does not cover.

## Settings drawer (`classroom_dashboard.html`)

`#settingsModal` is still the overlay it was — `#settingsBackdrop` (a click closes), the `_settingsTrapKey` →
`_trapTabWithin` focus trap (Tab wraps inside; a roving `tabindex="-1"` tab and an unchecked radio are neither end
of the loop — the two filters also guard the first-run card and the student-picker overlay, which share the trap),
Escape from the page's global keydown handler, focus back to the opener on close, the shared `sidebar-resize` handle
`#settingsResize` (`--drawer-w`, written on the drawer itself — see [Resizable panels](#resizable-panels-sidebars-drawers-rails--shared-component))
and the drawer's own dark toggle `#drawerDarkBtn` — but nothing inside it collapses any more: the thirteen
collapsible `.panel`s behind *Expand all menus / Collapse all menus* became **seven tabs of flat sections**, the
Torah Trainer's drawer idiom (itself the Trope Tutor's Settings tab inside a drawer), copied rather than reinvented.

### Structure
| Element | Role |
|---|---|
| `.settings-backdrop` | Full-screen dark overlay; click closes the drawer |
| `.settings-modal` | The drawer (`width: var(--drawer-w, 380px)`, `max-width: 92vw`), slides in via `transform: translateX`; `role="dialog" aria-modal="true"` |
| `.settings-header` | Navy bar: the shared `hi-gear` + `dashboard.settings.header`, the dark toggle, the close button (`#fff` text, never `var(--white)`) |
| `.tt-tabs` | The tab strip — a sibling of the body, so it stays put while the body scrolls; `role="tablist"` (`dashboard.tabs.aria`) |
| `.settings-body` | Scrolls; holds the seven `.tt-tabpanel`s |

`openSettings()` commits an in-place board edit first, remembers the opener, adds `.open` to backdrop and drawer,
arms the trap, calls **`setSettingsTab('display')`** — every open starts on Display, no tab memory, no new key — then
`syncFormToSettings()` and focuses the close button. `closeSettings()` reverses it and `saveSettingsToStorage()`.

### The tab strip
- **`TT_TAB_IDS`**: `display` / `calendar` / `weather` / `class` / `text` / `presets` / `more` → `#dashTabDisplay` …
  `#dashTabMore`. Each is a `role="tab"` button carrying an inline SVG from the shared header-icons set over its
  label on a `.hi-lbl` span keyed `dashboard.tabs.<name>` — the `data-i18n` stays on the span, never on the button
  (`applyStaticI18n` would replace the SVG). Glyphs, in order: `hi-layout` (new, markup only — a board with a header
  bar and a side column), `hi-calendar`, `hi-weather` (new, markup only — a sun behind a cloud), `hi-group`,
  `hi-pencil`, `hi-bookmark` (copied from the hub), `hi-gear`.
- **CSS.** `.settings-modal .tt-tab` stacks icon above label (0.7rem, 700), `.hi-btn` still supplying the alignment;
  `.tt-tabs` is a container (`container-type: inline-size`) and two `@container` steps placed *after* the base rule
  (same specificity — source order decides) shrink the label to 0.6rem at 345px or narrower and 0.58rem at 318px or
  narrower — the drawer is resized by hand, so a viewport query would be the wrong lever, and a browser without
  container queries keeps the ellipsis. Measured headless in the sandbox's fallback font: at the 380px default each
  tab has ~53px and the longest labels need 48px ("Calendar") and 45px ("מזג אוויר"); a 360px phone gives a 330px
  strip (0.6rem: 41px / 38px) and the 320px minimum a 319px strip (0.58rem: 40px / 37px) — no label ellipsizes at
  any of the three, in either language. The tab has no transition, so there is nothing to neutralize under reduced
  motion (the old `.panel-title::after` arrow left that list).
- Each tab `aria-controls` one `.tt-tabpanel` (`#dashTabPanel<Name>`, `role="tabpanel"`, `aria-labelledby` its
  tab, `hidden` unless selected).

### Sections
A section is a flat `.tt-set` carrying `data-set="<key>"` — the key is the old panel key — under a
`h3.tt-set-title` (serif over a hairline rule, `tabindex="-1"` so it takes programmatic focus without joining the
Tab loop) keyed by the old `dashboard.settings.panel_*` string; a group inside one is a `.tt-set-sub` label (the
former `.sub-section-hdr`s: *English Date* / *Hebrew Date* / *Time*, *Schedule Sync Options*, *Hebrew Font*).
`.tt-set hr` keeps the rule the panels drew between groups; `.tt-set details > summary:hover` the FAQ rows' underline.
The sixteen sections by tab (`TT_SECTION_TAB`):
- **Display** — `display` (Display Options; keeps `id="displayPanel"`).
- **Calendar** — `datetime`, `dow`, `omer` (last; keeps `id="omerSettingsPanel"` and its inline `display:none` —
  `updateOmerDisplay()` shows the section only during the Omer, so out of season the tab holds two sections).
- **Weather** — `location` (the first-run card captures location on its own, so first-run never needs this tab; the
  Shabbat-times hint on the Calendar tab, `dashboard.days.shabbat_location_hint`, points here), `weather`.
- **Class** — `timer`, `picker`.
- **Text** — `dashtext`, `intermission` (Intermission screen: the mini rendering `#intermissionPreview` and its three
  buttons — *Presenter sheets* below; the hidden `#engFontUploadInput` follows it, outside both toolbar copies),
  `hebrew`.
- **Presets** — `presets` (keeps `id="presetsPanel"`: the tour's Quick-start step and `scripts/smoke-sync.mjs` read
  it), `schedule` (keeps `id="schedulePanel"`, the tour's target).
- **More** — `backup` (`dashboard.settings.panel_backup`: the `.ivrit` engine's standard markup with its inline
  `<style>`, which used to sit at the end of Presets under an `<hr>` — every control id is unchanged), `cloud`
  (`dashboard.settings.cloud_head`, "Your account"; hosts `#cloudSavesPanel`, where `IvritSaves.attach({ status })`
  mounts the shared account status line), `about`.

### One writer, two openers
`setSettingsTab(name)` is the only writer of tab state — `aria-selected`, the roving `tabIndex` (the selected tab
alone is in the Tab sequence), `hidden` on every tab panel, and `.settings-body` scrolled to the top; an unknown
name reads `display`. `openSettingsAtPanel(key)` opens the drawer, maps the section key through `TT_SECTION_TAB`,
scrolls the section to the top of the body and focuses its heading, so the next Tab enters the section's controls.
Its caller: `scripts/smoke-tools.mjs` (`'cloud'`) — the chip's menu no longer opens a
section. The tour's three drawer steps target controls, not sections, so their
`reveal` calls `_tourOpenDrawer()` then `setSettingsTab('display')` (Move panels) or `setSettingsTab('presets')`
(Quick-start layouts, Schedule Sync); `tourEnd` closes a drawer it opened and restores nothing else — the drawer
reopens on Display anyway.

### Keyboard
The tablist's keydown handler (in `wireFormListeners()`) is the Trope Tutor's: Left/Right move by **visual**
direction (the strip mirrors in the Hebrew UI, so under `dir="rtl"` the keys swap), Home/End, wrapping, and moving
focus activates the tab (automatic activation). Tab inside the drawer is the trap's.

### Retired
The shared panel-collapse memory block, `PANEL_MEM_CFG`, `expandAllMenus` / `collapseAllMenus`, `_syncPanelHdrAria`,
the tour's `_tourExpandPanel` and `panelsCollapsed` in `DEFAULTS` are gone — an older blob's map rides along unread
through `ivritSafeAssign`, and the cloud row's `*Collapsed` omit still covers the board columns' and video panel's
own `dowCollapsed` / `weatherCollapsed` / `timerCollapsed` / `pickerCollapsed` / `videoCollapsed`. The `.panel*` CSS
is gone with them. What stays: the `.sub-section*` CSS and `initSubSectionCollapse()` (through `_wireCollapseHdr`,
which the board column titles also use) for the one collapsible left on the page, the week editor's *Saved
Schedules*; and the `.radio-group { flex-wrap: wrap }` rule under 430px (the drawer still clips at its edge).
The drawer's segmented `.radio-group` radios are visually hidden but focusable (1px, `opacity:0`, the
`:focus-visible` ring drawn on the label) — the Torah Trainer's and Trope Tutor's rule; `display:none` would take
every one of them out of the keyboard's and a screen reader's reach. Each group is a `role="radiogroup"` named by
`aria-labelledby` from its row's visible question `<label id="rg…">` (the two "Display" rows add their section
heading first), so a screen reader hears "Parsha schedule, radio group", not a bare "Diaspora", and the name follows
a language switch with no string of its own.

---

## Tooltips (`classroom_dashboard.html`)

> **Accessibility note:** the dashboard's `.tip-wrap`/`data-tip` tooltips have adopted the shared
> **accessible tooltip** pattern (tap/click + Enter/Space toggle, `aria-expanded`, Escape/outside/blur
> to close, one open at a time) — see [Shared UX components → Accessible tooltips](#shared-ux-components--the-conventions-all-tools-are-converging-on).
> The `position: fixed` floating-div mechanics below are still the delivery vehicle; the JS now also
> wires the keyboard/tap handlers, not hover alone.

### Why not pure CSS

`.settings-body` has `overflow-y: auto` (and the collapsible `.panel` the drawer used to hold clipped with `overflow: hidden` too), which cuts off `position: absolute` children, clipping any CSS-only tooltip bubble.

### Pattern: `position: fixed` floating div driven by JS

**Single floating element** — one `<div id="tipFloat">` is appended to `<body>` at init time and reused for all tooltips.

**Markup** — use `.tip-wrap` with `data-tip` on the wrapper and `.tip-icon` on the `?` badge. No child bubble span needed:
```html
<span class="tip-wrap" data-tip="Your tooltip text here."><i class="tip-icon">?</i></span>
```

**CSS:**
```css
.tip-wrap { display: inline-flex; align-items: center; }
.tip-icon {
  display: inline-flex; align-items: center; justify-content: center;
  width: 15px; height: 15px; border-radius: 50%;
  background: var(--border); color: var(--muted);
  font-size: 0.65rem; font-weight: 700; font-style: normal;
  cursor: default; margin-left: 5px; flex-shrink: 0; line-height: 1;
}
body.dark .tip-icon { background: var(--warm-gray); }
#tipFloat {
  display: none; position: fixed;
  background: var(--navy); color: #fff;
  font-size: 0.72rem; font-weight: 400; line-height: 1.45;
  padding: 6px 9px; border-radius: 6px;
  max-width: 220px; z-index: 9999;
  box-shadow: 0 2px 8px rgba(0,0,0,0.3);
  pointer-events: none;
}
body.dark #tipFloat { background: #0a0f1c; }
```

**JS** (runs in an IIFE after DOM is ready, at end of `<script>`):
```js
(function() {
  const tip = document.createElement('div');
  tip.id = 'tipFloat';
  document.body.appendChild(tip);
  document.querySelectorAll('.tip-wrap').forEach(wrap => {
    wrap.addEventListener('mouseenter', () => {
      const text = wrap.dataset.tip;
      if (!text) return;
      tip.textContent = text;
      tip.style.display = 'block';
      const r = wrap.querySelector('.tip-icon').getBoundingClientRect();
      const tw = tip.offsetWidth, th = tip.offsetHeight;
      // Appear above the icon, centered; clamp to viewport edges
      let left = r.left + r.width / 2 - tw / 2;
      let top  = r.top - th - 6;
      if (left < 6) left = 6;
      if (left + tw > window.innerWidth - 6) left = window.innerWidth - tw - 6;
      if (top < 6) top = r.bottom + 6; // flip below if no room above
      tip.style.left = left + 'px';
      tip.style.top  = top  + 'px';
    });
    wrap.addEventListener('mouseleave', () => { tip.style.display = 'none'; });
  });
})();
```

**Key points:**
- `position: fixed` escapes the `overflow` clipping of `.settings-body`
- Tooltip appears **above** the `?` icon by default; flips **below** if near the top of the viewport
- Viewport clamping prevents left/right overflow
- One `#tipFloat` element is reused for all tooltips — never create per-tooltip bubble spans
- Hover content must be dismissible and hoverable (WCAG 1.4.13; pattern `hover-tip-not-dismissible-or-hoverable`). The
  Torah Trainer's module carries the shape: a capture-phase document Escape closes a shown bubble and only it, wherever
  the focus is; `#tipFloat` takes the pointer, the trigger's `pointerleave` waits 150 ms and the bubble's own
  `pointerenter` / `pointerleave` keep or close it. This page, the dictionary, the Trope Tutor and Flash Cards still
  carry `pointer-events: none` and the trigger-only Escape.

---

## Timer and Student Picker — small contracts (`classroom_dashboard.html`)

- **Timer:** `timerTotal` is the chosen duration (a preset or the custom field) and `timerRemaining` the
  countdown; `timerReset()` returns to `timerTotal`. **"+1 min" (`timerAddMinute`) changes `timerRemaining`
  only** — Reset still returns to the preset — and keeps a running clock running, resumes one that just hit
  "Time!" (the 3-second hold is `timerFinishTimeout`, which `timerStart` / `timerReset` clear so a restart
  inside it is never snapped back to the full duration), and leaves a paused or idle one where it is.
- **Timer finish sound:** `timerFinish()` calls `timerPlayFinishSound()`, the one dispatcher over
  `TIMER_SOUNDS` — a table of `(ctx, out, t0)` recipes (`beep` is the default and the pre-picker sound;
  `none` is silent) synthesized from the page's single `timerAudioCtx`, so there is no asset to fetch,
  nothing in the CSP and nothing to precache. Everything plays through one `timerMasterGain` whose gain is
  `(timerVolume/100)²` — a square curve for perceived loudness, calibrated so the default `70` reproduces
  the 0.25 the lone beep used. The context is unlocked inside a click (`timerStart`, and the drawer's Test
  button, which is why the button must keep calling `ensureTimerAudio()`); recipes stay under ~1.8 s so
  they land inside the "Time!" hold. `timerSound` and `timerVolume` both travel with the account —
  `timerSoundId()` maps an id this build doesn't know to `beep`, never to silence, so an older blob can
  never quietly mute a classroom — own keys only, so an inherited name (`constructor`, `toString`) is
  unknown too. Restore `timerVolume` with `??`: a stored `0` is a deliberate mute. `timerVolumePct()` is
  the one reader (the gain and the drawer's slider), and it reads a value that is not a number as `70`.
- **Repeat until dismissed** (`timerRepeat`, off by default): `timerFinish()` swaps the 3-second hold for
  an alert that waits to be acknowledged — the sound repeats on a per-sound interval (`TIMER_SOUND_MS`;
  the recipes run 0.3–1.3 s, so one fixed spacing would either talk over the shofar or leave a gap after
  the beep) and "Time!" stays up. Three things end it and they are **not** interchangeable: a dismissal
  stops the sound *and* clears the display; the `timerRepeatMaxSec` cutoff and a hidden tab stop only the
  sound, leaving the alert on screen and still dismissible, so a teacher back from the hall still sees
  that the timer ended. Hence the split between `timerEndAlert()` (teardown only — the four timer controls
  call this, because each already owns its own display and countdown state; `timerAddMinute` would
  otherwise add `timerTotal + 60`) and `timerDismissAlert()` (teardown **plus** clearing the display).
  `timerRepeatMaxSec` is seconds with `0` = never, restored with `??`. The dismiss listeners are
  **capture-phase and attached only while alerting** — capture so a tap on a blanked screen (exactly when a
  timer rings) silences it on its way to the sheet — and they never `preventDefault()`, so the dismissing tap
  still does whatever it was going to do. Keys never reach them while a presenter sheet is up: the wake guard
  (*Presenter sheets* below) takes every key at window capture and calls `timerDismissAlert()` itself, so a
  key that wakes the board silences the timer too (the maintainer's choice). A plain
  key is ignored while a text surface has focus (the `B`-shortcut guard), Escape is not. The document-level
  fallback is load-bearing, not a convenience: `#timerDisplay` is hidden when the panel is collapsed or
  `showTimerFullscreen` is off, and then the visible Stop does not exist. The "tap to stop" hint is a
  **sibling** of `#timerDisplay`, never a child — `.done` runs `timerFlash`, which would strobe a child —
  and being static text it is also the only visual cue left under reduced motion, which kills that flash.
- **The classes are the suite's shared classes** (`js/ivrit-classes.js`, `docs/reference/class-roster.md`): Name Tags
  and Flash Cards show the same ones. This page reads them — `classesNow()` (one read per change, dropped by
  `classesChanged()`), `ensureActiveClass()` / `curClass()` returning `{ id, name, names }` where `names` are the
  students' **ids** — and keeps only what is its own: which class is live on this device (`settings.activeRosterId`, a
  class id) and each class's pick session. With no class at all `curClass()` is an empty one that is never stored: the
  page **no longer makes an empty `My class`**, and the card offers *Edit classes…* instead. `settings.rosters` — the
  classes as they were before — stays in the blob: the shared file reads it (each roster is a class under its own id,
  so the live pointer of every device stayed valid) and this page writes it only to take out what a teacher deleted
  (`scrubOldRosters`, from `IvritClasses.watchScrub('dash', 'Dashboard', …)`).
- **The drawer** holds the class menu (`#pickerClassSel`, with its count line `#pickerRosterCount`; `renderClassSwitchers`
  sets its `dir` from the first letter of the live class's name, so a long name of the other direction loses its end,
  not its first letters — the two compact switches stay pinned `dir="ltr"`), *Edit classes…*
  (`#pickerEditClasses` → `openClassEditor()`, the shared roster editor opened on the live class, with this page's
  shared on-screen Hebrew keyboard handed in as `host.mountKeyboard`), *Open Name Tags ↗* (`#pickerNtLink`, a new tab
  on `name_tags.html?from=dashboard`, which opens the class that is live here) and *Names shown*. Adding, renaming,
  merging and deleting a class, and typing or importing students, are the editor's. `onClassesChanged()` — the
  shared file's `onChange`, so the editor, another tab and the account alike — re-reads the classes and redraws the
  switchers, the picker, the column titles and the schedule's class names; it saves only when the live pointer had to
  move (its class is gone: the first class takes over).
- **Student Picker:** a class's `picked` / `absent` lists live in `settings.pickerSessions[classId]` and name students
  by id — localStorage only, stripped from presets, share codes, `.ivrit` files and the cloud row — and absences
  persist across days on purpose. A session written before the shared classes names students by their roster line:
  `curSession()` turns each line that is still a student of that class into its id (`IvritClasses.idForLine`) and
  drops the rest. `resetPickerCycle()` empties `picked` ("🔄 New round"); `clearAbsences()` empties `absent`
  ("✅ Everyone's here", rendered in `#pickerProgress` only while someone is marked absent, whether or not the fair
  cycle is on). Both act on the active class only. The picker shows a class's first `PICKER_MAX` students.
- **The groups print** (`printGroups`, the Print button on the Group Maker's result): `body.grp-printing`, worn for one
  print job like the week editor's `swm-printing`, makes `#pickOverlay` the page — the class's name and the date (in the
  header language, as the group titles are) over the groups as they stand on the screen, three to a row. Nothing is
  stored, and without the class the overlay stays on the print-hide list, so a plain Ctrl+P prints the board.
- **A student's name on the board** (the chips, the picked name, the groups) is `pickerNameHTML(id)`: the student's
  Hebrew name, English name or both, by `settings.pickerNames` (*Names shown*: `both` — Hebrew first — `he` or `en`; a
  name asked for and not there falls back to the one the student has; the setting travels like any other and rides
  presets). Each name is its own isolate — `<bdi lang="he" dir="rtl">` for the Hebrew, `<bdi dir="ltr">` for the Latin
  — so neither leads the other with its last mark (`דָּוִד / David K.` keeps its full stop). The Hebrew is escaped with
  its nikkud shown, stripped or colour-coded by the switches `hebDisplay` reads — but never through `hebDisplay`, which
  marks its whole argument Hebrew; `colorizeHebrew` takes the raw text, since it escapes for itself. A line typed in
  one script before the shared classes is that student's name exactly as typed, punctuation included.
- **A preset carries its class as an id and a name** (`activeClassId`, `activeRosterName`; `getSettings({ forPreset })`):
  `applySettings` takes the class with that id on this account, else the class with that name (a preset from a file or
  another teacher), else leaves the picker where it is. `presetClassName()` resolves the same way for the weekly grid.
  A legacy snapshot's single `roster` string becomes a class through `resolveLegacyRosterToClass` (the class that
  already holds exactly those lines, else a new one).
- **`?settings=<section>`** (Name Tags' link to the class lists sends `picker`): Settings opens through
  `openSettingsAtPanel(section)` once `I18n.ready` resolves, in place of that visit's first-run card (which still
  comes on the next visit); a value that is not a `TT_SECTION_TAB` key opens nothing. The param is dropped at once
  with `history.replaceState` (the others and the hash stay), so a reload opens the board.
- **Column titles:** the four card titles (and the video panel's label) are projected content, so they follow
  `headerLang` (`'none'` hides them), never `I18n.lang`. `updateColTitles()` writes them — and rebuilds the picker
  title's class switcher — at init, on the `headerLang` radios, in `applyI18n` and in `applySettings`, so a
  starter, a preset, an `.ivrit` file or an account download that changes `headerLang` re-titles the board at once.
- **Weather card:** `renderWeather()` sets `#weatherCol`'s visibility from `hideWeather` (as `renderDaysList()` does
  for `hideDOW`), and `applySettings` fetches the weather when it turns the card back on, as the switch does — so a
  starter, preset, `.ivrit` file or account download shows or hides the card at once. A city change arriving the
  same way (`settings.location` differs after the merge) drops coordinates captured for the old place unless the
  incoming settings bring their own `_geoCoords`, and fetches the weather and the Shabbat times afresh, as the city
  box does (the account download does the same itself, around its `applySettings`). `weatherCache` records the city
  it was fetched for (`location`), and `resolveShabbatGeo()` reuses its place only for that city: right after a change
  the weather fetch is still in flight (or the card is hidden and never fetches), so the cache would hand Hebcal the
  old city.
- **Calendar lines:** the holiday countdown, the Shabbat times and the Omer line render outside `applySettings`' own
  paths, so it repaints them as their switches do — a `showHolidayCountdown` / `showShabbatTimes` that changed fetches
  (cache-first) or hides, `updateOmerDisplay()` always — and a starter, preset, `.ivrit` file or Schedule Sync period
  shows or hides them at once (the General starter turns all three off). A new card that renders outside the paths
  joins this tail.

---

## Presenter sheets — Blank and Intermission (`classroom_dashboard.html`)

- **Two full-black sheets on one layer.** `#blackout` (Blank) and `#intermission` sit at z-index 100000,
  above every other layer, and never stack: `setBlackout(true)` closes the Intermission screen and
  `setIntermission(true)` closes Blank, so **B** over one swaps to the other. Both are **transient** — no
  storage key for open/closed (a sheet that survived a reload would read as a broken dashboard). Blank has
  a header button and a strip button; Intermission lives on the fullscreen strip only (right after Blank)
  plus its **I** key, which works in and out of fullscreen.
- **Opening: one key handler.** B and I are bare letters that yield to every text surface and to the tour.
  The strip's two buttons carry the keys as `.fss-key` badges (`@media (pointer: fine)`),
  `aria-keyshortcuts` and their `title`.
- **Waking: the wake guard — a tap or key that brings the board back does nothing else.**
  - *Taps.* A sheet stops taking taps the moment it closes, while it still looks black for its 0.2 s fade, so
    `setBlackout(false)` / `setIntermission(false)` (when that sheet was open) raise `#wakeShield` — a
    transparent sheet on the same layer, after both in the DOM — for `WAKE_GUARD_MS`. The rest of a
    double-tap, an impatient re-tap or a whiteboard driver's duplicate click lands on it (`preventDefault` +
    `stopPropagation` on pointerdown/mousedown/click/dblclick/auxclick/contextmenu), never on a link, a
    read-aloud day or the video iframe. Opening either sheet drops the shield (after closing its sibling, so
    a swap never leaves it over the new sheet).
  - *Keys.* `presenterKeyGuard` listens at **window capture**, ahead of every document listener (the
    picker's, the week editor's and the tour's capture-phase Escape handlers included). While Blank is up,
    **any key** closes it (I swaps to the Intermission screen) and goes no further — a clicker's next button
    works like a tap. The Intermission screen does the same, except while its words are being edited, for
    Tab (the pencil stays reachable) and for Enter/Space on its own pencil, links and spoilers (B swaps to
    Blank). A key the guard took has its keypress, keyup and auto-repeats taken too (`_wakeSwallowed`; a
    button activates on Space's keyup, after the sheet is gone; a window blur clears it), and while the
    shield is up only B, I and Escape get past. Ctrl/Cmd/Alt combinations, function keys and lone modifiers
    are never touched. A wake silences a ringing timer: taps through the timer's own capture listener, keys
    through `timerDismissAlert()` in the guard. The hint reads "Tap, or press any key, to return"
    (`dashboard.blackout.hint`, both sheets).
- **Intermission's words** are `settings.intermissionHTML` — sanitized HTML, `''` meaning "the default
  word", which is projected content and so follows `headerLang` (`'he'` → `hebDisplay('הַפְסָקָה')` with
  `lang="he"`, otherwise *Intermission*), never `I18n.lang`. `#intermissionText` deliberately has no
  `data-i18n` (`applyStaticI18n` would overwrite the teacher's words); `renderIntermission()` fills it on
  every open and from `applySettings`, and skips while it is being edited. It is **one message for the
  whole board**: deleted from `getSettings({forPreset:true})` (Schedule Sync would otherwise swap it at every
  period change) and from `PRISTINE_DEFAULTS` (a starter layout never wipes it), while `.ivrit` files,
  AllTools and the cloud settings row carry it. Every write into the page goes through `sanitizeDashHTML`.
- **Tap to return, except…** the sheet's click closes it unless the click is on the pencil, on a link or a
  spoiler in the text (they keep working — the maintainer's choice) (the shared `spoilerClick` stops propagation once it reveals), inside the text while
  editing, or **the tap that just finished an edit** — `_inplaceOutside` records that pointerdown and the
  sheet's own pointerdown/click pair compares against it, so the first tap outside ends the edit and the
  next one closes the sheet. Opening focuses the sheet (so Tab reaches the pencil) and closing hands focus
  back first; like Blank, Tab past the pencil walks the live board beneath, by design. The closed sheet is
  `visibility: hidden` once its fade ends (it holds a button, unlike Blank's lone hint). The **sheet** is the
  scroller for a message too tall for the screen, and the text centres with `margin: auto`: a scroller on
  the text itself became a Tab stop on every one-word screen, because a font's ascent/descent outgrows
  `line-height: 1.2` by a few pixels.
- **The countdown on the Intermission screen:** `#imTimer` (`role="timer"`, above the hint row) is a copy of the
  timer panel's `#timerDisplay` — its text and its `warn` / `done` state — that `imTimerSync()` writes from one
  `MutationObserver` on the display and on `#timerCol` (set up in `initTimer`), so every writer of the display
  reaches it with no hook of its own (a tick, the finish, the repeat alert, a language switch). It shows while a
  countdown runs, is paused part-way or says "Time!", and is hidden at rest; `has-timer` on the sheet lengthens its
  end padding by the line's height, so a long message never runs under it, and it hides while the words are edited.
  No setting and no stored state.
- **The drawer's Intermission screen section** (Text tab, under Dashboard Text) is the sheet's mirror in the
  settings: `#intermissionPreview`, a 16:9 black card that is a size container, holds `#intermissionPreviewText`, and
  `renderIntermission()` fills both surfaces from the same words through `renderIntermissionInto(el, interactive)` —
  the sheet's text (interactive: `normalizeSpoilers` makes its spoilers buttons; skipped while it is being edited)
  and the preview (a picture, `aria-hidden`, its spoilers left as plates). The typography moved from the id to the
  shared class **`.im-text`** (both elements carry it), placed after the board's spoiler and effect rules so its class
  selectors win by order where the id used to win by specificity; each surface keeps its own box and `--im-size` —
  the sheet's `clamp(2.5rem, 11vmin, 9rem)` and `92vw`, the preview's `11cqmin` and `92cqw` of its card, so the
  words scale with the card the way they scale with the screen (a browser without container units shows the card
  with the drawer's text size). The preview refreshes wherever the words or their look can change: every
  `renderIntermission()` caller (the sheet opening, an edit ending, `applySettings`), `syncFormToSettings` (init and
  every drawer open), the `headerLang` radios (the default word follows them) and the form's `refreshAll` (the
  nikkud switches reach `hebDisplay`). Under the card sits **the words' editor**: `#intermissionToolbar` (built from
  `EDITOR_COMMANDS` like the other two toolbars, rebuilt on a language switch) over `#intermissionEditor`, a
  contenteditable that is black like the sheet and wears `.im-text` (a readable `--im-size` of its own), so colours,
  the two effects, spoilers and `<font size>` read as they will project. It shows the stored words, or the default word
  as a plain-text seed (`intermissionSeedText()`, `_imEdSeed`) exactly as the sheet's in-place edit does; every
  keystroke runs `intermissionEditorMirror()` — the seed unchanged or an emptied editor keeps the field `''`, anything
  else is `sanitizeDashHTML`'d into `intermissionHTML` — and re-renders the preview and the sheet
  (`renderIntermission({ skipEditor: true })`, so the editor is never rewritten under the caret; `syncIntermissionEditor()`
  refills it on every other render while it is not focused, and on blur only when it was emptied — a rewrite while
  words stand would detach the toolbar's saved selection). Its buttons: *Show screen* → `setIntermission(true)` (the
  sheet opens over the drawer, which stays; Escape closes the sheet first); *Edit on the screen* →
  `editIntermissionFromDrawer()` = `setIntermission(true)` + `enterIntermissionEdit()`, the sheet's own in-place editor
  at full size; *Use the default word* → `resetIntermissionWords()`, a `confirm()` then `intermissionHTML = ''`,
  disabled by `syncIntermissionControls()` while the sheet already shows the default. No new setting: the section
  reads and writes `intermissionHTML` only.

### The shared toolbar serves three surfaces
The toolbar commands act on `activeEditor()` = `_activeEditable || document.getElementById(_drawerEditorId)`: an
in-place surface while one is being edited, else **the drawer editor the toolbar is about** — `_drawerEditorId`
(`dashEditor` by default) follows `focusin` on either drawer editor and any `mousedown` or `focusin` on a drawer
toolbar, each of which names its editor in `data-editor` (`setDrawerEditor(id)`; the switch drops a saved selection
that lies in the other editor for a caret at this one's end, and `restoreEditorFocus` refuses to restore another
editor's range). `syncActive()` mirrors the drawer's Intermission editor through `intermissionEditorMirror()`;
`pickEditorFont` with nothing selected restyles that editor's whole text, as it does the sheet's. The two in-place
surfaces below are unchanged. The pencil on the
sheet calls `enterIntermissionEdit()`, which makes `#intermissionText` the `_activeEditable`, adds
`body.im-editing` (lifting `#inplaceToolbar` above the sheet) and registers the same capture listeners.
**`exitInPlaceEdit()` dispatches** to `exitIntermissionEdit()` when the Intermission text is active, so
every existing caller — Done, Escape, an outside tap, the drawer, a schedule switch, leaving fullscreen,
`pagehide` — reaches the right surface unchanged. Both Done and Escape keep the words there (what Escape
effectively does on the board's message too). `syncActive()` returns early for this surface (it would
re-render the board's message); an `input` mirror keeps `settings.intermissionHTML` current for the
visibility/pagehide saves. An untouched screen is seeded with its default word as plain text, and a commit
that leaves the seed unchanged keeps the field `''`. With nothing selected, the font menu restyles the whole
Intermission text rather than the page-wide `settings.engFont`, which belongs to the board's message. On
this surface `<font size>` scales from its own base (`--im-size`), because the toolbar's Small…XXL are
absolute keywords that would all come out smaller than a projected word.

## Text effects — Glow and Shadow (`classroom_dashboard.html`)
Two toolbar buttons after Strikethrough (both toolbars are built from `EDITOR_COMMANDS`), each toggling a
class-carrying span through `toggleWrapClass(cls)` — the spoiler's wrap/unwrap algorithm, which
`insertSpoiler()` now calls too. The sanitizer keeps `class`, so `fx-glow` / `fx-shadow` survive save,
paste, presets, `.ivrit` and the cloud — all but `revealed`, a spoiler's display state, which it drops so a
spoiler open when an in-place edit is committed never saves (or loads) open. Each sets its own custom property (`--fx-glow`, `--fx-shadow`) and
both feed one `text-shadow`, so a run can wear both, nested either way. Light surfaces get a gold halo and
a dark drop shadow; dark ones (`body.dark`, and always the black Intermission sheet) a neon glow in the
text's own colour and a light offset. The dark pair is set on the element, out of the print block's token
remap, so the print block gives `body.dark .fx-glow` / `.fx-shadow` the light pair back: paper from a dark
page wears the gold halo and the dark shadow, as from a light one. An unrevealed spoiler on a display surface loses the shadow
(it paints even when the text is transparent, so the effect would draw the hidden letters) — part of the one hiding
rule, below. The buttons'
faces are sample letters, so `nameFromTitle` gives them their title as the accessible name.

---

## Message editing — alignment, spoilers, the colour box, browser-written styles (`classroom_dashboard.html`)
`EDITOR_COMMANDS` builds the toolbar of five editors: the drawer's message editor, each Bulk preset edit card, the
board's in-place editor, the Intermission section's editor and the Intermission sheet's in-place editor. A change to
any of the four behaviours below is tried on all five (their text is loose, in a `<div>`, sized, tinted or scaled
from another base, depending on the editor and on what the teacher did first).

- **Left / Center / Right move lines.** `text-align` acts only on a block, and the first line of a message is loose
  in its editor: bare text, or text inside a `<font>`, `<b>`, link or spoiler once it has a size, a font, a colour or
  a plate — an inline element takes the property and ignores it, so an alignment written on the editor's children
  moved some of the selected lines and not others. `setAlign(dir)` walks the editor into lines (a block with no block
  inside it, or a run of loose inline nodes ended by a `<br>` or by a block; white space alone is no line), takes the
  lines the selection touches (a line it only borders is left alone; a caret names the line it stands in), sets
  `text-align` on a leaf block and gives a loose run a `<div>` of its own carrying it (loose lines that follow each
  other share one), clears a left-over `text-align` from an inline element, and puts the selection back
  (`_savedEditorRange` too). An empty editor gets one aligned empty line, which `_dashTextEmpty` still reads as
  empty. Never `execCommand('justify…')`: its paragraph mover writes the editor's font size into the text (below).
- **A hidden spoiler is hidden by one rule.** `.spoiler:not(.revealed):not(:is(.editor, .editing) *)` and everything
  inside it: `color: transparent !important`, no `text-shadow`, a transparent `text-decoration-color`; what is inside
  also loses its `-webkit-text-fill-color` and its own background (a `<font color>`, a link, a highlight or an inline
  colour in a spoiler each used to show through). `.spoiler` itself is only the plate. **No rule that matches a
  spoiler inside an editor declares a colour** — the editors show a spoiler's letters by not being matched by the
  hiding rule, never by `color: inherit`: the browser copies every property such a rule declares into the text's
  `style` attribute when it joins two lines or pastes, and a colour written there outranked the board's transparent
  one. In forced colours the same selector takes `forced-color-adjust: none` and a `CanvasText` plate (the system
  repaints transparent text in its own text colour, so every hidden word showed). A message saved with such a
  colour is hidden by the rule as it stands — nothing rewrites a stored message at load.
- **The colour box is a pen.** A browser's colour control fires `change` only when its popup closes on a value other
  than the one it opened with, so the box's own colour (black, first; the same colour for a second word) could never
  be applied. A click on the box paints the selection with the colour the box shows, and a `change` paints the picked
  one and marks the box (`data-picked`). Until a colour is picked the box shows its editor's own text colour
  (`penSync`, on the editor's `focusin` and again at the click): painting that changes nothing, where a box left at
  the control's black would write black into a message at the first click — unseen on the dark board and on the
  Intermission screen. After a pick, closing the popup with Escape leaves that colour on the selection (Ctrl+Z
  undoes it).
- **A style the browser writes by itself is taken out at once.** Joining two lines and pasting make the browser write
  the editor's own look into `style` attributes — the editor's font size on every word it moved, so a joined line was
  drawn on the board at the editor's small size; the editor's background behind a word pasted into a tint.
  `tidyEditorStyles(ed)` runs on every `input` in an editor, in the capture phase on the document (before each
  editor's own mirror or save, and for cards built later): from each `style` attribute it drops the declarations of
  `TIDY_PROPS` whose removal leaves the computed value as it was (taken off, compared, the attribute put back as
  written when anything stays), and a `background-color` equal to the canvas behind the editor. A declaration that
  changes how the text looks is a teacher's or a pasted document's and stays, as does every `<font>` attribute and
  class. On the `.im-text` editors alone a size step is a multiple of that surface's base, so the browser rewrites a
  moved step as the editor's pixels; there a pixel size equal to one of the editor's seven steps (measured by a
  hidden probe) becomes the step again — the `size` of a `<font>`, or a `<font>` around the element's words — and
  the caret is put back. An old message carrying such sizes is tidied by its first edit.

The proof is `scripts/loop/probes/S833-dashboard-editors-center-spoiler-pen.mjs`: each bullet has cells that fail on
the page as it was. The colour popup itself cannot be opened by a headless browser; its two facts above were
measured in a headed Chrome with real pointer and key input.

---

## Full Screen on a short screen (`classroom_dashboard.html`)
In Full Screen the side rails often run past a 768px screen (weather + timer + picker), and the center card used to
stretch to them and centre its text there — the board message sat below the screen. At the desktop grid (≥981px) the
card is `align-self: start` with `min-height: min(100%, calc(100vh - 86px))` (`40px` under `body.zoombar-hidden`: the
46px zoom bar plus the dashboard's 40px top padding), so it keeps the rails' height when they fit and stops at the
screen's bottom edge when they do not. The card is an inline-size container, and the clock, the Hebrew date and the
parsha line take `clamp(<phone factor>, <n>cqi, <Full Screen factor>)` — they shrink with a narrow column (a 4:3
projector's 300px) before they wrap, and never below the ≤600px factors, so the zoom slider cannot make them tiny.
Windowed layouts and phones are untouched.

## Your account (optional accounts)

The shared module (`docs/reference/accounts-and-cloud.md`) owns everything that talks to Supabase; the
dashboard only says which keys it owns and how to re-read them. Signed in, the account is where its presets,
schedules, settings and class lists live: they land at every load (one listing, then only what differs) and
every save, delete or reset reaches the account two seconds after the last write — the *Your account* section
of the More tab holds the module's status line, nothing else. What matters here: `flush` is
a non-exiting commit of the in-place editor (`syncActive()`) + `saveSettingsIfChanged()`
(synchronous, and it reads `#dashEditor` into `settings` first) — the module calls it at every hydration and
before every write-through, so it must never throw a teacher out of an edit; `finalFlush` adds
`exitInPlaceEdit(true)` and runs only on `pagehide` and sign-out, as the page's own `pagehide` handler does.
**Every save that is not a teacher's action writes only what this tab changed**: the page's own `pagehide` and
hidden-tab saves and both module callbacks go through `saveSettingsIfChanged()`, which compares the blob
`saveSettingsToStorage()` would write with `_settingsSeen` — what this tab last wrote, or read (set by every save, at
the end of init and at the end of each `onLocalChanged` re-read) — and writes only on a difference (a drawer setting
kept until the drawer closes, board text still being typed). A tab that changed nothing therefore never writes its
older copy over one another tab saved since; a tab that did still writes its whole blob, as every save here does.
`editing` reports a live edit (`_activeEditable`, or the focus in `#dashEditor` or
`#intermissionEditor`), so another tab's download waits for the next save instead of re-rendering over the typing. The
settings row **omits** every per-device field (`*Collapsed`, `panelLayout`, `videoLayout`, `zoomLevel`,
`hideZoomBar`, `keepAwake`, `lockPanelWidths`, `showTextSizeOptions`), the ephemeral `pickerSessions`, the
derived `_geoCoords`, the live `activeRosterId` and the `rosters` — the old class lists are their own rows on the
same key (one per roster, labelled by its name), so a projector's zoom or layout never lands on the laptop,
and a sign-out that removes the account's rows strips only the fields each row carries (`localStripProjected`:
the settings blob's fields and the rosters are decided on their own). After the module writes the settings key
the page re-reads it (`loadSettingsFromStorage()`), then runs the `IVRIT_CFG.apply` tail — `applySettings` on a
clone, the three render caches nulled, `renderWeekSummary` / `renderScheduleUI` / the week editor — and
`ensureActiveClass()` self-heals a dangling class pointer. The classes themselves are the tool `Classes`, pulled with
`alsoPull: ['Classes']` and merged by `IvritClasses.mergeClass` (`merges.class`): a landed `class` or `retired` row
calls `IvritClasses.landed()`, and `onClassesChanged()` redraws. The old `roster` rows stay registered (an older tab
of this page on another device still writes them) with their merge, `mergeRoster`; when one lands the page re-reads
its blob — or its next save would put this tab's copy back — and the shared file reads the roster again (a line an
older tab added arrives as one student). The settings branch of the hook replaces the in-memory object outright (every own key deleted,
`PRISTINE_DEFAULTS` back, the stored blob on top) so a weekly grid removed elsewhere is removed here too — a
merge could never delete a field; when `location` changed it drops `_geoCoords` and refetches weather and
Shabbat times, and it repaints the holiday countdown, the Shabbat block and the Omer display at once. Presets
carry the class as an id and a name (the Student Picker contract above).
`IVRIT_CFG.gather` carries the shared classes (`classes: IvritClasses.exportAll()`), and `IVRIT_CFG.apply` sends a
file's classes — `classes`, or an older file's rosters (a settings blob's `rosters`, `dashboardRosters` from the
account backup, `roster` from a single row's file) — through `IvritClasses.importFile`, and returns whether anything
landed. A settings blob's `rosters`, `pickerSessions` and `activeRosterId` are never assigned to this page's blob, so
this device's pick sessions and active class stay, and the old roster key is not written; the classes are the whole
suite's, so this page's Replace never empties them. The hub's import and paste split a `dashboardSettings` blob the
same way (`dashboardSettingsSplit`) and hand the file to `IvritClasses.importFile` too. A blob a hydration wrote before this dashboard
was ever opened here (class lists only) still counts as a first run (`_storedBlobIsFirstRun`), and with a
stored session the Quick-start card (`openFirstRun()`) waits for the first `ivritsuite:hydrated` naming
`Dashboard` and opens only if no settings row landed and the last listing (`IvritSaves.lastPlan('Dashboard')`)
shows none in the account — a starter would overwrite them. Its 10 s fallback (a hydration that never finishes)
waits while the device-extras card (`.ivsav-overlay`) is open, since the hydration holds there for as long as
the teacher reads it, then asks the same. A card that opened on that guess (`_frAutoOpened`: a listing slower than
10 s) closes, unapplied, when the account's settings land (`frAccountLanded`, from the `settings` reload and from the
next `ivritsuite:hydrated`), and a starter picked on it while the account holds settings is never applied
(`frApplyStarter` checks `frAccountHasSettings()` first); the drawer's own Quick-start button is unaffected. Deleting a class (`deleteClass`) is a
write like any other and reaches the account; while a session is stored its confirm says so
(`dashboard.picker.delete_class_confirm_cloud`). The 30-second `checkSchedule` can write storage at a period
boundary (through `applySettings` → `applyZoom`); the module re-reads the store after every write and treats a
row that moved between its listing and an action as a skip, not a stop.

Two seeds are never sent by themselves: an untouched empty default class ("My class", no names — the one every
fresh device mints) and the untouched "Default" preset `loadPresets()` seeds (the registry's `skipUpload` on
the roster and preset entries; the preset's is a canonical-JSON constant, `DASHBOARD_DEFAULT_PRESET_CANON`,
that `smoke-sync` asserts still equals `DEFAULT_PRESET.Default`). Neither is listed on the device-extras card
nor uploaded; a name added to the class, or any change to the preset, makes it an item like any other, and a
seed with a same-named row in the account takes the account's copy. The ninth "My class" row a phone once
uploaded was such a seed.

---

## Bulk preset edit (`classroom_dashboard.html`)

*Bulk preset edit…* at the bottom of the Presets section (`#bulkPresetBtn` → `openBulkPresetEdit()`) opens
`#bpeModal`, a dialog in the week editor's shape (backdrop + modal toggled with `.open`, `bpeKey` = Escape +
`_trapTabWithin`, focus back to the opener) over the drawer: one card per preset, in the folder tree's reading
order (`bpeOrderNames()` walks `hebrewDashboard_presetsFolders`, then appends any preset the tree lacks; the tree
never decides what exists, and a stored value that is not an object — null, text, a list — gets no card), each with its own toolbar and message editor and the common switches, between a sticky
head holding the master row and a sticky footer holding Save (`.bpe-footer`, so Save is on screen however many
cards there are). Both stick to the dialog's own edges: their insets are the modal's padding negated (`-22px`,
`-18px` on a phone), so no strip of a scrolling card shows past them. The head goes static on a phone or a short
screen; the footer stays sticky everywhere. `.bpe-backdrop` and `.bpe-modal` are on the print block's list of hidden fixed
surfaces, so Ctrl+P with the editor open prints the board underneath, as with the drawer.

- **A draft, written only by Save.** `_bpeDraft` is a deep clone of `presets`; every card edit lands there and
  `bpeSave()` writes, per preset, only the touched fields that differ from the preset *as it stands now*
  (`bpeEdits(n)`; `bpeChangedNames()` lists the presets that have any) onto that preset, with one
  `savePresetsStorage()`, so the account hook uploads just the rows that changed. Never the draft whole: a preset
  the account replaced while the editor was open keeps every field the teacher did not touch here. Cancel, Escape and the backdrop
  ask (`dashboard.preset.bulk_discard_confirm`) only while something differs; Save confirms with the count, naming
  the account-wide effect while a session is stored. The two confirms and the master row's caption are `.one` /
  `.other` pairs: a new board already holds one preset, Default, so the singular is the first thing a teacher sees. A preset deleted on another device while the editor was open
  is skipped and counted in the toast (`bulk_skipped`).
- **Touched keys only.** A preset may be partial (the seeded Default has ~30 keys) and loading merges it over the
  live settings, so a chip shows `draft[key] ?? PRISTINE_DEFAULTS[key]` but a key is written only when the teacher
  touched it (`_bpeTouched`): an untouched absent key stays absent, and an untouched preset stays byte-identical.
  `BPE_GROUPS` is the census of switches, in the order both the master row and each card show them (Board cards /
  Date & time / Countdowns / Hebrew text — a card lays them out as labelled groups on a grid, switch before words: the
  two long groups take a column each and the two short ones share the third (two columns below 716px of card width,
  with the last three groups stacked; one below 468px and on a phone — `.bpe-chipwrap` is the width the columns
  answer to). Never a multi-column box (`columns`): balancing 40 cards' columns was over half of the editor's layout; "Hide dashboard
  text" is `enableDashText` inverted) — a new switch is one row there, with the drawer's own label key.
- **Each card has its own toolbar**, above its editor as in the drawer: `bpeBuildToolbar(id)` builds it from
  `EDITOR_COMMANDS` with `data-editor` naming the card's editor and wires the two listeners the page gives the
  static toolbars at init (a press or a Tab into it points `setDrawerEditor` at its editor; a button press never
  steals the selection). The editor is `#bpeEd_<i>` (`contenteditable`, `dir="auto"`, the stored HTML through
  `sanitizeDashHTML`, paste through `_pasteSanitized`), and its `focusin` calls `setDrawerEditor(id)` too, so every
  button (Glow and Shadow included) works on that card. `syncActive()` has a branch for a `bpeEd_` target that mirrors
  into the draft (`bpeMirror`) and never into the board; `pickEditorFont` with nothing selected restyles that
  card's whole text, as it does the Intermission editor's, never `settings.engFont`. Closing resets
  `_drawerEditorId` to `dashEditor` with a null range. The account module's `editing` reports true while focus
  is inside the modal, so another tab's write waits; this page's own hydration (at load, or the `online` retry)
  still lands its downloads in `presets` while the editor is open — the reason Save merges edits, above
  (`scripts/smoke-sync.mjs` D39).
- **The master row folds.** Its caption (*All N presets at once*) is the fold button (`#bpeMasterToggle`,
  `aria-expanded`, `aria-controls` = `#bpeMasterBody`, the page's ▾ triangle turned toward the reading direction when
  folded); the rows sit in that body, a `display: contents` div so they stay cells of the grid, and `hidden` when
  folded, which leaves the sticky head one line tall and gives the cards the room. The choice is this device's
  (`hebrewDashboard_bpeMasterCollapsed` = `'1'`, read on every open; erase-only — `docs/reference/storage-and-backup.md`).
- **The master row** is a two-column form (`.bpe-master` is a CSS grid; one column on a phone): each row is a
  name cell (`.bpe-mgroup-lbl`, which names the row's `role="group"`) and a cell of boxes — the `BPE_GROUPS`
  rows lay theirs out in aligned columns (`.bpe-mgrid`), then *Text size for all* and *Board-wide*, set apart by
  one dashed rule (`.bpe-msep` on the name cell, `.bpe-msep-c` on the boxes, so a phone draws it above the name
  only). It sets a switch on every draft at once (a native checkbox, `indeterminate` when the presets
  differ; the card chips are the page's sliders), one display size for all (`#bpeMasterSize`, blank + "mixed"
  while they differ), and each card has *Copy this text to all presets* (a `confirm`, then every other draft and
  editor takes its HTML) and *Copy this text to chosen presets…*, an inline picker under the card
  (`bpeTogglePicker`: a checkbox per other preset, Select all / none, an Apply naming the count, one picker open at
  a time, Escape closes it before the dialog) — both through `bpeCopyTextTo(from, names)`, drafts only. **Board-wide:** the three Schedule Sync countdown switches are not preset fields
  (`applySettings` restores the live values), so the master row carries them once, in its *Board-wide* row with a one-line hint (`bulk_boardwide_hint`), as
  live settings through the drawer's own setters (`BPE_BOARDWIDE`); hidden behind a note while Schedule Sync is
  off, and `syncFormToSettings()` on close keeps the drawer's checkboxes in step.
- **The live board follows a Save of the preset it shows.** `_boardPreset` (this tab's memory, never stored) is the
  preset the board was last set from: `applySettings` sets it from `opts.presetName` (Load, Schedule Sync) and clears
  it for every other caller (a starter, a file, a share link, a download); saving or overwriting a preset from the
  board names it, a rename carries it, a delete clears it. `bpeBoardPreset()` reads it, and that preset's card
  carries the *On the board now* badge (`bulk_on_board`). On Save, when Schedule Sync is on and the period on the
  board now is one of the changed presets, `bpeSave` clears `_lastScheduleKey` and calls `checkSchedule()` (the
  account download's pattern), so the board re-applies it now rather than at the next boundary; otherwise a changed
  board preset is applied with only the fields edited here (`applySettings(edits, { presetName })`), so the board's
  other live tweaks since that Load stay. The toast says which happened (`bulk_saved_board`, or `bulk_saved_later`:
  the board shows it the next time the preset is loaded) — without it, a teacher flipping switches saw nothing
  change and read the switches as broken.
- **The cards build a screenful first.** `renderBpeCards()` builds six cards in the opening click and the rest
  eight per task (`_bpeBuildT`, a `setTimeout` chain; `bpeBuildCard(host, name, i)` builds one): built in one go,
  a long preset list was one long task, nearly all of it the style, layout and paint of cards below the fold. A
  card reads its draft when it is built, so a master switch or a copy made meanwhile reaches the cards still to
  come; every reader of the card DOM (`bpeSyncChips`, the master size, `bpeCopyTextTo`) touches only the cards
  that exist. A re-render (`applyI18n`) cancels the pending chain, and a chain whose `_bpeOrder` is no longer the
  current one (Cancel, Save, a reopen) stops by itself. Not `content-visibility:auto`: Chromium leaves a skipped
  card out of the accessibility tree, so a screen reader would find only the presets in view.
- Strings: `dashboard.preset.bulk_*`; `applyI18n` rebuilds the open editor's toolbar, cards and master row from
  the draft (strings only). No new storage key, no new resource, nothing for the registry or the legal text.

---

## Schedule Sync week grid — focus and the sticky time column (`classroom_dashboard.html`)

`.swm-gridwrap` scrolls sideways; the Start / End column (`.swm-timecell`) is sticky at its inline start, and the day
cells are one roving tab stop moved by the arrow keys (`setWeekFocus`). A sticky cell's containing block is the grid's
own box, so `.swm-grid` is `min-width: min-content` — as wide as its tracks (88px days, the weekend's two included) —
and never a fixed width its tracks can overflow: past such a box's end the column slides away with it. The browser's own
focus scroll stops at the box's edge, which the column covers, so `wireWeekGrid`'s `focusin` listener nudges the box
until a control focused by keyboard clears the room the column takes (its `offsetWidth`) and the box's far edge; a time
field inside the column only has to be in the box. A pointer press (`:active`) never moves the box — its click or
drag-paint would miss the cell.

Each day cell (`.swm-cell`) carries `dir="auto"`: the cell is an ellipsis box, and a clipped box drops the end of its
own direction, so without it a class name written the other way from the interface (an English name in the Hebrew grid,
a Hebrew one in the English) lost its first letters instead of its last. A digits-only or empty name falls back to the
page's direction; the arrow keys still follow the page, not the cell.

## Hebrew calendar converter (`classroom_dashboard.html`)

The dashboard's Hebrew date and Omer count come from its inline Reingold-Dershowitz block (`gregorianToJDN`,
`hebrewCalendarElapsedDays`, `hebrewToJDN`, `jdnToHebrew`, `numToHebLetters`, `formatHebDate`). The same converter
is the first block of `js/hebrew-calendar.js`, the Torah Trainer's module (which adds the weekly reading table;
`torah-and-trope.md` → *Reading schedule*). The two copies are meant to stay identical. The page loads the module too
(for the parsha line below), but the date and the Omer still read the inline copy; switching them over is the next
adoption, not yet done.

---

## This week's parsha (`classroom_dashboard.html`)

`#parshaLine`, under the Hebrew date, names the reading of the Shabbat on or after today: `renderParshaLine(now)`,
called from `updateDateTimeDisplay()`, so a new day, a settings change, `applyI18n` and the colour-coded dark toggle
all repaint it. The reading comes from `HebCal.parshaForDate(now, { israel })` (`js/hebrew-calendar.js`, offline —
the Torah Trainer's module) and the names from `data/parshiyot.json?v=1`, the Trainer's `?v=`, so one cached copy
serves both pages. The file loads on the first render that needs it; a failed load leaves the line hidden until a
later render tries again (a festival week needs no file).

- **Settings:** `showParsha` (default on; the line shows only while the Hebrew date does, so a board that hides the
  date never sees it), `showParshaIcons` (*Show parsha emojis*, default on; read as `!== false`, so a blob from before
  it shows the icons) and `parshaSchedule` (`'diaspora'` | `'israel'`, read through `parshaIsrael()`: anything else
  reads Diaspora and stays stored). All three ride the settings blob — presets, `.ivrit`, AllTools, the account row —
  and the Hebrew classroom starter sets `showParsha: true`.
- **Script:** projected content, so it follows `hebDateScript` (with the date's fallback to English for an unknown
  value), never `I18n.lang`: `פָּרָשַׁת <name>` through `hebDisplay` (nikkud on/off and colour coding apply),
  `Parashat <name>`, or both, the English under the Hebrew as the date does. A doubled week joins its names (`–` in
  Hebrew, `-` in English). Its size is `0.6 ×` the Hebrew date's (`--heb-date-size`), with the date's fullscreen and
  phone factors.
- **Festival Shabbatot** show the festival (`PARSHA_HOLIDAY_NAMES`, keyed by HebCal's holiday key, `key:day` where the
  day changes the name); in Israel Shemini Atzeret shows with Simchat Torah.
- **Icons:** while `showParshaIcons` is on, the first line of every script mode leads with the reading's icon: each
  parasha's (`ParashaIcons.html(r.idx)` from `js/parasha-icons.js`, both halves of a doubled week in reading order;
  `docs/reference/shared-components.md` → Parasha icons) or the festival's (`holidayIconFor(nm.en)`, which stands in
  for a parasha's, so the same switch hides it; the holiday countdown line keeps its own icon). Each line
  carries its own `dir`: the Hebrew-only line is an inline span, and without `dir="rtl"` it takes the board's
  direction, so the icons would trail the Hebrew.
- **The parsha popup.** A parasha week's line, while `showParshaIcons` is on, is a `<button class="parsha-btn">`
  (its `data-idx` the week's indexes, its `data-href` the Trainer link below), and the whole line opens
  `openParshaPopup(idx, href)`: one card per parasha, both halves of a doubled week in reading order. A card has the
  emoji (`ParashaIcons.html(i)`), the names in UI order, the summary, and *Why this emoji:* (`torah.emojis.why_label`)
  with its sentence (`ParashaNotes.get(i)`, `js/parasha-notes.js`, a classic script beside the icons). The footer
  holds *View in Torah Trainer ↗* (the line's link) and *Open Parsha Emojis ↗* (`parsha_emojis.html`), each in a new
  tab. A teacher-opened card, so it follows `I18n.lang`, with each sentence's other language as the fallback (the
  Parsha Emojis page's rule), not `hebDateScript` like the projected line; the Hebrew still goes through `hebDisplay`.
  It is the week editor's kind of modal: backdrop, `aria-modal`, focus on the ×, `_trapTabWithin`, a capture-phase
  Escape, focus back to the line, and an in-place edit committed first; layout-edit mode ignores the button. A note
  that is missing leaves its text out, never the card. The "Both" rows are `span.parsha-row` (block), since a button
  holds phrasing content only.
- **The link** (a festival week, or a board with *Show parsha emojis* off) opens the reading in the Torah Trainer in a
  new tab through that page's own deep links: `?parsha=<en>`
  (a doubled week its first half, as the Trainer's date lookup does) or `?holiday=<key>`. `PARSHA_TRAINER_HOLIDAY`
  mirrors the Trainer's `HOLIDAY_KEY_BY_CAL` — change both. A Shabbat Chol HaMoed, and the Diaspora's Pesach 8 and
  Shavuot 2, have no reading there, so that week's line is plain text. The link's title is UI chrome
  (`dashboard.datetime.parsha_open_title`, empty until the strings load; the button's is
  `dashboard.datetime.parsha_popup_title`).

---

## Holiday countdown icon (`classroom_dashboard.html`)

The countdown line (`#holidayCountdown`, class `heb-holiday-line`) opens with one inline SVG per holiday family,
in place of the 🎉 / 🕯️ the `dashboard.days.holiday_today*` strings once carried — the icon is markup, never a
glyph in a string (same rule as the header icons). The drawings, the title matcher `holidayIconFor(title)` and the
`--hol-*` palette live in the shared **holiday-icons** blocks (JS + CSS; `docs/reference/shared-components.md` →
Holiday icons), which this page shares byte-identically with the Torah Trainer. `renderHolidayCountdown()`
prepends `dashHolidayIcon(next.title)` to every form of the line (countdown, today, solemn today); Hebcal's Erev,
Chol HaMoed and numbered-day titles therefore share their family's icon, and a title the matcher does not know
gets the calendar page. The one exception is Chanukah: `dashHolidayIcon()` (page code below the block's end marker,
so the Trainer keeps the shared full chanukiah) reads the night from Hebcal's `Chanukah: N Candle(s)` title and
draws the shared chanukiah's geometry with only that night's candles, placed from the right as on a real one and
an empty cup in every other branch (`Chanukah: 8th Day` shows all eight); every other title goes to
`holidayIconFor()`. `.hol-ico` is sized in em, so the `--holiday-size` slider and the fullscreen scale rule
size it with the text, and the dark block of the CSS swaps its palette without a re-render.

**The line counts down to the feed's major holidays, and to Tu BiShvat, Yom HaAtzmaut and Lag BaOmer.** The request
asks Hebcal for its major, minor and modern holidays (`maj=on&min=on&mod=on`), and `holidayCounts(it)` — the one
test both `holidayAhead()` and `renderHolidayCountdown()` read — keeps every item that is neither `subcat: 'minor'`
nor `'modern'` and, of those two groups, only a title `HOLIDAY_ALSO_COUNTED` names: the feed files Tu BiShvat and
Lag BaOmer beside Purim Katan, Shushan Purim, Pesach Sheni, Tu B'Av and Leil Selichot, and Yom HaAtzmaut (which it
writes `Yom HaAtzma’ut`, on the observed day) beside Yom HaAliyah, Yom HaShoah, Yom HaZikaron, Yom Yerushalayim and
Sigd, so asking for the majors alone counted from Chanukah straight to Purim and from Pesach straight to Shavuot.
Another day joins by its title in that pattern (and a family in the holiday-icons block, or it shows the calendar
page). A cached list carries the feed's shape (`feed: HOLIDAY_CACHE_FEED`, raised whenever the request changes), so
one cached from an older request is not reused.

**The feed is one calendar year, so the page asks for the next one once this year's holidays are over.**
`fetchHolidays()` requests `year=now`; when that list holds no holiday today or later (`holidayAhead()`, the
countdown's own test: the day after Chanukah in a year when Chanukah ends before 31 December), it requests the
year after the feed's own last item as well and keeps both lists, so the line counts to Tu BiShvat instead of
hiding until 1 January. The year comes from the feed, not from this clock, because the feed's "now" is the
server's. A cached list with nothing ahead is not reused, and a failed second request caches nothing, so the
next load asks again. The request itself lives in `loadHolidayItems()`, and callers that arrive while it is in
flight share it (`_holidayLoad`): the page's start-up and `applyI18n`'s re-render both call `fetchHolidays()`
before the first answer is cached, and each renders from the one answer.

**Before the day the line names the holiday, not the feed's name for its first day.** While the next item is
still ahead (`days > 0`), `renderHolidayCountdown()` reads `Chanukah: 1 Candle` as `Chanukah` and a first day
numbered `… I` as the bare name, the Hebrew likewise (`חנוכה: א׳ נר` → `חנוכה`), and the icon follows that
name — so the count to Chanukah shows the family's full chanukiah, and the night's own candles appear on the
night. The day itself keeps the feed's title ("Today is Chanukah: 3 Candles!"), and so does every other title:
Erev days, `Rosh Hashana 5787`, a `… II`.

## The teacher's own event countdown (`classroom_dashboard.html`)

A second `heb-holiday-line` under the holiday countdown, `#eventCountdown`, counts down to a day the teacher
chooses in the Date & Time panel's *Your own event* group: a name and a date, `settings.eventTitle` /
`settings.eventDate` (the picker's `YYYY-MM-DD`). `renderEventCountdown(now)` runs wherever the date renders —
from `updateDateTimeDisplay()`, so at load, on every settings path (`applySettings`: presets, starters, a `.ivrit`
restore, an account download; `applyI18n`) and at the midnight rollover — and from the two inputs' own handler,
which writes through `saveSettingsToStorage()` on each edit. It reuses the holiday line's strings
(`dashboard.days.holiday_countdown.*`, `dashboard.days.holiday_today`) and `holidayIconFor(title)` (a "Purim
carnival" gets the Purim mask, anything else the calendar page), escapes the title through `esc()` inside a
`.bidi-isolate` span, and hides itself when the name is empty, the date is not a real day, or the day has passed.
It is independent of `showHolidayCountdown` (the General starter turns that off; a secular board still counts down
to its field trip). Like `intermissionHTML`, the two fields are the board's, not a look's: `getSettings({ forPreset:
true })` strips them and `PRISTINE_DEFAULTS` lacks them, so presets, Schedule Sync and the starters never carry or
reset them, while `.ivrit` files, the AllTools export and the account's settings row carry them (they are not in the
registry row's `omit`).

## Weather icon (`classroom_dashboard.html`)

The weather column's `.weather-emoji` slot holds an inline SVG, not an emoji: `WEATHER_WMO[code].icon` names one of
ten families in `WEATHER_ICONS` (clear, mostly sunny, partly cloudy, overcast, fog, drizzle, rain, snow, snow
showers, thunderstorm — the ten emoji the table once carried; an unknown code gets mostly sunny), drawn as flat
48×48 SVGs in the holiday icons' style (the maintainer's pick from three drafts per family). `weatherIcon(key, name,
isHe)` wraps one in `<span class="wx-ico">`: `aria-hidden` while the description shows, `role="img"` named by the
description's text (in its own language) when `hideWeatherDesc` hides it, so the weather is still announced. The
`--wx-*` tokens live on `.wx-ico` with a dark block (cream outline, darker cloud fills) — a dark toggle needs no
re-render — and the print block restores the light palette (the board's token remap cannot reach them). The icon
is `1.25em` of `.weather-emoji`'s font size, so the fullscreen rule scales it, and `hideWeatherEmoji` still hides it.
This page is the only carrier; it is not a shared block.

## Schedule Sync — runs (`classroom_dashboard.html`)

Back-to-back periods that hold the same cell are **one period** to the board. `computeWeekState` groups today's
timed periods into `runs` (`[{preset|null, start, until, firstK, lastK}]`): consecutive periods with the same
cell — one preset name compared exactly, or free — separated by a passing break of at most `RUN_GAP_MAX_MINS`
(10; an overlap counts as none). A longer break (a lunch that is not a period of its own) splits them and still
reads as Passing. In a run, `'active'` covers its inner breaks too; `currentEntry` / `currentIdx` are the run (its
first period's `periodIdx` and index, its start, its latest end), `nowLeftMins` counts to the run's end, and the
target (Next, and the countdown line) is the first assigned cell after the run. Because `checkSchedule` keys on
the date plus `currentEntry.periodIdx`, a run applies its preset **once**, at its start — the board is not reset
(text, spoilers, the video frame, zoom) in the middle of a double period — while the same preset after a free
period or a long break re-applies on its own boundary. **`_lastScheduleKey` is not a render cache:** clearing it
re-applies the period's preset over whatever the teacher has typed on the board, so only a restore, an account
download and a Bulk preset edit Save of the preset on now clear it; `weekChanged()` and `applyI18n()` never do (an
edit that changes what is on now changes the key by itself). The key carries the preset's name, so `renamePreset()`
renames it there too (either shape), or the next tick would read the renamed period as new. The board follows an edit at once rather than at
the next 30-second tick: `closeWeekEditor()` and `toggleScheduleSync()` call `checkSchedule()`; inside the open
editor a paint drag stays one apply, at close. The drawer's preview draws one chip per run; both builders join
their chips with `schedJoin()`, which pairs each chip with the arrow after it in a `.sched-step` that does not wrap
(a line breaks after an arrow, never before one — a word joiner does not hold beside an `inline-block`) and puts a
`<wbr>` between the pairs; a chip moves to the next line whole (`inline-block`), only a chip wider than the box wraps
inside itself, leaving its arrow room, and the arrow carries `dir-arrow`, so it points on to the next class in both
directions of reading — joined without that break the chips are one line and the drawer's body scrolls sideways. The legacy
single-day engine (`currentSchedule`) merges consecutive rows naming the same preset the same way (its rows are
contiguous, so no break limit), and its `preset|until` key holds across the run. The editor grid, the print
view and the week summary read the raw grid and still show every period.

## Schedule Sync — week cycles, A/B and up to four (`classroom_dashboard.html`)

The editor's top ribbon (*Schedule repeats*: every week, every 2 weeks (A/B), 3, 4) sizes a cycle of weeks that share
one bell schedule. **The model:** `scheduleWeek` keeps `periods`, `weekend` and `cells`, and a cycle adds `v: 2` and
`cycle: { n, anchor, weeks }` — `cells` stays Week A and `weeks[i - 1]` holds the classes of the later weeks, each the
same `{sun…sat: [slot per period]}` shape, so a build that predates cycles reads the blob as the single Week A and a
plain week stays `v: 1` byte for byte (no stored blob changes, no sync churn). `normalizeScheduleWeek` validates the
cycle (`n` outside 2–4 means none; a bad anchor reads `''`) and every reader goes through `weekCycleN`, `weekCellsAt(week,
wi)` and `weekAllCells` — never `week.cells` for anything but Week A. Periods are shared, so `addWeekPeriod`,
`removeWeekPeriod`, `sortWeekPeriods` and the calendar import resize every week together.

**Which week it is:** `cycleIndexAt(week, date)` = whole weeks between the Sunday starting the anchor's week and the Sunday
starting `date`'s, modulo `n` — strict calendar alternation, vacations included, changing over at Sunday midnight; no
anchor (or a single week) reads 0, Week A. Turning a cycle on anchors Week A to the current week; the editor's *This week
is* select re-anchors (`setCycleNowWeek`: a date `wi` weeks back) so the board can be put right after a break. A saved
schedule stores the grid and its cycle with the anchor blanked (`weekForSaving`), and loading one keeps the current anchor,
else anchors to this week — last year's schedule never moves the cycle. `computeWeekState` reads today's column from
this week (`cycleIdx`, `cycleN` on the state) and its target scan walks `7·n` days ahead, each day from the week it falls
in, so Next can be in another week; a target 7 or more days away names its week in the countdown suffix
(`suffix_on_day_week`), everything else is unchanged. `checkSchedule`'s date-keyed apply needs no change.

**The editor:** the week tabs (`#swmWeekTabs`, roving tabindex, arrows/Home/End) choose `_swmWeekIdx` — editor state,
never stored, reset on open to the week the board is on — and every grid read and write (`applyCellVisual`, `paintCell`,
the day menu, the legacy day loader, the calendar import's target) uses it; the grid's `aria-label` and the printed
heading name the week, and the ribbon never prints. An empty later week offers *Copy Week A's classes here*. Shrinking the
cycle confirms when a dropped week holds classes (the radio snaps back on Cancel). Letters are the `letter_a…d` strings
(Hebrew א׳–ד׳), composed through `week_name`.

**The board and the drawer:** the Now / Next block leads with a `.nn-week-chip` ("Week A") while a cycle is on (the memo
key carries `cycleN`/`cycleIdx`), and the drawer summary draws one lettered strip per week, the current one marked
(`.wk-strip-row.is-now`), with `summary_cycle` appended to its line. Presets, starters and `applySettings` already
preserve `scheduleWeek` whole, so a cycle rides them untouched; `.ivrit` files, the AllTools export and the account's
settings row carry it as part of that one field.

**A `.ivrit` restore** runs the file's `liveState` through `applySettings`, which keeps the live schedule keys (a display
preset must never clobber the schedule driving it), so `IVRIT_CFG.apply` re-applies them from the file by hand:
`scheduleWeek` (through `normalizeScheduleWeek`), `presetColors`, and Schedule Sync's four switches (`scheduleEnabled`,
`scheduleShowCountdown`, `scheduleShowPeriods`, `countdownShowPresetName`, booleans only) — then `syncFormToSettings()`
for the drawer and `checkSchedule()` for the board, as an account download does. A new live schedule key joins
`applySettings`' kept list and this re-apply together.
