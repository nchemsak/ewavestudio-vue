# Patterns, presets and the bar

Patterns A–F and the chain, the Song dice, the Sound and Pattern presets and their dice, tap
tempo and Move, and what waits for the bar. Moved here from CLAUDE.md word for word (PR 164, the
plan's item 47; only a note's pointer to text now in another file was changed). Read it before
changing the pattern slots, the chain, the presets, the dice, Pattern Tools' Move or the bar
queue, and update it in the same PR. CLAUDE.md ("These notes, and docs/") lists the other files.

## Patterns A–F
- **Where "the rail" is**: since item 83, from 1200 px, it's the Full view's **Song** part, open when its
  box is (docs/cables.md, "The Full view in pieces"): the pattern keys and the chain are at its right.
  Under 1200 px it's always in sight, beside the transport.
- **"Song" on screen, "the chain" in these notes and the code** (item 85, one name for each thing): the
  key that plays the cells in turn, the cells (each "Song cell 3: pattern B") and Export audio's choice
  all say **Song**, as the Simple view and the phone always did; the Full view's said Chain. `chain`,
  `chainOn`, `chainRepeats`... are saved names, never renamed.
- **Loop | Song** (item 92, `LoopSong.vue`; the maintainer's note 9 after PR 214: "The SONG button to turn
  on/off playing the string of patterns vs. just playing an individual pattern needs a way to stand out more
  in general and also to indicate when it's on or off. I don't think it's clear from a UX perspective how it
  works"): **what Play plays, a switch of two sides beside Play**, in the same place in every view: the Full
  view's transport, the Simple view's foot (and its Song sheet) and phone mode's row of patterns. Look A of
  two drawn on the review page after PR 214; B was the same two sides where the old key was, over the cells.
  - **LOOP**: the pattern showing, over and over ("pattern B" under it). **SONG**: the cells in turn (its
    length under it, "44 bars"; on the phone, where SONG pressed again opens the Song sheet since item 112, and in the Simple view, which have no display, "12/44" as it
    plays). The side Play plays is lit in the LEDs' colour (in Sunrise filled with it); a click on it changes
    nothing. SONG is greyed out, "none yet", while no cell is filled.
  - **What was wrong**: one key, "Song", lit or not. Unlit, it didn't say what Play played instead; it sat
    among the cells, in the Song part only, away from Play; and a pattern picked while the song played turned
    it off without a word. Two sides name both, one is always lit, and that pick now says "Loop: pattern B.
    The song is off" to a screen reader as the switch moves.
  - **In Loop the song's cells are faint** (42 %; clear under the mouse or the keyboard, as they can still be
    set), so it's plain they aren't what's playing. In the Simple view too.
  - A radio group, "What Play plays" ("Loop B", "Song, 44 bars"): one Tab stop, the arrows to the other side.
    `chainOn` is what's saved, as before; `playSong()` in `DrumSequencer.vue`, counted as `song/chain`.
  - Its sides are `--ls-side` wide (70 px; 62 under 1440 px; the Simple view's 54, 50 or 44; the phone's 36),
    so the transport stays on its lines at every width.
  - Browser tests: "item 92: Loop | Song beside Play…", "item 92: the Simple view…", "item 62: Roll a song,
    A–F and Song on a phone…"; the chain's own.
- PR 109 (the plan's item 2, part 1 of about three; the slots of option A of PR 108's
  mockups): **four patterns per project** (six since item 70, below), under the rail's rows
  (`.mr-slots` in `MachineRail.vue`; from 1200 px on the Song part's top line since item 96): a "Pattern" caption, caps **A B C D** (the one playing
  down with its letter in the LEDs' colour, an empty slot's letter dim; each in its own colour
  since item 70) and **Copy**. The `PATTERN SLOTS` section of `DrumSequencer.vue`;
  `src/lib/patterns/slots.ts` (unit-tested). This section was "Patterns A–D" until item 70.
- **Six patterns, A–F, each in a colour of its own** (item 70, the maintainer's 7 after PR 182;
  look B, "lit keys", of three mockups photographed at the five widths and tablet sizes; the
  mockups' code is in commit 3c23531 on item 70's branch, without a PR). `SLOT_NAMES` and
  `SLOT_COUNT` (6) in `slots.ts`. **No pattern has a job of its own** (item 90, the maintainer: "no
  pattern is confined to only this one thing"); until then E was the intro slot of a rolled song and F
  its drop.
  - **The colours**: `--slot-0` … `--slot-5` in `_themes.scss` (coral, amber, lime, cyan,
    violet, magenta, in `oklch`, the same in every theme, with `--slot-ink`, a dark letter on a
    lit one); `slotColour(i)` gives an element `--slot`, its pattern's. They name patterns as the
    machines' colours name machines, so they aren't the theme's accent or the LEDs' colour
    (docs/conventions.md, "Themes and colours").
  - **The rail's keys**: a key not showing is a dark wash of its colour with a white letter (an
    empty one fainter, its letter dim), the same wash in every view since item 85
    (docs/conventions.md, "Themes and colours"); **the key showing is lit in its colour**, a dark letter
    and a glow. They set the cap's own colour variables (`--cap-hi`, `--cap-lo`, `--cap-ink`),
    so the hardware styles still sink and light them (docs/conventions.md, "Buttons").
  - **The chain's cells**: a filled cell a wash of its pattern's colour, **the cell playing lit
    in it**, still outlined in the LEDs' colour (`.now`). And **the transport's display** draws the
    song as a strip of its cells in their colours (see "The transport's display").
  - **Sizes**: the rail, its patterns box and the transport card are as they were at 1600, 1280,
    1024, 820 and 390 px (measured against the build before); the keys are narrower (30 px at
    1600 and 1280, 23 at 1024, 19 at 820, 29 at 390; the one showing wider, for its die). Where
    the patterns are under 420 px wide the "Song: …" note is a bubble over the row; under 350 the
    caption hides and the keys share the row (under 260 until item 70).
  - **Saved as six**: an older project's E and F are empty (`slotsFrom()` pads to six;
    `comparableProject()` pads to six too, so an older project opened isn't unsaved, and its
    `songParts` likewise). The chain's cells, Copy and Evolve, the dice, the MIDI file, Export
    audio's Song, share links, the Simple view's keys and Drift's bars (A–F while following the
    patterns, see "The Drift machine") take E and F.
- **A slot holds the pattern**: which steps are on, their velocities, pitches, repeats and what
  the repeats play, and since PR 131 (the plan's item 13) **the pads' waves and which pads get
  noise** (the noise mask) (`SLOT_FIELDS`, and the track's `noise`), and since item 42 the steps'
  **Accent and Slide** (`accents`, `slides`; a track saved before has none). A wave tile, Random, a
  pad's ⋮ menu, a new recording, the Noise card's pad buttons and Move change the slot showing;
  **a sound preset (and the Sounds dice; a roll in four since item 59 then mixes the waves of the
  slot showing, as Random does) puts its wave on every slot's pads** (`setSlotWaves()`
  in `applyPreset()`), leaving their noise. The rest of the sound, the Noise card's switch,
  Color and Amount included, is shared. Live, the lane's `waveforms` and `noiseMask` are the
  current slot's, so the engine needs nothing new; the export's chain gives each bar its slot's
  waves and noise (`StepPattern.noise`, read before `synth.noise.mask`). Since PR 158 (the plan's
  item 40) a slot also keeps **the Drift machine's Pulse** (a `drift` track: its mode and Depth;
  see "The Drift machine", Pulse); a Drift sound sets every slot's.
- **The synth lane is the current slot as it's being edited**: the pads, Pattern Tools,
  Generate, the pattern presets and their dice, the engines, the export (audio and MIDI: the
  slot showing, or the chain since PR 111) and the share link read and write the lane as before.
  Picking another slot (`switchToSlot()`) copies the lane into the current slot's entry, then
  the chosen slot into the lane (`slotFromLane()`, `loadIntoLane()`, which returns the slot's
  noise mask for `noiseMask`; a slot never used loads as an empty pattern: steps off, full
  velocity, the key's root, one hit, Same, every pad on the main wave with noise).
- **While playing, a slot waits for the next bar's step 1** (the bar queue, kind `'slot'`, see
  "Changes at the bar"), with a pulsing ghost on its cap (`.is-queued`, steady with
  `prefers-reduced-motion`) and a title saying so; stopped, or with Shift+click, at once; Stop
  applies it, undo drops it; the slot playing clicked again drops a waiting one.
- **Copy**: lit while down, the caption reads "Copy A to" and the other slots are outlined;
  the next slot clicked gets a copy of the current pattern and becomes the current one, at once
  even while playing (it sounds the same). Esc, a click anywhere but the slots or File → New
  puts it back up; until PR 180 Copy again did too.
- **Evolve** (PR 180, the plan's item 63): **Copy pressed again while down reads Evolve**
  (the caption "Evolve A to", the slots' titles "Evolve to B"); the slot clicked then gets **a
  variation of the pattern showing**, six small changes spread over the machines with something
  on (`evolveSlot()` in `src/lib/patterns/parts.ts`, fetched with the songs' chunk since item 102: a Synth note a step or two of the scale
  away, a hit moved a step, a softer hit added two steps after one, a hit taken away, a repeat;
  a Bass note to its octave or fifth, a note added on an off-beat; a hat on a sixteenth, a kick,
  a ghost snare; never the first hit), in the key's own scale (`evolveKey()`), and is loaded at
  once, as a copy is. A third press, Esc or a click elsewhere puts Copy back up. Drift's Pulse,
  and a machine with nothing on, are copied as they are. One undo step. The cap is 60 px wide
  either way (`min-width`), so the row doesn't move when it reads Evolve; at 820 px the slots'
  caps are 26 px (31 before). Picked from the audition page's Evolve clips (1, 3 and 6
  changes: the maintainer's pick, 6) and two mockups (an Evolve cap beside Copy squeezed the
  slots to 15 px at 820 px). The Maybe "Evolve" (a change at each bar line, docs/plan.md) stays
  a Maybe.
- **A key or scale picked moves every slot** (`mapOtherSlots()` beside the lane's move in
  `moveToKey()` and `onScaleChosen()`): the key is the project's. Pattern Tools' octave and note
  arrows, Move, Loudness, Generate and the pattern presets change the current slot only.
- **Saved** as `patterns: { current, slots }`, each slot `{ tracks: [{ machine: 'rhythm',
  steps, velocities, pitches, ratchets, repeatNotes, waveforms, noise }, { machine: 'bass', ... },
  { machine: 'drums', rows }, { machine: 'drift', pulseMode, pulseDepth }] }` or null for a slot
  never used (a Rhythm track saved before PR 131 has no `waveforms` or `noise`: `slotsFrom()`
  gives it the project's, the lane's waves and `synth.noise.mask`, which every slot shared): a list
  of tracks from the start, so the machines add a track without a second change to saved
  projects. `buildSnapshot()` writes the lane into the current slot, so a saved project's
  current slot always matches its lane; `applySnapshot()` checks the slots (`slotsFrom()`: a
  damaged one is dropped, lists fitted to the bar) and takes the current one's pattern from the
  lane, as before. A project saved before PR 109 opens with its pattern in A and B–F empty;
  File → New gives six empty slots (four until item 70) and A. A copy is one undo step. Share links include the
  slots.
- **Which slot is showing isn't an edit** (PR 110, for the chain, which switches slots every
  bar): picking a slot makes no undo step and doesn't light the unsaved dot (PR 109 made it an
  undo step). Undo and the dot compare `comparableProject()` (`slots.ts`): the snapshot without
  `patterns.current`, without the synth lane's pattern fields and `synth.noise.mask`, the Bass
  lane's, the Drums rows and Drift's `pulseMode` and `pulseDepth` (they're in the current slot
  too), and with an empty pattern the same as a slot never used (every pad on one wave, with
  noise, Pulse Off, as one loads: so waves mixed or noise taken off an empty pattern count);
  since item 70 an empty Synth track beside others is the same as none, as an empty Bass or
  Drums track was (a slot without one gets one once it has been shown). A state that differs from the
  undo history's current entry only in that overwrites the entry (`replaceCurrent`) instead of
  adding one, so an undo still lands on the slot that was showing. The slot showing is still
  saved with the next Save. **The comparison is of text, so every field goes in one order
  first** (`inOrder()`, PR 207): a pattern that has shown is written back from the lanes, its fields
  in another order than a roll's or a change's (item 82 adds a track's Every last), so 23 rolled songs in 24
  lit the unsaved dot, and made an undo step, by playing alone. The song's places are saved as
  they'd be read back, too (`slotPartsSaved()`): an intro's instruments were saved in the roll's order
  and read back in another, so an Undo to where the song was saved left 8 songs in 36 marked as not
  saved. Unit-tested with 40 rolled songs, shown, and saved and opened again.
  **And Every written out as every bar on each step counts as none** (PR 220): a rolled song's break (item 90) has
  it, and the lane leaves it out once the break has shown, so one rolled song in nine still lit the dot, and made an undo
  step, by playing. Found when the Checks happened to roll one.
- **The chain** (PR 110, part 2; the row of option A of PR 108's mockups): under the slots,
  **Song** (Chain until item 85; a toggle cap with an LED; since item 92 the switch beside Play, "Loop | Song"
  above, disabled while every cell is empty) and
  **eight cells** (16 since item 53, each played ×1–×8: see "Longer songs"; `.mr-chain`): a
  click steps a cell through — A B C D E F (A–D until item 70; Shift+click
  the other way; `cycleCell()`), an empty cell dashed. While Song is on and playing, each bar
  plays the next filled cell's slot (`nextChainCell()`: empty cells skipped, round again after
  the last; `nextChainPos()` since item 53), from the first cell on Play (or the cell a jump
  asked for, item 80: see "The transport's display"); `chainBar()` in `DrumSequencer.vue` switches the slot
  from the engine's `onBarStart`, before the bar queue, as a slot clicked would at the bar. The
  cell playing is outlined in the LEDs' colour (`.now`). Turned on while playing, it starts from
  the first cell at the next bar. A slot picked by hand while it plays turns Song off (and
  waits for the bar as usual); stopped, a slot picked leaves it on (Play starts from the first
  cell anyway). A cell changed and the switch are undo steps; the chain playing isn't (above).
  Saved as `patterns.chain` (eight slot indexes or null, `chainFrom()`; 16 since item 53) and
  `patterns.chainOn`; a project from PR 109 or before gets an empty chain, off; File → New too.
  Since item 75 each cell has a **third row**, Chop's mark (`patterns.chainChop`): with any
  filled cell marked, Chop plays only in those; see "Chop" (docs/effects.md). A new song (the
  Song dice, Roll a song) clears the marks. Since item 79 the row is two marks, Chop's and the
  crash's (below). **A mark that isn't on shows only with the mouse over its cell, or the keyboard on
  it** (item 85; faint on a touch screen): a faint saw-tooth and hat stood on all 16 cells, 32 small
  pictures that mostly said "no".
- **The song's crash** (item 79; the maintainer, on the drop's cymbal: "If a drum kit doesn't
  have a cymbol, can we just leave it off those patterns? … What do you suggest?"; Claude's
  suggestion, "yes, proceed"): **beside Chop's mark on each cell** (`.mr-link-crash` in
  `MachineRail.vue`: the third row split, Chop's three fifths, the crash's two, so the rail is as
  tall as before), a cymbal drawn, lit white on a dark band where marked (none on an empty
  cell; faint on every other one until item 85, see above). **A marked cell starts with the Sizzle** (the kit's, `CRASH_KIT` in `src/audio/crash.ts`) on its
  first bar's beat 1, **whatever the kit**: no Drums slot is given up for it, and a kit without a
  cymbal still crashes. Each time the cell comes round, on its first bar only (a cell ×4 once).
  Through the Drums machine (its level, a pattern's own mix, its pedals and FX, its mute and
  solo) at `CRASH_LEVEL`, 0.8 of a full hit; one sounding at a time, a new crash cutting the
  last (5 ms), as a slot's hits.
  - How: `crashSongBar(chain, marks, pos)` and `crashSongBars()` in `src/lib/patterns/slots.ts`.
    **Live**, the engine's `crashSong`, asked at each bar line after `chainBar()` (as Chop's
    `chopSong`), with Song on; the **export** of the chain, `drums.crash` (the Sizzle's data
    and each bar's mark), so the drums stem holds it and the stems add up; an export of the
    pattern showing has none. **The MIDI file** plays it on channel 10 as note 57
    (`CRASH_NOTE`, General MIDI's Crash Cymbal 2, apart from a Crash slot's 49) at velocity 102.
  - **Saved** as `patterns.chainCrash` (16 booleans, only once one is marked; a project from
    before, none). Each click one undo step; counted `song/crash_mark`. An emptied cell keeps
    its mark, hidden, as Chop's. **A new song** (the Song dice, Roll a song) marks its drop's
    cells and clears the others (see "The drop"); File → New clears them.
  - The Simple view and the phone play it but don't show it, as Chop's marks. Not
    MIDI-learnable (a toggle per cell).
  - **Which crash, its Level and its Tune** (item 104, the maintainer's note 12 after PR 224: "Add an option to change the
    crash sound in the SONG pattern builder. Right now, there is just 1 crash at 1 volume. Can we add a volume knob and maybe
    a pitch knob? also add a gong type cymbal as an option and possibly one more unique type of cymbal"). **A small key beside
    SONG**, a cymbal on it (`SongKeys.vue`, with the sweep's beside it since item 106; in the narrower rail, at the left of the patterns' row), opens a window
    (`CrashWindow.vue`, a chunk of its own): **Sizzle | Backwards**, Level (0 to 200 %, a notch at 100 %, as loud as it was),
    Tune (an octave down to an octave up) and how many cells play it. One crash for the whole song; where it plays is marked
    on the cells as before, so the window opens clear of them and a click on them leaves it open. A sound picked, a knob let
    go and the window's ▶ play it, while the song is stopped. Not MIDI-learnable: a window's knobs, as a pad's settings.
  - **Backwards**, picked by ear of four (a Gong, a Water gong and a Trash cymbal turned down): the Sizzle's first 1.6 s
    turned round. **It swells through the bar before a marked cell and stops on the cell's beat 1**, a silence where a
    crash would ring. It never starts before that bar, so an engine only has to know what the next bar is: in a song over
    150 BPM, or tuned low, its quiet start is left out (`backwardsTimes()`). A song's first cell has no bar before it, so
    there it's heard only as the song comes round again, or in a seamless loop's last bar. The tempo turned while it swells:
    it's cut at the beat, where that comes sooner.
    - **How loud**: as on the listening page, its last 0.4 s about 5 dB over the Sizzle's first (`BACKWARDS_GAIN`; the page
      meant the two alike, but had measured it without its very end). The Level turns it down.
    - **Live**, the engine's `crashNext`, asked at every step while Backwards is the crash and it isn't sounding, so a mark
      or a jump made in the bar before still counts; Stop ends it. **The export** starts it in the bar before
      (`playBackwards()`, one function for both). **The MIDI file** has the same note on the marked beat, as loud as the
      Level says: General MIDI has no cymbal that ends there.
    - **Saved** as `patterns.crash` (`{ sound, level, tune }`), only once one of the three is changed. One undo step
      each; counted `song/crash_sound`. **Roll a song** puts the Sizzle back as it was, since its kinds were heard with it;
      the Song dice leaves the one picked; File → New puts it back.
    - Tests: `src/audio/crash.test.ts` (what's saved, when it starts, how loud it is), the MIDI file's in
      `export.test.ts`; in the browser "item 104: the crash's key…" (the window, saved, undone, live and exported) and
      "…round a seamless loop".
  - Tests: `slots.test.ts` (its bars, saved and loaded, a project from before),
    `export.test.ts` (the MIDI note); a browser test (beside Chop's mark, counted, saved, one
    undo step; exported on bars 1 and 3 of A×2 B and not 2, the drums stem holding it, the MIDI
    file's 57; live on the same bars; Drums muted, none).
- **The song's sweep** (item 106, the maintainer's note 14 after PR 224; picked by ear of five on a listening page, `scripts/audition-drummer-106/`:
  "Sweep in Trance: Boom. Sweep in Heavy dubstep: Wind and boom. Sweep in Halftime: Boom. Sweep in Driving: Boom … Sweep place: A"):
  what carries a song into a part. **A third mark on each cell**, a wedge beside the crash's (`.mr-link-sweep`), and **a key beside
  SONG** whose window (`SweepWindow.vue`, in the window the crash's shares, `SongSoundWindow.vue`) has **Boom | Wind | Both**, a Level (0 to
  200 %) and a Length (1, 2, 4 or 8 bars: the Wind's; greyed out for a Boom). One window is open at a time.
  - **Boom**: a low note falling away, and air with it, on a marked cell's first beat. **Wind**: a rush of air that rises and narrows over the
    bars before it, fluttering quicker and quicker, a sixteenth of nothing before the beat. Climb and Thin were turned down.
  - `src/audio/sweep.ts`, one function for both engines (`sweepBar()`), **laid a bar at a time**: an engine asks only how many bars off
    the next marked cell is (`barsToMark()`), so a jump, a new tempo or a mark made in the middle still counts. Round every pedal and Chop,
    straight to the Volume; heard as the Drums machine is (its Level, mute, solo), and in its stem. Not in the MIDI file.
  - **How loud**: its loudest moment about 5 dB (Boom) and 6 dB (Wind) under the drop it leads to (`SWEEP_GAINS`).
  - **Saved** as `patterns.chainSweep` (16 booleans, once one is marked) and `patterns.sweep` (`{ sound, level, bars }`, once changed). One undo
    step each; counted `song/sweep_mark`, `song/sweep_sound`. **Roll a song** marks its drop's cells in nine kinds (`sweepCells()` in `song.ts`:
    the drop; with none, where a main part comes back after a break or a build; with neither, the first part after the intro) and clears
    them in the others; the Song dice clears them too. File → New puts all of it back. The Simple view and the phone play it but don't show it, as the
    crash's.
  - Tests: `src/audio/sweep.test.ts`; in the browser "item 106: the sweep's key beside the crash's…".
- **The chain in Export audio** (PR 111, part 3): see "Export audio" (Play: Pattern | Song).
- **On the phone since item 62** (PR 195; the maintainer's call after PR 109 was "later, once
  the chain and its export are done"): the patterns A–F and a Song key (Loop | Song since item 92) on
  the Pads page, and Roll a song; no building the chain, no Copy or Evolve, no Song dice, no
  Chop marks (docs/phone.md, "Songs on a phone"). The saved slots and chain needed no change.
- The rail's screens may shrink to 32 px (44 until PR 110) and its gaps are 8 px (10), so with the
  chain's row it's still as tall as the transport card at 1024 px; at 1600 px it's the size it
  was; at 390 px, on top, it's 220 px (170 before PR 109).
- Counted (see "Analytics"): `song/slot`, `song/copy`, `song/evolve`, `song/chain` (until
  item 56 the Google Analytics events `pattern_slot`, `pattern_copy` and `pattern_chain`, with
  their details).
- Browser tests: slots keep their own patterns, Copy, a key moving every slot, the project file,
  undo, import (and an older project), File → New; while playing, a slot waiting for the bar
  (changing just before its step 1), Shift+click and Stop; the chain (cells, the switch, playing
  a bar each from the first cell, no unsaved dot while it plays, a slot picked by hand turning it
  off, a cell as an undo step, saved, File → New); Evolve (Copy pressed twice, three times, Esc,
  the cap's width, the slot a variation and the one showing, A as it was, one undo step); item
  70's: six keys, each its own colour (and a chain cell its pattern's), a rolled intro (below),
  the display's strip, a project saved with four patterns opening with E and F empty and saved
  as six. Unit tests (item 70): File → New's six slots, `cycleCell()` A–F, the chain taking E
  and F, four saved slots loading as six, an older project comparing the same, an empty Synth
  track as none. Unit tests: `evolveSlot()` (six changes, Drift's Pulse and an empty machine as they were) and
  `evolve()` (1 to 6 changes, A untouched) in `parts.test.ts`.

## Longer songs
- Item 53 (the maintainer's 4 in the December plan; option A of two mockups, PR 172). **The chain
  is 16 cells, each played ×1, ×2, ×4 or ×8**: up to 128 bars, about four minutes at 120 BPM
  (eight cells of a bar were 16 seconds). Not a timeline or an arranger (DAW territory); eight
  slots (A–H) stay a Maybe (docs/plan.md).
- **The rail** (`MachineRail.vue`): Song, with **the song's length under it** ("44 bars", the
  filled cells' bars), then **two rows of eight cells** (`.mr-links`, a grid; each `.mr-link`):
  its pattern's letter (`.mr-link-slot`, "Song cell 3: pattern B", as the eight cells were) over
  a **×N tab** (`.mr-link-rep`, "Cell 3 plays ×4"): a click steps it ×1 → ×2 → ×4 → ×8,
  Shift+click back (`cycleRepeat()`), dim at ×1, hidden on an empty cell (which keeps its ×N for
  when it's filled again). The cell playing is outlined in the LEDs' colour. The page is as
  tall as it was at 1600 and 1280 px (the rail had the room); at 1024 and 820 px 45 px taller
  (1501 → 1546), at 390 px 57 (2510 → 2567), measured against the build before. Mockup B, **a song bar** (each cell as wide as it is
  long, `1 + log2(N)`, a cell picked and set by two switches under it), was turned down for A:
  the cells stay where they are as you set them, and every one is a click away.
- **Playing** (`chainBar()`): the position is a cell and a repeat (`ChainPos`, `nextChainPos()`
  in `slots.ts`): a ×4 cell plays its pattern 4 bars, then the next filled cell. A cell
  shortened while it plays (its repeat past the new ×N) moves on at the next bar.
  `songBarNow` (`chainBarAt()`) is the song's bar playing, `songBars` (`chainLength()`) its
  length.
- **The transport's display** counts the song's bars while the chain plays ("12.2", with "of
  44" under it while Song is on) and shows the 16 cells, each with its ×N small beside its
  letter above ×1 (see "The transport's display").
- **The Play view's song** (`PhoneLayout.vue`, `.pv-cells`): the 16 cells in two rows of eight,
  each "A×4" above ×1, under "Song" the bar playing of the song's ("12/44") or its length
  ("44 bars"); a screen reader hears "Song: A×4 B×4 C×2, 10 bars" (`chainText()`). Mockup B
  drew the song bar there too. Since item 62 "Song" is a key (Loop | Song beside Play since item 92) and the
  cells open the Song sheet, which builds the song with a brush (docs/play-view.md, "The Song
  sheet").
- **Saved** as `patterns.chainRepeats` (16 numbers, beside `chain`; ProjectState's
  `patterns.repeats`), each 1, 2, 4 or 8 (`repeatsFrom()`: anything else is 1). **A project of
  eight cells loads them as the first eight, ×1** (`chainFrom()` pads with empty cells,
  `emptyRepeats()`), so it plays as it did. A cell's ×N is an undo step; File → New: 16 empty
  cells, ×1.
- **Export audio's Song renders the whole song**, stems and MIDI too; **on a tablet the mix
  alone** (four minutes of stems is about 100 MB a stem while rendering): see "Export audio".
- **Drift follows the patterns** (Bars 4 | 8 | **A–F**; A–D until item 70): its bars A–F are
  patterns A–F's chords, so a cell held ×8 holds its chord 8 bars: see "The Drift machine". The
  Song dice turns it on.
- **The Song dice builds a whole song** (`songLayout()`): see "The Song dice".
- Unit tests (`slots.test.ts`: 16 cells, `repeatsFrom()`, the position stepping through repeats
  and empty cells, `chainText()`, `chainLength()`, `chainBarAt()`, the saved `chainRepeats` and an
  eight-cell project loading; `song.test.ts`: the layouts). Browser tests: 16 cells, a ×N tab
  (Shift+click back), the song's bars under Song and in the display, A×2 B played (A two bars,
  the display's bar), exported (6 s, the hits and the MIDI notes in their bars), saved, an
  eight-cell project; Drift's A–F (below); a tablet in the Full view exporting the song's mix
  alone; the Song dice's whole songs.

## The Song dice
- PR 152, the plan's item 35 (no mockups: the item said where it goes). A dice beside the rail's
  Copy (`.mr-dice`, "Song dice"; the die every dice is since item 50, see "The die") makes **a short song around the pattern
  showing, which keeps its slot** (item 69; until then it was kept as A): the others, **whatever the
  song needs of them** ("How a song uses its patterns", below) and the chain, the
  chain turned on (while playing, from its first cell at the next
  bar: `chainCell` −1), the slot showing as it was. One undo step (all of it at once).
  `rollSongDice()` in `DrumSequencer.vue`'s PATTERN SLOTS section; `src/lib/patterns/song.ts`
  (pure, unit-tested). Below, **A is the main pattern** (the one the song is made from) and B,
  C, D the form's others; **`letters()`** (`arrange.ts`, item 90) then names them **in the order they're
  heard**: for Roll a song A is whatever comes first (its intro, often) and the main pattern is any
  letter; the Song dice's own pattern stays in the slot it's in (the maintainer's 4, item 69: "the one
  worked on keeps its place, the others are made from it") and the others take the letters left. A slot the
  song doesn't use keeps a pattern of yours; one an earlier roll made is emptied, as Roll a song empties
  all of them. Until item 90 `placeSong()` moved A–D round and the main pattern was never in E or F.
- **The source**: the pattern showing, **unless the chain put it there** (playing, or stopped
  where it was: `slotByChain`, set by `chainBar()`, cleared by a slot picked, Copy and the dice):
  then **the song's main pattern** (each slot's saved place, `songParts`, below; else the
  chain's first cell's), since the pattern showing changes every bar while it plays: rolling
  again makes another song from the same pattern, not from B's chord or a breakdown. Until item
  69 it was the chain's first cell's whenever Song was on. **An empty pattern** (no step on in
  the Synth, Bass or Drums) is rolled first: the Synth's, Bass's and the Drums' pattern dice. A
  machine with nothing on in A stays empty in every slot.
- **Each slot's place is saved** (item 69, the snapshot's `patterns.songParts`: four, six since
  item 70 (an older project's E and F none), each the
  part the Song dice made the slot as, its chord, energy, variation and seed, the main one
  marked `main`; `SlotPart`, `slotParts()`, `slotPartsFrom()` checks what it loads, one main at
  most): for **the pattern die** (the next section). A slot copied into (Copy, Evolve) has none
  since. Saved only once a song is rolled and without what's at its default
  (`slotPartsSaved()`), so a factory project's share link stays as short; a project from
  before has none (the die then makes a variation of A).
- **A roll** (`rollSong()`): a form, each slot's chord and energy, the chain (each form's loop
  of eight cells, `loop`; since item 53 laid out as a whole song, below):
  - **Four chords**: I–V–vi–IV (a minor scale: i–VI–III–VII), A B C D; B as A or an answer, C as
    A, an answer or a lift, D as A or an answer with a fill.
  - **Two chords**: I and IV full (B as A, an answer or a lift), then I and IV in a breakdown
    (the same one twice, D's with a fill), A B A B C D C D: the drop is A coming round.
  - **Blues**: A A B A C B A D, I I IV I V IV I V (the 12-bar's moves in 8 cells), D the
    turnaround (V, an answer with a fill).
  - **Build & drop**: one chord; B a variation (an answer or a lift, with open hats or a fill), C
    a breakdown, D a build, **A B A B C C C D**, the drop A coming round. Until PR 171 it was
    A B A B C C D D, which built up twice (the maintainer: "It should only do that 1x at the
    end"); now three bars of breakdown and one of build.
  - **Twelve more since PR 171** (the maintainer's list after PR 170: "I get the same few over
    and over"). Each D leads back to A, with a fill or a build:
    - **Doo-wop**: I vi IV V (i VI iv v), A B C D A B C D.
    - **Turnaround**: I vi ii V, or half the time in a major key with secondary dominants,
      I VI7 II7 V7 (C A7 D7 G7); in minor i iv VII III round the fifths. A B C D.
    - **Three chords** (a loop groove): I IV V, A B C B A B C D, D the V again with a fill;
      half the time B and D syncopated (`push`).
    - **Call & response**: A calls, B answers it on the same chord (pushed), C (IV) calls, D (V)
      answers with a fill; A B A B C B C D.
    - **AABA** (the 32-bar form in 8 bars): A = I, B = vi, C the bridge (IV, a lift), D = V with
      a fill; A B A B C C A D.
    - **Rondo**: A B A C A B A D, A coming round between the episodes (IV, vi lifted, V).
    - **Climax** (terminally climactic: climbing to the end): I, IV answering, vi lifted, V
      lifted with a fill; A A B B C C C D.
    - **♭VI ♭VII I**: I I IV IV I I ♭VI ♭VII (C C F F C C Ab Bb), the borrowed chords landing
      on A; in minor it is the key's own VI VII i, named "VI VII i".
    - **Canon** (Pachelbel's I V vi iii IV I IV V, iii played as I: four slots hold four chords,
      and iii and I share two notes): A = I, B = IV, C = vi, D = V with a fill; A D C A B A B D.
    - **Rock** (major keys only): I ♭VII IV (C Bb F), A B C A A B C D.
    - **Andalusian** (minor keys only): i VII VI V, V a major chord (E in A minor, from harmonic
      minor); A B C D.
    - **Minor loop** (minor keys only): i v VI VII (Am Em F G), A B C D A B C D.
    `songForms(minor)` lists a key's forms; `'four'` stays first (the browser test's roll of 0).
  - **Repetitive** (item 69, the maintainer's 16: house, techno and trance "repetitive": short
    cells repeated, one bass line through, the parts differing by what plays, cells ×4 and ×8;
    picked by ear from three, A, "One chord, what plays changes"): **only a style rolls it**
    (`STYLE_ONLY_FORMS`; House's, Techno's and Trance's flavours have it alone, Any never). One
    chord: A the main, **B the groove** (energy `groove`: the drums and bass as A's, the Synth
    out, Drift sitting out: its bar empty), C a breakdown (the kick and bass out, the Synth
    softer), D a build. No parts that differ (A's lines all through). Its own layout
    (`REPEAT_CELLS`, `repeatLayout()`), 44 bars: **half the songs open with the groove, an
    intro** (B×8 A×8 A×8 C×4 C×2 C D A×8 B×4), the others full from the start (A×8 B×8 A×8 C×4
    C×2 C D A×8 B×4), as songs do (the maintainer, after PR 183). The audition's B (two chords,
    the same lines) and C (four bars of one line) weren't picked. Intros in the other forms
    waited for item 70's two more patterns (the maintainer's "wait": "Intros: A + B + C", the stripped main,
    the drums alone, a build of instruments coming in, none of which fits four slots); since
    item 70 they have them (below), and a Repetitive song keeps its own, the groove.
  - **Slow swell** (item 87, Soundtrack's own; the other of `STYLE_ONLY_FORMS`): almost nothing (E: the
    Synth and Drift), another chord over one held bass note (B, no drums), a third with the drum alone, its
    last bar rolling into the peak (C, `drumsOut: 'rest'`: every drum but the kick out), the peak (A), an
    octave up on a fourth chord (D), and back: **E×4 B×4 C×4 A×4 D×4 A×4 E×4**, 28 bars
    (`SWELL_CELLS`). It never keeps changing (item 82), nor is it shorter; its peak isn't a drop, so Drift
    doesn't pump.
  - **What a scale leaves out** (`SCALE_OUT`, item 87): in **Harmonic minor** Four chords, Turnaround,
    VI VII i, Andalusian and Minor loop aren't rolled (its raised 7th puts their III and VII chords out of
    tune with the rest; its i, iv, V and VI are what it's for); in **Phrygian**, whose V is a diminished
    chord, only Four chords, Two chords, Build & drop, Turnaround, VI VII i and Andalusian are.
  - **Borrowed chords** (`shift`, `quality` on a part): a chord from outside the key (♭VI,
    ♭VII, a secondary dominant, the Andalusian V). The Synth and Bass move by `shift` semitones,
    the nearer way (the other if that keeps every pad in range; `transposeBy()`), not along the
    scale; the answer and the bass's held note end on its root; Drift's plates hold the notes
    they share with it; its name is spelled in flats for ♭III, ♭VI and ♭VII (`partName()`).
  - **Syncopation** (`push`): the Synth's and Bass's hits on beats 2, 3 and 4 a sixteenth early
    where that step is free (each step's settings move with it; a Bass tie only into a note).
  - **Lush** (`color`, the plan's `lush`): **while Drift holds a chord**, 40 % of rolls colour
    every chord that isn't borrowed: a 9th or a 7th, on a minor chord sometimes an 11th, a V
    sometimes sus4 (Cmaj9 Am9 Fmaj9 G9). The colour is the scale's own notes; one that makes no
    named chord (iii's ♭9) falls back to the 7th, then the triad (`partPcs()`). It changes only
    Drift's plates (the notes it holds) and the names: the Synth and Bass play as before.
  - **Not done**, from the same list: **through-composed** (every bar new) needs more than four
    slots; Pachelbel's five chords and an I VI II V with a vi too likewise (Canon plays iii as I);
    **rotations** of a loop (vi IV I V) are Four chords, since A (the pattern showing) is always
    the key's I; **maj9, m11 and 13sus4 on the Synth and Bass** (their pads move, they don't
    stack chords): only Drift's plates hold a chord's colour, and only six of them.
  The chords are steps of the scale above the key's root (`degree`); a minor scale is one whose
  third is minor (`isMinorScale()`: Minor, Harmonic minor, Minor pentatonic, Dorian, Phrygian). The
  chords are built on
  the Melody Maker's scale when it has seven notes, else on major or natural minor
  (`harmonyScale()`: a pentatonic scale's, or no scale's).
- **The whole song** (item 53, `songLayout()`): the form's loop played round **slowing down to
  speeding up**: each slot's run first ×4, then ×4 again, then ×2, then a bar each
  (`SONG_SPEEDS`' first, `[4, 4, 2, 1]`), as many rounds as fit in 16 cells; if they don't fit,
  the next speeds (`[4, 2, 1, 1]`, `[4, 2, 1]`, `[4, 2]`, `[4, 1]`, `[2, 1]`). A run of one slot
  in the loop (Climax's A A) is one cell, its bars added, **but never 8 bars or more in one go**
  (`LONG_RUN`, item 82: a run that would be is held 4 bars; until then Climax held A for 12 and
  Build & drop C for 15, 12 of 88 songs rolled having such a stretch; Club's Repetitive songs
  repeat on purpose and keep theirs). A loop that is a smaller loop twice (Doo-wop's A B C D A B C D) counts as its half. **The
  build stays one bar** (its extra bars go to the cell before), and **a fill plays on its cells'
  last bar** (item 76, below: a D ×4 is three bars of its groove, then the fill into A; until
  then a fill each bar). The chain ends as the loop does, so it comes round
  to A. Songs are **40 to 56 bars** with their intro, a few 60 (1½ to 2 minutes at 120 BPM; the
  maintainer: "40–56 bars is fine"; Roll a song makes some shorter, item 82: see "Songs that
  keep changing", and slow ones, item 87: the next bullet): Four chords, Andalusian, Minor loop and Doo-wop **A×4 B×4 C×4 D×4 A×4 B×4 C×4 D×4 A×2
  B×2 C×2 D×2 A B C D** (44); Blues **A×4 B×4 A×4 C×4 B×4 A×4 D×4 A×4 B×2 A×2 C×2 B×2 A×2 D×2**
  (44); Build & drop **A×4 B×4 A×4 B×4 C×4 C×2 C D F×2 B×2 A×2 B×2 C×4 C×2 C D** (40, F the drop);
  Climax 40; ♭VI ♭VII I and AABA 44; the others 48. A roll's ×N are set too (`SongPlan`'s `repeats`), and a roll's
  Strike and Lift on Drift cleared (they were bars 1–8's). B, C, D: **the Synth and Bass moved to the chord by
  steps of the scale** (`moveToChord()`, `stepHz()`: IV three steps up, V three down, vi two
  down: the nearer way, the other way if that keeps every pad in range, a pad still out of it
  folded by octaves; fine tuning and a note off the scale kept), the drums as A's, then the
  energy:
  - **answer**: the Synth's second half (its first half's rhythm, if it has none) a step of the
    scale up or down, its last hit on the chord's root; sometimes open hats.
  - **lift**: the Synth an octave up (each pad that fits), **open hats** (the off-beats, 3, 7,
    11, 15: on an Open hat slot if one has it, else the hat's row alone, louder), a crash on
    step 1 if a Drums slot has a Crash or China.
  - **breakdown**: the kick out (or every drum), the bass out or **one held note** (the chord's
    root nearest A's first, tied all bar, soft: 0.4, so it isn't as loud as the full bars'), the
    Synth every other hit at 60 % on a softer wave (`SOFTER`: saw, square, pulse, hollow →
    triangle; organ, glass, triangle → sine; a recording stays).
  - **build**: only the snare, a roll getting louder (eighths, then sixteenths, the last beat's
    doubled with Repeats ×2; 0.3 → 1), the bass in eighths on the chord's root getting louder,
    the Synth's hits louder across the bar (with Filter's VEL switch on, its filter opens too).
  - **fill** (on the bar's last beat): the snare in sixteenths getting louder (its last doubled),
    or two snares and two toms (a Tom, Conga or Wood slot's).
    **On its cells' last bar** (item 76, the maintainer's note: "many of the patterns that Roll a
    Song creates repeats D 4x, which sounds a little strange to have a pattern set with 4 fills
    in a row"; B of the audition, "its last bar only", over A, the fill's hits on every 4th bar
    with D's last ×4 ×1): where every cell of the part's slot ends on a 4th bar, counted from the
    song's first as Every counts (item 75), and the song is a whole number of 4 bars (so it stays
    so as the chain comes round), the fill's hits are set **Every 4/4** on the steps free, the
    groove kept under them (the beat's own hits stay, every bar); else on a 2nd bar, **Every
    2/2**; else every bar, the beat cleared for it, as before (`fillsOnTheirBars()` in
    `song.ts`, the part's `fillEvery`, saved with its place). A D ×1 after a D ×4 still ends on
    a 4th bar: the fill plays there. Its marks show on the Drums' steps (Every's squares), so a
    chain edited afterwards can be set right by hand.
  The Drums rows are found by their slots' sounds (`drumKind()`: kicks, snares, percussion,
  hats, the open hat, cymbals), else by position (kick 1, snare 2, hat 4; `drumRoles()`).
- **Slow songs change chord sooner** (item 87; the musician of the review after PR 206: a chord held four
  bars at 70 BPM lasts 14 seconds; the maintainer, by ear: "Two bars"). **Under 90 BPM**
  (`SOON_UNDER_BPM`) a chord is held two bars, not four, and the song is 24 to 40 bars (`SOON`, about 1¾
  minutes at 70 BPM), Roll a song's and the Song dice's alike (`rollSongDice()` passes `soon`, by the
  tempo). A chord may still last four where a form stays on it (Climax's A A) or in a breakdown. **Not
  Ambient's** (slow on purpose), nor a kind whose recipe says how long its chords last (`layout`, a
  `SongLayoutRecipe`: the speeds tried and the bars the song may come to): Dub (Ambient's, but it has a
  beat: `SOON`, as any slow song), Drill and Jersey (two bars, or four), Sigil and Deconstructed (a short
  song, 22 to 34 bars), Arp storm, Slipstream and Undertow (four bars, as their bars go by in a second or two; two bars, or
  four, in Slipstream's slower version). Songs already
  saved play as they are: their chains are saved.
- **What a kind keeps** (`keeps` on a part, item 87): a kind known by its bass line (Drill's slides), its
  beat (Jersey's five kicks) or its tune (Arp storm's runs) keeps it in every part: no new bass line,
  groove or variation there, only the chord; no open hats over a beat that's kept. Saved with the slot's
  place, so its die keeps them too.
- **Parts that differ** (PR 180, the plan's item 63, the maintainer's 1b: "B, C and D made from
  A's material, not only A moved to a chord"). Until PR 180 B, C and D were A moved to their
  chords with an energy; now each **full** slot but A (main, answer or lift: not a breakdown or
  a build) also gets **its own variation of A's Synth**, and one of them **a new bass line**,
  another **a new groove** (`partsThatDiffer()` at the end of `rollSong()`: `SongPart`'s
  `vary`, `bassLine`, `groove` and `seed`; the functions in `src/lib/patterns/parts.ts`, pure).
  Each works on the slot after it is moved to its chord, before its energy, in the key's own
  scale (the Melody Maker's, else `harmonyScale()`) with the part's chord (`partKeyOf()`):
  - **The Synth** (`varySynth()`, each full slot a different one, picked at random from those of
    `SONG_VARIATIONS` not used yet; every step's settings move with its note): **a new line** (A's rhythm,
    steps of the scale, the strong beats on the chord, ending on its root), **call and
    response** (the first half as A, the second a line falling from the chord's 3rd or 5th to
    its root), **a new rhythm** (A's notes in one of a few rhythms about as busy, the one most
    unlike A's), **filled in** (a softer pickup a step of the scale before a hit after a gap,
    and a hit repeated), **half time** (the first half stretched over the bar), **displaced**
    (the bar two or three steps later, whichever is less like A), **turned over** (each note as
    far below the first as it was above it, along the scale), **backwards** (step i at n − i, the
    downbeat kept). A variation that leaves the notes as they were (turned over or backwards on a
    one-note pattern) gives way to the next (`varied()`).
  - **The Bass** (`bassLine()`, one full slot): **octaves** (eighths, root and octave), **a
    walk** (root, 3rd, 5th, 6th, 5th), **3-3-2** (the tresillo, its first accented) or **the
    off-beats**, from the chord's root nearest A's first note.
    - **Drum and bass has two of its own** (item 119; `lines` in a recipe, the other styles pick from those four, `SONG_BASS_LINES`): **long and deep** (the root
      held six steps, struck again before beat 3, then the chord's 7th just below it, held to the bar's end) and **a climb from below** (the root for half the bar,
      then the 5th below it and up through the 7th, sliding, to the next bar's root). The maintainer, in Jungle: "some sort of bass pattern that shows up in
      jungle songs that sounds silly … the pattern is in pattern F and the bass lines has notes on 1, 5, 9, 13, 15 and the notes are C#2, F2, G#2, A#2, and G#2 in the key
      of F# dorian". That was the walk, a note on each beat: a boogie-woogie's, in a music whose bass holds long notes under a busy break. All three kinds (Liquid, Jungle,
      Minimal) have only the new two, in a roll, a pattern's die and a mash-up with their bass. In songs saved before, the walk stays.
  - **The Drums** (`groove()`, another full slot, if there is one): **half time** (the snare on
    beat 3 alone, eighth hats), **busy hats** (sixteenths, accented on the beat, an open hat on
    the last off-beat) or **toms** (a tom figure on a Tom, Conga or Wood slot; without one, half
    time). The kick, snare and hats are written fresh, the other rows kept.
  Picked by ear from the audition page (the maintainer kept all eight Synth variations and the
  four bass lines; of five grooves, Breakbeat and Four on the floor were dropped: `GROOVES`
  still has them, for `scripts/audition-parts/`). With `Math.random` 0 (the browser test's Four
  chords) B is a new line with octaves in the bass, C call and response with half-time drums,
  D a new rhythm. `rollSong(…, Math.random)` draws them last, so the forms, chords and energies
  of a seed are as they were.
- **How a song uses its patterns** (item 90, `arrange()` in `src/lib/patterns/arrange.ts`; the maintainer:
  "Patterns A - F can all be used in any capacity of usage in song creation … just to use the patterns
  available to accomplish the means of the best possible structured, varied, original, and musical song").
  The form gives four patterns, their chords and the loop they go round in. **Nine songs in ten**
  (`ARRANGED_CHANCE`; the others are laid out as before) make whatever suits the song of the two that are
  left. Heard on a listening page first (`scripts/audition-songs-90/`: the same song today and each way);
  the maintainer kept all seven ways:
  - **a verse and a chorus** (`chorus`, two patterns): the form's round is the verse; the chorus has other
    chords, a bass line of its own and is higher or fuller. Some songs open with it.
  - **the whole song climbs** (`key`): the hook and one more chord again, two or three semitones higher
    (`part.key`: `inKey()` moves the pattern, its bass, its chord and Drift's plates), to the end.
  - **the second time ends differently** (`period`): the round's last two chords swapped for two others.
  - or **one or two of** (`ONES`): **a bridge** (another chord, one from outside the key sometimes, the beat
    thinner), **a second tune** on the first chord, **a sudden stop** (`break`, a bar at the round's end: the
    band stops, the drums answer or everybody plays one rhythm, `how` 0–3), **an interlude** (some
    instruments alone), **a real ending** (`ending`: a chord left to ring, every other bar) or **a higher
    last round** (`lastkey`), or, in the kinds with the recorded drummer, **a drum solo** (`solo`, item 113: "Styles" below).
  - **an intro** in about a third (`ARRANGED_INTRO`), which may come back in the middle or to end on.
  - A Repetitive song gets a second tune on its bass line, or its drums alone; Build & drop a second tune, a
    bridge, an interlude, a higher last drop or an intro. A Slow swell and Phase have their own shape.
  - A soft style (`soft` in a recipe: Ambient, Daydream, Underwater, Dream, Soundtrack, Warm, Cascade, Undertow and two of
    Slipstream's versions) never
    stops dead; a song without drums has no breaks. A kind's `keeps` holds in every part.
  Lengths as before (32–60 bars, or a layout's own); where nothing fits, the song is laid out as before.
  Each part's place is saved with what it is (`role`, `key`, `how`: docs/projects.md) and its die says it:
  chorus, second tune, bridge, new ending, break, interlude, ending, higher key, drum solo. Measured over 600 rolls: over
  450 use all six patterns, and E and F are each eight or more different things. Tests: `arrange.test.ts`
  (each way alone; the letters; no holes, the bars; a constant random number still ends; the saved places).
- **An intro** (item 70, in E and F until item 90; item 69's audition, the maintainer's "Intros: A + B + C"
  and "Intro slot: wait"): **about half the rolls open with an intro**, four bars a slot
  (`INTRO_CHANCE` 0.5, `INTRO_BARS`; in practice 40–45 %, as an intro must fit), the song after
  it as long as one without, **40 to 56 bars** (`SONG_BARS`), so a song is 44 to 64 bars with
  it. Three kinds (`INTROS`; the plan's `opening`):
  - **the beat**: E the main pattern's drums and Bass alone (E×4 A×4 …);
  - **the tune**: E the main's Synth and Drift, without the drums or Bass;
  - **building**: E the drums and Bass, F the Synth joining them (E×4 F×4 A…), the instruments
    coming in one by one.
  An intro is **the main pattern stripped** (`songSlot()`: only the tracks its part `keep`s; the
  Synth left out keeps its pads with every one off, so their waves stay the sound's and a pad
  turned on there plays as in A), saved as an `intro` part with its `keep` (`introPart()`,
  `slotPartFrom()`). **Drift sits it out** unless it keeps it (its bars E and F empty:
  `partPlates()`), and its Pulse is A's (`songPulse()`). A kind is drawn only if it plays
  something and leaves out something that plays (`introKinds()`; building needs the Synth and
  Drift too, so all four play) and if the song still fits the 16 cells after it
  (`songLayout()`'s strict form: `INTRO_SPEEDS`, the bars kept to 40–56; a speed of −2 is the
  form from its last A in its first half, at ×2, so a build still leads into A); so Build & drop
  never gets a building intro. The intro is drawn last in `rollSong()`, so a roll without one
  is as it was, and a roll of 0 (the browser test's Four chords) has none. `withIntro()` puts
  E×4 (and F×4) first; `letters()` then names them A (and B), or in the Song dice the first letters
  free. Measured over 1000 rolls: Four chords' forms 44 bars with the beat or the tune, 48
  building; the 8-bar forms 44–52; ♭VI ♭VII I and Climax 60.
- **Drift** (its bars are the project's, not a slot's): while it holds a chord, its bars become
  **A–F, following the patterns** (item 53, `songDriftFollow()`: `follow` on, 6 bars; A–D and 4
  until item 70), each
  pattern's chord as its plates can hold it (`chordPlates()`: the plates whose notes are in the
  triad, so IV and vi, which stacked thirds can't spell, are held as the notes they share: F in
  A minor as A·C); the slot playing picks the bar, so a cell ×8 holds its chord 8 bars. Until
  item 53 its bars were as many as the chain's cells (4 or 8), each the cell's chord
  (`songDriftChords()`), and rolled while playing, Drift's bar 1 came with the chain's first
  cell (`restartDriftBars()`): neither is needed while it follows. Nothing held: it stays silent
  (it isn't in the slots). **Its Pulse** (PR 158, the
  plan's item 40; each slot's own, `songPulse()`), while it holds a chord: a **breakdown** none
  (the chords swell freely), a **build** a **1/16** gate, and in a form with a drop (Two chords,
  Build & drop: A coming round after the breakdown) the full slots, **A** among them, **Duck**
  (pumping), unless A has a Pulse of its own already, which they keep. Its Depth is A's knob's
  (70 % if it's at 0). In Four chords and Blues, or while Drift holds nothing, every slot keeps
  A's (the forms since PR 171 too: none has a breakdown). A's new Pulse loads with the roll (one undo step, as the rest).
- **What it made is named under KEY in the display**, for as long as the song is there (item 92: "What
  was rolled", under "The transport's display"). Until then it was the rail's caption, "Song: Four chords" in
  Pattern's place, gone after 4 s and only in the Song part (the caption, MachineRail's `slotNote`, still says
  what the pattern die did). A roll from C is read out "Song: Four chords, C G Am F; 44 bars: C×4 D×4 A×4
  B×4 …", the chords in the slots' order. A screen reader hears "Song: Four
  chords, Am F C G; 44 bars: A×4 B×4 C×4 D×4 …" (`songNames()`, `songStatus`, a `role="status"`;
  chords named in the scale's spelling, a diminished one °; "chain A B C D" until item 53).
- **A narrow rail** (the patterns' container, `.mr-patterns`, under 260 px: 720–1023 px wide):
  the caption is hidden and the slot caps share what's left (about 21 px at 720; the row ran 7 px
  over its edge there before the dice). The rail is the size it was at every width.
- Not in phone mode, nor the Simple view (item 62 left it to the Full view: docs/phone.md,
  "Songs on a phone"). Counted as `dice/song` (see "Analytics").
- Unit tests (`song.test.ts`: notes moved along the scale, the chords' names and plates, 2000
  rolls (every form, only its mode's; a build only in the chain's last cell), borrowed and
  coloured chords' names and moves, a push, lush only while Drift holds a chord, each energy, a fill, empty machines, pads kept in range over 200 rolls;
  since item 53 every roll's song 40–56 bars, ending as its loop, and the layouts above; since
  PR 180 the parts that differ over 1000 rolls, the roll of 0's, a variation giving way, only the
  full slots, toms without a tom; `parts.test.ts` each variation, bass line and groove). A browser test:
  an empty pattern rolled (every slot filled, the chain on, the caption, the status with 40–56
  bars), one undo step back to nothing; a known Four chords roll (`Math.random` 0) in the
  project file (the Synth and Bass moved, B's new line and octaves, C's half time, D's new
  rhythm and fill (since item 76 on its 4th bar, Every 4/4), Drift's bars A–F following (E and F empty: no intro), the 44-bar
  chain and its ×N); playing (cell 1 set to ×1: Drift's chord with each cell); rolled while
  playing (from A, not the B showing; A's ×4 back, still A in the song's bar 2) and Play again.
  Item 69's: unit tests of a Repetitive song (only in a style; its parts, 44 bars, intros about
  half the time, the groove's Synth out and Drift's bar empty), a song round another slot
  (`letters()`: the same song by other letters, Drift's bars with them, the main slot A's copy) and the saved
  places (round trip, a project from before, one main); a browser test: A copied into C, the
  Song dice from C (C kept, Four chords as C A B D, Drift's bars, the places saved, C the main),
  from D picked by hand (D's song), and after playing, stopped on A (the song's main, D).
  Item 70's: unit tests of the intros (about half of 1000 rolls, each kind seen, with and
  without lush; the song after it 40–56 bars; `introKinds()`; `makeSong()`'s intro, F kept or a
  building intro's second step, the Synth's pads all off, Drift's plates and Pulse, the names;
  the letters of a song with one; the pattern die on an intro); a browser test (`Math.random`
  0.25: Build & drop with an intro, B×4 A×4 C×4 …: B's instruments, its place saved,
  Drift's bar B empty, B showing with the Synth's pads off, its die's caption "Roll B ·
  intro", the MIDI file's first notes (Bass and the drums in bar 1, the Synth and Drift in
  bar 5), one undo step back, Redo).
  Exports measured by hand while building it (not a test): a Build & drop's breakdown about
  12 dB under its full bars, its build rising beat by beat, a Two chords breakdown about 5 dB under.

## The pattern die
- Item 69 (the maintainer's 14: "a die for one pattern"; mockup 2 of three, "Where: 2"): **the
  slot showing's key carries a small die** (`.mr-slot-die`, 15 px, "Roll C again"); its letter
  picks it, its die rolls it. Only the slot showing has one; its key is 46 px wide instead of
  30 (on a narrow rail it takes twice the others' share). A button of its own beside the slot's
  (in a `.mr-slot-key`), not inside it. **The pointer (or focus) on it** puts what it rolls in
  the caption: "Roll C · breakdown"; after a roll "C again · breakdown" for 4 s, and a screen
  reader hears "Pattern C rolled again (breakdown)". One undo step. `rollSlotDie()` in
  `DrumSequencer.vue`'s PATTERN SLOTS section; `remakePart()`, `songSlot()`, `placeName()` in
  `song.ts`.
- **What it rolls**: the slot showing's four instruments' patterns again **as the Song dice
  would make them for its place in the song** (its saved `songParts` entry), from the style and
  the main pattern; **the other slots, the chain and the sounds untouched**. Evolve (Copy pressed
  twice) stays as it is.
  - **The main pattern** (or before any roll, A): the machines' Pattern dice, in the style,
    those with notes (all three on an empty one); Drift's chords kept.
  - **Another slot** keeps **its chord** (the song's harmony stays), and rolls again what the
    Song dice drew at random (`remakePart()`): a full slot **another variation** of the main's
    Synth, and a third of the time a new bass line, a third a new groove; a **breakdown** other
    instruments out (the kick or every drum; the bass out or held); a **build** another fill; a
    **groove** another groove (the bass line kept). In a song of one line (a Repetitive one,
    known by its groove) a breakdown and a build keep the main's lines; elsewhere they also take
    a variation. The slot is then built from the main pattern as the Song dice builds it
    (`songSlot()`, which `makeSong()` builds each slot with), its Drift Pulse too, and while
    Drift follows the patterns its bar for the slot is set to the chord (a groove's empty).
  - **A slot the Song dice didn't make** (copied into since, or no song rolled): a variation of
    the main pattern on its chord (the key's I).
  - **An intro** (item 70) or an interlude: the main pattern with other instruments left out
    (`remakePart()` picks another `keep`, from the instruments that play). Until item 90 E's die always made
    one, whatever E held.
  - **A break** another of its four ways, **an ending** the other of its two, **a bridge** another tune, its
    bass and beat drawn again (item 90). Phase's patterns fall another number of steps behind; Homemade's take
    another of its beats. **A drum solo** is the other one (item 113).
- **Places** (`placeName()`): main, variation (a full slot), breakdown, build, groove, drop,
  **intro** (the groove that opens a song too) and since item 90 what a part is in the song ("How a song uses
  its patterns").
- The other mockups: 1, a die beside the Song dice with the letter on it; 3, a fourth section
  of Pattern Tools ("all four, again"). Counted as `dice/pattern` (see "Analytics"). Not in phone
  mode, as the Song dice (item 62 gave the phone the slots, not their dice).
- Tests: `song.test.ts` (`remakePart()` over 200 rolls: the chord kept, another variation, a
  bass line or a groove or neither; a breakdown, a build and a groove; a slot without a place;
  `songSlot()` the same as `makeSong()`'s); the browser test of "The Song dice" (item 69's): the
  die on the slot showing only, its caption on the pointer, D rolled again (D changed, A–C, the
  chain, Drift and the sounds not; its chord kept; counted), one undo step.

## Roll a song
- Item 50 (the maintainer's 5: a newcomer's one-click track; option A of three mockups, picked
  with Scatter, Shuffle and the tick boxes). **A key between REC and Play** (`TransportKeys.vue`'s
  `song`, "Roll a song"): the rubber key of Play and REC, ringed in the accent (it makes
  something, PR 93), the die (30 px) beside "ROLL A SONG" in two lines; 58 px tall, in the
  transport's row at every width (from 1200 px in the rail's long row, 46 px, until item 83). It
  calls `rollWholeSong()` in `DrumSequencer.vue`'s PRESETS section.
- **What it does**: Song off first (so the Song dice starts from the pattern showing, not the
  chain's first cell; since item 69 the song is built around it, in its slot), then every machine's sound and pattern dice (the Synth's, Bass's, the
  Drums' kit and pattern, Drift's sound and progression: the dice in the headers, see "Sounds
  and Patterns"), then the Song dice from them (B, C, D and the chain, on; see "The Song
  dice"). The key, tempo, swing, volume and the mixer stay as they are (**in a style**, item 64,
  the style sets the tempo, swing and scale, since item 69 Drift's Level too, since item 87 Feel, and every
  die rolls in it: see "Styles"). **One undo step** (it is
  all one change, before the settings settle). Each machine's steppers then read **Rolled**
  (the next section). **Every die it rolls tumbles with it** (item 59, the maintainer's 2b): the
  steppers' dice in sight (the machine shown's Sound and Pattern), the rail's Song dice and, in
  the Play view, the Pads page's two; `DiceFace`'s `song` (see "The die"). Counted as `dice/roll_a_song` alone (see "Analytics"): the nine dice's own
  counts aren't sent (`track` false), so a roll of the whole song isn't counted as nine.
- **Roll a song's own pedals** (item 73, `src/lib/patterns/partSounds.ts`): every pattern plays
  the song's pedals and mix first (so the sound dice set the song's); then the Song dice (on its
  own too) gives the song's **intro, breakdown and build a sound of their own, or not**, worked
  out from the song's: an intro **none** (30 %), **light** (40 %: as from an old tape or a
  record, the tape or vinyl lo-fi on, or older where it's on already, the drums a little
  softer) or **bold** (30 %: as from a radio, PHONE on, every instrument through the pedals); a
  breakdown none or light (65 %: a bigger room, the reverb wetter and longer, Drift and the Synth
  further into it); a build none or light (60 %: echoes, a 16th or an 8th, some ping-pong).
  The amounts are rolled too (age, wobble, how much wetter, how long), the same in every slot of
  a part (E and F, C and D), so two songs seldom sound their parts alike (the maintainer: "make
  sure there are a large variety of outcomes when rolling the dice"). The main pattern keeps
  its own, if it had one; the pattern die leaves them.
  - **Picked by ear** (an audition page of the app's own renders, `scripts/audition-own-sound/`:
    none, light and bold for intros, breakdowns and builds in eight songs): the maintainer
    picked Light for all three and asked for Bold's intro too, with none among them. **Bold
    breakdowns and builds were dropped**: their sections were "suddenly disproportionately
    louder" (the overdrive in the build, +5 to +10 LU measured; the breakdown's delay and wetter
    reverb). **The levels kept even**: each part measured against the same song without its
    own (LUFS of each section, `ffmpeg`'s ebur128): a breakdown's wetter reverb was +1 to
    +1.2 LU, so its instruments play a little softer (by a third of what the reverb's MIX went
    up); a bold intro on an intro of only drums and bass was −5 to −16 LU (a telephone's band
    leaves little of them), so **bold only where the Synth or Drift plays in the intro**
    (`introCarries()`), else light, and plays its instruments a little softer (×0.85); the
    build's echoes were within 1.3 LU. Measured again on ten songs rolled with the dice (the
    exports with and without their parts' own, `patterns.own` taken out): every part within
    1.4 LU of the song's (breakdowns +0.0 to +0.9, builds −1.1 to +0.1, light intros −0.4 to
    −0.1, a bold one −1.4), the other parts the same to 0.0 LU.
- **The drop** (item 79, the maintainer's note 7 after PR 196; picked by ear, B of three on an
  audition page, `scripts/audition-sounds-79/`: A, the 808 drop under a china; **B, the 808
  drop under the Sizzle**; C, the gap drop, the build's last beat silent first). Where a song's
  main pattern comes back after a build (Build & drop; Club's Repetitive), **its first bar is
  a pattern of its own, the drop** (slot F below; any letter since item 90) (`withDrop()` in `song.ts`, the Song dice's, so Roll a song's too): the
  main pattern's Synth and Drift's chord over **one long bass note**, accented, an octave up
  where it fits, sliding down to the root on beat 3 and held to the bar's end (an 808's long
  note), **as loud as the bars around it** (below); **the beat half time**, the kick on 1, the snare on 3, the hats in 8ths, softer; and
  **the crash** on its cell ("The song's crash", above). **The build before it is thin**: its
  bass out (`thin`), so the low end comes back with the drop. The main pattern's cell is split
  (F ×1, then its other bars as ×4, ×2, ×1), so the song is as long, bar for bar; where the 16
  cells can't hold the split (a Build & drop opening with an intro in E: the A ×2 after its
  build), **F takes the cell, a drop of two bars** (the note struck again, one crash). Not
  where a building intro holds F: no drop there. It draws no random numbers, so a song rolls as
  before but for its drop. Saved as F's place (`songParts`, energy `'drop'`; a build's `thin`);
  the pattern die on F rolls it again as a drop (the Synth varied; its bass and beat kept), its
  caption "Roll F · drop". Its pedals and mix are the song's (`partSounds()` leaves it), and
  Chop in a style leaves it (a fill at the build's end, before it, or a Cut in the build). Tests: `song.test.ts` ("the drop": F after
  every build, the build thin, the song bar for bar as without it, a two-bar drop only with an
  intro, the bass, beat and Synth of the drop, its place saved, the die); a browser test (Club's
  roll: F after the build, its cell crashed, the die's caption).
  **The long note's level** (item 88, the maintainer's note 10 after PR 211: "when the pattern "drops" and
  pattern F is used with a bass that is tied, the bass gets too loud and sounds poorly mixed"): at full
  velocity it was 11.6 dB over the bars around it (the median of 23 rolled songs' bass stems, 4.4 to 17.1),
  as their notes are short and die away and it's held all bar. Of two levels to listen to beside it (A, Claude's
  pick, a little louder than the bars around it; B as loud) the maintainer picked **B**. Its velocity is
  now worked out from the sound: `bassBarPower()` (`src/audio/bass.ts`) sums what a bar of the main
  pattern's notes gives with this Bass's envelope at this tempo, and what the long note gives, and
  `DROP_LEVEL` (0.9) is the ratio left. The same songs made again: +0.3 dB (−2.4 to +2.7), the whole mix the
  same. Only a song rolled from then on, or its F rolled again: a saved song keeps the drop it has.
- In phone mode since item 62: the top bar's on the Pads page (docs/phone.md, "Songs on a
  phone"). Browser test: every machine's
  cells and bars after a roll, the dice tumbling with it (item 59), the slots and the chain, "Rolled" in all eight steppers, the
  project file (every machine changed; key, tempo and mixer not), the display counting while
  playing, a knob turned and undone, then one undo step back to the page before.

### Songs that keep changing
- Item 82 (the maintainer's note 1 after PR 200: "something in the song should change every 2
  loops"; then: "I don't necessarily mean every 2 loops there has to be a melody change… It could be
  the addition of another sound while keeping the same melody (layering), a slight change to the drum
  beat, a drum fill… And this doesn't necessarily have to be a 'rule' that every single roll of the
  Roll a Song produces"). An audition page first (`scripts/audition-changes/`: the same songs each
  way); the maintainer kept all three kinds, "Shorter: In some songs", "How often: Two songs in
  three".
- **Two of Roll a song's songs in three keep changing** (`CHANGING_CHANCE`), **one in six is
  shorter** (`SHORTER_CHANCE`), one in six is as before. The draw comes last in `rollSong()`
  (`changing: true`, which only `rollWholeSong()` passes), so every other part of a roll is what it
  was. **The Song dice alone adds none**: it's built around a pattern the user made, which stays as
  it is. **Club's Repetitive songs never do** (they repeat on purpose, item 69).
- **A change is a step that plays in some bars only** (Every, item 75), so it shows on the pads and
  the Drums' steps as squares, can be moved or taken out by hand, and plays the same live, in an
  export and in the MIDI file. **No new control.** Every got two choices for it: **the first 3 bars
  of every 4** (`'1-3/4'`: a hit that stops for the 4th) and **the last 2 of every 4** (`'3-4/4'`: a
  part that joins for bars 3 and 4).
- **Three kinds** (`changeSlot()` in `src/lib/patterns/changes.ts`):
  - **beat**: every second bar a small one (an extra kick, an open hat, two soft snares), every
    fourth a bigger one (a snare or tom fill, a hat roll, or the beat stopping for a beat or half a
    bar). Where the pattern has a fill already (D's), only the small one.
  - **layer**: something more in bars 3 and 4, the melody as it is: a Drums slot that was silent, the
    hats doubled, the hats held back until then (the main pattern only), the Synth's notes echoed an
    octave up, or the Bass's root popping an octave up.
  - **ending**: the melody's last note or two: a soft note more every second bar, the last note
    swapped for a short run every fourth, on the chord's notes. Left alone where a style's own turn
    is there (item 76).
- **What each pattern gets** (`rollChanges()`): a full one (the main one, A, too) one or two kinds,
  the beat most often; a breakdown, an intro or a groove a layer or nothing; a build and a drop
  nothing. Added notes are as loud as the audition's second round: soft snares and hat rolls were
  25–30 dB under the song at first, not heard at all.
- **Measured** in the audition (18 songs; notes only): bars that are at least the third the same in a
  row, 29 % before; 8 % with the beat alone, 0 % with layers, 10 % with endings, 4 % mixed as here.
- **A shorter song** (`shorter()`): the form's loop at ×2 throughout (`SHORTER_SPEEDS`), or ×4 on its
  long forms, so 28 to 36 bars instead of 40 to 60, up to 40 with a building intro: each pattern
  comes round sooner. Not a slow song, nor one whose kind has a length of its own (item 87): those are
  short already.
- **Ambient sounds under some songs** (part 2, `rollAmbience()` in `src/lib/patterns/songAmbience.ts`;
  what they are: docs/effects.md, "Ambient sounds"): a style whose place has one asks for it in its
  recipe (`AMBIENT` in `recipes.ts`: rain or crickets in Lofi, waves at the Beach and in Sunset,
  wind in Haunted; since item 118 coyotes in Float, a train in Trip hop, morning birds in Dream, a stream in Garden, and thunder in none), in 3 to 7 of its songs in ten; the others
  never have one, and without a style one song in eight does. **Mostly where the song is quiet**, its
  intro and breakdown, so it comes and goes; in three songs in ten all through (always, where there's
  neither). Their Level stays where it is (someone who turned it down
  wants it down); every rolled song sets which are on, so the next one without takes them away. The Song dice alone gives the parts it makes the sounds of the
  pattern it starts from. Claude's choice of which styles, for the maintainer's ear.
- **Saved**: each slot's place holds its kinds (`songParts[].changes`; missing in an older project:
  none). **The pattern die** in a song that has them (`keepsChanging()`) gives the slot new ones: the
  main pattern after its new notes (`remadeMain()`), another slot made from the main one with its
  changes taken off first (`withoutChanges()`), so they don't add up.
- An Every that no step uses is left off a slot, as the app saves one: kept, it made the pattern
  showing differ from its slot once the song had played, an undo step nobody made.
- Tests: `changes.test.ts` (each kind over 200 rolls: the bars it leaves alone, the melody kept, the
  snare's backbeat kept, notes on the chord; taken off again, the pattern of before), `song.test.ts`
  (two in three and one in six over 3,000 rolls, the rest as before, no 8 bars in one go, a shorter
  song's bars, saved and read, the die), `drums.test.ts` (Every's two); a browser test (Roll a song:
  its changes on the pads and saved, the die on B and on A, undo, the Song dice adding none).

## Styles
- The plan's item 64 (the maintainer's 1 after PR 175): **a style for Roll a song**. An audition
  page first (the eleven styles of the maintainer's list, two or three flavours each, three
  examples of every flavour rolled and rendered by the app: `scripts/audition-styles/`), the
  flavours picked by ear: **28 kept of 33** (House's Classic, Trance's Psy, IDM's Glitch and
  Braindance and Synth-pop's Electro went). Then mockups of where the style goes: B, the
  maintainer's pick, "but can you make it so that the dropdown button is attached to the Roll a
  Song button?"
- **The ▾** (`StylePicker.vue`): the right end of Roll a song's rubber key, past a groove, so
  the key is one piece in two parts (`.tk-songs` in `TransportKeys.vue`, `.pv-songs` in the
  Simple view); either part pressed sinks the whole key (`:has(… :active)`). Named "Style: Any
  style" (or the style's name). While its list is open the key is lifted over the cards
  (`:has(.sp-list)`, `z-index: 60`; PR 184, the plan's item 67, the maintainer's 19): a key
  sunk is a layer of its own (its `translate`), so for the 60 ms it took to come back up the
  list was drawn under Pattern Tools (a browser test holds the key sunk and checks the list
  is on top). Since item 85 the whole transport is, while the list is open (`.ds-transport:has(.sp-list)`
  in `DrumSequencer.vue`): in a low window the list reaches the pads, whose numbers (z-index 1000, inside
  their own piece) were drawn through it. The list ends at the key's right edge, or starts at its left where that would
  put it off the screen's left edge (item 74, note 11: the Simple view on an iPad, 1080 px wide,
  its key near the left, the list 38 px off screen; measured as it opens, `start`). It opens a
  list ("Style"): **Any style**, then the eleven by
  their full names, the one chosen in the LEDs' colour; ↑ and ↓ move, Enter picks, Escape or a
  click outside closes it, the focus back on the ▾. It opens upwards when less than 330 px is
  below (the Simple view's foot, 390 px wide). **The style's short name** (Club, Drum&bass,
  Boss battle...) shows under ROLL A SONG in the LEDs' colour; an invisible copy of the longest
  keeps the key one width, so picking a style moves nothing (a browser test). In the transport's
  row and the Simple view's foot; in phone mode since item 62,
  the ▾ joined to its top bar key (its list scrolls where the screen is shorter than it).
- **The styles and their flavours** (`STYLES` in `src/lib/styles/styles.ts`; ids saved, never
  renamed; since item 85, "The list tidied" below, item 87, "Sixteen new kinds", item 90, "Four more
  Experimental kinds", item 91, "Softer witch house", item 94, "Slipstream and Undertow", item 95, "Fuzz", item 101,
  "Songs by ear", and item 104, "Downtempo, Afro house, Ritual"), eleven styles and 57 flavours in the list's order, two of them in three
  versions each and five in two:

  | Style | Its id | Its flavours |
  |---|---|---|
  | Ambient | `ambient` | Float, Pulse, Garden, Cinematic, Ritual, Dub |
  | Synthwave & synth-pop | `synthwave` | Outrun, Night drive, Sunset, Synth-pop, Hyperpop |
  | Club | `club` | Deep, Acid, Driving, Hypnotic, Trance (`trance-uplifting`), Progressive, Jersey, Dubstep, UK garage, Afro house |
  | Drum and bass | `dnb` | Liquid, Jungle, Halftime, Minimal |
  | Experimental | `idm` (IDM, then Glitch) | Arp storm, Slipstream, Undertow, Mash-up, Homemade, Kitchen, Machine room, Cascade |
  | Trap & witch house | `trap` | Trap, Witch house, Swoon, Slow rave, Drag, Drill, Sigil |
  | Lofi | `lofi` (Lo-fi hip-hop & trip hop) | Lofi, Trip hop, Noir, Downtempo |
  | Daydream | `daydream` (new in item 85) | Dream, Warm, Dream pop, Gaze, Fuzz |
  | Nightmare | `horror` (Horror) | Haunted, Soundtrack, Chase |
  | Boss battle | `game` (Video game) | Boss, Chip boss, Final boss |
  | Underwater level | `underwater` | Lagoon, Deep sea |

  The flavours' ids are as they were first written (`house-deep`, `pop-hyperpop`, `horror-dream`...):
  the first word says the style they were in, whose rows they keep. Written fresh in each genre's way,
  no real game's or record's tune or name.
- **The list tidied** (item 85; the maintainer's note 4 after PR 206: "Change the name of lofi hip hop and
  trip hop to just 'Lofi'. I don't like the subgenre Chillhop", "Can the Horror name be split and renamed
  to Daydream and Nightmare", "BEACH: Remove it", Glitch "combined into any other genre?", Dark trap,
  Industrial and Neuro out):
  - **New names, the ids kept**: Lofi, Nightmare (Horror's id), Experimental (Glitch's). **Daydream** is a
    new id, in Beach's place in the list.
  - **Moved flavours** (`MOVED_FROM`): Dream to Daydream; Glitch's five parted: Warm to Daydream, Wonky to
    Lofi, Hyperpop to Synthwave, Cut-up and Clockwork staying. A song saved in one opens in the style it's
    in now (`styleIdFrom(style, flavour)`), and isn't marked as changed by it.
  - **Out of the list, never deleted**: a flavour goes to its style's `gone` (Industrial, Neuro, Dark trap,
    Chillhop), a style to `GONE_STYLES` (Beach, with Reggae; Dub came back in item 87, below). A song
    saved in one opens as it is: its name under Roll a song, its dice in that flavour, nothing lit in the
    list, until another style is picked; then it can't be picked again. Their recipes stay, for those songs.
  - `STYLES` is what the list shows, `ALL_STYLES` every style a song can be saved in, `flavorsOf(style)`
    every flavour it can have.
- **Sixteen new kinds** (item 87; the maintainer's note 4 after PR 206: "research more subgenres", "come up
  with a couple sample replacements", Botanica, Sigilkore and Deconstructed club). Written by the musician of
  that review, heard on an audition page (`scripts/audition-kinds-87/`: songs rolled and exported by the
  app), **all sixteen kept, three of them made again**:

  | Kind | Style | What makes it |
  |---|---|---|
  | Garden | Ambient | wood, hand drums and a shaker, short plucks that never quite repeat |
  | Dub | Ambient | a slow one drop, short notes thrown into long echoes, Drift's chords under them; it was Beach's |
  | Jersey | Club | five kicks a bar, claps; not a Repetitive song, and no drop |
  | Halftime | Drum and bass | fast hats, one snare a bar |
  | Minimal | Drum and bass | a rim for a snare, a rolling sub, one echoing stab |
  | Arp storm | Experimental | the maintainer's own example: notes so fast they're a texture, up and down |
  | Mash-up | Experimental | the drums, bass, synth and Drift of four other styles, in one key |
  | Deconstructed | Experimental, until item 94 | broken kicks, metal, sudden silence, one enormous chord |
  | Drag | Trap & witch house | witch house slower again, a tape running down |
  | Drill | Trap & witch house | bass notes that slide, hats in threes, a second snare that comes late |
  | Sigil | Trap & witch house | witch house at trap speed, a blurred, overdriven tune |
  | Noir | Lofi | trip hop at night: a trembling organ, a round sub, rain all through |
  | Dream pop | Daydream | a plain beat under ringing arpeggios and wide strings |
  | Gaze | Daydream | the soft end of shoegaze: a strummed wall of sound over a rock beat |
  | Soundtrack | Nightmare | almost nothing, growing slowly into something huge (a Slow swell), wind or thunder |
  | Dungeon | Nightmare, until item 101 | a slow march, an old organ tune on tape |

  - **Made again after the maintainer heard them.** Drill, Gaze and Sigil were "too metallic and/or bell
    like" (Gaze "not a blurred wall of sound as described"): their tunes were FM bells and glass waves, high
    and crushed. Now Drill's is a flute's (round waves, a soft start, a little vibrato, nothing over 2 kHz)
    over low strings; Sigil's a dark choir's (detuned, low, through a warm overdrive, not lo-fi's crusher,
    whose hard steps ring); Gaze strums an open chord (root, fifth, octave, tenth) in steady eighths and
    sixteenths, three detuned voices, each note ringing over the next six, through one overdrive into the
    longest reverb, Drift inside it, the drums behind.
  - **Dub, back as it was, in Ambient.** Made again as a Lofi at first ("have it join lofi with a more
    hiphop beat": a boom-bap, the echo still leading), then heard beside Beach's own: "I like the before
    better, but I'm not sure where this genre should go...maybe ambient?" So it's Beach's recipe, its rows
    and its waves, with two things the song they liked had and the recipe didn't promise: **Drift in every
    song** (it was half of them; Ambient's others have it), its Level measured again for that, and **a chord
    two bars long**, not Ambient's four. Its id is still `beach-dub`, and a song saved in Beach's Dub opens
    in Ambient's (`MOVED_FROM`).
  - **Digicore, heavy gaze and grungegaze stay out**, and Botanica, Sigilkore and Deconstructed club are
    cousins under names of their own (Garden, Sigil, Deconstructed): docs/plan.md.
  - **Mash-up** has no sounds of its own (`mashUp()` in `recipes.ts`): the drums from one style's flavour,
    the Bass from another's, the Synth from a third's, Drift from a fourth's, never two of one style nor
    Experimental's. The drums' set the tempo, swing, Feel, Chop, intro and how long a chord lasts; the
    Synth's the scale, form and pedals; Drift's the ambient sounds. Its caption names what it's made of
    ("Mash-up: Trap, Deep sea, Float, Outrun", on two lines beside the pattern keys). It's mixed anew each
    time, so a die in it rolls in whatever comes.
  - **What a recipe can say since item 87** (`roll.ts`): a grid's `u`, `e`, `n`, `o`, `!` and `?` (a hit on
    every second bar, the 4th of 4, the other three, odd bars, three times in four, half the time), `4` (four
    quick hits), `~` (a Bass note held and sliding into the next: an 808's), `climb` (quick hits running up
    or down), other scales some of the time (`scales`), `layout`, `keeps`, the LFO on Level, an intro's
    sound, a part's own `gain`. **Quick hits are at least 25 ms** (`QUICK_HIT_MS`): shorter, they're a buzz,
    so ×4 is ×3 over 150 BPM and ×2 over 200.
  - Their rows, turns, Chop and intros are in the recipe itself, so `STYLE_ROWS` has none for them (Dub, an
    older kind, has Beach's).
    Chop (item 76's rule, "not an overused effect"): a brake, a stop or a spin at two changes at most (three
    in Drag, Sigil and Arp storm, four in Deconstructed: a recipe's `most`), in four to eight songs in ten
    (all of Deconstructed's); Garden and Jersey can cut their build or breakdown instead; Soundtrack,
    Dungeon, Dream pop, Gaze and Minimal never.
- **Four more Experimental kinds** (item 90; the maintainer's note 5 after PR 211, drums made from the Synth,
  and "utilize lots of 4 repeats per pad, use every pad, and use things like Up … and Down … There are many
  varied possibilities with strange usage of the app like that"). Heard on item 90's listening page; all kept:
  - **Homemade** (`idm-homemade`): **its four drums are hits of the song's own Synth** (Thud, Tonk, Tick,
    Hiss: the recipe's `handmade`, `styleMadeHits()`; docs/drums.md, "A song's own hits"), in threes, fives
    and sevens round a low chant. Its parts take turns between its beats (`inMetres()`, `part.metre`, not
    saved: the pattern has its rows). Its Drums' sound die makes four new ones.
  - **Cascade** (`idm-cascade`): every pad lit, each four quick notes up or down the chord (`climb: 'wave'`,
    `arps`), the beat only in which of them are louder (`pulse`).
  - **Marbles** (`idm-marbles`, out of the list since item 101): each note is dropped and bounces quicker and quicker until it settles
    (`notes: 'bounce'`, quieter and closer each time); in some of its answers, lifts and bridges it falls
    back up (`flip`, saved with the place).
  - **Phase** (`idm-phase`, a form of its own, `phase`; out of the list since item 101): the Synth and the Bass play one line (`twin`); in
    each pattern the Bass, and slot 3 of the Drums, falls further behind (`offset`, a number of steps), until
    they meet again (`PHASE_CELLS`). The kick rests where the two are nearly together: there they flam.
- **Softer witch house** (item 91; the maintainer, picking item 90's kinds: "create some additional witch house
  patterns and a variation to the current one. I still want to keep how it currently is … Keep most harsh
  sounds like bells and metallic out"). Six heard on a listening page (`scripts/audition-witch-91/`), two kept;
  today's Witch house isn't changed:
  - **Swoon** (`trap-swoon`): a love song slowed right down. A wide voice (two or three detuned) with a slow
    start, sliding between three or four of its notes, the tune one of eight written out (`arps`, as long as each
    rhythm has notes); Drift's chords duck under the kick (Pulse), a clap or a low snare on 3.
  - **Slow rave** (`trap-slowrave`): a club anthem at half speed, 68 to 80 BPM: an arpeggio running all the time,
    an octave down, three voices, the LFO opening the filter over two or four bars, a half-time beat.
  - **No bell, no metal** in either: no glass wave, FM, drive or crusher, a shaker for a hat, no cymbal; their
    forms have no build, so no drop, which would put a crash on a cell. Their tape is a young one (Age 18 to
    28 %): a tape's hiss doesn't get quieter with a quiet song, and in the first renders, at 30 to 50 %, it was
    the brightest thing in them. Measured with the songs at one loudness, their loudest moments over 3 kHz are
    at -34 to -36 dB, today's Witch house's at -32 to -34. Their Feel is 0, as they were heard.
  - **Left out by ear**: Velvet (today's with its edges off), Séance, Cocoon and Murmur (docs/plan.md).
- **Slipstream and Undertow** (item 94, the maintainer's note 11 after PR 214: "Arp Storm sounds good. Can you also do
  a mode like that with a fast moving, smooth sounding arpeggio with a smooth drawn out string bed and spread out, slow
  4x4 kick drums. I also like the opposite, a chaotic/fast beat with a slow moving/drawn out bass and strings."). Three
  versions of each heard, two songs a version (`scripts/audition-new-94/`), **all six kept**:
  - **Slipstream**: a note on every pad with a soft start, each long enough to run into the next (Arp storm's
    are short and square), strings under all of it, an even kick 74 to 88 times a minute and no loud snare. Its
    versions: silky, round waves in long waves up and down (`idm-slipstream`); a real four to the floor at 74 to 88 BPM,
    each pad two quick notes, the strings breathing with the kick (`idm-slipstream-silk`); wide and humming, three voices,
    the filter opening over eight or sixteen bars (`idm-slipstream-jet`). Climb (docs/effects.md, "Chop") lifts into a change in a third of its songs.
  - **Undertow**: a beat all rolls, ghosts and hits that come and go (chance, Every), so no two bars are alike, over one
    bass note a bar or two, long chords and a slow voice. Its versions: a drum and bass break that can't sit still
    (`idm-undertow`); small dry clicks and pops, no snare on 2 and 4 (`idm-undertow-machine`); toms and hand drums rolling
    round (`idm-undertow-tide`, sometimes with waves).
  - **Two names, not six**: Roll a song picks one of the style's names, each as likely as another, then one of
    its versions (`pickKind()`), so they don't fill half the style. The version is what's saved, so every die in the
    song keeps to it; under KEY it's the name.
  - All keep their beat and bass in every part (`keeps`): in the first renders a part that swapped the groove calmed
    Undertow down half way. Feel is 0, as they were heard.
- **Cut-up, Clockwork and Deconstructed left the list** (item 94, the maintainer's note 11 after PR 214): Cut-up as
  asked ("Remove cut-up"); Deconstructed since "I'm not sure it's purpose really for default music generator sounds";
  Clockwork since "I'm not sure how it fits into experimental, do you know?": it was two clocks that don't agree, which
  Phase, Marbles and Homemade do better now. They're in Experimental's `gone`: a song saved in one opens in it, and
  its dice still roll it.
- **Fuzz** (item 95, the maintainer's note 5 after PR 214), the heavy end of shoegaze, on the app's own guitar
  (docs/guitar.md): **Drift strums the chords, the Synth holds one long note over them**. Three versions, one for
  each guitar, all kept by ear ("Guitar 1 and Guitar 2 and Guitar 3"); one name in Daydream's list, as Slipstream's
  are, Roll a song picking one:
  - `daydream-fuzz`: 88 to 102 BPM, the strummed wall that sags and comes back (Strum), Sing slow over it, big
    plain drums, eighths on the bass.
  - `daydream-fuzz-heavy`: 64 to 76, minor, each chord swelling out of nothing (Reverse), Howl low, a bass that
    ties beat to beat.
  - `daydream-fuzz-bright`: 116 to 130, brushed sixteenths (Shimmer), Clear up high with echoes, a beat that never
    lets up.
  - The Synth's filter is out of its way (10 to 12 kHz: the guitar has a speaker of its own), its rhythms are one to
    three notes a bar, since each note hangs until the next, and Drift is level with the loudest rather than 3 dB under
    it: the chords are the song. Reverb always. Feel is 0, as they were heard, and Fuzz isn't one of the soft kinds
    (`SOFT`), so its songs may have a break. Their `LEVEL_DB` were measured on the listening page's songs.
  - **Only the first since item 104**: the other two went with the guitars they were made for ("the ROLL A SONGs that use
    them need them removed"), into Daydream's `gone`: a song saved in one opens in it, and its dice still roll it.
- **Songs by ear** (item 101, the maintainer's note 11 after PR 220). Ten new kinds in two versions each heard on a
  listening page (`scripts/audition-songs-101/`: rolled and exported by the app); six kept, four of them in both versions:

  | Kind | Style | What makes it |
  |---|---|---|
  | Cinematic | Ambient | "a "Soundtrack" type option as a subgenre under Ambient … but not from a "Nightmare" type arrangement/key": in major, Lydian, Mixolydian or Dorian. `ambient-cinematic`: a sunrise, strings growing from almost nothing under one long tune (a Slow swell), a drum far away. `ambient-cinematic-keys`: soft keys going round the same few notes while the chords move, big drums late |
  | Dubstep | Club | "What about Dub Step?". `club-dubstep`: half the speed it seems, a lot of empty space, a low growl that wobbles in time, echoes. `club-dubstep-heavy`: driven, a huge snare on beat 3, a long build and a drop |
  | UK garage | Club | `club-garage-night`: the skipping beat from the night bus, soft clicks for drums, a blurred voice, rain far off |
  | Kitchen | Experimental | "a couple more variations on using samples from the synth": `idm-kitchen`, a pot, a pan, a glass and a whisk under a wooden-spoon tune; `idm-kitchen-glass`, glasses filled to different heights |
  | Machine room | Experimental | the same: `idm-machine`, a slow press, a girder, chains and steam; `idm-machine-belt`, a conveyor belt at a steady trot, its filter opening over four or eight bars |
  | Chase | Nightmare | in Dungeon's place: `horror-chase-hide`, holding your breath: a clock, small plucked footsteps, long gaps, a bang |

  - **Kitchen and Machine room are Homemade's relatives**; Homemade stays as it was ("Keep Homemade as it currently is").
    Their drums are made of the Synth too (`handmade`), but some of the four are **tuned to the song**: a hit with a
    `step` is on that note of the key's scale, in the octave nearest the middle of its range (`styleMadeHits()`), so the
    pots and glasses ring in tune with the chords. Their beats take turns as Homemade's do.
  - **Left out by ear**: Disco house, Electro, Toy box and Coral reef (both versions of each), a bright UK garage and a
    running Chase (docs/plan.md). So Underwater still has its two.
  - **Bells, Phase, Marbles, Wonky and Dungeon left the list** (notes 11b, 11f to 11i): in their styles' `gone`, so a song
    saved in one opens as it is and its dice still roll it.
  - **Uplifting is called Trance** (note 11d: "Did we lose Trance somewhere along the way?"; it was there under a name that
    didn't say so). Its id is `trance-uplifting`, as saved.
  - Their rows, Chop, intros and weather are in the recipe itself; their levels were measured on the page's songs
    (`LEVEL_DB`, `DRIFT_LEVEL`), after a balance of each recipe's own (the drums' and bass's `gain`).
- **Downtempo, Afro house, Ritual** (item 104, the maintainer's notes 11 and 13 after PR 224), heard on a listening page
  (`scripts/audition-notes-224/`) and in the app as they were heard there:

  | Kind | Style | What makes it |
  |---|---|---|
  | Downtempo | Lofi | "more like Noir and Trip Hop and less like the subgenre "Lofi". like downtempo or chill music to help study". `lofi-downtempo` ("Dusty break", 86 to 94 BPM): an unhurried break, a round bass line that sings, electric keys echoing, warm chords. `lofi-downtempo-desk` ("Desk lamp", 72 to 80): a soft kick and a rim, slow keys going round and round, rain behind the window |
  | Afro house | Club | `club-afro`, "Dance floor" on the page: four on the floor under rolling congas and calling toms, a wooden riff, the bass between the kicks, 120 to 124 BPM |
  | Ritual | Ambient | `ambient-ritual`, "Slow ritual" on the page: huge, slow drums in a valley, a droning voice that opens and closes, sticks answering from far off, 78 to 88 BPM |

  - **The last two answer "Is there a "tribal" type of ROLL A SONG?"**, with the names of what they are; a third, Fire circle,
    was turned down. Not in Experimental, where the note put them: the maintainer thought of Club and Ambient on hearing them.
  - **Their chords are two bars long** (`TWO_BAR_CHORDS`), so Afro house isn't one of Club's Repetitive kinds: no one chord all through.
  - **Ritual isn't one of the soft kinds** (`SOFT`, all the other Ambients): its drums are the tune, so its songs may have a break.
  - They have no rows added (`STYLE_ROWS`, `{}`: their accents, slides and ties are in the recipe); levels as measured on the
    page's songs (`LEVEL_DB`, `DRIFT_LEVEL`).
- **A bass that moves, and Pump** (item 105, the maintainer's note 14 after PR 224: "a lot of the drum and bass is close, but it
  sounds like a generic representation"), picked by ear, kind by kind, on a listening page made in the app
  (`scripts/audition-bass-105/`). Only new rolls have them: a saved song keeps its sound.

  | Kind | What it has now |
  |---|---|
  | Liquid | **Churn** under it, a swing in two bars, or one |
  | Jungle | **Wobble**, twice a bar |
  | Minimal | **Churn**, once a bar |
  | Dubstep, both versions | **Growl**: on each beat, now and then in triplets; the loud version another speed each half bar (Mixed) |
  | UK garage | **Churn**, once a bar, or in two |
  | Deep, Slow rave | **Pump**, a lot (80 to 90 %) |
  | Trance | **Pump**, between the two (60 to 70 %), so its fast arpeggio is still heard after each kick. Not on the page: Claude asked, "Pump in Trance" |
  | Driving | **Pump**, a little (40 to 50 %) |

  - **As today**, heard beside the others: Halftime's and Trap's bass; no Pump in Dream pop, nor in the loud Dubstep.
  - In the recipes: `move` in a kind's `bass` (the sounds, the speeds, the depths: `styleBassSound()`), and `pump` (its Amount's
    range: `stylePump()`). **Every roll sets Pump**, on or off, as it sets the tempo; so does a roll in Any style.
  - **Where a song pumps, Drift's own Duck doesn't** (`songPulse()`'s `pumping`, and the recipe's), or Drift would dip twice.
  - **How loud**: docs/bass.md, "Three sounds that move". The kinds' own trims (`LEVEL_DB`) didn't need to change.
  - Chop's Skip, Spread and Scatter were out of the rolls from here to item 115, which brought them back (docs/effects.md, "Chop"):
    Garden's, Jersey's, Hyperpop's and Cut-up's chops are as they were before this item.
- **Newer sounds in older kinds** (item 101, note 1 after PR 220: "make sure they are being utilized in any ROLL A SONG
  sounds and songs that make sense"; note 11c, Garden "doesn't ALWAYS have the same Particle effect on Drift"). Each heard
  beside today's in the same song; **today's stays in the rest**:
  - **Drift's sound**: Garden is Glass in a third of its songs, else Haze or Strings; Outrun the strummed guitar (Strum) in a
    quarter; Sunset Haze and Synth-pop Pump in half; Drag Tide in a third and the Reverse guitar in a third. Each comes **as it
    was heard**: its own Motion, Octave and Voicing (not the kind's), its Cutoff, and **a Level of its own** (`own` in the recipe's
    `drift`; `styleDrift()` gives the sound with its Level), as loud as today's: Strings need 0.15 in Garden where Glass has 0.27.
    A guitar keeps its own speaker, no filter over it. The kind's Pulse goes over any of them.
  - Heard and left as they were ("Only today's"): Dream pop, Arp storm and Final boss's chords, Trip hop's and Sunset's tune on a guitar.
  - **The weather** (`distance`, `breathe` and `moved` in `AMBIENT`, `rollWeather()`): Lofi's rain far away in six rainy songs in
    ten, as if behind a closed window; Sunset's waves in and out with the bar in as many. By the same picks, not heard on their
    own: Trip hop's rain far away and Dub's waves in and out, in some. Any other song has both knobs in the middle.
  - **Chop's fills**: Climb into a drop in Trance, Driving and Hyperpop, Echo out in Dub and Dubstep, Half speed in Trip hop
    (Spread in Hyperpop's build until item 105): each one of several the song may get, at two changes at most, as ever.
- **Feel** (item 87; what it does: docs/engine.md, "Feel") is set by Roll a song in a style, by the
  flavour (`styleFeel()` in `recipes.ts`): 80 % in Lofi (Wonky too), 60 % in Jungle and Dub, 40 % in the
  other Drum and bass, Ambient, Daydream and Nightmare, 30 % in Trap and Underwater, 20 % in Synthwave,
  15 % in Club, Cut-up and Deconstructed, none in Boss battle, Clockwork, Arp storm, Slipstream,
  Undertow, Swoon, Slow rave and Fuzz. Item 101's as they were heard: 30 % in Kitchen and Cinematic's keys, 25 % in UK
  garage, none in the others; item 104's too: 70 % and 60 % in Downtempo's two, 30 % in Ritual, 25 % in Afro house.
  Any style leaves it.
- **A flavour is a recipe** (`src/lib/styles/recipes.ts`, what one holds and how it rolls in
  `roll.ts`): ranges and lists, not a song. **Roll a song in a style** picks one of its flavours
  at random (`rollFlavor`) and rolls: **the tempo and swing** (in the flavour's ranges), **the
  scale** (the maintainer: "a style picks the scale"; the key's root stays), **the Synth's
  sound** (its wave, never mixed; envelope, filter and its envelope, the pitch sweep, noise, FM,
  unison, the LFO, and the pedals by chance: reverb, delay, drive, lo-fi) **and pattern** (one of
  the genre's rhythms, the notes an arpeggio, a riff, a line or a root along the scale; accents,
  a slide and Noise steps), **Bass's** sound and line, **the Drums'** kit (each slot's sounds
  and ranges; since item 68 the Crack among the snare slot's sounds in the flavours that want a
  sharp snare: Outrun, Night drive, Industrial, Liquid, Neuro, Jungle, Synth-pop, Hyperpop, Trap, Dark
  trap and Boss, since item 76 Final boss too; Snap on in some songs, item 76) and groove, **Drift's** sound and chords (or Drift resting, by the flavour's
  chance), then **the Song dice** with the flavour's forms (only those the key's mode allows:
  `rollSong`'s `forms`). So every roll is a new song; the audition's three were examples. Some
  flavours rest a machine: Float has no drums, Bells neither Bass nor drums (empty rows).
- **Every die rolls in the style**: each machine's Sound and Pattern dice and the Song dice roll
  in **the flavour last rolled** (`styleFlavor`, saved), so a song keeps its flavour as its parts
  are rolled again; a die for a part its flavour rests (Bells' Drums) rolls in another of the
  style's flavours that has it, at random. A die rolled first in a style keeps the flavour it
  picked. **The display names the flavour** under KEY since item 92 ("What was rolled"); until then the
  caption over the patterns did, for its few seconds ("Hypnotic:
  Four chords"; for Any "Song: Four chords"; the Song dice's too, in a style), as does the
  status read out. **A die always changes something**: a flavour has two to five rhythms and
  grooves, so the Bass's and Drums' pattern dice could roll the one already there; they roll
  again (at most 16 times) until they don't (`another()`). Drift's own die always plays chords,
  and in a flavour that holds its chords (Acid, the techno ones, Neuro) it sways if they're
  already there. The tempo, swing and scale are Roll a song's alone; the presets, Generate and
  the Melody Maker are as before. **Any** (the default) is today's: nothing changes.
- **The rows each style asks for** (item 69, the maintainer's 15: "no style asks for the
  Synth's Accent, Slide or Noise rows": no recipe had them, 0 rolls of 500 in each flavour, while
  the plain dice accent every roll; and 13a, Drift's options). An audition page first, one
  flavour of each style, **A** "as the genre plays them" or **B** "more"; the maintainer's picks
  (`STYLE_ROWS` in `recipes.ts`, put into every flavour of the style by `withRows()`; counts are
  ranges, so each roll picks its own):
  - **Ambient** (A): Drift wandering slowly (Motion: Wander, 8 bars).
  - **Synthwave** (B): the beats and step 15 accented, a slide up, a ghost snare or two, hats
    that come and go (two or three at 75 % or 50 %), Drift sweeping (8 bars).
  - **House** (B): every Synth hit accented, three or four slides, an open hat on step 15 every
    second bar (Every 2/2).
  - **Techno** (A): accents off the beat, a bright tick of noise on the off-beats' hits, hats
    that come and go.
  - **Trance** (B): the trance gate (Drift's Pulse 1/16, deep), the beats accented, slides up,
    Drift sweeping (4 bars).
  - **Drum and bass** (A): noise on the backbeat's hits (the break's snare, within two steps),
    a ghost snare.
  - **Synth-pop** (A): slides, the beats accented, Drift pumping (Duck).
  - **Trap** (A): a slide, the 808 held over (a Tie), hats that come and go.
  - **Lofi** (B): a lazy slide, ghost snares, hats and a kick (75 %) that skip, the bass held
    over, Drift wandering like old tape.
  - **Video game** (A): the chip's noise channel on the backbeat, the beats accented.
  - **IDM**: none (its repeats are in its grids).
  Since item 76 a merged style's flavours (and since item 85 a moved one's) keep their old style's rows (Club's Deep House's,
  Driving Techno's...; Synth-pop and Hyperpop Synth-pop's), by the id's first word, and a
  flavour can have its own (`STYLE_ROWS['game-final']`: Final boss isn't a chip tune). The new
  styles' (written for them, not auditioned on their own): **Horror** Drift wandering (8 bars);
  **Beach** every Synth hit accented (the skank), a bass held over now and then, ghost snares;
  **Underwater** slides up, Drift sweeping (8 bars); **Final boss** the beats and 15 accented, a
  slide up, a ghost snare.
  A noise row asks the sound for noise too (its Noise card on, a short burst): a pattern says
  where noise goes, the sound whether. What the recipes can now ask for (`roll.ts`): the
  Synth's `accents` (the beats, the off-beats, all, the beats and 15), `slides` (a range, `slidesUp`),
  `noise` near the backbeat or off-beats (`noiseNear`); Bass's `ties`; the Drums' `ghosts`,
  `chances` (the kick's or hats' off-beat hits, 75 or 50 %) and `every` (the open hat's row);
  Drift's `motion` and `pulse`. Any style: the plain dice as before.
- **Club's flavours roll Repetitive songs** (item 69's House, Techno and Trance; their
  flavours' `forms`: see "The Song dice").
- **Drift under the others** (item 69, the maintainer's 13a: "the instruments' balance per
  style, measured on the stems: Drift under the others"; picked by ear, A of two: 3 dB under,
  not 6). **Roll a song in a style sets Drift's Level** in the rail (`drift.level`) to its
  flavour's (`DRIFT_LEVEL` in `recipes.ts`, carried in the recipe's `drift.level`; else
  `DRIFT_FULL`, 0.6, a new project's until item 87), so Drift's loud moments sit **3 dB under the loudest other instrument's**. At
  0.6 Drift was 1–9 dB over the loudest other in most flavours (the stems of three songs rolled
  in each, pattern A for 8 bars, each stem's loud moments: the 90th percentile of 400 ms
  K-weighted windows; `scripts/audition-roll-song/`: roll.cjs, render.cjs, measure.py); the
  level is the median of the songs Drift played in: from 0.18 (Float, Jungle) and 0.19 (Trap,
  Witch house) to 0.54 (Deep). Where it was that far under already it stays at 0.6 (Acid, Neuro,
  Industrial; Chiptune never plays Drift). Item 76's new flavours were measured the same way,
  with their trims in (Drift isn't trimmed, so a trim puts it further over): from 0.18 (Deep sea)
  and 0.23 (Haunted) to 0.4 (Cut-up); Chip boss never plays Drift
  (`scripts/audition-roll-song-3/levels.py`). Dub's, 0.41 then, is 0.31 since item 87: with Drift in all its
  songs (eight measured) it came out level with the bass, and in the song the maintainer liked it's 2.4 dB
  under. Any style leaves the Level alone; a machine's dice never touch it. It's a setting of the
  mix, so one undo step with the song, saved as always.
- **Even levels** (item 64): the flavours' songs came out 10 dB apart (RMS over a song, the mean of three:
  Dark trap −11.6 dB, Progressive −21.8; the audition's page evened them by hand). Twelve
  flavours have **a trim** (`LEVEL_DB` in `recipes.ts`, in dB, only cuts, at most 8), on the
  Synth's and Bass's velocities and the Drums' slot levels (roll.ts's `gain`); Drift, whose
  level is the mixer's, isn't trimmed. Measured on the app's renders (three songs of each
  flavour, `scripts/audition-styles/`), then the same songs trimmed and rendered again: a trim
  does about half as much in the loudest (the limiter and the drive pedal were squeezing them),
  so theirs are the deepest. After: 6 dB apart, 27 of the 28 within 3 dB of the middle
  (−18.4 dB); Dark trap the loudest (−15.8), Progressive the quietest (no trim: only cuts).
  **Item 76's new flavours**, measured on pattern A (8 bars, three songs each, its stems) beside
  nine of the flavours above (their median −20.8 dB RMS): Haunted (−12.5), Deep sea (−14.0),
  Wonky, Lagoon and Final boss (−15.6 to −16.3) the loudest; trimmed (Haunted −8, Deep sea −6,
  Wonky and Lagoon −5, Final boss −4, Chip boss and Dub −1.5), rolled again with the trims in,
  then Drift's Level set, which brings the Drift-led ones down further (Dream −24.6 at 0.24
  with a 1 dB trim, so none). After, about −19 to −22 dB but Dream (about −23.6, as quiet as
  its pad).
  **Item 87's kinds**, measured the same way, needed more than one trim: in some one part buried the
  others (Gaze's drums and Sigil's bass were 5 to 10 dB over the tune), so a part has a `gain` of its own
  in the recipe, set first (the tune level with the loudest, or a few dB under a bass that leads), then the
  trim (`LEVEL_DB`) and Drift's Level (`DRIFT_LEVEL`: 3 dB under the loudest; level with it in Soundtrack,
  whose strings lead, and in Gaze, whose wall is half Drift). Rolled and measured again with all of it in:
  about −19 to −24 dB, and Mash-up −22 to −26, as it's whatever comes. **An overdrive lifts a quiet note
  by up to 20 dB**: with Gaze's and Sigil's Drive a third of the way up, their pads had to be so soft
  (velocity 0.1 to 0.2) that they were all but dark on the screen. At 10 to 15 % the same songs come out as
  loud, from pads twice as bright: turn a loud kind's Drive down before giving it a deep trim.
- **A song as loud as its pattern** (item 87): a trim is in A's velocities, so what a song's other parts
  write anew is **as loud as A's loudest step** (`loudness()` and `asLoud()` in `parts.ts`): a new bass
  line, a held note, a build's and a drop's steps, an answer, a layer, Evolve's hits. Until then they
  came at full velocity whatever the trim, so a new bass line stood out by as much as its kind was
  trimmed (8 dB in Haunted; more in item 87's kinds, with their parts' own gains). Pads that are off in a style's pattern wait at that level too (`restAsLoud()`, asked for with
  `trimmed`), so one turned on by hand is as loud as the rest; in the presets and the plain dice they
  wait at full, as ever. Songs already saved keep the steps they have.
- **Saved** in the snapshot's `patterns`: `style` (`'any'` or a style's id), `styleFlavor`
  (a flavour's id, `''` before one is rolled) and, since item 92, `rolled` ("What was rolled"). An older project, or a name not known, loads as
  Any (`styleIdFrom`, `flavorIdFrom`). **A style merged in item 76 opens as the one it joined**
  (`MERGED`: `house`, `techno` and `trance` → `club`; `pop` → `synthwave`), its flavour kept; a flavour
  moved in item 85 opens in the style it's in now ("The list tidied"); a flavour dropped (Adventure)
  loads as none, the style's dice. Picking a style is an undo step, as a setting is.
- **The recipes are a chunk of their own** (100 kB, 26 gzipped, as the drum kit's data is: see
  "Commands"), fetched when a style is first picked or a project with one opens
  (`loadRecipes()` in `styles.ts`); with Any nothing is fetched. A die pressed before it has
  arrived rolls once it has (`inStyle()` in `DrumSequencer.vue`'s STYLES section).
- **What makes a song is one too** (item 90, 44 kB, 17 gzipped: the main chunk had passed its 800 kB):
  `songKit.ts` fetches `songMaker.ts` (`song.ts`, `arrange.ts`, `changes.ts`, `partSounds.ts`,
  `songAmbience.ts`) a second after the page has settled; `inSong()` waits for it as `inStyle()` does for the
  recipes. What the page shows at once (a place's name, the drums' kinds, the saved places) is in
  `songParts.ts`, in the main chunk: nothing there may import `song.ts`.
- Counted: `style/<id>` when a style is picked (see "Analytics"). **Moods** come after, perhaps
  as the Maybe "Word seed"'s four sliders (docs/plan.md).
- **Round 3** (the plan's item 76, the names as they were then; notes 21, 23, 25 and 7 after PR 188, and the maintainer's two
  notes: D's fills, and "make sure to utilize the previous update (Every on the Synth's and
  Bass's pads, and Chop in the song) … (it doesn't necessarily have to be used on every single
  roll)"). An audition page first (`scripts/audition-roll-song-3/`: songs rolled by the app,
  seeded, rendered by its Export; each candidate flavour twice, the pairs with and without what
  item 76 adds), the maintainer's picks:
  - **Still eleven styles**: House, Techno and Trance as **Club**; the two 80s styles as one
    (Synth-pop joins Synthwave); IDM renamed **Glitch**, with three new flavours (Cut-up,
    Wonky, Clockwork: it had one left, Warm, so every IDM roll sounded alike, note 21) and
    Hyperpop; Video game renamed **Boss battle** (Chiptune reworked as **Chip boss**, a minor
    key and a driving bass; **Final boss**, an orchestral, struck-chord fight; Adventure
    dropped); new: **Horror** (Haunted, Dream; Slasher dropped), **Beach** (Reggae, Dub; Ska
    dropped), **Underwater level** (Lagoon, Deep sea; Coral dropped). 37 flavours.
  - **More in every flavour** (`MORE` in `recipes.ts`, put in by `withMore()`): more Synth
    rhythms, bass lines and grooves added to its own lists, so each roll picks from more.
  - **A turn** (`turn`, `bassTurn`: a chance; "Turns: use"): the Synth or Bass climbing into the
    next phrase, a note or two on the bar's last steps free (13–15), **Every 4/4** (item 75), so
    only the 4th bar of 4 has it (`styleSynthPattern`, `styleBassPattern`; a pattern's step
    carries `every`, `applyPattern()` and `bassPatternFrom()` set it). Nothing slides or ties
    into one.
  - **A drummer, and a sweep into the drop** (item 106, each picked by ear in a song of its kind; a recipe's `drummer` and `sweep`): a
    recorded drummer in Jungle (Breaks), Liquid (Rolling), Trip hop (Dusty), Downtempo's Dusty break (Lazy) and Fuzz (Heavy; Steady in its
    bright version), a made one in Dream pop (Steady); a Boom in Trance, Halftime and Driving, both in Heavy dubstep. Every other kind has the
    machine and none (Downtempo's Desk lamp too: its soft kick and rim are its sound). See "The drummer" in docs/drums.md, "The song's sweep" above.
  - **More kinds of the newer sounds** (item 113; the maintainer's note 9 after PR 229), each heard beside today's on a listening page (`scripts/audition-rolls-113/`, 29 songs, 77 clips) and
    built at the level it was heard at:
    - **The drummer** in Noir (Dusty) and Gaze (Heavy, far behind the wall: its three drums' Level is 0.14, the recipe's `drummer.level`). Not in Chase.
    - **Pump** in Progressive, Afro house and Night drive. Not in Sunset, Synth-pop or Hyperpop.
    - **A sweep** in Progressive, Jungle and Final boss (a Boom, or the wind and a Boom: each song one of the two, `styleSweep()`), Jersey and Outrun (a Boom).
    - **A moving bass** (Churn) in Boss, louder than its plain saw was (15 dB under the rest of the song). Not in Final boss or Hyperpop.
    - **Drift's Strum** in a third of Gaze's songs. Everywhere else the chords stay as they were: Shimmer, Reverse, Strum and Trance were heard in eight kinds, each where it might suit, and only this one was picked.
  - **A drum solo** (item 113; docs/drums.md, "Drum solos") in about one song in three of Trip hop, Jungle, Downtempo's Dusty break and Noir (either of the two), Liquid, Fuzz and Gaze (the groove
    opening up alone; a recipe's `drummer.solos`). **A pattern of its own** (an energy, 'solo', in `songParts.ts`; its place reads "drum solo"), four bars, before the song's last round: the
    Synth and Drift stop, the bass stays or stops, and **the main part comes back on a crash** (`crashCells()`). Its drum rows are the main pattern's without slot 3's, so there's a beat where the machine plays it. In `arrange.ts`
    it's drawn only for a kind that has them (`SOLO_CHANCE`), so no other kind's songs changed; a song with one has no break and no interlude, no pair, and no intro of two steps, for its room. The pattern die
    gives the other solo (in any kind: it's been asked for). Only Roll a song makes one: the Song dice, from your own pattern, doesn't.
  - **Snap** (item 68) on the snare's slot in some songs of Drum and bass, Driving,
    Industrial, Synth-pop, Boss and Final boss (`snap`, a chance on the slot's recipe).
  - **Drift's Strike** (item 43; "Strike: use"): Final boss (9 songs in 10) and Trance (Uplifting then; 3 in
    10) strike the chord on each of the song's bars, A–D (`drift.strike`; the rail's strikes
    on the slots with a part).
  - **E as the intro** (item 70): how often a flavour's songs open with one, and which kinds
    (`intro`, `rollSong`'s `intro`): Club 9 in 10 (the beat, or building), Ambient 6 in 10 (the
    tune; Pulse the beat too), Dub 7 in 10 (the beat), Haunted and Dream 7 in 10 (Dream the
    tune); else half, as before.
  - **Chop in the song** (items 65 and 75; "Chop: use", the maintainer: "make sure to not overuse
    chop in rolled songs. It usually works better as an emphasis in a song, not as an overused
    effect that repeats 10x per song"). A flavour's `chop` (a chance, then its Cut, Fill, Every
    and Depth; `styleChop()`): in some songs only (from 1 in 5 in Synthwave to half in Club and
    Final boss), and off in the others, its knobs left as they were (Roll a song in a style
    switches Chop, as it sets the tempo; Any leaves it alone).
    Where it plays (`styleChopSong()`, the chain's marks): a **fill At change** at **two of the
    song's turning points at most** — a build's end (the drop) first, then the bar into a
    breakdown, the intro's end, a phrase of 2 bars or more ending in a drum fill, the song's end;
    never a cell the same pattern follows. Or a **Cut in the build alone** (Club's trance gate,
    Hyperpop's scatter; `in`), its fill at the build's end; a song without a build gets the
    fills. **Cut-up** is Chop's own flavour: the scatter all through, in every song, a spin every
    8 bars in half of them (not from item 105 to item 115).
  - **D's fill on its last bar** ("D's fill: B"; see "The Song dice").
  - Counted as before (`style/<id>`: `club`, `horror`, `beach`, `underwater` new). Tests: below,
    and `song.test.ts` (the fill's bar, the intro's chance); a browser test rolls Club songs
    until Chop is on and off (a fill at one or two changing cells, or a Cut in the builds) and
    Boss battle songs until Final boss strikes Drift's bars.
- Tests: `src/lib/styles/styles.test.ts` (the names, saved values, item 85's moved and gone ones, item 87's
  kinds in their styles, item 94's two names of three versions, item 101's kinds, sounds, tuned drums and weather, item 104's three, what makes each of them, items 105 and 113's basses and Pump, items 106 and 113's drummers and sweeps,
  (a browser test that needs a kind steers the die to it, `rollKind()`: sixty rolls in a row once missed Homemade; one rolls Kitchen, UK garage and Acid) Dub's move and its chords, their rows, Chop's `most` and scales, 400 seeded mash-ups, the flavour each die uses,
  forty seeded rolls of every flavour within the app's ranges, the grids, the trims; item 69's
  rows over forty rolls of each flavour: where the accents, slides, noise, ties, ghosts, chances,
  Every and Drift's motion and Pulse fall, and none where a style asks for none; Drift's Level in
  the flavours that have one, under the default; item 76's: the eleven, the old ids, a
  turn's steps and Every, Snap, Chop's chances, a fill At change at two cells at most, a Cut in
  the build); browser
  tests: the ▾, its list and keys, the key's width, the chunk fetched once, a Club song (its
  flavour's tempo, swing, scale, four on the floor; since item 69 a Repetitive song and Drift's
  Level, the flavour's; saved), the Drums' dice keeping the flavour, undo, Any
  as before; the Simple view's ▾ (its list upwards) and the Full view showing its style; item 85's: a
  save in Glitch's Warm opens in Daydream, one in Beach keeps its name; in a low window the list covers
  the pads and their numbers.

## The transport's display
- Item 50 (option A): where the preset boxes were, an LCD as the steppers' windows
  (`SongDisplay.vue`, "Where the song is"): **the bar and beat** since Play (1.1, 1.2...; –.–
  while stopped; counted from the step playing, a bar each time it goes back round), **the
  pattern showing** (A–D), **the key** ("A min"; the root alone with no scale) and **the
  chain's eight cells**, the one playing in the LEDs' colour, dimmed while Song is off. It only
  shows: the chain is set in the rail, the key in the Melody Maker. Amber in Analog.
- Since item 53 (see "Longer songs"): **16 cells**, each its letter with its ×N small beside it
  above ×1 ("A⁴" as "A" and a small 4); while the chain plays the bar is **the song's** ("12.2",
  `songBar`), and while Song is on **"of 44"** under it, the song's length.
- From 1200 px it sits between Swing and REC, Roll a song and Play (at most 470 px wide; 430 until
  item 83); narrower, a row of
  its own under the knobs and keys (on top of the card at 720–1199 px since item 71, and under 720 since item 112), as wide as
  the card, and the transport card is as tall as the rail beside it (a browser test checks both).
- **On a tablet** (720 to 1199 px, item 112; the maintainer's note 4 after PR 234: "Maybe expand the size of the display to spread out the information a little
  more"): its numbers 33 px where the names under KEY have room beside them (29 in the narrowest), and **the song's parts along its foot
  22 px tall, each with its letter** where it's wide enough for one (`.sd-letter`; 4.5 % of the song). The strip's groove is there with no song too, so nothing moves as one is
  rolled. The rest of that card: docs/conventions.md, "Layout".
- **Item 59** (the maintainer's 8: "I like the bar counter, but I don't like the pattern display.
  It seems like you'd be able to click it"): **the pattern showing and the chain's cells are
  gone** (the rail's A–D and chain show both, and a click there does something), and **a clock**
  is in their place, under "Time": the time into the song since Play ("0:24"), and while Song
  is on the whole song's length beside it, smaller ("0:24 / 1:28"); the key stays at the
  caption line's end. Both at the tempo now: from the bar and step playing (so the clock agrees
  with the bar counter and starts again when the chain comes round), the length the song's bars
  at the tempo (swing moves notes, not bar lines; `songSeconds()` and `clockText()` in
  `src/lib/patterns/songClock.ts`, unit-tested: m:ss, rounded down, h:mm:ss past an hour).
  **"of 44" keeps its line while Song is off** (hidden), so the display is one height, 80 px
  (67.5 with it off, 80 on, until then). The Play view's transport keeps its chain
  cells (plan item 60 looks at the Simple view). Browser test: the clock stopped and playing
  (60 BPM: 0:02 in the bar's third beat), the length (A×2: 0:04 at 120, 0:08 at 60), "of 2", the
  height, no cells.
- **Item 70: the song as a strip** (look B's): while Song is on, a thin strip along the
  display's foot (`.sd-strip`, 4 px, `aria-hidden`; 6 px and a toolbar since item 80, below),
  each filled cell a segment as long as its
  bars (its ×N) in its pattern's colour, dimmed, **the cell playing lit**, and a white head
  (`.sd-head`) at the bar and step playing. It only shows, as the clock does; the display keeps
  its size. Browser test (item 70's): a segment per filled cell, the first lit on Play, the head.
- **Item 71: three columns** (the maintainer's 3, way A of three mockups): **BAR · TIME · KEY**,
  each its heading over its number (26 px; the key 22, 16 when long) and its small "of 44" or
  "of 1:28" under it (`.sd-of`, `.sd-total`; hidden but kept while Song is off, so the display
  is one height), the headings on one line and the numbers on another (KEY's level with the other two
  since item 85), the gap closed. Until
  item 71 the key sat at the caption line's end and the song's length beside the clock
  ("0:24 / 1:28"); the key with no scale is now its root alone ("A"). At 720–1199 px it's on top
  of the transport card, its numbers 34 px (see "The Full view, round 2" in docs/conventions.md).
  B kept two rows with the key a box of its own; C put the three side by side with no captions.
  Browser tests: "item 59: the transport's display…" (`.sd-now`, `.sd-total`) and "item 71: Play
  lit; …" (the headings on one line).
- **Item 80: a jump** (look A of three mockups, the maintainer's note 4 after PR 196, "jumps in
  the song"): the strip is **6 px** (4 before), and **the part under the mouse** (up to 10 px over
  the strip, and its foot) **lifts** 10 px in its colour, **its letter on it**, with a label over
  it: "Jump to A · bar 17" (stopped, "Start at A · bar 17"; over the one asked for, "Take the
  jump back"), held inside the display at its ends. It covers the numbers over it while the
  mouse is there, as in the mockup picked. **A click asks for it** (`jump`, `jumpChain()` in
  `DrumSequencer.vue`): **playing, the song goes there at the next bar line**, from its first
  bar, and on from it (`chainJump`, taken by `chainBar()` through `jumpChainPos()` in
  `slots.ts`, unit-tested), so the bar, the clock, the pads, Chop's and the crash's marks, a
  pattern's own pedals and Drift follow as at any bar line; to the part playing, it starts it
  again. **Stopped, Play starts there.** Until then the part is ringed in white and **"· next
  A"** stands beside "of 56". **Clicked again, the jump is taken back.** Not an edit and not
  saved; gone with Song off, another project, or its cell emptied. Counted as `song/jump`.
  - **By the keys**: the strip is a toolbar, "Jump in the song", of buttons ("A, bar 17", ",
    playing"; `aria-pressed` on the one asked for), **one Tab stop** (the part asked for, else the
    one playing, else the first), the arrows along, Home and End, Enter or Space picks. A part
    focused from the keys shows as the mouse's does (`:focus-visible`: a part clicked keeps the
    focus, not its label).
  - B, a ribbon of lettered parts 16 px tall under the numbers (the display 18 px taller), and C,
    a seek bar over the display's lower half with a ghost head, were the other two; Claude had
    recommended B (always in sight). The Simple view had a ▶ on each cell of the Song sheet
    from item 80 to 99, when it went ("it's confusing", the maintainer); the phone has none.
  - Browser test: "item 80: a part of the display's strip clicked…" (the label, stopped and
    playing, taken back, the keys, Song off); unit test: "a jump (item 80)…" in `slots.test.ts`.
- **What was rolled** (item 92, the maintainer's note 6 after PR 214: "When a ROLL A SONG happens, put what
  was rolled in the top display (maybe right under the KEY section if it'll fit) … so it can be seen
  regardless of which option is selected"): **"Daydream · Gaze" under KEY**, the style and its kind, lit. It
  fits because KEY had nothing under it. Its tip has the rest ("Rolled: Daydream ·
  Gaze: Four chords"; a Mash-up's four). In Any it's the form alone ("Four chords").
  - **It stays with the song**: saved as `patterns.rolled` (a line of words, written only when there is one),
    so it's there when the song is opened again, comes and goes with Undo, and stays when another style is
    picked for the next roll. New clears it, and it isn't shown while no cell is filled. A song saved before
    it has its style's and kind's names (`rolledBefore()`). A pattern changed afterwards leaves it: it says
    what the song was rolled as.
  - **The Simple view**, which has no display, says the kind under Roll a song's words ("Gaze"), while its
    style is still the one picked, else the style picked (`rolledUnder()`). **The phone** has no room for it on
    its key, so its style list shows it, small, at the end of its style's row. The other two views' lists did too until item 109
    (the maintainer's note 11 after PR 229: "It already is being displayed in the main display under KEY, so I don't think we
    need it in the dropdown also").
  - **It stays on "of 44"'s line whatever the key** (item 96, the maintainer's note 3 after PR 217): a long
    key's name ("A pent min") is in smaller letters, whose line was 4 px shorter, so the words under it moved
    up as the key changed. Both are on one line height now, as tall as BAR's and TIME's. Browser test: "item
    96: the words under KEY…", with every root's and scale's name.
  - **Both names, for every kind** (item 102, the maintainer's note 8 after PR 224: "Underwater: has "Deep Sea" and
    "Underwater - Lagoon""). The style went wherever the two didn't fit, so each kind's own length decided: at 1440 px
    17 of the 54 said only their second name, everything in Experimental among them. BAR and TIME now take only what
    their numbers need (84 and 70 px) and KEY the rest: room for the longest, "Experimental · Machine room" (167 px),
    from 1280 px. **On a narrower display every kind says its second name alone** (a container query: 1200 to about 1270 px, and
    a phone's width): one rule at each width, whichever kind it is. A new style or kind with a longer name needs
    looking at. The transport's gaps are 20 px, from 26, from 1440 px. Under 1200 px the numbers are larger only where that
    leaves the names their room. Browser test: "item 102: under KEY every kind has both its names…".
  - `src/lib/styles/rolled.ts` (pure, unit-tested). Browser tests: "item 92: what was rolled stays under
    KEY…", "item 50: Roll a song rolls…", "item 90: Roll a song's Homemade…".

## Sounds and Patterns
- **In the sections' headers** since item 50 (the maintainer's idea after PR 162; option A of
  three mockups): each machine's **Sound presets** in the Sound section's header and its
  **Pattern presets** in the Step Sequencer's, right after the title, each a stepper
  (`PresetStepper.vue`: ◂ name ▸, the name opening the list of six, as Scale's and the phone's;
  not a dropdown) with its dice beside it (24 px), captioned "Presets" from 1280 px. The name is
  **the preset the sound or pattern matches**; else **Rolled** while it is still what a dice made
  (its own, or Roll a song, or a first visit's opening beat: `rolledKeys`, noted once the panels have followed, as a preset's
  sound is, so a knob turned makes it "—" and undoing back to it "Rolled" again; another
  project opened forgets it); else **—**. **A sound's name holds on every pattern of a song**
  (`soundKeys()`, `driftSoundKeys()`): each pattern keeps its own pedals, its pads' waves and
  Drift's Pulse, so the Synth's and Drift's sounds are named while any pattern with steps still
  plays them as they were picked or rolled. Until item 87 only the pedals were let off, and the
  names went to "—" whenever a rolled song came to its breakdown (softer waves, no Pulse) or to
  an intro whose mix of waves had moved with its notes: in Club, on about a third of the
  patterns for Drift. So in a song, a wave or a Pulse changed by hand on one pattern keeps the
  name; in a project of one pattern it takes it, as before. (A **pattern's** name is the pattern
  showing's.) The list: ↑ and ↓ move, Enter picks, Escape or a
  click outside closes it, the name keeps the focus. The arrows step through the six (from the
  one named, else the last picked, else the first with ▸ and the last with ◂). The steppers' group is named "Sound presets · Bass" (the machine's name), the
  name button "Sound: Acid", the dice "Random Bass sound". Under 1200 px the Sound header shows
  them on every machine (its Effects tab hides the header, as before). At 640–800 px the arrows
  hide, the list still a tap away. Every header stays on one line from 720 px (a browser test
  checks every machine at 1600, 1280, 1200, 1100, 900, 820 and 720 px; under 1400 px the Repeats
  brush's caption gives them room), and the cards are the size they were (Steps 321 px; for today's
  sizes see "Layout", docs/conventions.md).
- **Until item 50: two boxes side by side in the transport card** (`PresetButtons.vue`, used
  twice), each six buttons three across with a dice in its top-right corner, the preset matched
  lit; "Decided after PR 73" kept them there (docs/plan.md). The six: **Sound presets** (Keys,
  Pizz, Metal / Pluck, Acid, Bell; the presets below; Kick and Snare until PR 136) and **Pattern
  presets** (Tresillo, Halftime, Bounce / Rolls, Bassline, Breaks; **Bounce**, octave stabs on
  the off-beats over the root on the beats, replaced Gallop, da-da-dum on every beat, in PR 147,
  picked by ear over Stutter, a ×2 on the off-16ths). Their captions were "Sounds" and
  "Patterns" until PR 51, which didn't say they were presets. **Every machine's have one
  caption** (item 38): "Sound presets · Synth" and "Pattern presets · Synth", only the
  machine's name changing (· Bass, · Drums, · Drift), and the dice "Random sound" / "Random
  pattern" in their title, the machine in their name ("Random Bass sound"). Until then each
  machine had its own (Bass sounds, Drum kits, Drift sounds, Progressions...). The phone's
  steppers read Sound and Pattern on every machine (Drums' Kit, Drift's Chords until then).
  Sounds were called Presets until PR 41; the code still calls them presets.
- A pattern sets the synth lane's pattern only: which steps are on, their velocities, pitches
  and repeats (ratchets), and **its rows** (item 49, the maintainer's 9: Accent, Slide and which
  steps get noise; item 42's patterns had no Accent or Slide, and until item 49 a pattern left the
  noise steps as they were). Never the sound (**a pattern says where noise goes, the sound whether**:
  the Noise card stays on or off), the pads' waves, the key, tempo, swing, volume or Melody Maker.
  **The six's rows** (`library.ts`, a step's letters: A, S, N): **accents** on the downbeats or the
  idea's loudest hits (Tresillo, Halftime, Bounce, Rolls: steps 1 and 9; Bassline 1, 6 and 13;
  Breaks the kick on 1 and the snares on 5 and 13); **the odd slide**, always into a higher note on
  the next step (Halftime's kick on 15 into its octave ghost, Bassline's accented root on 6 into
  the octave, as an acid line's; the other four have none); **noise** on the backbeat or the
  off-beats, the pattern's "snare" or "hat" (Tresillo the off-beat ending each 3-3-2, Halftime the
  snare on 9, Bounce the off-beat stabs, Rolls 5 and 13, Bassline the off-beat eighths, Breaks
  every snare, the ghosts too); never on step 1, never on every hit. The noise steps count in the
  named pattern's key (`patternKey()`), as Accent and Slide do: a change to a row un-names it. Its notes are semitones from the key's root in the
  pads' octave (`currentDefaultHz`: A3 by default), folded by octaves into the pads' 100–2000
  Hz (`applyPattern()` in `src/lib/patterns/patterns.ts`); off steps get the root, full
  velocity and one hit. The built-in ones (`library.ts`, names and notes a first try, to be
  changed once heard; **Tresillo**, 3-3-2 twice, replaced Pulse in PR 51: Pulse's hit on every
  beat was Pattern Tools' Every 4 again; **Halftime** and **Breaks** replaced Offbeat, which had
  no downbeat and seemed to float, and Broken, which had no clear groove, in PR 69: the root as
  the kick and the octave up as the snare, on beat 3 for Halftime, on 2 and 4 for Breaks, with
  ghost notes; the labels are 8 characters at most, so "Half-time" and "Breakbeat" became
  these) use only the root, its fifth and octaves (0, 7, 12, −5), which are in
  every scale the Melody Maker offers. A pattern changes at once, also while playing (it
  waited for the bar in PR 55 only). A click is one undo step, and the pattern the lane
  matches is named in the stepper (lit, until item 50), the same way as a sound's (`patternKey()`). File → New
  still starts with no steps on (the maintainer's call, for now).
- The Patterns dice rolls a random pattern (`randomPattern()` in `src/lib/patterns/random.ts`),
  built like a beat (PR 51; before, each hit was placed on its own, which gave clumps and long
  gaps): a one- or two-beat idea (`CELLS_4`, `CELLS_8`: off-beats, 3-3-2, syncopations; or
  two one-beat ideas side by side), repeated across the bar with its notes and accents; now
  and then (15 %) a whole-bar idea instead, 5 or 7 hits spread as evenly as possible
  (`euclid()`), started on one of its hits. About half the rolls change the last beat into a
  fill (`FILLS`), which may end an octave or a fifth up and may have a roll (2–4 repeats) off
  the beat; rolls come only there. Step 1 always plays, as the root; the idea's other hits are
  mostly the root, some octaves and fifths; beats louder, the rest softer. Never more than
  four empty steps in a row, round the end of the bar too (`longestGap()`, `MAX_GAP`). **Its rows**
  (item 49), as the six have them: **Accent** on the downbeats (steps 1 and 9, 60 %) or the idea's
  first hit each time round (every beat for a one-beat idea); **a slide** in `SLIDE_CHANCE` (40 %)
  of the rolls that have two hits side by side, the second higher (about one roll in nine);
  **noise** on the backbeat (steps 5 and 13) or the off-beat eighths, whichever the roll has hits
  on (half the time each first), else on the hits nearest the backbeat (a whole-bar idea can miss
  both); about two noise steps and two accents a roll. The Noise card is left as it is. One undo
  step; the stepper reads Rolled. Unit tests check 500 seeded rolls (the idea repeats, the gaps, the fills,
  variety, the rows); browser tests check the patterns and their rows, the dice and undo, and that
  Breaks' noise is heard on its snares and not before (the noise stem of an export).
- Counted (see "Analytics"): `preset/synth_pattern` for a pattern picked; `dice/synth_pattern`
  for a roll of the dice (not by Roll a song, which counts `dice/roll_a_song`).

## Presets (the Sounds box)
- **Keys and Pizz** (PR 136, the plan's item 18) replaced **Kick and Snare** (the Drums machine
  plays drums now): Keys, an FM electric piano (a sine modulated at its own pitch, Lock, index 3,
  Decay 900 ms, the filter's envelope +1.5 octaves, VEL on, a small reverb), and Pizz, a plucked
  string (a triangle, the filter opening 2 octaves and shutting in 90 ms, a 2-semitone knock,
  Decay 260 ms, a reverb). Picked by ear from five candidates on an audition page (each the
  same two-bar melody exported by the app): Mallet (a struck wooden bar on the Hollow wave)
  came third, then Stab and Chip. Peaks of that melody: Keys 0.37, Pizz 0.28, in the others'
  range (Pluck 0.16, Bell 0.36). A project with the Kick or Snare sound keeps it (a preset only
  sets settings); only the buttons went.
- A preset sets the sound only: the synth and effect settings, the main wave and every pad's
  wave (as clicking a wave tile does), in every pattern slot (PR 131). Never the pattern (steps, velocities, pitches, the noise
  mask), the key and octave, tempo, swing, volume or Melody Maker.
- `src/lib/presets/library.ts` lists each preset as only what it changes from the factory
  sound. `applyPreset()` (`presets.ts`) first puts the whole sound back to factory
  (`resetSoundToFactoryDefaults()` in `snapshot.ts`, which File → New uses too), then applies
  the preset's settings with `applySnapshot()`. So a preset that doesn't mention the delay has
  it off, and a preset sounds the same whatever was set before it (a unit test checks this
  from a state with every setting changed). A new sound setting must go into
  `resetSoundToFactoryDefaults()`, or presets would keep whatever it was.
- Its values must stay within the knobs' ranges (a unit test checks) and survive the panels
  unrounded (a browser test checks each preset lands exactly and stays lit). The delay's
  feedback has no knob, so presets leave it at 0.3. The drive saturates to near full scale,
  so its mix sets the level: keep it low (Acid 0.35; the Kick preset's 0.3), or that preset is much louder
  than the others. WAV exports of pads 1, 5, 9, 13 peak between about 0.2 (Pluck) and 0.5
  (Acid).
- A click is one undo step (the undo history records it like any change). The preset the sound
  matches is named in the stepper (its button lit, `aria-pressed`, until item 50): `DrumSequencer.vue` notes each preset's
  sound once it has been applied and the panels have followed (`soundKey()`: the sound part of
  a snapshot, without the synced delay time), and compares it with the project store's copy.
  Turning a sound knob un-names it ("—"); undo back to it names it again; a tempo change
  doesn't. A preset not picked on this page has no sound noted, so a project that happens to
  match it names none.
- The dice beside the Sound stepper ("Random Synth sound"; in the Sounds box's top-right corner
  until item 50) rolls a new sound: `randomPreset()` in `src/lib/presets/random.ts` builds a preset
  from random settings, applied like any other (from the factory sound up, one undo step, the
  pattern untouched, one wave on every pad). **About one roll in four** (item 59, the
  maintainer's 2c: "the waveshapes should be random sometimes"; `MIXED_WAVES_CHANCE`) then rolls
  the pads' waves as the Random tile does: from the waves ticked, on the pattern showing (the
  other slots keep the sound's one wave, as with the tile), when more than one wave is ticked;
  still one undo step. The stepper reads Rolled after a roll. It's a recipe,
  not every knob at random (that mostly gives noise or silence): always a short amp envelope
  and a filter; some of the time a pitch sweep, a filter envelope, noise, FM, unison, the LFO,
  velocity routing (at the VEL switches' amount) and each effect. Its limits keep rolls usable: resonance up to 10, drive
  mix up to 0.35, an opening filter envelope starts at 150 Hz or above and opens within
  the note (one roll without that limit was nearly silent), and a pitch sweep that starts above
  Cutoff (from A3) falls back within 30 % of Decay (PR 54: a slow 33-semitone drop onto a
  435 Hz cutoff peaked at 0.04). Values sit on the knobs' steps.
  Unit tests check 500 seeded rolls (ranges, steps, variety); a browser test exports eight
  seeded rolls (the dice's `Math.random` seeded per click, so every run rolls the same sounds,
  the quietest and loudest of 800 among them) and checks none is silent or clipping. 200 rolls of pads 1, 5, 9, 13 peaked between 0.10 and
  0.65 (median 0.26, the same as the factory sound).
- Counted (see "Analytics"): `preset/synth_sound` for a preset picked; `dice/synth_sound` for a
  roll of the dice.

## Tap tempo and Move
- PR 88. **TAP** (`.tap-btn`, a small cap in the Tempo knob's top-right corner, absolutely
  placed so nothing moves): four taps on the beat set the tempo, the average of their gaps,
  rounded and kept within 20–300; each tap after that updates it from the last eight; a pause
  over 2 s starts again (`addTap()`, `tapBpm()` in `src/lib/tapTempo.ts`, unit-tested). It acts
  on `pointerdown`, so a tap lands when the finger does; its name says how many more taps
  ("Tap tempo: 1 more") and its lettering is in the notch colour between the first tap and the
  fourth. Not on the phone (the tempo's − / + is). Counted as `tool/tap_tempo` at the fourth tap
  (see "Analytics").
- **Pattern Tools has a live screen** (item 96; the maintainer's note 4 after PR 217: "hard to know what each
  function does"; look B of three mockups. A was a picture on every key, which B has too, C the pattern as a
  wheel you turn). `PatternTools.vue`:
  - **The screen** shows the 16 steps of the pattern on the pads, each a bar as tall as it's loud, with its
    note on it, and whose they are ("PATTERN B · SNARE", "7 STEPS").
  - **Point at a key and it shows what the key will do**, before it's pressed: the key's name and "click to
    keep it" in the LEDs' green, what stays lit, what comes half lit, what goes red. For a loudness that's the
    part of the bar that comes or goes; a move shows the pattern moved; Octave and Note add each note's octave
    under it. "As it is now" where the key would change nothing.
  - **The keyboard gets the same** as Tab reaches a key ("press Enter to keep it"). **A finger doesn't**: by the
    time it's there it has pressed, and the screen shows what it did.
  - **The pads, the loudness and Octave in one view, the rest behind More** (item 117; D, drawn to the maintainer's words: "show
    all pads, loudness, and octave up and octave down in 1 view and then the More to contain the other move tools"). Beside
    the screen: Octave up, Octave down and **More ⌄**. Under it the two rows of pictures, five keys each. More opens one row
    between: **Earlier, Later, Reverse, Note up, Note down**, an arrow and a word each, and reads Less ⌃; the screen gets shorter
    for it, so nothing under it moves and the part keeps its height (on a phone held upright the rows go down instead).
    It isn't saved: the card opens with it closed. **The two dice went** (Random steps, Random loudness): no one uses them on
    their own, and Roll a song never did. The small views' Edit sheets keep theirs (`velocityShapes.ts` still has `random`).
  - **Every key kept, as large as it's used**, until item 117 (item 111, A of two mockups; the maintainer's note 16 after PR 229: Earlier,
    Reverse, Later and the two Notes "aren't used often", and the two rows of pictures "look all the same"; B had the two
    rows side by side, in boxes of their own). **Octave up and down large** beside the screen. Under it **one low row of the
    five used least**: earlier, reverse, later, a note down, a note up, arrows alone, as the screen and a tip name one before
    it's pressed; on a touch screen, which can't ask that way, with their words. Until then the moves went round the screen,
    all seven one size (Earlier, Reverse, Later under it, Octave and Note up and down beside it).
  - **The two kinds of picture are told apart**: which pads are on as **little pads**, eight of them, lit in the LEDs' green
    (All, Every 2, Every 4, Invert, Clear), under the caption "Quick draw"; loudness as **bars**, on caps a
    shade warmer (Peaks, Stairs, Ramp, dNb, Even), under "Loudness" (item 116: "Which pads are on" and "How loud they
    are" until then; the maintainer wanted labels "rather than sentences"). The captions name the two groups for a
    screen reader too. Until then both were bars on one kind of cap.
  - **Even** was Reset, here and in the small views (every step as loud as the others; "Reset" sounded like
    more than that). Its id in `velocityShapes.ts` stays `reset`.
  - What each key does is in `src/lib/patterns/tools.ts` and `move.ts`, for the deed and the preview alike, so
    the screen can't promise something else. Unit-tested; browser tests: "item 96: Pattern Tools' screen…" and
    "Pattern Tools: Octave and More beside the screen…" (1600, 1200, 1024 and 390 px).
- **Move**, as it was until item 96 (Pattern Tools' third section, "Octave" until PR 88): seven labelled caps since item 87, **↓ Oct |
  Oct ↑**, **▾ Note | Note ▴**, then **◂ Shift | ⇄ Reverse | Shift ▸**: two rows (four and three), or three
  level with Step Fills' where the sections stand side by side. **▾ Note and Note ▴** (the musician of the
  review after PR 206: a tune could only move by an octave) move every pad of the instrument shown one step
  along the Melody Maker's scale (`onEditNoteStep()`, with `stepHz()`, as the Song dice moves a chord: fine
  tuning kept, a note off the scale as far off it as it was; a pad that would leave the instrument's range
  comes back an octave): the Synth's or Bass's; one undo step; greyed out on the Drums, as the octave's are.
  In the phone's and the Simple view's Edit sheet too, beside the octave's. Counted as `tool/move`. Until
  item 87, five: **labelled caps** (PR 102,
  option A of three mockups; B was a caption per row with symbols on the caps, C two captioned
  columns, Octave and Steps): **↓ Oct | Oct ↑**, then **◂ Shift | Shift ▸**, then **⇄ Reverse**
  across the section, three rows level with Step Fills' and Loudness's (the same caps, 8 px
  apart), so the card is the size it was. Shift earlier moves every step one to the left, step
  1 round to the end; Shift later the other way, step 16 round to the start (the tooltips say
  so); Reverse plays the pattern backwards. Until PR 102 they were bare arrows (↑ ↓, then
  ◂ ⇄ ▸) on two rows of 19 px caps, and the shifts were called "Rotate left / right", which
  didn't say what they did. In a narrow card (under 340 px, a phone's width), and in the tall one of
  the Compose part (from 1200 px, item 83), the five sat on one row (seven on two now, so a phone's card
  is 28 px taller; at 1600 px the gaps between its sections are tighter and it's as tall as it was). Each pad's step, velocity, pitch, wave, repeats and what they play, its accent and
  its noise move together (`MOVED_LANE_FIELDS` and `moveList()` in `src/lib/patterns/move.ts`,
  unit-tested; a slide (`LINKED_LANE_FIELDS`, `moveLinks()`), reversed, joins the step before,
  which comes after, so it joins the same two notes, as Bass's slides and ties; `movePattern()` in `DrumSequencer.vue`; the code still says left / right);
  one undo step. The octave caps move every pad, as the phone's do (PR 98: their **Active
  Pads Only** toggle moved only the pads that are on, and read as if it applied to the others
  too; it went). The phone's Pads page has them too, in its Edit sheet since item 23, named
  Shift earlier, Reverse and Shift later. Counted as `tool/move` (see "Analytics").
- **Loudness** (item 87; Humanize until then, PR 74's five shapes and a die): the middle section's name until item 96, as
  loudness is what it changes; "Random loudness" is its die's, "Loudness of the steps" the group's for a
  screen reader. What makes a beat sound played by hand is Feel (docs/engine.md). `velocityShapes.ts` keeps
  its name.
- A browser test taps four times, moves an imported pattern whose every list differs from step
  to step (checking all of them, and one Undo), and moves the phone's pads; another checks
  the Note keys (the Synth, Bass, not the Drums, the Edit sheet).

## Changes at the bar
- PR 55, changed in PR 56. While playing, a key clicked in the Melody Maker waits for the next
  bar's step 1, as a hardware sequencer queues a change, so the bar that's playing finishes as
  it was. Stopped, it happens at once, as before. Shift+click: at once while playing too.
  Patterns (a Pattern preset, its dice, the phone's stepper) waited too in PR 55; since PR 56
  they change at once, playing or not (the maintainer's call).
- The `BAR QUEUE` section of `DrumSequencer.vue`: `atNextBar(kind, id, run, now)` keeps one
  waiting change per kind (only `key` now; a new one replaces it), and `runQueued()` applies
  it. The live engine calls it through `onBarStart` just before it builds a bar's step 1
  (`schedule()`, about 100 ms before it sounds), so the bar starts with the new pitches. Each
  change is one undo step.
- While it waits, the key shows a ghost of the chosen key's colour, pulsing (`.is-queued::after`
  in `MelodyMaker.vue`; steady with `prefers-reduced-motion`), and the "Key" caption says
  "· D4 at the next bar (Shift+click: now)" (`.mm-queued-note`; with its octave since item 102, on two octaves
  of keys), which is also how anyone finds
  Shift+click. A touch screen (`pointer: coarse`: phones, tablets) has no Shift key, so there
  it says "· D at the next bar" (`.mm-shift-hint` hidden, PR 72); the key still waits. In PR 55 it was an outline ring, which never showed: the keyboard's
  `.mm-kb :where(button) { outline: none }` hid it, so the key seemed not to respond. The key
  lights (`aria-checked`) once the pads have moved: `MelodyMaker` follows `melodyUi.keyRoot`
  instead of lighting the key it emitted.
- Stop applies what's waiting (`onPlayClick`). Undo, redo, opening a project and File → New
  throw it away (`cancelQueued()`). Clicking the key the pattern is in drops a waiting key.
- **Pattern slots** (PR 109) wait too (kind `'slot'`, `queuedSlot`), and the chain (PR 110)
  switches slots at the same moment (`chainBar()`, just before `runQueued()`): see
  "Patterns A–F".
- Not waiting for the bar: a scale picked, Generate, Pattern Tools, patterns, sounds, Copy (and
  Evolve, since PR 180).
- A browser test plays bars and checks the key changes just before the next bar's step 1 (not
  during the bar, no audition note), its ghost and caption, Shift+click, Undo and Stop, and
  that a pattern changes at once while playing.
