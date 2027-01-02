# Conventions, in full

The code's conventions, the themes and their colours, the logo, the buttons, the knobs, the layout,
analytics, the About panel, the quick tour, and dead code. CLAUDE.md has the short version. Moved here from CLAUDE.md word for
word (PR 164, the plan's item 47; only a note's pointer to text now in another file was
changed). Read it before changing the look, a layout, a button or a knob, and update it in the
same PR. CLAUDE.md ("These notes, and docs/") lists the other files.

## Code

- Vue 3 `<script setup>` SFCs, a mix of `lang="ts"` and plain JS. Composition API with
  `ref`/`reactive`/`computed`. Pinia is only used for the project store.
- Indentation is mostly tabs in `DrumSequencer.vue` and 4 spaces elsewhere. Match the
  surrounding file.
- Large files are split into sections with `// X START` / `// X END` banner comments. Keep them.
- **Names someone reads** (item 86): a control says what it's for in plain words, each its own; which
  ones changed and why: docs/accessibility.md, "What happened, in words".
- **"Instrument" on screen, "machine" in the code** (PR 184, the plan's item 67, the
  maintainer's 1d: "machine" read as jargon to a newcomer). Synth, Bass, Drums and Drift are
  instruments wherever someone reads it (About, Start here, Export's "Instrument stems",
  tooltips, the rail's and the phone's labels for screen readers); the code, these notes and
  saved names keep `machine` (`machineStems`, `data-machine`, `MachineRail.vue`), as saved names
  are never renamed.

## Themes and colours

- Styling: Bootstrap 5 + custom SCSS in `src/assets/styles/`. There are five themes, selected
  by a `theme-*` class on `<html>` (`useTheme.ts`; the names in `src/lib/themes.ts`, `THEMES`):
  **Analog** (the first, since item 89), **Synthwave**, **Dark** and **Flat** (item 103), all dark,
  and **Sunrise** (item 55), the light one. Keep the current look and feel unless a change is requested.
  - **A theme per view** (item 66, the maintainer: "Don't show/allow the sunrise theme on
    desktop full view", and Sunrise first in the Simple view on tablets). Each view offers its
    own (`VIEW_THEMES`, `FIRST_THEME`, `themeFor()` in `src/lib/themes.ts`, unit-tested):
    - **The Full view**: the four dark ones, two by two in the gear (Synthwave, Analog, Dark: PR 92's
      order, and Flat beside Dark: the maintainer's note 3 after PR 224, "the Dark button on it's own line
      looks out of place… instead add the new "flat" theme"); **Analog** until one is picked (item 89, the maintainer's note 7 after PR 211: "Make Analog
      the default/first time visit theme"; Synthwave until then). Sunrise isn't offered there: a browser
      that had it saved for the Full view (item 55 put it in the gear) opens it in Analog.
    - **The Simple view** (the Play view, on a tablet or a computer): all five, in the ☰ menu;
      **Sunrise** until one is picked, a friendlier look for the view that's for beginners.
      There they stand three over two, both rows full (item 103; four in a row before).
    - **Phone mode**: all five, in the ☰ menu, as before; Analog until one is picked, and so on the
      page of a phone held upright. A phone's Full view (the ☰ menu's) is the Full view's.
    - Around them, in Analog too: the page before the app has started (`html:not([class*="theme-"])` in
      `_themes.scss`, and the words of `index.html`'s `#start`), `rescue.html`, a link's picture and the
      installed app's colours (docs/deploy.md). Whoever had picked a theme keeps it.
    - **Each view keeps its own pick**, so Simple | Full brings its look with it: the Full view
      and phone mode under `ui-theme` (the name since before item 55, never renamed: a
      browser's old pick carries over), the Simple view under `ui-theme-simple` beside it (both
      through `storageKey()`). A pick the view doesn't offer is ignored.
    - Sunrise's rules for the Full view's cards stay in `_sunrise.scss`, unused for now (the
      December plan: no feature removed before the break; v3 decides).
  - **Removed** (each in git history): **Sand** (PR 43–44, a matte warm-grey light theme) in
    PR 85; **Slate** (PR 44, a mid-tone blue-grey with teal accents) and the hidden **Light**
    theme (its button had been commented out) in PR 89, with every `.theme-slate` and
    `.theme-light` rule (8.6 kB of CSS). Every element's computed style in the three kept
    themes was checked against the build before, at 1600, 1024, 390 px and phone mode: the
    same, but for the missing button. A browser that had any of them saved opens in the view's first theme
    (`themeFor()`).
  - **Analog** (PR 44): a warm dark panel, charcoal with cream lettering and amber accents,
    an amber-to-orange knob arc (so the LFO's marks are cyan there), an amber monochrome
    screen, a wood-brown page and a copper wash.
    - **Finished in item 89**: what the dark themes share is a cool grey-violet, and Analog still wore it
      (the pads, most of their numbers, the rows' names and wells, a card's side strip, the transport's keys,
      the key of the instrument that's on, Drift's steel plates, the Simple view's cards). Each is now a
      variable its component falls back from (`var(--pad-hi, #3a3546)`) and Analog sets, all in one block of
      `_themes.scss`: `--pt-text-dim`, `--pt-surface-3`, `--pad-*`, `--well-*`, `--key-*`, `--plate-*`,
      `--box-screen`; the small pedals of the Pedals box are the pedals' own colours (`--pedal-*`).
      Synthwave, Dark and Sunrise were compared pixel by pixel with the build before: the same.
    - **A new colour that isn't black, white or a meaning's** (a machine's, a pattern's, a pad's note) needs
      such a variable too. The browser test "item 89: a first visit is in Analog…" goes through every part,
      every instrument, the backs and a phone, and names whatever is drawn in a violet. Mixing in `oklch`
      takes a warm grey round the hues to mauve: mix in `oklab`.
  - **Dark** (its own page since PR 79): a near-black page and a cool grey-violet wash; until
    then it shared Synthwave's pink-to-violet ones, so it wasn't really dark.
  - **Flat** (item 103, the maintainer's note 7 after PR 224: "A "flat" theme"; "Ink", dark, of two mockups; the other,
    Paper, was a light one): solid colours, thin lines, small corners, nothing raised, shiny or glowing. Three
    things make it:
    - **Its colours**, in `_themes.scss` and `_hardware.scss` as every theme's: near-black page (#0b0d0e), screens
      #101214, panels #1f2327, keys and pads #2b3036, a beat's #39404a, lines #343a41; the light and the dark end of each shade the
      same. One orange (#ff6a2b, dark words on it) for what makes something, the knobs' pointers, the open part's
      cord and the logo; the LEDs' mint for what's lit; a knob's arc one light blue; the LFO's a yellow (its
      amber is too near the orange).
    - **A build step, `build-plugins/flatTheme.js`** (a PostCSS plugin in `vite.config.js`, in `npm run dev` too): after each
      rule with a shadow, a gradient or a round corner it writes that rule's flat twin, `.x:where(.theme-flat *)`, with
      only what changes. A shadow keeps its rings (what's chosen, picked, queued, focused) and a coloured
      stripe along an edge; a gradient that shades becomes the colour half way, one that draws (a grid, a level, a
      hole) stays; a corner over 3 px is 3 px, over 11 px 5 px, a circle and a pill stay. `:where` weighs
      nothing and the twin stands right after its rule, so what won before still wins, and **a new card is flat
      without a word about it**. The app's styles hold about 500 shadows and 250 gradients: by hand it would have been a
      second stylesheet, out of date with the next card. It adds 62 kB of CSS (6.8 kB gzipped).
      `/* flat: keep */` in a rule leaves it alone. A shadow or a gradient inside a variable isn't seen: such a
      variable needs its flat value in `_flat.scss` (`--piece-drop`, `--e-1` to `--e-3`).
    - **`_flat.scss`**, what only it changes: the pads' level with an edge, solid as high as the velocity and a tint of the colour
      above, so a quiet step still reads as on; a white line round the step playing, in place of the glow; a wave
      tile's shape in one colour; the screens; the cords as one orange line with grey plugs, no shadow, sheen or
      sand, as in the mockup the maintainer picked; Noise's grain fainter while it's on and its keys on a line (with
      no lip they were lost in it); the Simple view's tokens.
    - Drawings stay as they are: the instruments' pictures, the pedals (their colours, screws and reels), the die,
      the quick tour's spotlight. **Every card keeps its size**: compared with Analog's and with the build before at 1600, 1440, 1280,
      1200, 1024, 820 and 390 px, not one moved.
    - Tests: `src/lib/flatTheme.test.ts`; in the browser, "item 103: the Flat theme…" go through every part, page and
      instrument, the backs and the menus and name whatever has a blur or a shade left; the readability tests go through it
      as through the others.
  - **Sunrise** (item 55, PR 174; the December plan's friendly theme, the kids question's
    cheapest test): brighter, rounder, larger type. Its tokens are in `_themes.scss` (the
    `$themes` map and a `.theme-sunrise` block) and `_hardware.scss` (white caps, and an
    emerald LED, #066a43: the dark themes' mint, or the mockups' #10c17a, measures about 2 : 1
    on white, this 6.7 : 1, and 5.6 on a cap that's down); the rest is in `_sunrise.scss`,
    which says what each part does. Its buttons came last in the gear, after PR 92's order for the dark ones, until item 66 gave Sunrise to the Simple view and phone mode ("A theme per view").
    - **The look**: cream plastic (#fffcf6 cards, #2b2541 ink) on a warm yellow page; white
      silicone pads; light wells under the rows; light rubber Play, Roll a song and REC keys;
      candy pedals. **Each machine in its colour**, from a `data-machine` attribute on the
      root, the rail's rows, the Play view's cards and phone mode's machine keys: Synth sky
      #7cc8ff, Bass sun #ffd257, Drums coral #ff8f7a, Drift mint #6fe0b4 (the rail's rows, the
      Play view's cards, the Step Sequencer card's wash, and the shapes' fill on the screens).
      Since item 71 the colours (`--mc`) are set in every theme (`$machines` in `_themes.scss`),
      for the Full view's headings (see "The instrument shown").
    - **The Simple view's and phone mode's pads are keys at any level** (item 66, option B of
      three mockups at an iPad's sizes, "the tinted cap"; A framed every pad in the ink, C filled
      a lit one wholly in its colour, its shade rising with the level, no fill). The maintainer:
      "when the volume is turned down from 100%, the pad just fades into the background color
      and disappears. If being used on an iPad, it would need to look more like a button,
      regardless of the volume level". A lit pad had been white with its level rising inside
      in its colour, so a soft step (Ramp's first, a ghost) was white on the light page. Now
      every pad (`.pl-pad`, the Drums' `.pl-dcell`) has a 2 px frame (the ink at 24 %) and a
      deeper lip (#a194b9); a lit one's whole face is a pale tint of its colour (`--h`), framed
      and on a lip in a deep shade of it, the level still rising inside in the full colour, and
      its note keeps a dark shadow to read on the pale face. Held, a pad sinks onto its lip;
      the playing step keeps its glow. The frame takes no room (border-box), so every pad keeps
      its size, checked against the build before at 1180 × 820, 820 × 1180, 1366 × 1024 and the
      four phone sizes, nothing scrolling. The Full view's pads (`.dp-cell`, the desktop's) are
      as they were: Sunrise isn't offered there. A browser test holds a pad to 5 % and checks
      its frame, face and lip are in its colour, not the white of one that's off.
    - **The screens are paper**: white (#fffdf8) with a faint dot grid, every line in the ink,
      the shapes filled with a wash of the machine's colour. All of them read `--scr-bg`,
      `--scr-ink`, `--scr-line` and `--scr-shadow` through their own variables (`--sp-bg`,
      `--lfo-lcd-bg`, `--mm-lcd-bg`, `--lcd-bg`, `--mr-lcd-bg`...); the views' canvases read
      `--sp-spec` and `--sp-hit` (the spectrum's and the hit's colours, deeper and fainter)
      and `--mr-light` (the spectrogram's light-screen colours, `spectrumColour(..., true)`)
      when the theme changes. The Drums pads and Drift's plates are light too, lit in the
      row's or chord's colour. A lit key on white is the LED's green on a pale tint of it, and
      text the dark themes draw in a light shade (the drum names, the chosen octave, a pad's
      number) is a deep shade of its colour; the LFO's amber is deeper (#e08e00). The muted
      text (#5d5672) and the dim ink (0.74 of #2b2541) are as dark as they are so the captions
      measure 4.5 : 1 (the browser tests' floor).
    - **The type**: Recursive's rounded cut (see "The type"), monospace for the labels and sans,
      weight 800, for the titles; the Play view's `--fs-*` sizes are a step larger and its
      `--r-*` corners rounder.
    - **Every card keeps its size**: the browser test measures the Full view's cards in
      Sunrise against Synthwave, on each machine.
    - **How it was picked**: round 1 had three looks: A Toy (cream plastic, navy screens), B
      Candy (a bright mid-tone violet with white lettering) and C Blocks (A with each machine's
      colour and sans titles). The maintainer picked C, but not the black behind the Drums pads
      or the Sound page's graphs, so round 2 made them light three ways: C1 Paper (this one),
      C2 Tinted (every screen and pad in the shown machine's pale colour: the most colour, and
      the whole panel changed with the machine) and C3 Cartoon (thick ink outlines, solid
      fills, big grips: busy on the Full view's small screens). The name came from eight
      (Sunrise, Sprout, Primer, Sandbox, Doodle, Breeze, Spark, Toybox): beginner-friendly
      without calling anyone a beginner, and a counterpart to Synthwave's sunset.
  - **The type** (item 85, `src/assets/styles/_type.scss`): the app brings its own letters, so it looks
    the same on every computer. Until then the dark themes asked for the browser's own monospace, a
    different one from system to system, and only Sunrise had a typeface.
    - **One typeface, two cuts**: Recursive (Arrow Type, SIL Open Font Licence 1.1, no reserved name;
      the licence ships as `public/fonts/Recursive-OFL.txt`), its Latin letters cut with fontTools from
      `@fontsource-variable/recursive`, weights 400 to 800. **Recursive Mono**, straight, for the dark
      themes (`recursive-mono.woff2`, 32 kB); **Recursive Casual**, rounded, for Sunrise
      (`recursive-casual.woff2`, 65 kB: it keeps the Mono axis, off for the titles). A file is fetched
      only once something uses it, and the service worker keeps both for offline use.
    - **A rule never names a font**: a theme names its own in `--pt-font`, and every rule reads that
      (`font: 700 10px var(--pt-font)`). The `font:` shorthand sets the line height too: a rule with
      only a `font-size` inherits Bootstrap's 1.5.
    - **The line is the old one's**: Recursive's own is taller than the system monospace's (1.2 against
      Liberation Mono's 1.133, and a browser rounds the ascent and descent apart, so a 10 px label came
      out 13 px tall, not 11), so both files have Liberation Mono's, 0.833 + 0.300 of the size, in their
      own tables (`hhea`, and `OS/2`'s typo values; set with fontTools). It was an `ascent-override` in
      the `@font-face` first (Sunrise's, since item 55), which Safari doesn't know: a line there was
      2 px taller than in Chrome, and a card with it. A letter is 0.6 of the size wide, as the system's:
      6 px at 10 px.
    - **No word is under 10 px**, in any view, theme or part, nor on the backs. The dark themes had
      about 170 pieces of text from 7.4 to 9.9 px (Sunrise's floor was 10 where there was room). The
      letters grew inside the lines they had, so every card keeps its size: the font size goes up, the
      line height stays, the letter-spacing gives way. A pedal is drawn with `zoom` (1.32 in the Full
      view from 1200 px, the phone's knobs 1.3 and 1.45), so its rules' sizes there are the smaller
      ones: 7.68 px is 10 on the screen.
      A wave's name stays inside its key at every width: where the keys are no wider than TRIANGLE
      (720 to 819 px, 1200 to 1333 px) the LED is over the name, not beside it (it ran up to 7.6 px over
      its key on a small upright tablet until item 85). Where a view makes a card's letters larger (the
      Simple view), it gives them their line too: a card's own is in px, for its 10 px ones.
    - **Faint words are readable**: at least 4.5 : 1 where a word is more than a decoration. Chop's row
      while it's off (0.7 of its strength, from 0.45: 2.7 : 1 before), the LFO's sockets that do nothing
      now (their names, from 3 : 1), a colour's caption on a pale pad (`paleHue()` in
      `src/lib/padColour.ts`: dark letters on yellow, green and cyan ones, in phone mode and the Simple
      view).
    - Tests: "item 85: the Full view in the app's own letters…" measures every word of every part, on
      every instrument at two widths, and the backs, as drawn (zoom and scale counted); "item 85: no word
      under 10 px on the smallest phone…", every page. The Simple view's is in "The Play view" tests.
  - **One accent, one job** (PR 93, option A of two mockups; B removed only the gradients):
    the theme's accent is for what you press to make something: Generate, Save (in the ☰ menus; the Full view's
    is a row of its File menu since item 110) and the Random
    wave tile; the pink-to-cyan gradient was on Play only (until PR 149 made Play a rubber key,
    see "Play and REC, Record a take"). What's lit or chosen is in the LEDs'
    colour (`--hw-led`, mint; also the knobs' notches): FM's, Unison's and the LFO's keys, the
    chosen wave tile's ring, the tick boxes (dice badges until item 50), the scale's dots and the chosen piano key, the
    Step Sequencer's dot, and the FM and Unison ribbons, which are dark with their LED lit, as
    Noise's has one. Amber stays the LFO's. The shape cards' screens draw in their own ink.
    Card edges are a neutral hairline (`.pt-card`, the accent faintly until then). The
    Waveforms card has the other cards' background (its wash went). Not changed: the knobs'
    arcs, focus rings, the notices' and menus' gradient borders, the Noise ribbon's colour,
    and phone mode's own tabs and buttons. **Item 85 finished two of them**: Play is the green of
    its LED in phone mode and the Simple view too (a pink one until then: `.pl-go`; in
    Sunrise a white cap ringed in it; the Simple view's, `.pv-play`, is solid green since item 99), and the Noise ribbon, filled with a purple of its own while
    on, is dark with its LED lit, as FM's and Unison's (`--pt-noise-on` went). Captions on a part that's switched off (the
    pedals', Noise's, FM's) are dimmed but readable: `--pedal-ink-off` 0.8 (0.5 measured 1.2
    to 1.9 : 1), 0.86 on Analog's delay, the darkest pedal, whose orange is a little lighter
    too (#d6894f / #b8693a; 0.74 there measured 2.7 : 1 on the Checks' machine, whose fonts
    draw thinner than a local run's), and the text colour less 42 % off the pedals (#666
    measured 2.9 : 1); the lowest is now about 3.7 : 1 (Dark's delay); FM's
    screen is no longer dimmed twice (FMModule's rule for Freq reached it). The plan's
    "9–10 px violet captions" were already near-white after the card redesigns. Labels stay
    monospace (a plain sans was mocked up and turned down).
  - **The patterns' colours** (item 70, look B of three mockups: "lit keys"): each of the six
    patterns A–F has a colour of its own, `--slot-0` … `--slot-5` in `_themes.scss`'s `:root`
    (coral, amber, lime, cyan, violet, magenta, in `oklch`), the same in every theme, with
    `--slot-ink` (#160a26) for a letter on a lit one; `slotColour(i)` (`slots.ts`) sets an
    element's `--slot`. They name patterns, as each machine's colour names a machine, so they are
    outside "one accent, one job": the rail's keys and chain cells, the display's strip and the
    Simple view's keys and cells (see "Patterns A–F"). A key showing is lit in its colour and a
    cell playing too (still outlined in the LEDs' colour); the rail's keys set their caps'
    colour variables, so "A cap never changes the layout" holds. **A key that isn't showing** is its
    colour mixed with the theme's caps, darkened (`--slot-wash` and `--slot-wash-2` in
    `_themes.scss`, mixed in `oklab`), the same rule in the rail, phone mode and the Simple view
    (item 85): until then the small views mixed in `oklch`, which goes round the hues, so B came out
    mauve there and C blue. Sunrise's are washes on white. A browser test compares the three views.
  - **The Simple view's ☰ menu** (item 72, way C of three mockups, "a home screen"): each of its
    eight actions is a round icon in a colour of its own (`data-tile` on ProjectControls' tiles,
    the colours in `_playView.scss`, "The ☰ menu"), the same in every theme, as an app's icons
    on a phone's home screen. They name actions, as the patterns' colours name patterns, so they
    are outside "one accent, one job" too (Save, beside them, keeps the accent); Reset… is red,
    its name too. Phone mode's and the Full view's menus keep their line icons.
  - **The Simple view's rings** (item 72, way B): its pages framed by a ring in the machine's
    colour (`--mc`), FX's charcoal and Key's lilac (docs/play-view.md, "The Simple view, round
    2"): a machine's colour names the machine, as on the rack's cards.
  - **The effect pedals** (PR 79, option A of three mockups: B was the pedals in the theme's
    hues, C dark enclosures with a coloured band): each keeps its own colour (an orange delay,
    a yellow overdrive, a stone reverb; the tape deck, PR 90, green), shaded per theme in `_themes.scss` (Synthwave coral
    and lavender, Analog burnt orange and cream), with its name and
    captions in dark ink (white with a glow was hard to read). The pedals read
    `--pedal-hi` / `--pedal-lo` (body), `--pedal-foot-hi` / `-lo` (the name's half; unset, the
    body's), `--pedal-ink`, `--pedal-ink-off` (captions while off), `--pedal-name`,
    `--pedal-name-shadow` and `--pedal-switch-hi` / `-lo` (the footswitch); the fallbacks are
    the first colours. The big screen's F-keys were tinted per theme too (until PR 108 removed
    the screen), and FM's and Unison's keys take the caps' colours. Fixed on purpose: the pads' note colours, the LFO's
    amber, the Noise card's Color swatch, the footswitches and sockets.
  - Theme colors are CSS variables set per theme in `_themes.scss` (the `$themes` map, plus
    per-theme blocks; the knobs' and pads' in `_drumSequencer.scss`, the rail's screens'
    in `MachineRail.vue`); use them rather than a fixed color that only suits the dark themes. For
    example `--pt-inset` is the background of an inset panel inside a card (Pattern Tools'
    sections, the Sounds and Patterns boxes; mixed lighter, the Sound and Compose sections):
    dark. Others: `--pt-wash` (a pink-to-violet
    gradient, now only the page behind the frame in Synthwave: the Waveforms card and the
    Melody Maker's chosen key lost it in PR 93; `--pt-wash-ink` is the text on it),
    `--pt-page` (the page behind the frame, the wash unless a theme sets it),
    `--pt-surface-3` (the ribbons, NOISE's too; unset in the dark themes, so the fallback), `--pt-menu-caption` (captions in the ⋯
    menus). A new theme needs a button, its name in `THEMES`, a `$themes` entry, and the
    blocks above. A light theme needs dark text in many places the dark themes take for
    granted: Sunrise's are in `_sunrise.scss`, by part (Light had `.theme-light` rules for
    them before PR 89; see git history).
  - In a scoped `<style>`, write `.theme-analog .x` (Vue scopes the last part only, so the class
    on `<html>` still matches); `:global(.theme-analog) .x` drops the `.x`. Item 50's display
    and preset steppers did (PR 167 to item 77, the maintainer's note 2 after PR 196): the rule
    landed on `<html>`, so in a window taller than the app Analog's page was the display's flat
    brown below it, and the display and steppers kept Synthwave's navy. A unit test now fails a
    scoped style that follows `:global()` with more of a selector ("scoped styles" in
    `src/templates.test.ts`), and a browser test checks `<html>` has no colour of its own in any
    theme ("item 77: the page below the app keeps its theme's gradient…").
  - Browser tests check that those panels' captions and the pedals' names are readable in every theme, and
    that each button applies and remembers its theme, each view its own (item 66).

## The logo

**The sun going down into a wave** (item 93, PR 216; the maintainer's notes 2 and 2b after PR 214: "A better
version of the logo and better placement in the app" and "at the very least, a logo that has colors that match
the theme colors"). A disc shaded from the top down in three colours, with three waves cut out of it, wider and
flatter the nearer they are; what's behind shows through the waves, so it sits on any ground. One of three
marks drawn on the review page; the others were an eclipse whose edge is a wave, and Roll a song's die with
its pips along a wave. Until then: a violet picture of palms and a grid, the same in every theme, whose word
("Ephemeral") couldn't be read at 60 px.
- **Its drawing** is `src/lib/logo.ts` (paths worked out once, unit-tested). `AppLogo.vue` draws it: its size is
  `--logo-size`, `words` puts **Ephemeral Wave** beside it in the app's letters, two lines high, `label` names it to a screen
  reader (left out where words beside it say the same).
- **Each theme's own colours**, `--logo-1` to `--logo-3` in `_themes.scss`: a warm evening in Analog (amber to
  rust), neon in Synthwave (cyan, pink, violet), moonlight in Dark (mint to blue), a morning in Sunrise (gold,
  coral, pink), and one plain orange in Flat. A new theme needs its three.
- **Where**:
  - The top bar's left end, 44 px, the link home (docs/deploy.md): with the name from 992 px, the sun alone
    under it, and neither under 576 px, where the project's name needs the room.
  - The ☰ menu's head: in the Simple view between the ✕ and the project's name, with the name from 768 px; on
    a phone the sun alone, at the left.
  - The help's title, the page of a phone held upright, and the sticker on Compose's back.
- **The app's icons** (`public/icons/`) are the same sun in a sunset's gold, orange and pink on Analog's brown,
  whatever the theme: `scripts/render-icons.mjs` draws them (run it after a change to the logo, then
  `scripts/render-preview.mjs`, whose picture has it too). A browser's tab has the sun alone, with two bolder
  waves: at 16 px three run together. The files' names and what they're for: docs/deploy.md, "Install as an app
  (PWA)".
- **The name** stays Ephemeral Wave ("… Studio" for the app): docs/plan.md, "Decided in the review after PR 214".
- Tests: "item 93: the logo…" (two), and `src/lib/logo.test.ts` (every icon named is there, and no other).

## Buttons

- Buttons (PR 63, "soft caps", option A of three mockups): every button is one of three
  hardware kinds, and their look is in one place, `src/assets/styles/_hardware.scss`.
  - A **push button** is a raised cap that sinks while pressed and springs back: every
    `.pt-btn` and `.pt-seg-btn`, and anything with the class `hw-cap` (File, Undo, Redo, Save,
    the tempo's − and +, Generate; the preset boxes' dice until item 50). `hw-cap-sm` is a small cap
    (1 px of travel instead of 2). Generate and Save are caps in the accent's colours
    (they set `--cap-hi`, `--cap-lo`, `--cap-edge`, `--cap-ink`), one hue each (see "One accent").
    Play was one too, in a pink-to-cyan gradient, until PR 149 made Play and REC rubber keys in
    the pads' material (`TransportKeys.vue`; see "Play and REC, Record a take").
  - A **switch** is a row of caps; the chosen one stays down with its LED lit. `hw-led-top`
    puts the LED over the label (Melody | Arpeggio, FM's ratios, the LFO's Wave and Target, the
    pad settings, the Export dialog); `hw-led-mini` is a slim LED bar at the cap's top edge
    where the label leaves no room (the theme buttons, MIDI Learn; the preset boxes until item 50).
  - A **toggle** is a cap with an LED beside its label (`hw-led-left`), down and lit while on:
    Filter's VEL switch and RETRIG (`PillSwitch.vue`), Pitch's Scatter (Random until item 50), the Repeats brush, the
    arpeggio's Skip (Pattern Tools' and the Melody Maker's Active Pads Only were toggles until
    PR 98). The
    tiles (the eight waves, and on the phone the LFO's power tile; FM's and Unison's until PR 77) are caps too, with the LED beside
    their caption; they keep their icons, animations, dice and the Pulse Width knob (which
    goes down with its tile), and the chosen one has a thin ring in the LEDs' colour (the accent
    until PR 93). The Random tile stays filled in the accent (the maintainer's call): it makes
    something, as Generate does.
  - A cap counts as down when it has `is-active`, `on`, `active`, `hw-down`,
    `aria-pressed="true"` or `aria-checked="true"`, whichever its component already used.
  - **A cap never changes the layout:** the edge under it is a `box-shadow` and a press is a
    `transform`, so every cap is the size it was before PR 63 (checked against the build
    before, every card and button at 1600, 1280, 1024, 820 and 390 px: only the pills that
    gained an LED are a few px wider). A component gives its cap a size and nothing else: no
    background, border colour, box-shadow or transform of its own. Padding for an LED comes
    out of the cap's own padding.
  - **A cap that sets no corner or edge of its own gets the kind's** (item 85: 6 px, and a clear 2 px
    edge, the browser's own width, so nothing changes size; `button:where(.hw-cap)`, which any corner a
    component sets beats). Until then those had the browser's, square: 34 keys of the Full view among
    rounded ones.
  - The caps' colours are per theme (`--cap-hi`, `--cap-lo`, `--cap-edge`, `--cap-ink`; the
    LED's `--hw-led`, `--hw-led-off`): dark caps in every theme with a button.
    Clear and Reset have red lettering (`pt-danger`).
  - Not caps, on purpose (the maintainer's call): the pedals' CRUSH and PING PONG switches and
    footswitches. Also left as they were: the piano keys, the NOISE
    ribbon (which got an LED in PR 74), the LFO card's ribbon and sockets (PR 75), FM's and Unison's ribbons and keys and Pitch's Random pill aside the screens (PR 77), the ⋯ menus and their sliding switches, the Sound / Pedals / Compose tabs, the
    wave tiles' tick boxes (their dice badges until item 50), and phone mode's own top bar, steppers and pads (the desktop
    panels it shows on its Sound, FX and Key pages have the caps).
  - A browser test checks a push button sinks and springs back, a chosen option, a toggle and
    a tile stay down with the LED lit, and that no cap changes size.
- **The die** (item 50, the maintainer's 5: "the dice stand out"): **one look for every dice**,
  `DiceFace.vue`: an ivory face with plum pips, ringed in the theme's accent (PR 93's rule: the
  accent is for what makes something), lit from the top left; **it tumbles when rolled** (it hops
  and turns a quarter at a time, a new face each turn, landing on another: the Random wave
  tile's roll since PR 85; none with `prefers-reduced-motion`, only the new face). Only the
  picture: the button round it is the caller's (`rolls` going up starts a roll). With `song`, it
  also rolls when Roll a song does (item 59: `SONG_ROLLS`, `src/components/diceRolls.ts`,
  provided by DrumSequencer and counted up at each Roll a song): the steppers' dice, the Song
  dice and the Play view's Pads page's two, the dice whose settings Roll a song rolls. The dice:
  each header's Sound and Pattern dice (24 px), the rail's Song dice (24), Roll a song (30), the
  Random wave tile (30; 26 until then), Pattern Tools' two (until item 117, which took them out),
  Generate's for a melody (20; an arpeggio's Generate shows rising notes: it isn't rolled), the
  phone's two (30). **Only dice roll, and nothing that isn't a dice looks like one**: "Random"
  meant seven things, so the Pitch card's Random is **Scatter** (each note its own offset, a
  setting, not a roll), the arpeggio's Random order **Shuffle**, and the wave tiles' and the Sample strip's dice badges are **tick boxes**
  (`.mix-tick`, 16 px, a mint tick while the wave is in Random's mix). Their saved values stay
  `'random'` (names that are saved are never renamed). The dice and the steppers' caps are at
  least 32 px on a touch screen in one column (`_hardware.scss`).

## Bootstrap and assets

- Only the Bootstrap parts the app uses are built (`_bootstrap-custom.scss`): root variables and
  reboot, the grid's `.container`, `.row` and `.col-12`, `.visually-hidden`, and the utilities
  `.d-flex`, `.position-relative`, `.align-items-center`, `.gap-2` and `.text-center`. Any other
  Bootstrap class (`mb-3`, `btn`, `form-control`, ...) does nothing until you add its part
  there: a utility to the `$utilities` map, anything else as an `@import` of its file, in
  Bootstrap's order (see `node_modules/bootstrap/scss/bootstrap.scss`).
- Reference runtime assets in `public/` relative to the page (for example `audio/kick.mp3`)
  or through `import.meta.env.BASE_URL`. Never start the path with `/`, or it breaks under
  the `/studio2/` base.

## Messages
**One place, one at a time** (item 88, the maintainer's note 4 after PR 211: "on a phone, the message about
doing a mass export zip of all the songs conflicts with another bottom right corner message. check all
messages and make sure none overlap or get in the way of each other"). Until then each had a corner of its
own, and on a phone Back up lay under the Phone view key.
- **Whose turn it is**: `src/composables/useNotices.ts`. A component says when it has something to show
  (`useNotice(id, () => …)`) and draws it only while the answer is true. `NOTICES` is the order, the first
  first: a link copied, a delete's Undo, Play with nothing to play, `tell()`'s, MIDI learn's bar, work left
  unsaved, a friend's song, a new version, the reminder to back up. The others wait and come when it's gone:
  the 12 seconds that "as you left it, not saved yet" has count only while it's on the page.
- **What a finger has just done is answered at once** (`AT_ONCE`, the first five), over a menu or a sheet too.
  The rest wait until menus, sheets and the quick tour are closed; the tour waits for any message.
- **Where**: `.notice` (`_notices.scss`), the one box they all wear: at the foot, in the middle, 16 px up;
  clear of a small window's foot (`--foot-h`) and of the Simple view's bottom bar
  (`html.play-view-on`: 96 px, 164 upright). `words` is one that's only words (nothing in it to press).
- **A new one** gets an id in `NOTICES` where it belongs, `useNotice()`, the class, and no place of its own.
  The ☰ menus' own lines (Saved in this browser only) aren't messages: they're part of the menu.
- Tests: `useNotices.test.ts` (every pair, in either order; what shows over a menu), and "item 88: the
  messages come one at a time…" in six views: left unsaved, a new version, a link copied and the reminder, all
  wanted at once: one there, on the page, its keys not covered, clear of the foot and the bar.

## Knobs

- Knobs: `taper="log"` makes a knob logarithmic (each part of the turn multiplies the value
  by the same amount; min must be above 0), for times and frequencies with a wide range. The
  pitch envelope's Decay uses it (5–2000 ms, 100 ms at half a turn); Cutoff could too.
  `bipolar` (min = −max) draws the arc from a zero tick at the top, for amounts that go both
  ways (the pitch envelope's Amount). `size="mini"` (26 px) with `hideLabel` is for a knob on a
  tile (Pulse Width); the label is still its accessible name. `modValue` (a dot on the ring)
  and `modRange` ([low, high], a faint outer arc) draw where something else, the LFO, moves
  the setting, without moving the knob (see "LFO visualizer"). `detents` (values) are soft
  notches: a drag holds on each for 14 px (`DETENT_HOLD`, 7 % of the 200 px turn) before
  carrying on, never jumping, and lands on the exact value (`src/lib/knobDetents.ts`: the drag
  moves along a "travel" one hold longer per notch). A `bipolar` knob has one at zero unless
  given others. The arrow keys ignore them (they move one step anyway). A MIDI controller's
  knob goes along the same notches with a lighter hold (`CONTROLLER_DETENT_HOLD`, 4 %: its turn
  is short, and at 7 % a third of Tempo's turn would sit on notches), so it reaches them (128
  steps over 20–300 BPM would otherwise skip from 119 to 121). Each notch has a tick on the
  ring in the notch colour (`--knob-detent`, mint:
  apart from the blue-to-pink arcs and the LFO's amber); while the knob sits on a notch
  (`at-detent`), that tick and the pointer light up (`--knob-detent-on`), and the Tempo and
  Swing readouts under their knobs too (`.stepper-value.on-stop`). Notches now: Tempo 60, 90,
  100, 120, 140, 160, 174 (`TEMPO_DETENTS`); Swing 8, 16, 24, 33, 42 % (`SWING_DETENTS`: the
  knob's 0–50 % moves every second step up to half a step, a drum machine's 75 %, so these are
  its usual 54, 58, 62, 66 and 71 %; 33 % is a triplet and reads "33% (triplet)"); every
  bipolar knob's middle; Noise Color's Pink, White and Blue (a pad's Fine at 0 until item 33
  removed it). Knobs with
  hard stops (Delay Time, the LFO's Rate) have none.
  A drag follows the mouse on `window` until its `mouseup`; since PR 97 a move with no button
  held ends it too (`ev.buttons === 0`), for a release the page never heard (let go outside
  the window, a touchpad's tap-and-drag): the maintainer saw WOBBLE keep following the mouse
  now and then. It couldn't be reproduced here, and nothing in the page swallows a release.

- Knobs: give every `<Knob>` a `label` (or an `aria-label`), and a `value-text` (what a
  screen reader says, such as "120 ms") when its number isn't the real value, for example a
  0..1 position. The text is usually the knob's tooltip. A new knob on the panel also gets a
  `midi-id` and an entry in `MIDI_KNOBS` (`src/lib/midiLearn.ts`), so MIDI learn can link it.

## Layout

- **The Full view, in pieces** (item 83; what each piece is, why, and the cables: docs/cables.md). A CSS
  grid, `.ds-grid`, in the `LAYOUT` sections of `DrumSequencer.vue`'s template and styles. From PR 41
  ("C1", picked from mockups) until item 83 it was one piece of hardware that filled its frame, all of
  it on show at once.
  - **The frame** fills the window less a 16 px margin, up to 1334 px (`.app-frame` in `App.vue`; 1320
    until item 83), instead of Bootstrap's container steps, with 16 px above and below (PR 92: nothing
    sits outside it any more). The page shows between the pieces.
  - **In the middle of a tall window** (item 99, the maintainer's note 3 after PR 220; `App.vue`): from 1200 px
    the frame is at least the window's height and what's in it is centred, so a 2560 × 1440 one has 165 px
    above and below. `safe center`: in a window shorter than the app (1142 px) it starts at the top and scrolls,
    as before. The four parts are one height, so opening another moves nothing. Under 1200 px the page's height
    changes with the tab that's open, so it stays at the top.
  - **A piece** (`.in-pieces`, the styles' `THE PIECES`) has a body of its own, a light top edge and a
    shadow; its edge's and body's colours are in `_themes.scss` (`--piece-edge`, `--piece-hi`,
    `--piece-from`, `--piece-to`). Phone mode and the Simple view keep their one frame.
  - **The top bar** is the first. The logo sits at its left end ("The logo"; ProjectControls' `brand` slot; the link
    home; hidden under 576 px, where the song's name needs the room), the name and Saved | Not saved in the middle (item 110: docs/projects.md, "The top
    bar and the File menu"), the gear at its right end (the `tools-right` slot). The gear's panel is Theme, MIDI and Extras: the guitar helper's switch
    (item 98), which puts a guitar key before "?" (docs/guitar.md, "The guitar helper"). Open, it dims the page behind it as the File
    menu does (item 116; the maintainer's note 8 after PR 233), the gear lit over the dark; a click there closes it. Not during MIDI learn, when the knobs behind it are what's clicked.
  - The Step Sequencer has no Vol knob while there's one lane (PR 92): the lane's `channelVolume` is
    still saved and played (a project's is kept, File → New's is 0.5), and comes back as each machine's
    level.
- **From 1200 px**, top to bottom: the transport (122 px tall) over the instruments' keys (206 px wide)
  and the Step Sequencer (326 px tall), the three of them one piece; a gap of 92 px for the cord (56 in
  a window under 720 px tall, a laptop's: docs/cables.md); the four boxes (82 px); and 12 px under them
  the one part that's open, the page's width:
  - **All four are 379 px tall** (`--part-h`; item 88, the maintainer's note 6 after PR 211: "Can we make them
    so they are all 1 size that doesn't change when switching between Song, compose, sound, and pedals?"), so
    opening another moves nothing. They were 279, 423, 379 and 338: Song's rows, letters and cells grew, the
    pedals sit in the middle, and Compose's stacked tools moved closer together (no key got smaller).
  - **One top line for all four** (item 96, the maintainer's note 2 after PR 217; `ONE TOP LINE` in
    `DrumSequencer.vue`'s LAYOUT): the names in one place, 24 px under the part's edge and 17 px in, in one
    letter (14 px, bold, capitals), and what's in the part from 48 px down, 314 px tall. Until then each part
    had a top of its own: Sound's a picture and a line of the instrument's colour, Pedals' and Compose's
    inside a frame of their own, Song none. The instrument's name keeps its colour ("SYNTH Sound", "BASS
    Pattern Tools"). A browser test measures the names in every part.
  - **Compose**: Pattern Tools (its screen over its keys) beside the Melody Maker, twice as wide.
  - **Sound** (item 117, A of three mockups after PR 233, "all on one page"): **the waves at the left**, 420 px (364 under 1334 px),
    as one set of large keys, four across: the eight waves, then Sing, Sample (as wide as two) and Random. At the right
    **two straight rows**: Envelope, Pitch, Filter and Noise; FM, Unison and the LFO. Envelope, Filter and the LFO have
    screens, the other four their knobs and keys (docs/synth.md, "The shape cards"), and the LFO is as wide as FM and Unison
    together, its knobs, waves and RETRIG in a column beside its screen and its sockets (`LFOGroup`'s `column`). Every row
    is filled edge to edge, and the two columns end on one line. Until then: the waves beside FM over Unison, Random a tall ninth
    column, Sing and Sample strips under them, and at the right three screens over Noise, its six keys and the LFO.
  - **Pedals**: the three pedals and the two decks, lo-fi over Pump (item 105), in one row, in the middle, 1.32 times their
    size in a narrower window.
  - **Song** (the machine rail, `song`): Mixer, the instruments' rows over the scope and spectrogram,
    beside Song, the pattern keys on the top line over Chop, the ambient sounds and the chain
    (docs/rail.md, "The machine rail").
  - A card stretched taller than its controls keeps them centred. FM and Unison are cards of their own;
    their ribbon is the on/off switch.
  - **No name runs over its key**: a browser test measures
    every key of every part at 1600, 1280 and 1200 px.
- **Under 1200 px**: the rail (the big screen until PR 108) beside the transport, the steps across, then
  tabs (Compose, Sound, Pedals: the boxes' order since item 96, and it still opens on Sound; not saved) and the one they show (`data-tab` on the grid; the arrow keys
  move between tabs), which are one piece. The gaps are 22 px, 18 under 720.
  - **From 720 px the transport's card** is as tall as the rail beside it and had a band of nothing round its knobs (the maintainer's note 4 after PR 234: "There
    is a lot of empty space around the knobs"). Since item 112 (A of three mockups, `scripts/mockups-234/`; B had the keys down the right, C
    four in a row): a larger display with the song's parts lettered (docs/patterns.md, "The transport's display"), **the four knobs two by two**, 1.2 to
    1.42 times as large (`--dial`: 72 px, 85 from 800, 70 from 1120, where the rail is lower), each with its name and its number beside it, and **two even rows
    of keys**, Play the widest. Nothing got taller: a browser test checks the card ends where the rail does.
  - **Under 720 px, one column** (item 112, B of two mockups; the maintainer's note 3 after PR 234: "It seems like the play button section maybe at the top
    instead of the song builder, which should be further down the page … and an easy way to switch between synth, bass, drums and drift without
    scrolling down"). In order: the top bar, the transport (the display, Loop | Song, Play and REC, Roll a song, the knobs), the pads, the tabs. The rail was
    on top of it all until then; it's **a fourth tab, Song**, teleported there as from 1200 px, so the page is 12 to 16 % shorter.
    - **The four instruments are along the window's foot**, always in sight (`.ds-foot`: `InstrumentKeys` with `foot`, a picture over a name, its LED
      turning it on and off; the pads' heading leaves out its own). In a window under 480 px tall they're 40 px, without the pictures.
    - **Play is there too, for good** (item 120, the maintainer's note 4 after PR 239: "permanently to the bottom row with the 4 instruments … and remove it from the top
      section"), at the right, the page's only Play. The transport's line is then Loop | Song, Roll a song and REC, down to 320 px (`TransportKeys` with `no-play`). From item 112 until then it
      joined them once the transport's had gone by. A phone held sideways in the Full view is wider than 720 px, so it has no foot and its Play is the transport's.
    - **The top bar is File, the dot and the song's name, and the gear** (item 120: "clean up the top bar while you're doing this"), with a phone's Phone view key: **Undo and Redo are the File menu's
      first line**, and **the guitar helper is shown and hidden by its switch in the gear** (Shown, Hidden), with no key of its own. A phone has this bar whichever way it's held (`smallBar`).
    - What opens near the foot keeps clear of it: `--foot-h` for the page's end and the messages; `pageFloor()`
      (`src/lib/pageFloor.ts`) for the guitar's window, the quick tour, and **every list** (`intoSight()` in `useLayer.ts`, item 120): one that would go under the foot, or over the page's top, goes to
      the side of its key with more room, and scrolls if that's too little. The Scale list was cut off there (the maintainer's note 3 after PR 239).
  - Sound is three rows (item 117): the waves, six across with Sing, Sample and Random after them; Envelope, Pitch, Filter,
    Noise; FM, Unison, LFO. From 720 to 819 px the LFO has a line of its own; under 720 px the waves are four across and
    the cards two by two, Filter, Noise and the LFO the whole width.
  - The Pedals tab's (Effects until item 85: one name for each thing) are 120 px wide, centred, three across with the tape deck and Pump's (item 105) under them (PR 78;
    they were stretched); under 720 px still three across, about 110 px each (PR 90; one under another
    before, when each had its tall footswitch).
- **Cards that change shape with their width** use container queries on their own width, not the
  window's: Pattern Tools (its screen over its two rows of keys; beside them from 600 px wide; under
  340 px Octave and More in a row of their own), Noise (on the Mod pages, its keys beside the knobs, under them
  below 320 px), and Melody Maker (its screen beside the keyboard and controls from 640 px; that
  left column stops at 400 px and a one-column card's keyboard at 420 px, centred, so the keys keep about
  the desktop's shape: PR 78).
- **A steady right side** (PR 128, the plan's item 10; since item 83 the whole page): switching
  instruments moves nothing.
  - Over 640 px (`min-width: 640.02px`, as Rhythm's pads wrap at `max-width: 640px`) `.ds-steps` is a flex
    column at least `--steps-h` tall (321 px, Drums', the tallest; 326 from 1200 px, where the four
    instruments' keys beside it need them; 370 in item 82, as tall as the rail beside it) and its pads
    are at the top under the header (`margin-block: 0 auto`; centred until item 38, so Synth → Bass moved
    the pads 64 px), **every machine's first row 75 px from the card's top** (item 38): where the Synth's
    and Bass's pads are under their ⋮ and step numbers, Drums' cells (its grid 11 px shorter at the
    bottom, so the card stays 321 px) and Drift's plates (`data-machine` on `.step-card__grid`); the room
    under the Synth's pads holds its rows (item 42).
  - From 1200 px every part is at least `--part-h` (379 px, the Synth's Sound; `--sound-h`, 763 px, until item
    83, its three rows one under another; only Sound until item 88), and so are the backs. Bass's, Drums' and Drift's Sound grids
    are `auto 1fr auto`: the middle row grows.
  - **The pedals are in one place on every machine**, in the Pedals part and in the Pedals tab (item 38),
    where they are alone: the machine's component is hidden at its root (`.ds-sound > .bass-sound`...; a
    scoped rule can't reach further in, which is why Drums' rule, naming its cards, missed them and
    Bass's and Drums' tabs showed their Sound cards beside or over the pedals from PRs 115 and 119), and
    the Sound's head (Keep as drum) too.
  - Under 1200 px the Sound tab is each machine's own height (nothing is beside it).
  - A machine whose pads grow past 326 px, or a part past 379, needs the number raised (or the part made
    shorter, as Compose was): "item 88: the four parts are one height…" measures all four on every
    instrument at 1200, 1366 and 1600 px, and that nothing runs over. The browser test
    "steady: switching instruments moves nothing" compares every machine at 1600, 1280, 1024 and 820 px,
    the first rows and the pedals.
- **The Full view on a phone held upright** (PR 107; `pointer: coarse` under 720 px, Full view in
  phone mode's ☰ or "Use the Full view instead"): the pads are two rows of 8 (under 640 px for any
  pointer: `repeat(8, …)` and 5 px apart in `_drumSequencer.scss`, the `.pad-row`'s 12 px right padding
  dropped, so the rows are centred; they wrapped into 6, 6 and 4 before), and on a touch screen the caps
  are at least 32 px tall (the block at the end of `_hardware.scss`, scoped to `.ds-grid`, so phone
  mode's pages don't change: the preset steppers and their dice (item 50; the boxes until then), the Song
  dice, Pattern Tools' dice, Pattern Tools, the Melody Maker's steppers and switches, VEL, FM's and
  Unison's keys...; `.ds-grid` three times to beat the components' scoped sizes), and a pad's ⋮ is
  32 × 28 px (`SynthStepGrid.vue`). Held sideways (844 px) nothing changes but the screens' touch (see
  "The shape cards"). Small corner badges (the tick boxes, TAP, REC) are left as they were.
- **The Waveforms card**: since item 117 Random is a key like the waves', the last of the row under them, with the accent's ring.
  Until then its eight tiles were a 4×2 grid, and **Random** a tall tile in a narrow
  ninth column beside them (PR 83, option B of two mockups; A was a 3×3 grid, whose tiles came out wider
  than tall; `RandomWaveTile.vue`, as tall as both rows). It replaced a long button under the tiles that
  stayed down while the pads played a mix, so it didn't read as something to press again.
  - Random **never stays down**: each press rolls the pads' waves again (from the waves ticked; dice
    badges until item 50), and its die tumbles: it hops and turns a quarter at a time, showing a new face
    each turn, and lands on a face other than the one it started from (PR 85; before, it spun a whole turn
    round a point off its centre, its face never changing, and shrank mid-roll on the first press; 26 px
    either way, 30 since item 50, the die every dice is, see "The die"). With `prefers-reduced-motion` no
    tumble, only the new face.
  - **Which waves the tick boxes (the dice badges until item 50) pick from is saved with the project**
    (PR 85; `synth.randomWaves`, the waves in the tiles' order; before, the page kept it, so it carried
    over to File → New and every project opened): File → New and a sound preset
    (`resetSoundToFactoryDefaults()`) light every badge, a project saved before it opens with all, and
    `soundKey()` leaves it out (a badge isn't part of the sound, so it doesn't unlight a preset). A badge
    clicked is an undo step.
  - While the pads play a mix it shows it: a small bar per pad in its wave's colour (`padWaves`,
    `WAVE_PALETTES`' middle colour; two columns of eight), over "Mix / roll again" (its accessible name
    says so too). A wave tile is lit only while every pad plays its wave (`litWave` in
    `DrumSequencer.vue`, PR 64); after Random, or a pad's wave changed in its ⋮ menu, the pads play a mix:
    no tile is lit.
  - In one column (under 720 px) the card is 40 px shorter than with the long button. The phone's Sound
    page keeps its own wave keys (five across, TRIANGLE as TRI), lit by `litWave` too since PR 106, with a
    Random key two wide in the accent (it rolls the pads' waves, as the tile does). The main wave
    (`selectedWaveform`, for MIDI notes and the one-shot) stays the last tile clicked.
  - **At rest the tiles are only their waves** (item 85): a tick that's on shows with the mouse over its
    tile, with the keyboard on it, and all of them over Random, so Random says what it may pick from (all
    eight are ticked in a new project, so eight ticks said nothing); one that's off keeps its empty box in
    sight. Pulse's knob shows over its tile, and while Pulse is the wave. On a touch screen the ticks are
    there, faint, and the knob always.
  - Pulse Width is a mini knob in the Pulse tile's top-left corner (the tick box is top-right), placed
    beside the tile's button, not inside it, so turning it doesn't pick the wave; the tile's bar is drawn
    as wide as the pulse. When the LFO's target is Pulse and nothing plays Pulse (`pulseInUse`: the main
    wave, or any step that's on in an unmuted lane), the Pulse target button is dimmed with a title saying
    why, and the LFO's tile reads "No Pulse".
- **Checking a layout change**: at 1600, 1280, 1024, 820 and 390 px against the build before it. Not every
  space needs filling, but empty space needs balance, and columns end on one line, as on a piece of
  hardware. The browser tests:
  - "laid out like hardware…": the pieces, the boxes and each part at 1600, 1280 and 1200 px (flush
    bottoms, one line of knobs, rows filled, titles on one line, no sideways scroll), the tabs at 1024, 820
    and 390 px.
  - "every control can be clicked…": none drawn over by another, on every machine, in every part and tab
    and on every back, at 1600, 1280, 1200, 1024 and 390 px (skipping a card dimmed on purpose: `inert`,
    or Generate on Drift). A stretched card is a flex item, and a flex item with a `z-index` is drawn over
    earlier positioned siblings, which hid the Noise switch (its ribbon) after PR 41.
- **The Full view, round 2** (item 71; the maintainer's picks from three mockups each, behind
  `?mock71`, photographed at the five widths and as colour blindness sees them; the mockups' code
  is in commit 154a223, removed when the picks were built):
  - **The instrument shown** (the maintainer's 5, way B): the instrument's name big in its colour
    (`--mc`), uppercase, as the Step Sequencer's title (`.ds-head`, 21 px; its accessible name "Synth
    step sequencer") and Sound's (`.ds-shead`: "SYNTH Sound"), and a 3 px line of its colour along the
    Step Sequencer's top. (Sound had the line and the picture too until item 96: "The parts' tops look
    different", and all four have one top line now.) The Step Sequencer's
    picture is on the instrument's key beside it since item 83, and in its title under 1200 px. The
    colour is never the only sign: the name and the picture say it too. "Step Sequencer · Synth" and the
    pattern presets' "Presets" caption went (the name says whose they are). The headings are no taller
    than the headers were (23 and 17 px: the pictures reach into the headers' padding), so no card grows.
    A was a heading over the pads only, C tabs over the cards.
  - **The header steady** (the maintainer's 18, way A, "4C"): the name's room fixed (150 px, 86 from 1200
    px, without the picture), so the presets are in one place on all four instruments; then Repeats (the
    Synth's and Drums', what two share) right after them; an instrument's own (Drums' Ghost) at the right
    by Reset. A browser test checks the presets' place on all four.
  - **Under 1200 px the tabs are one ribbon** (note 14, way C): Compose, Sound and Pedals as one
    row of caps in a dark well, the one showing sunk and its word lit in the LEDs' green, as the
    hardware switches are.
  - **Beside the rail (720–1199 px)** (note 15, way B): the transport card's columns 1.2 : 1 with
    the rail, the display on top of the card (`order: -1`), its knobs and keys spread under it,
    so the empty band over Volume, Tempo and Swing is gone.
  - The others: Play lit (docs/rail.md, "Play and REC, Record a take"), the display in three
    columns (docs/patterns.md, "The transport's display"), ON / OFF on the pedals (docs/effects.md,
    "Effect switches"), the ⋮ on hover (docs/synth.md, "Pad settings (the ⋮ popover)"), the narrow
    view's rows (docs/synth.md, "The Synth's rows"), the Simple view key (docs/play-view.md, "The
    Play view").
  - Tests: the four "item 71: …" tests in `e2e/app.spec.ts`, with "item 50: the presets in their
    sections' headers…" (one line, the cards' heights, the display's place).

## Analytics

**The counter** (item 56): GoatCounter, cookieless, in Google Analytics' place, so there's no
consent banner. Until item 56 a Google Analytics tag (gtag) sent events from two copies of a
`trackEvent()` helper, in DrumSequencer and ProjectControls; both are gone.
- `build-plugins/goatCounter.js` adds GoatCounter's script (`https://gc.zgo.at/count.js`) to
  `index.html` in builds only, once `GOATCOUNTER_CODE` (the site's code on goatcounter.com) is
  set; with no code it adds nothing, and `npm run dev` never has it. The script counts the page
  view: its path (never a share link's `#p=` fragment, which a browser doesn't send), the
  referrer, the browser and system, the screen's size and the country. GoatCounter keeps no IP
  address and sets no cookie.
- `count(path)` (`src/lib/analytics.ts`) counts something used, **at most once a visit** (a
  page load), so each number reads "visits that used it". What's counted before the script has
  loaded waits for it. It never throws, and with no script it sends nothing.
- **A return** is worked out on the device: the day of the last visit is kept in
  `localStorage` (`storageKey('last-visit')`, a day number) and never sent; only the bucket is.
- **The paths** are `kind/what`, in lower case, and say nothing of the project: no names, no
  numbers, no settings (the browser test checks every path against `^[a-z]+(/[a-z_]+)?$`).
  To add one, call `count('kind/what')` where it happens and add it here.
  - `visit/first` (the opening beat), `visit/back_within_a_week`, `visit/back_within_a_month`,
    `visit/back_later`
  - `device/phone`, `device/tablet`, `device/computer`: as the app took it (phone mode's
    detection, the Play view's tablet)
  - `view/phone`, `view/simple`, `view/full`: each view a visit showed
  - `play`, and `machine/synth`, `machine/bass`, `machine/drums`, `machine/drift`: each machine
    heard, with something to play, as Play starts
  - `dice/generate`, `dice/roll_a_song`, `dice/song`, `dice/pattern` (the pattern die on the slot
    showing's key, item 69), and each machine's sound and pattern dice:
    `dice/synth_sound`, `dice/synth_pattern`, `dice/bass_sound`, `dice/bass_pattern`,
    `dice/drums_kit`, `dice/drums_pattern`, `dice/drift_sound`, `dice/drift_chords`
    and `dice/drummer` (its styles' dice, while it plays: item 106)
  - `preset/…`: the same nine names, for a preset picked from a list or stepped to
  - `style/…`: a style picked for Roll a song (item 64): `style/ambient`, `style/synthwave`,
    `style/club`, `style/dnb`, `style/idm` (Experimental), `style/trap`, `style/lofi`,
    `style/daydream`, `style/horror` (Nightmare), `style/game` (Boss battle), `style/underwater` (not
    Any; `style/beach` until item 85, `style/house`, `style/techno`, `style/trance` and `style/pop`
    until item 76)
  - `song/slot` (a pattern switched), `song/copy`, `song/evolve` (Copy pressed twice, PR 180),
    `song/chain`, `song/chop_mark` (a chain cell marked for Chop, item 75), `song/crash_mark`
    (a chain cell marked for the crash, item 79), `song/crash_sound` (which crash, its Level or Tune
    changed, item 104), `song/sweep_mark` (a chain cell marked for the sweep, item 106), `song/sweep_sound` (which sweep, its Level or
    Length changed), `song/jump` (a jump asked for, from the
    display's strip, item 80), `song/own` (a
    pattern's own pedals and mix turned on, JUST B, item 73), `song/sheet` (the
    Simple view's Song sheet opened, item 62)
  - `export/opened` (the dialog), `export/mix`, `export/stems`, `export/midi`,
    `export/one_shot`, `export/song` (the whole chain), `export/take` (Record a take)
  - `share/made`, `share/opened`
  - `app/installed`, `app/install_declined`, `app/launched` (the installed app opened)
  - `midi/connected`, `midi/learn`
  - `theme/synthwave`, `theme/dark`, `theme/analog`, `theme/sunrise`: each theme a visit showed
  - `part/song`, `part/compose`, `part/sound`, `part/pedals`: a part opened by its box in the Full view;
    `cables/all` (the four turned round to their backs), `cables/patch` (a cable plugged in or pulled out,
    or a key there pressed): item 83 (`cables/part`, a part's own back, went with it in item 89)
  - `guitar/on` (the guitar helper turned on), `guitar/open`, `guitar/solo` (item 98; Play along since item 111)
  - `melody/falling` (the Melody Maker's screen turned to falling notes, item 99)
  - `tool/tap_tempo`, `tool/move`, `tool/sample` (a sound recorded), `tool/keep_as_drum`, `tool/drum_file` (a file put in a Drums slot, item 118; never its name),
    `tool/chop` (Chop switched on, item 65), `tool/ambience` (an ambient sound switched on, item 82), `tool/master` (the master switch on, item 68),
    `tool/snap` (a Drums slot's Snap on, item 68), `tool/drummer` (the drummer put on, item 106), `tool/drummer_kit` (its other kit picked), `tool/drum_solo` (a pattern made a drum solo, item 113), `tool/pad_every` (a Synth or Bass pad's Every
    set, item 75), `tool/tempo_dial` (the tempo's dial opened, item 72), `project/save_as`, `project/backup` (File →
    Back up every song, item 74), `project/restore` (a backup, or several files, brought back
    with Open a song file, item 81), `project/backup_reminder` (the one reminder shown), `project/star` (a save starred, item 78), `project/starred_filter`
    (★ Starred turned on), `project/find` (something typed in an Open list's search box),
    `project/album` (a save put in an album), `project/album_filter` (an album shown),
    `project/album_name` (one named; never the name), `project/album_picture` (one given another picture), `project/unsaved_back` (work an earlier page left
    unsaved, opened again): item 84
  - `about/open`, `about/start`, `about/keys`, `about/privacy` (a page read),
    `about/feedback` (the address shown), `about/support` (the Ko-fi link followed)
  - `tour/shown` (the quick tour's first light, item 57), then `tour/play`, `tour/pad`, `tour/drums`,
    `tour/song`, `tour/keep`, and of the four more `tour/sound`, `tour/pedal`, `tour/tune`, `tour/jump`
    (item 88; `tour/more`: Show me on the card that asks for them): each step **done**, whether it was its turn or not (one passed by Next isn't
    counted); how it ended, `tour/done`, `tour/skipped` or `tour/left` (out of sight for a minute); and
    `tour/again` (Show me). So `tour/shown` beside `visit/first` says how many newcomers saw it, and the
    steps where they stopped
- The browser tests stub the script out (any request to `gc.zgo.at` or `goatcounter.com`) and
  put a stand-in `window.goatcounter` in its place, which records each path in
  `window.__counted`. Unit tests: `src/lib/analytics.test.ts`, `src/lib/goatCounter.test.ts`.

## The About panel

**The About panel** (item 56, PR 175; `AboutPanel.vue`): what the app is, help, feedback and the
privacy note. Option A of three mockups, "the manual" (B was a card under the gear with
everything on one page, C a back plate with screws, a spec strip and a privacy label).
- **Where**: the top bar's **?** key, between the Simple view key (Simple | Full until item 71)
  and the gear (a cap as tall as the
  gear, `.about-key`). Under 576 px, where the logo is hidden too, the key goes and the gear's
  panel has **About and help** above Return to Ephemeral Wave, so the song's name keeps its
  room (the top bar measured the same as main's at 1600, 1280, 1024, 820 and 390 px). In the
  Play view and phone mode, the ☰ menu's foot has **About & help** beside the theme buttons.
- **The panel**: a dialog 720 × 470 (`role="dialog"`, `aria-modal`; Escape, ✕ or a click
  outside closes it, and focus goes back to the key that opened it). A chunk of its own since
  item 79, fetched the first time it opens and kept (`aboutUsed`; its watch on `open` runs as it
  mounts, open), as the main chunk had reached 800 kB again (docs/checks.md). An index down the side,
  four tabs (Up/Down, Home/End move between them), a page beside it that scrolls, and a foot
  always in view: **Send feedback**, **Support on Ko-fi** and the version. It opens on its
  first page each time.
  - **About**: one line of what it is, a paragraph (four instruments, one 16-step pattern, short
    envelopes on pitch, filter and level, songs of up to 128 bars, audio, stems or MIDI), and
    a plain sentence: free, no account, projects stay in this browser, works offline (three badges
    until item 85), and whose drums the drummer's recorded ones are (Virtuosity Drums, CC0: item 106).
  - **Start here**: a **Show me** key, which starts the quick tour again (below), then the tour's five
    steps by their titles (`TOUR_STEPS`, so the two can't differ) with a line each, short enough that the
    Full view's sheet doesn't scroll. Until item 57 it was three steps of its own, Press Play, Roll a song
    and Tap a pad.
  - **Keys**: Space, Enter ("Presses the key with the ring round it") and the arrows ("Along the pads, or
    turn a knob") since item 86, Undo, Redo, Save, Esc (⌘ on a Mac, an iPad or an iPhone, Ctrl elsewhere).
    Since PR 184 (the plan's item 67, the maintainer's 1) Shift is a word, not ⇧ (it read as
    an up arrow), Redo is each system's habit (⌘ Shift Z on a Mac, Ctrl Y elsewhere; both work
    everywhere), and Shift+click on a pattern is left out (it
    still works; see "Keyboard shortcuts"). Not in phone mode (no keyboard).
  - **Privacy**: "No cookies, no account, no ads.", then what stays in the browser (projects,
    settings, recordings and, since item 84, the safety copy of a song that isn't saved; what
    deletes them, Safari's seven days included; a share link's project is after the `#`, never sent), what the counter
    counts (see "Analytics"), the return visit's day kept on the device, the microphone only
    while recording, and the web host's usual server logs.
- **Send feedback** shows the address as text (a `mailto:` link and Copy), a strip over the
  foot; **Support** opens Ko-fi in a new tab (Ko-fi takes no fee on tips). Both come from
  `src/lib/about.ts` (`FEEDBACK_EMAIL`, `SUPPORT_URL`), and each shows only once it's set: a
  form would need a service to send it, and the address stays the maintainer's choice.
- **Compact** (`compact`: the Play view and phone mode): the index 120 px wide. **In the Simple view a
  sheet over the app** since item 92 (the maintainer: "too large and fills up the entire screen, even on a
  large desktop. Have it be no larger than the app itself, similar to the options/file menu"): 860 × 580 px
  at most, 24 px in from a small screen's edges, the app dimmed behind it, with the ☰ menu's lilac edge; a tap
  beside it closes it. **On a phone** still the whole screen (there's no room round it):
  tighter under 420 px tall so nothing scrolls but the page beside the index
  (a browser test checks 844 × 390 down to 568 × 320); on a tablet the type a step larger and the
  keys 48 px. Under 560 px wide the index is two by two along the top.
- Sunrise gives its title and first line the titles' face (`_sunrise.scss`).
- The counter counts opening it, each page read, the address shown and the Ko-fi link followed
  (see "Analytics").
- Browser tests: the key, the pages and their arrow keys, Escape and focus, Feedback and Support
  (hidden while unset; with them set, the link and the address), the counts, the gear under
  576 px; the ☰ menu's in phone mode (four sizes) and the Simple view (inside the app's frame at five sizes).
- Also in item 56: the gear's Theme buttons two by two (four in a row don't fit its 268 px panel,
  and Sunrise wrapped onto a row of its own), and the ☰ menu's theme buttons four across.

## The quick tour

**The quick tour** (item 57; `QuickTour.vue`, a chunk of its own; its steps and places in
`src/lib/tour.ts`, whether it's on and who is owed it in `src/composables/useTour.ts`): five things for
someone new to try, lit one at a time, in all three views, then four more for who wants them (item 88, the
maintainer's note 8 after PR 211: "Expand the tutorial by at least 2-4 more features to highlight").

| Step | What it says | What it lights: Full view, Simple view, phone mode | Heard for |
|---|---|---|---|
| 1 | **Press Play.** A beat is ready for you. | Play | 4.5 s |
| 2 | **Tap a pad.** Lit pads play, 1 to 16, round and round. | the instrument's pads, a ring round one that's off | 2.6 s |
| 3 | **Try the drums.** Each instrument has its own pads. | the Drums key | 2.2 s |
| 4 | **Roll a song.** One press makes a whole new song. | Roll a song and its styles | 8 s |
| 5 | **Keep it.** Save, share and export are in here. | the top bar, a ring round File ("Save, share and export are in File."; round Save until item 110); the ☰ | at once |
| | **Four more?** A new sound, a pedal, a tune, another pattern. Or later: the tour is in here. | the "?" key (the gear under 576 px); the ☰ | |
| 6 | **Change the sound.** The arrows go through the presets (on a phone, which has none since item 112: "Its name opens the list"). The die makes a new one. | the Sound part, its presets; the Sound row | 3.5 s |
| 7 | **Step on a pedal.** Reverb puts it in a big room. | the Pedals part, FX: a pedal that's off, Reverb first, then Delay ("brings it back as echoes"), Lo-fi ("makes it old and worn"), Overdrive ("makes it rough") | 4.5 s |
| 8 | **Write a tune.** Pick a key and press Generate. | the Compose part, Key: the Melody Maker, a ring round Generate | 5 s |
| 9 | **Try pattern B.** Tap it as the music plays: it comes in at the next bar. | the Song part, the patterns: the first that isn't showing and has something in it, else B ("Six patterns, six beats. This one waits for yours.") | it ends |

- **Two halves** (item 88). A first visit still has five steps; then a card asks whether to go on, **Show me**
  or **Done** (something else pressed is a no), and points at where the tour is kept. From the help, all nine
  in one go. It's asked for because nine in a row is a lot for someone who came to play, and the four are
  what the five lead to: the sound, the room, the tune, the song.
- **Each of the four opens where it is**: `go` asks DrumSequencer (`tourGo()`) for the small views' page and
  the Full view's part (`TourStep.more`), and for the Synth when Drums or Drift shows, as the Melody Maker
  writes for the Synth and Bass. A step whose control isn't there is passed over.
- **Any of its presses is the step done** (`TourStep.did`): the next preset or the die, any pedal, Generate,
  any pattern but the one showing. Done before its turn, it's passed over, like the first five.

- **Done, the lights come up and what was done is heard**, then they go down round the next: that's the
  last column (`rest`). A step done before its turn is passed over when its turn comes. **Next** goes on
  without doing it; **Skip** and **Escape** end it for good. It never plays or changes anything itself.
- **When it shows**: by itself once, a second after a first visit's beat has opened, and from then on only
  by **Show me** in About & help (Start here). A browser is owed it from its very first visit until it has
  been on the screen (`localStorage` `tour`: `due`, then `seen`), so someone who came by a **friend's
  link**, over which it never shows, gets it the next time they open the app plainly, with an opening beat
  as well. Not owed: a browser that had the app before item 57 (the maintainer's own: a private window
  shows it), nor one that keeps nothing, where it would show at every visit. It isn't shown over work left
  unsaved, or a notice at start.
- **Look B of three mockups, "the spotlight"** (the maintainer: "B spotlight"): the page goes dark and one
  thing is lit, a mint ring round it and a drawn arrow to it from the biggest words of the three. For: one
  thing to look at, no one can miss it. Against: it hides the app while someone sees it for the first time,
  which is why the lights come up after every step. A was a small note in the app's own colours beside the
  control; C, Claude's pick, a paper tag tied to it with string. (Their code: commit `3f7e296`,
  `scripts/mock57/`, `src/lib/mock57.ts`.) The five steps, their order and their words were agreed first, in
  the review after PR 206.
- **The dark takes nothing over** (`pointer-events: none`): every control works in it, and only the tour's
  own keys take a press.
  - Something else pressed, or the keyboard's Tab gone elsewhere: the lights come up until it's let go and
    for 5 s after, then the step is lit again.
  - A menu, a sheet or a list (`openLayers`, `useLayer.ts`), a notice (`tell()`) and an upright phone's page
    make it wait. Play pressed on that page is step 1 done, so turned sideways it goes on at Tap a pad.
  - Out of sight for a minute, it ends by itself.
- **The dark is two washes**, one across and one down, each clear between two edges (`wash()`): one over the
  other they leave a soft-edged box, round for a key and long for a row of pads. A round gradient spilt past
  a long row, a box-shadow's edge was hard, and a mask is slow on an old tablet. The words' own patch of dark
  keeps what's under them from showing through. Its colours are its own (`--night` per theme, the dark
  themes' mint in Sunrise too), as it's always dark there.
- **Where the words go** (`placeWords()`, unit-tested): beside what's lit, on the first of the step's sides
  with room, clear of it and never over the Play key, so Stop is always in reach (they move along to Play's
  near side, if that's still by the ring). The ring is on a pad that's
  off at the edge the words are on (`padToTap()`). Where a low or narrow window has no room, the page scrolls
  the control to the middle first; a small view on another page goes to Pads. Where it can't scroll clear (the
  top bar of a small window, with Play right under it since item 112), they go past Play, below it.
- **For everyone** (docs/accessibility.md): each step is spoken; Skip and Next are the first two Tab stops
  of the page (`#tour` is first in `App.vue`), but it never takes the keyboard's focus; with
  `prefers-reduced-motion` nothing pulses or slides; in high contrast the ring is a line and the words have a
  box.
- **A control it points at has moved or has another class?** Its selector is in `TOUR_STEPS` (`at`, for each
  view). The browser tests below fail when one isn't found.
- Unit tests: `src/lib/tour.test.ts` (the steps, the words, the places, who is owed it). Browser tests: "item 88:
  the tour's four more, done for real…", and the "item 57: …" after the Play view's in `e2e/app.spec.ts`: the five steps done for real; Next, Skip, Escape and
  Show me, whose nine go through to the end; a friend's link, a browser from before, one that keeps nothing; a menu and an upright phone; the
  ring and the words with room in each view, at each size; the keyboard, what's spoken, high contrast. The
  other tests never meet it, as their browser has "been here before" (`newcomer()` opens one that hasn't).
  `scripts/webkit-check.mjs` goes through it in both its views.

## Dead code
The old drum and custom-sample lanes (hidden for years: a commented-out "Bottom Sequencer"
block, their channel code, `loadAllSamples` and `public/audio/*.mp3`) were removed in PR 120;
the Drums machine replaces them (see "The Drums machine"). A few unused bits remain: `seqOpen`
(the old sequencer accordion's state, still saved under `ui`), `Instrument`'s `type` and
`isCustom` fields (saved).

The LFO card's `classic` look (PR 61's option C, unused since PR 106) was removed in item 97.

Old components, scripts and images that nothing used were deleted in the cleanup batch; if one
is ever needed again (for example `ComputerKeyboard.vue`'s computer-keyboard note map), get it
back from git history.
