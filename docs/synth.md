# The Synth machine's panel

The Synth machine (Rhythm in the code): its shape cards, pads, rows, pad pop-up, the Noise
card's buttons, the recorded sample, the LFO visualizer and the pads' colours. Moved here from
CLAUDE.md word for word (PR 164, the plan's item 47; only a note's pointer to text now in
another file was changed). Read it before changing the Synth's cards or pads, and update it in
the same PR. CLAUDE.md ("These notes, and docs/") lists the other files.

## The shape cards
- **In the Full view since item 117 only Envelope and Filter have a screen** (A, "all on one page", of three mockups after PR 233;
  the maintainer wanted the waves and the LFO larger and fewer things to read at once). Pitch, FM and Unison have all
  their knobs and keys without one (`plain`, `.sp-plain` in `ShapePad.vue`): the knobs a little larger (`zoom: 1.2`) over
  two-by-two keys, a value popping up as a knob is turned. Nothing they could do went: a screen's drag was its knobs'. Their
  screens are on the Simple view's Sound page, and the phone keeps Pitch's. Where everything sits: docs/conventions.md, "Layout".
- PR 77 (option C of three mockups, "touch the shape", with the third of three ideas for FM's
  and Unison's middle): Envelope, Pitch, Filter, FM and Unison are each a **screen that draws
  what the card does and can be dragged** (`ShapePad.vue`), with a **mini knob** (26 px, its
  caption under it) for every setting beside it. Every card is the size it was (115 px tall at
  every width; FM was 153 at 390 px, where its ratio buttons wrapped).
  - **Envelope**: the amp envelope; drag the peak sideways for Attack, the end point for Decay.
  - **Pitch**: the sweep against the note (the dashed middle line; both ways for Scatter); drag
    the start up or down for Amount (above the line: starts above and drops), the settle point
    sideways for Decay. Scatter is a small toggle under the mini knobs: each note starts at its
    own offset within ±Amount (mode `'random'`, its saved value still). It was called Random
    until item 50 (only dice roll, and it is a setting, not a roll), RND until PR 74; its
    readout says "±12 st, scattered".
  - **Filter**: the low-pass response on a log axis, dashed where the filter's envelope starts
    each note; drag the point sideways for Cutoff and up for Resonance. Env Amt and Decay are
    mini knobs only. The VEL switch is under the mini knobs (FilterModule's `tools` slot).
  - **FM**: a **ribbon** down the left edge is its name and switch (`role="switch"`, as
    Noise's and the LFO's; its LED lights while on, and until PR 93 the whole ribbon was the accent); the screen draws the carrier bent by the
    modulator (a plain sine while off), drag up and down for Amount; the ratio is four **keys**
    under the screen (Lock, Metal, Bell, Free; `.sp-key`, the chosen one down with its label in the LEDs' colour, as every switch; in the accent until PR 93); Freq (Mod Freq,
    for Free) and Amount are mini knobs on the right.
  - **Unison**: a ribbon; the screen draws a wave per voice drifting apart (Detune) and dots
    for where they sit left to right (Spread), drag sideways for Detune and up for Spread;
    **Voices is keys** (2 | 3 | 4 voices; 2 | 3 on a small screen), a knob until PR 77, so
    `unison.voices` is no longer MIDI-learnable (a link saved to it is dropped on load).
  - **The screens' words** (item 85; 7.5 to 8.5 px until then, 10 now): a title and its numbers have a
    halo of the screen's own dark, so they're read over a curve or a grip; Filter's numbers are at its
    screen's foot (its grip lives at the top); numbers too long for the screen's width break at their
    dot, one under the other, and no dot between them (`.sp-read` in `ShapePad.vue`, worked out in CSS
    from the letters' count). From 1200 to 1333 px there's no room for "voices" on each of Unison's
    keys, so it's written once before them. An off card's keys are at 0.8 of their strength (0.5 until
    then, 3.1 : 1).
- A grip is taken by the nearest one to where the drag starts (`nearestHandle()`). A drag
  emits the same `knob-start` / `knob-end` as the card's knobs (the big screen showed the
  envelope or filter view meanwhile until PR 108), and it's one undo step (the pointer is held). FM's and
  Unison's screens don't take a drag while the card is off. The pad takes no focus and is
  hidden from screen readers: the mini knobs are the keyboard's and MIDI learn's way in, with
  the names and value texts the knobs had. The numbers are printed in the screen (the
  readout under the title), so these knobs have no tooltip, except Env Amt, Decay and Freq.
- Time runs on a square-root scale (`timeX()`), so a 20 ms attack shows beside a 2 s decay.
  `src/lib/shapeViews.ts` has the curves and the drag's inverse maps (unit-tested).
- Colours: the screens are each theme's screen colours (as the LFO card's), the curves in the
  screen's own ink (`--sp-line` is `--sp-ink`; the accent until PR 93), not amber: amber stays the LFO's. When
  the LFO moves the cutoff, the Filter screen shows its swing as an amber band and where it is
  now as an amber line; on FM's Amount, the wave as the LFO has it now in amber (from
  `lfoView`; the mini knobs keep their dot and arc).
- **The phone's Sound page** has the desktop's Envelope, Pitch and Filter cards since the plan's
  item 25 (option A of three mockups: B was the old knobs bigger under small titles, C the page
  split into Shape | Source halves); until then `classic` cards (knobs with a title), which went
  with it. Their mini knobs are 34 px there (`zoom: 1.3` on the knob, 26 px on the desktop), the
  grips 16 px, the readout wraps on a narrow screen, and the Envelope screen has no hit behind it
  (not rendered in phone mode). The knobs have their `midi-id`s, but phone mode takes no MIDI
  links (`noMidiLearn`). FM and Unison are the desktop's cards there since PR 106, `compact`: the
  ribbon, the keys and the mini knobs, no screen (`.sp-compact` in ShapePad.vue; Unison's keys
  read 2, 3 there, named "2 voices"...); since item 25 their keys are 36 px tall and their mini
  knobs 38 px, FM's four keys two by two (26 px tall) where the column is under 270 px wide (a
  container query; at 568 px a row of four was 25 px wide). Until PR 106 its own FM and Unison
  buttons and knobs. The FM and Unison tiles (`FmTowerButton.vue`, `UnisonButton.vue`) were
  deleted; they're in git history.
- **On a touch screen** (PR 107): a finger that lands on a screen while scrolling no longer turns
  a setting. The screens are `touch-action: pan-y pinch-zoom`, and a touch takes hold only
  within 22 px of a grip (`TOUCH_REACH`, `nearGrip()` in `ShapePad.vue`); while one is held,
  `touchmove` is cancelled so the page doesn't scroll under it. Anywhere else the page scrolls.
  FM and Unison draw no grips, so they pass a `touchGrip` (where their value is: FM's Amount
  height in the middle, Unison's Detune across and Spread up), drawn only on a coarse pointer
  (`.sp-touch-grip`) and while the card is on. A mouse or a pen drags from anywhere, as before.
  The pad has a click listener so the browser's touch adjustment counts it as a target:
  without it, a finger on FM's grip at the screen's bottom edge (its default Amount) went to the
  ratio key under it (found by the browser test on the Checks' machine). With `reach` (item 52,
  Drift's swarm screen, which also plays the chord), a press of any pointer takes hold only that
  near a grip (26 px there; a touch still 22 at least), the cursor a hand near one and a pointer
  elsewhere, and a click anywhere else is the card's (`miss`); see "The Drift machine".
  Turning the screens off for touch was the fallback, not needed.
- A browser test drags each screen and checks the knobs' values, one undo step for a filter
  drag, and the keys: Envelope's and Filter's in the Full view, Pitch's, FM's and Unison's in the Simple view.

## The pads (PR 127, the plan's item 9)
- **A press decides by its first move** (`onPointerDown()` in `SynthStepGrid.vue`, Rhythm's and
  Bass's pads; `down()` in `DrumPads.vue`): **up or down on a lit pad sets its velocity** (a pad's
  height, 80 px, is the whole range on Rhythm and Bass; 60 px on Drums), its fill following and a
  readout in the pad (`.vel-readout`); **sideways paints** the pads the pointer crosses the way the
  first one went, on or off (Drums: in the row it started in); **no move** (under 4 px) is a click,
  which turns the pad on or off, on release (before PR 127, on the press). An unlit pad only paints.
  A drag is one undo step (the pointer is held). With the Repeats brush a press paints at once,
  as before. A touch: an unlit pad lets the page scroll up and down (`touch-action: pan-y`; a
  scroll cancels the pointer and toggles nothing), a lit one takes the drag.
- **Gone** (PR 127): the hover sliders for velocity and pitch (the note is set in the pad's ⋮
  menu, the maintainer's call) and the Step Sequencer's ⋯ menu (Individual Pad Sliders, Clear
  Repeats, Reset Pads). **Clear pads** ("Reset" until item 86, which sounded like the whole app) is a
  small red cap at the header's right end (the machine shown, one undo step), Clear Repeats the
  Repeats brush's **×1**.
- **The look** (option A of three mockups, "silicone"; B was backlit acrylic in wells, C flat
  soft-touch pads with an LED edge and a velocity meter; the first round, tall pads as high as the
  card, pads with rows of Repeats and Notes caps, and Drums' flat cells everywhere, was turned
  down): matte rubber pads standing on a darker lip (5 px on Rhythm's and Bass's, `.padTEST` in
  `_drumSequencer.scss`; 3 px on Drums' cells; 3 and 2 px on the phone's pads and drum cells), with
  a fine grain and a soft top light; a lit pad glows from inside in its note's colour, as high as
  its velocity, its edge soft; held down it sinks onto its lip (`.pressed`, from `pressedIndex` in
  `SynthStepGrid.vue`, the pad under the pointer while painting; `:active` on Drums' and the
  phone's). The same rubber in every theme (fixed colours, as the caps are dark in every theme).
  The step numbers are printed on the panel (each beat's brighter) and the note names under the
  pads, no longer in black pills; the ⋮ is a small dark cap, dimmed until its pad is hovered
  (always lit on a touch screen). No size changed. Both are at `z-index: 3` since item 59 (1000
  until then, from the pills: a step number is a flex item, so its z-index counts, and both
  showed through the Step Sequencer's preset list, at 40; the maintainer's 2a). A browser test
  opens both preset lists over lit pads and finds nothing painted over them.
- **Without a pointer** (docs/accessibility.md): the grid is one Tab stop, the arrow keys inside, Enter
  a press; a click with no press before it (a screen reader's, a switch's) is one too, since item 86;
  the ⋮ is named "Step 3 settings".
- **The lit pad's glow and the noise's grain, made cheap** (item 54): the lit pad's glow was a
  `drop-shadow` in its `filter`, faded in and out (`transition: filter`), so the pad was drawn
  again on every frame of each fade, at every step, and with the CPU slowed 4× that was most of
  the page's work while playing (docs/checks.md, "Measuring how hard the page works"). Now the
  pad only brightens (`filter: brightness(1.35)`, switched with the step), and the glow is a
  layer of its own beside it, `.pad-glow` (in `.padTESTwrap`, under the pad), a `box-shadow` in
  the note's colour (`--heat-h`) whose opacity fades in 120 ms: fading an opacity costs the
  compositor almost nothing. It looks the same (screenshots differ by at most 28 of 255, at the
  glow's edge). The TV grain over a pad with noise and over the Noise card slid on every frame
  (its drift, `noise-pan`); it now moves in steps, as many a second as its jitter
  (`noise-shift`, `--noise-fps`): `--noise-pan-steps` (`noisePanSteps()` in
  `SynthStepGrid.vue`, `noiseModuleStyle` in `DrumSequencer.vue`). The grain hops rather than
  glides, as static does.
- **The wave icon is printed on the pad** (PR 134, the plan's item 16): the pad's wave
  (`.wave-badge`) and its ×3 badge are inside the pad (`.padTEST`), so they sink with a press; the
  icon sits 9 px above the pad's bottom edge in its wave's colour, pressed into the rubber (a dark
  shadow under, a faint light over), no pill. Until then both were siblings of the pad in
  `.padTESTwrap`, the icon a dark pill pinned at the wrapper's bottom, over the lip, which stayed
  put while the pad sank. A browser test checks they're inside the pad, above its lip, and move
  4 px with a press.

## The Synth's rows (Accent, Slide, Noise)
- PR 160, the plan's item 42 (two rounds of mockups: in round 1, A was rows of caps with an LED as
  Bass's were, B one row at a time with a switch, C slim strips whose keys draw what they do; the
  maintainer picked C, with Bass matching it, a drag painting the keys, the phone one row at a time
  as B (round 2's P1: a switch beside the pads, a strip under each row of 8; P2 put the switch over
  the pads), Noise off the pad pop-up and Accent and Slide not in it). Under the Synth's pads,
  three **strips** (`StepStrips.vue`, the `SYNTH ROWS` section of `DrumSequencer.vue`), each a
  caption (**Accent**, **Slide**, **Noise**; what the row does, "a harder hit", "into the next note",
  "which steps get noise", beside it until item 85 and its tip since)
  over a key per step, lit while on, drawing what it does: a **›** for an accent, an **arc** into
  the next step rising or falling with the notes for a slide (to the strip's edge at a line's end),
  **specks** in the Noise card's colour for noise. Bass's strips are the same (Accent, Slide, Tie,
  a bar for a tie; see "The Bass machine"), so both machines' accent is the one mark. A key is
  `Accent on step 3`... (`aria-pressed`); a step that's off has its key dimmed, still settable.
  **A press decides by the key it lands on** (on or off) and **a drag along the strip** sets every
  key it crosses that way (the keys between two moves on one line too), as the pads paint; one undo
  step (the pointer is held); Enter on a focused key toggles it (Space plays, as everywhere), each strip
  one Tab stop with the arrow keys inside (item 86). They fill the room under
  the pads that item 38 left, so the Step Sequencer card is still 321 px; under 640 px (pads in two
  rows of 8) each strip was two lines of 8 until item 71.
- **On a narrow Full view** (under 640 px, pads in two rows of 8; item 71, the maintainer's note
  24, way B of three mockups): **pads 1–8 with their rows under them, then 9–16 with theirs**
  (StepStrips' `from` and `to`), so a row's key sits under its pad. **Both are named** since item 109 (the maintainer's
  note 7 after PR 229: named over the first eight alone, "it looks like a mistake"), and the rows are as wide as the
  pads: they ended 12 px short, which is right beside the wide view's sixteen, so here step 8's mark was 11 px left of its pad. One pad grid still (SynthStepGrid's `split` and its `split` slot between
  pad 8 and pad 9), so Tab, the arrow keys and a drag still cross from 8 to 9; Bass's pads the
  same (BassPads.vue). A was two lines of 8 per strip, as before, under all 16; C named the rows
  on both halves, as now.
- **Accent** (`src/audio/accent.ts`, both engines; `note.ts`'s `accent`): a harder hit, one fixed
  amount (as the VEL switch: no knob): **3 dB louder** (`ACCENT_GAIN`, √2), its **filter envelope an
  octave further** the way it goes (`accentFilterOctaves()`; with Env Amt at 0, an octave above the
  cutoff, closing: a brighter strike; within ±5) and its **pitch sweep half as far again**
  (`accentSemitones()`, within 48; no sweep stays none). Velocity still says how loud; Accent
  changes the hit (Bass has both). In the MIDI file an accented step plays at **127**.
- **Slide** (`slideFromHz()`, `slideStartCents()` in `accent.ts`): a step's Slide carries its note
  into the next step when that step is on. **The next hit still strikes** (its own envelope), but
  its pitch **starts on this step's note** (its last repeat's, for Up or Down: `lastHitHz()`) and
  glides to its own over the **Pitch card's Decay** (the pitch sweep, starting from the last note
  rather than from Amount: `applyPitchEnv()` with that start; a slide into the same note does
  nothing). Not Tie (the Synth's notes decay: nothing to hold). Live, the engine keeps where the
  last step slides to by a step count from Play (`slideInto` in `schedule()`), so it slides round
  the bar's end and across the chain's patterns; the export works it out per bar from each bar's
  pattern (`patternForBar()`), and in a **seamless loop** (the dialog's To loop, `state.loop`) bar 1's
  first step slides from the last bar's last, as it plays looping; As a song, it has nothing before
  it. A repeat's hits after the first don't slide. Previews and MIDI notes play neither.
- **Noise**: which steps get noise, the noise mask (`noiseMask`, already the pattern slot's since
  item 13), as the Noise card's pad buttons set it, and as a pattern or the Patterns dice does
  (item 49: a pattern says where noise goes, the sound whether); its keys are lit only while the card is on
  (what's heard). **A key set while the card is off turns it on with noise on that step alone**
  (its Amount up to 25 % if it was 0: `setStepNoise()`), as the pad pop-up's Noise switch did
  (PR 64; it went from the pop-up with item 42); while the card is off the row reads "Noise · off"
  and its tip says "The Noise card is off: a click here turns it on" (written out beside the row's
  name until item 85).
  - **Its name is a key** (item 117; "On the Noise row", the maintainer's pick of two places): "NOISE ⌄" opens a small list
    of the six ways to lay noise over the steps (`NoiseSteps.vue`; "The Noise card's pad buttons", below), right over the row
    it fills. It stays open, so they can be tried one after another, until a press elsewhere or Escape. A row's name is a slot
    in `StepStrips.vue`. On a narrow view, where the rows are named twice, the key is at the first.
- **Saved** as the synth lane's `accents` and `slides` (lists of booleans, `LANE_FIELDS`) and in
  each pattern slot's Rhythm track (`SLOT_FIELDS`); a project or a track saved before has none (all
  off). File → New and the header's Clear pads clear them; a **pattern preset** (or the Patterns dice)
  sets its own (item 49; item 42's patterns cleared them: see "Sounds and Patterns"), and a change
  to them unlights it (`patternKey()`).
  Move shifts and reverses them with their steps (see "Tap tempo and Move"); the Song dice carries
  them into B–D with the rest of A's pattern. Share links include them. Sounds (presets) leave
  them.
- **On the phone** (round 2's P1; `PhoneLayout.vue`): beside the pads a **rows switch**, a column
  of keys (a radiogroup "Synth rows": **ACC**, **SLIDE**, **NOISE**, each with its mark; Bass's
  **ACC | SLIDE | TIE**, "Bass rows"), and under each row of 8 pads **that row's strip** (compact,
  26 px; 24 on a phone under 325 px tall), so one row shows at a time (`rowPick`, not saved). The
  pads show all of them as marks: **›** on an accented pad (Bass's ACC badge went for it),
  **⤳** in the corner for a slide into a lit next step (Bass's **═** for a tie), **specks** for
  noise. The hold sheets have no Accent, Slide, Tie or Noise (Bass's had Accent, Slide and Tie
  until item 42). Nothing scrolls at 568 × 320 or 844 × 390. Under 700 px the pads' number and
  wave icon are tucked closer to their corners (they touched at 568 px).
- **In the Play view** (tablets, the computer's Simple) the switch is a **brush** instead, with
  NOTES first and no strips: a row picked, a tap on a pad sets it (item 60; docs/play-view.md,
  "The brush").
- Unit tests (`accent.test.ts`: the amounts, where a slide starts, round the bar and in a loop,
  from a repeat, MIDI 127; `move.test.ts`, `slots.test.ts`, `patterns.test.ts`, the snapshot round
  trip). Browser tests: the strips (a click, a drag as one undo step, saved per slot, Shift and
  Reverse, a pattern clearing them), the Noise strip (the card turned on for one step, a drag, no
  Noise in the pop-up), an export with an accented hit about 3 dB louder and 127 in its MIDI file,
  a slide starting an octave down and gliding up (exported, and live: −1200 cents on the
  oscillator's detune, back to 0 at Decay / 4), and the phone's switch, strips and marks at
  844 × 390 and 568 × 320.

## Pad settings (the ⋮ popover)
- `PadSettingsPopover.vue`, opened by a pad's ⋮ (`openPadSettings()` in `DrumSequencer.vue`;
  a Bass pad's, `openBassPad()`). The same ⋮ again closes it, another pad's moves it there (the
  popover ignores mouse-downs on a ⋮ and leaves that to `openPadSettings()`), and a click
  elsewhere, its ✕ or Esc closes it. Its title is "Step 3" ("Bass step 3"; "Pad 3" until item 33).
- **The ⋮ out of sight until wanted** (item 71, the maintainer's note 5, way A): on a computer (a
  pointer that hovers) a Synth or Bass pad's ⋮ shows while the pointer is over its pad, as Drums'
  does; on a touch screen it shows on lit pads (`pointer: coarse` and the pad `.selected`); a
  focused pad or ⋮ always shows it (SynthStepGrid.vue). Until item 71 every pad's ⋮ was half lit,
  sixteen dots over the pads.
- **Redesigned in item 33** (PR 150; option A of three mockups, "a screen on top": B was a wide
  pop-up with the note and the step side by side, C steppers with the keyboard behind a click).
  Until then it was 420 × 486 px, a heap of buttons beside a label column, and it opened over the
  pads to the right of its own. Now 336 × 260 px (a Bass pad's 194; with item 75's Every row
  still so, on a computer: its gaps 6 px, its screen 64 px and its keys 48 px, so it fits above
  its pad in a 1366 × 768 window; a touch screen keeps its finger-sized keys), the cards' look (a neutral
  hairline, not the pink gradient border of `.pt-popover`):
  - **Off the page** (item 99, the maintainer's note 2 after PR 220: "too similar to the app colors itself,
    causing it to blend in with the background. Make it stand out more"; look C, "the rest goes dark", of three:
    A was a lighter plate with a glow, B a cream one): a plate lighter than the app's panels (13 % white over
    7 %), an edge and a nub in its instrument's colour (`--mc`, from its own `data-machine`: Synth blue, Bass
    yellow, Drums salmon), and the whole app dark behind it. That dark is a shadow of the pop-up's own, 200vmax
    wide, not a sheet over the page: a press still lands on what's under it, and closes the pop-up, as before.
  - **Where**: under its pad, a nub pointing at the pad's middle, so the pattern stays in view
    and the pad's colour changes as its note does; above the pad's ⋮ when there's no room below
    (`is-above`, the nub at the bottom); kept inside the window. The anchor is the ⋮ and the pad
    (`emitOpenSettings()` in `SynthStepGrid.vue`); its size is measured once shown.
  - **The screen** (each theme's screen colours, as the shape cards'): the note in its pad's
    colour (`padHue()`; the key's spelling, DrumSequencer's `nearestNote`), the Hz (and "+23¢"
    for a pad an older project tuned between notes), and a burst of the pad's wave per hit, as
    many as its Repeats, stepping up or down for Up or Down, with specks while it has noise; a
    tag names the wave, the hits and the noise ("Saw · ×3 ↑ · noise"). A drawing of what the pad
    plays, not a render. A click on it plays the pad, as a key does ("Hear A3").
  - Under it **the waves** as icon keys in one row (`WaveIcon`, `.sp-key`; the guitar's since item 95: Sing, and the Howl or Clear a pad of an old song plays,
    each with an icon of its own; Sample's while there's a recording), then **×1–×4** (Noise, a toggle with an LED, before it until item 42) and what the repeats
    play as three dot keys (level, rising, falling: Same, Up ↑, Down ↓, greyed out at ×1), then
    **one octave of keys** with **◂ OCT ▸** caps at its ends (the same note an octave away, or
    the nearest one the pads can play there; greyed out at the range's ends). The chosen key is
    lit in the note's pad colour.
  - **No Fine knob and no Hz box** (the maintainer's call: nothing used them; a pad sits on a
    note). A pad an older project tuned between notes keeps its pitch until a key is clicked:
    the popover writes the pitch only when a key or an arrow is clicked, never as it opens.
  - A **Bass pad** gets the screen (its wave drawn as Bass's Saw or Square, `screenWave`), Every
    and the keys. A **Drums step** (item 34, `drumStep`) gets the screen and its variations' keys (see
    "Drum variations").
  - **Every** (item 75, the maintainer's note 4: "add to the Synth pads … the EVERY row" the Drums
    have): a row of the drum step's five keys, after Repeats (a Bass pad's after its screen),
    each showing which bar of 2 or 4 it plays on: every bar, bar 1 or 2 of every 2, bar 1 or 4
    of every 4. The screen names it under the Hz ("Bar 4 of 4"). The `every` prop and
    `update:every` (DrumSequencer's `currentPadEvery`, `bassPadEvery`); counted `tool/pad_every`
    when set to anything but every bar. See "Every on the Synth's and Bass's pads".
  - On a touch screen (the Full view on a phone) its keys are 32 px tall, the piano keys 76.
- A click on a key or an arrow sets the pad's note at once, playing or not, and previews it
  as the pad plays it (`auditionPad(index, hz)` → `auditionNote()`): its own wave, its noise
  (before PR 56 the preview always had noise) and its repeats (2–4 hits within a step
  at the tempo, Up or Down stepping through the chord). Only while stopped: while playing, the pattern plays it, and a preview on top
  clashed (PR 56). Not while the synth lane is muted. The phone's note picker does the same.
- **No Noise switch since item 42** (PR 160, the maintainer's call): the Noise strip under the
  pads sets it (see "The Synth's rows"), and Accent and Slide aren't in it either (the strips'
  too). The screen's specks and its tag still show what's heard: noise only while the Noise card
  is on and the pad's mask says so (`padNoiseHeard` in `DrumSequencer.vue`, its `noise` prop).
  From PR 64 to item 42 it had a Noise switch that read Off while the card was off and, turned on
  then, turned the card on with only that pad's noise on, as the strip's key does now.
- Play / Stop (`data-keeps-pad-settings`) can be pressed without closing it, to hear the pad
  in the pattern; any other click outside closes it (PR 56).
- A browser test (item 33) checks it opens under its pad with the nub at its middle, its size,
  no slider or input, the screen's note and Hz, keys and arrows (up to E6, down to G#2), the tag,
  a detuned pad not moved by opening it, opening above, and a Bass pad's.

### Every on the Synth's and Bass's pads
- Item 75 (PR 191): a Synth or Bass pad plays in every bar, or only in bar 1 or 2 of every 2, or
  bar 1 or 4 of every 4, as a drum step's Every (item 34; `DRUM_EVERY`, `everyPlays()` in
  `src/audio/drums.ts`); since item 82 also in **the first 3 or the last 2 of every 4** (docs/patterns.md,
  "Songs that keep changing"). The choices, their names and squares are one list for every view,
  `src/components/everyChoices.ts`. The maintainer's yes for Bass: "a bass note only on the 4th bar, a turn
  before the loop repeats".
- **Marked on the pad** as Drums marks it (look 1 of three mockups, the maintainer's pick: B put
  the squares on the pad's top, moving ×N under them; C under the note's name, off the pad): 5 px
  squares along the pad's foot (`.ev-dots` in `SynthStepGrid.vue`, `everyBars()` in drums.ts),
  the bar it plays on lit white, the wave badge raised over them (`.ev-raised`), dimmed on a pad
  that's off as ×N is. Its name says it too ("Step 9, A3, bar 2 of 2"). Phone mode shows the
  squares on its pads (`.pl-ev`, under the note's name); setting Every on a phone comes with
  item 62.
- **Bars counted** from Play live (`barCount`, across the chain, as Drums' are) and from the
  export's first bar. **Both engines**: live, a Synth step skips a bar its Every leaves out
  (`liveEngine.ts`), and Bass plays `bassBarPlan(pattern, n, bar)` (`src/audio/bass.ts`: the
  steps left out this bar turned off first, so a tie or slide into one ends there, as into a step
  that's off); the export (`scheduleStepSequencer.ts`) the same, its Slide reading the bar's steps
  as heard (`heardPattern`), and `bassNotesForBar(…, bar)`. The REV pedal's Next hit
  (`pedalHitSteps()`) counts a step only in the bars it plays, as a drum step's. The **MIDI file**
  leaves the bars out too (`midi.ts`, its pattern's `every`; Bass through `bassBarPlan`).
- **Saved** on the Synth lane (`instruments[].every`), the Bass lane (`bass.lane.every`) and each
  slot's Rhythm and Bass tracks, **only when a step uses it** (`everyUsed()`), so a project or a
  share link without it stays as it was; the lanes in memory always hold the list
  (`fitEvery()`). An older project, a missing list and an unknown value: every bar. The project
  check accepts the list (`projectSchema.ts`).
- A pattern preset or the pattern dice plays every step every bar (`applyPattern()`); Move moves
  it with its step (`MOVED_LANE_FIELDS`); Evolve (Copy pressed twice) carries it with a note it
  moves and gives a new Bass note every bar; the Song dice's variations of A leave it out (they
  move steps); File → New and Clear pads clear it.
- Tests: `drums.test.ts` (the helpers), `bass.test.ts` (`bassBarPlan`), `export.test.ts` (the
  MIDI file), `reverse.test.ts` (REV), `snapshot.test.ts` (saved only when used, an older
  project); browser tests "item 75: Every on a Synth and a Bass pad…" (the menu's row, the screen,
  the squares, kept by its pattern, saved, an undo step, an older project) and "item 75: Every in
  the export, live and in the MIDI file…" (a Synth step on bar 2 of 2, a Bass step on bar 4 of 4,
  the stems adding up).

## The Noise card's pad buttons
- **In the Full view they're in a list at the Noise row's name since item 117** (`NoiseSteps.vue`; "The Synth's rows",
  above), and the card there has its three knobs, Color and VEL alone (`just-knobs`): the six filled half of it, and say
  nothing of the sound. The Mod pages of the small views, which have no such row in sight, keep them on the card. One list for
  both, `NOISE_LAYOUTS` in `src/lib/noise/masks.ts`, with `gapWords()`, what's said when a layout can't be heard.
- Every 2, **Backbeat**, **Offbeats**, **Accents**, Invert, All (`NoiseModule.vue`) set which
  pads get noise (the noise mask). **A click also turns the card on** (PR 74; one undo step):
  before, the buttons worked while the card was off, with nothing to hear. The card still
  starts off with noise on every pad, so the ribbon alone gives noise on every hit; "on by
  default with no pads" and a Clear button were turned down (a lit switch that does nothing).
  **Backbeat** (beats 2 and 4: pads 5 and 13, where a snare sits) and **Offbeats** (pads 3, 7,
  11 and 15, where an open hi-hat sits) replaced Every 4 and Random in PR 74 (`backbeatMask()`,
  `offbeatMask()` in `src/lib/noise/masks.ts`, unit-tested). Noise is part of a step's note,
  so it's only heard on steps that are on: when none of a button's pads is, a bubble over the
  buttons says "Those steps are off" for 3.5 s ("No pad has noise now" after an Invert that
  leaves none; `noiseGap()`), which is what Backbeat lacked before PR 69. The buttons' letters
  are 0.6rem, 5 px apart (0.65rem and 8 px before), so the two eight-letter names fit; the
  card is the same size.
- The **ribbon** (the NOISE strip on the card's left edge, the card's on/off switch) has an
  LED at its top since PR 74 (`.noise-ribbon-led`, the caps' LED colours), so it reads as a
  switch, not a label. On, it's only that light, as FM's and Unison's (item 85): until then the whole
  strip filled with a purple of its own, the loudest thing in the part that's open first.
- **The card at rest** (item 85): the moving grain behind it is a third of its strength (the words
  and the knobs on it come first), and **Color** is a caption like Burst's and Amount's, underlined in
  the noise's colour (black letters on a block of that colour until then, which read as selected text).
- **Accents** (PR 69, replacing Backbeat, whose steps 5 and 13 often
  had no hit, so the button seemed to do nothing) puts noise on the pattern's loudest hits:
  the steps that are on within 10 % of the loudest one's velocity; when every hit is as loud
  (more than four), only those on a beat; with nothing on, the beats (`accentMask()` in
  `src/lib/noise/accents.ts`, unit-tested). `DrumSequencer` passes the pattern's steps and
  velocities to `NoiseModule` for it.
- **The Noise strip** under the pads (item 42, see "The Synth's rows") sets the same mask a step
  at a time, and turns the card on the same way (with that step's noise alone).

## Sample a sound
- PR 95 (picked before the Simple view, the maintainer's call). A sound recorded from the
  microphone, about a second, is a ninth wave, `'sample'`, that the pads play at their pitch
  through the same envelope, filter, FM, unison, LFO, noise and pedals, in both engines
  (`src/audio/sample.ts`; `createVoiceSource()` in `waves.ts` takes the buffer).
- **Pitch**: it plays as recorded on A3 (`SAMPLE_ROOT_HZ`, 220 Hz, the pads' default note), an
  octave up twice as fast and half as long, as a sampler plays a key; no pitch detection.
  `createSampleVoice()` gives the buffer a `frequency` parameter, as an oscillator has: a
  `ConstantSourceNode`'s offset, scaled by 1/220 into the buffer's `playbackRate` (set to 0), so
  the pitch envelope (`applyPitchEnv()`), FM (`startFM()`, whose carrier is now any
  `{ frequency }`), unison detune and the LFO's pitch target work on it unchanged
  (`PitchedSource`). `playbackRate` and `detune` are k-rate on a buffer source, so FM moves it a
  block (128 samples) at a time: grainier than on an oscillator. Unison voices start together
  (a recording has no cycle to shift). A recording that ends before the envelope does simply
  stops. `waveGain('sample')` is 1: the recording is at full scale. Without a recording (a share
  link, a project from before), a pad on `'sample'` plays a sine.
- **Recording** (`useSampleRecorder.ts`): REC asks for the microphone (echo cancelling, noise
  suppression and level control off: they eat a hit's attack), then listens, keeping nothing
  until a sound starts, then about a second from 5 ms before it, and stops by itself; after
  6 s it gives up ("Nothing heard", and the console says how loud the loudest moment and the
  room were). A press while it listens or records stops it. The microphone is read in the app's
  own AudioContext by a tiny AudioWorklet from a Blob URL (as the bit crusher), into a silent
  gain; **every channel of the input is summed** (PR 96: a two-input audio interface such as a
  Focusrite's "Analogue 1 + 2" sends input 2 as the right channel, and PR 95 read only the left,
  so a microphone on input 2 was "Nothing heard"). **The start level follows the room** (PR 96;
  PR 95 waited for a fixed −36 dBFS, which an interface's input at a usual gain didn't reach):
  the first 0.15 s measure its noise (`FLOOR_S`), and a sound starts with a block 12 dB louder
  (`onsetLevel()`, at least about −50 dBFS, `MIN_ONSET`). If no block gets there, it keeps the
  loudest moment of what it heard, if that stood out from the room (3 times its noise, and over
  −66 dBFS, `MIN_LEVEL`). `trimRecording()` (unit-tested) starts it at its first sample within
  20 dB of its own peak (`ONSET_SHARE`), cuts it where it stays 50 dB under its peak, fades its
  last 10 ms and sets its peak to full scale, so how loud it came in doesn't matter. Then (`SAMPLE` section of `DrumSequencer.vue`) it
  goes on every pad and becomes the main wave (as a wave tile's click does), and plays once on
  A3; one undo step with the waves. Counted as `tool/sample` (see "Analytics").
- **Saved** as `synth.sample` `{ data, sampleRate }`: 16-bit PCM in base64 (about 128 kB for a
  second at 48 kHz), so it's in IndexedDB, the export file, Save a copy… and undo like any setting
  (an undo step's JSON is that much bigger; the history keeps 100). `sampleFrom()` checks it on
  load (a damaged one is dropped); a project without one opens with none. File → New clears it
  (`resetToFactoryDefaults()`); a sound preset and the phone's Reset keep it (it isn't in
  `resetSoundToFactoryDefaults()`, `applyPreset()` passes it on, and `soundKey()` leaves it out,
  so recording doesn't unlight a preset). **Share links leave it out** (`buildSharePayload()`:
  too big for a link), so their pads on `'sample'` play a sine. `sampleBuffer()` makes the
  AudioBuffer once per recording; an AudioBuffer plays in any context, so the export's offline
  renders and the hit behind the Envelope card use the same one.
- **In the Full view it's a key among the waves since item 117** (`SampleTile`'s `tile`), as wide as two, in the row of Sing and
  Random under them: the recording's picture (or the microphone) over SAMPLE, REC in its top corner, Length in its lower one,
  its tick at the top left. It does all it did as a strip; its words while recording are one size smaller there, and "the
  microphone" is "the mic". The Simple view and the phone keep the strip, below.
- **Where it sat** (option B of two mockups; A was a tall tile beside Random, which made the
  wave tiles narrower): a strip under the wave tiles and Random, as wide as them
  (`SampleTile.vue`, `.st-strip`, 40 px): REC (a round cap with a red dot, blinking while busy,
  a level meter under it) at its start, then "SAMPLE" with an LED and a picture of the recording
  (or a microphone while there's none). The strip picks the recording for every pad (with none
  it records), lit with the wave tiles' ring while every pad plays it; while recording its
  caption says "Make a sound", "Recording", or afterwards "Microphone blocked" / "Nothing heard"
  (also a `role="status"` for screen readers). On the desktop and the tablet's Sound tab the
  card is the size it was (it had room); in one column (under 720 px) it's 50 px taller. A
  pad's ⋮ menu offers Sample while there's a recording (or the pad still plays it). The pads'
  icon is a jagged burst (`WaveIcon.vue`). The phone's Sound page has the same strip
  (`SampleTile`, 36 px tall there) under its wave keys since PR 106, with Length and the dice;
  until then SAMPLE and REC were the ninth and tenth buttons of its wave grid.
- **Length** (PR 100; a mini knob at the strip's right end, `sample.length` "Sample length",
  MIDI-learnable, greyed out without a recording): how much of the recording the pads play.
  **Full** (the default) plays all of it at the pad's pitch (on A4, half as long): the note
  lasts as long as the recording does, the Envelope card's Attack still applies, its **Decay
  doesn't** (until then a sample note ended at Attack + Decay like the oscillators', so a
  recording longer than 420 ms was cut by the default Decay). Lower plays that share (5 % at
  least), fading over its last 35 % (`SAMPLE_LENGTH_FADE`), as a gate closing; the picture
  shades the part left out, and the knob's title and screen-reader text say "40% · 330 ms" (on
  A3). No readout while it turns (item 48): until then the strip's caption read it while it
  turned, and the picture, whose left edge follows the caption's width, jumped about. `sampleSpan()` / `sampleNoteTimes()` / `applySampleEnvelope()` in `sample.ts` time the
  note for both engines (unit-tested); a ratchet's hit still ends it sooner. With the envelope
  switched off the attack is instant. Saved as `synth.sampleLength` (0.05–1; a project saved
  before gets 1). It goes with the recording: a sound preset keeps it (`soundKey()` leaves it
  out), File → New and a new recording put it back to Full. The hit behind the Envelope card renders
  as long as the sample note lasts (`hitSeconds(state, wave, hz)`). The Melody Maker's screen
  still draws every note as Attack + Decay long, a sample pad's too.
- **In Random** (PR 100): a tick box on the strip (a dice badge until item 50: only dice roll,
  see "The die"), left of Length, there once there's a recording (while it's on, it shows only over
  the strip and over Random since item 85, as the waves' ticks do: docs/conventions.md, "Layout"), so the Random tile can mix sample pads with the waves. Saved in
  `synth.randomWaves` with the waves, as `'sample'` after the eight (`RANDOM_WAVE_IDS` in
  `waves.ts`); in the pool only while there's a recording. A fresh page, File → New and a
  sound preset light it with the others; a new recording lights it; a project saved before
  PR 100 that has a list keeps it out (an older one without a list gets all). Not in the Sounds
  dice: the waves of a random sound stay the eight (`WAVE_IDS`); `PadWave` is a wave or
  `'sample'`.
- **The picture plays the recording** (item 38), as a picture of a sound does everywhere else (the
  Drums slots, Keep as drum, Bass's screen, Drift's swarm): a click plays the recording itself, as
  recorded (the pads' A3), Length's share and fade applied, at a preview's level (0.8 × the Synth's
  level, as `auditionNote()`), dry: straight to the Volume knob, no envelope, filter or pedals
  (`playSampleNow()` in `liveEngine.ts`, `hearSample()` in `DrumSequencer.vue`); only while
  stopped (its title says so while playing) and not while the Synth is muted. It's a button of its
  own laid over the picture (`.st-hear`, "Hear the recording, full, 450 ms"; a button can't hold
  another), placed where the picture is (a ResizeObserver: the picture's left edge follows the
  caption's width); unseen but for a brighter picture under the pointer and its focus ring. The
  rest of the strip, SAMPLE with its LED, still puts the recording on every pad, or records while
  there's none. Until then the whole strip was that one button.
- Browser tests record from a fake microphone (`fakeMicrophone()`: a falling tone after 0.4 s):
  the strip lights, the file has the recording on every pad, one-shots on A3 and A4 play it at
  twice the speed, the pad menu, File → New and import, one undo step; a quiet microphone
  (−40 dBFS) on the right channel only (PR 96); a blocked microphone; and Length (a one-shot
  at Full lasts the recording, at a quarter about a quarter of it, saved, one undo step) and
  the tick box (Random with only it ticked puts the recording on every pad).

## LFO visualizer
- **The Simple view's Mod page** has a key for each of the five things it can move (item 97, a dial on each
  until item 103; one box under the knobs since item 72): its name over a picture of what it does to a
  wave. The one chosen is ringed in amber and its picture moves as the LFO does, by where it is in its swing
  (`lfoLean()` in `src/lib/lfoMoves.ts`); a greyed-out one says why ("Filter off", "No Pulse pads", "FM
  off"). `simple/LfoTiles.vue`; it takes the patch bay's place through LFOGroup's `targets` slot, only while `playActive`, and
  reads `lfoView` as the indicators below do (see docs/play-view.md, "The look of item 103").
- While the LFO moves something, its movement is drawn on the control it moves, in amber
  (`--lfo-mod`; the themes' knob arcs are blue to purple or
  pink),
  without turning that control, so it can still be turned while the LFO runs:
  - Filter: an amber dot on the Cutoff knob's ring at the cutoff the LFO has now, over a faint
    outer arc for its whole swing (`Knob.vue`'s `modValue` and `modRange`). The swing is the
    engine's own, shrunk to its safe band (`lfoFilterTapGain`).
  - Pulse: the Pulse tile's bar is drawn at the width the pulse plays at now, over a dashed
    ghost of the widest (`WaveButton.vue`). Only while something plays Pulse (`pulseInUse`).
    The Pulse Width mini knob doesn't get a dot (too small to read).
  - Pitch: on each lit step pad, an amber bar slides up (sharper) and down (flatter) along a
    faint track for the whole bend; an octave fills the track (`LfoBendMark.vue`).
  - FM (PR 62): a dot and an arc on the FM card's Amount knob, as on Cutoff (`FMModule`'s
    `lfoView`); only while FM is on (with it off, the LFO moves nothing). Since PR 77 the
    Cutoff and Amount knobs are mini knobs, so the Filter and FM screens show it too (see
    "The shape cards").
  - Level (PR 62): a dot and an arc on the transport's Volume knob (the Step Sequencer's Vol
    until PR 92 hid it), from full down to (100 − Depth) % of it. Not on the pads (the
    maintainer agreed): a lit pad's fill height is its velocity, so a level shown there would
    look like the velocities moving. The Volume knob is in DrumSequencer's own template, so it's an `LfoModKnob` (a `Knob` that reads the view
    itself; DrumSequencer must never read `lfoView`'s fields, see below). No meter on the LFO
    tile (the maintainer's call).
- The ranges (arc, ghost, track) show whenever the LFO is on with depth above 0 on that
  target; the moving parts only while something sounds (`soundingRecently()`: playing, or a
  note in the last 1.5 s, for MIDI). With `prefers-reduced-motion` only the ranges show.
- `src/composables/useLfoVisual.ts` reads `lfoNow()` on the views' clock (30 times a second,
  item 54; it stops in hidden tabs: see "The views' clock"), or four times a second while
  nothing sounds; it doesn't run at all
  while the LFO is off or at depth 0. `src/lib/lfoVisual.ts` turns the position into what each
  indicator shows, with the engines' own limits (unit-tested against them).
- `DrumSequencer.vue` passes one reactive object, `lfoView` (type `LfoView`), down to
  `FilterModule`, `FMModule`, the Pulse tile's `WaveButton`, the Volume knob's `LfoModKnob` and
  `SynthStepGrid`. Only components that read
  its fields redraw on each tick; `DrumSequencer` itself must never read them in its template,
  or its whole template would re-render 30 times a second.

## Pad and spectrogram colours
- A lit pad's colour shows its note: blue for the lowest pad pitch (100 Hz) to red for the
  highest (2 kHz), linear in Hz (`padHue()` in `src/lib/padColour.ts`); its fill height shows
  its velocity. The rail's spectrogram draws each frequency in that same colour,
  brighter when louder (`spectrumColour()`; its pale-screen branch, darker when louder,
  is unused since PR 89 removed Light), so a note shows in its pad's colour; above the pads' range, harmonics go on from
  red toward magenta. Since PR 41 (the maintainer's call: the spectrogram in the pads'
  colours, not the reverse; the four loudness colours per theme went with `Screen.vue` in
  PR 108). So do the spectrum behind the Filter card and the hit behind the Envelope card. A
  unit test checks the colours; a browser test checks a played A3 is drawn in its pad's blue on
  the spectrogram and behind the Filter curve.
