# The Drift machine

The Drift machine: its plates and bars, the swarm, Motion, Pulse, Octave and Voicing, Wave ↔
particle, Strike and Lift, presets and phone pages. Moved here from CLAUDE.md word for word (PR
164, the plan's item 47; only a note's pointer to text now in another file was changed). Read it
before changing the Drift machine, and update it in the same PR. CLAUDE.md ("These notes, and
docs/") lists the other files.

## The Drift machine
- PR 122 (the plan's item 6, part 1; option A of three mockups, with a smaller X/Y pad: B drew the
  bars as a grid of held notes, C made each plate a whole chord). Held chords for strings and
  ambience, after the Elta Solar 42F: **no steps**; a chord per bar.
- **The plates** (`src/audio/drift.ts`): six, the key's chord stacked in thirds, degrees 1 3 5 7
  9 11 of the Melody Maker's scale (`plateSemitones()`; no scale: major; a five-note scale takes
  every other note, round into the next octave), the root in C3–B3 (`driftRootMidi()`: A3 is
  220 Hz). So the plates held in a bar spell a chord: in A minor A C E is Am, C E G is C, E G B
  Em, G B D G, and four of them 7ths. Saved as which plates each bar holds, not pitches, so a
  key or scale picked moves them (and live, the notes sounding move with it). Spelled with a
  letter each (`plateSpelling()`: C minor's Eb and Bb, not D# and A#). A bar's chord is named
  by `chordLabel()` (the lowest held note as the root when a shape fits it, else any; failing
  that, the notes' names: "A·B·D").
- **The bars**: 4 or 8 (`length`), a chord each, the project's (not a pattern slot's), counted
  **from Play across the chain** (the live engine's bar count; the export's bars). Or **A–F**
  (item 53, below; A–D until item 70): bars A–F, the pattern playing picking its bar. A plate held
  in bars in a row is **one note** (`driftRuns()`): it fades in over Attack where it starts and
  out over Release where it ends, so a note two bars share carries on without starting again,
  and only the notes that change move (voice leading).
- **The sound** (`playDriftNote()`, both engines; or a guitar's strings, item 95: docs/guitar.md): each note a swarm of Voices (3–7)
  oscillators of one wave (Wave: harmonics 1/n^p, p from 3, soft, to 1, a saw;
  `waveHarmonics()`), detuned up to ±18 cents and panned left (lowest) to right (highest) by
  Spread (`swarmLayout()`), each wandering on a slow sine of its own (0.06–0.24 Hz) up to 14
  cents by Drift; 1/√voices each, 0.22 a note (`DRIFT_NOTE_GAIN`). The fades are linear;
  Attack and Release are in bars (0.25–4) at the tempo. All of it through **one slow low-pass**
  (Filter, 150–8000 Hz, Q 0.8; a turn glides, 0.12 s), then the machine's level and mute.
  Spread and Drift follow a turn on the notes already sounding (`update()`); Voices and Wave
  apply to the next notes.
- **A note let go before its fade-in has finished** fades out from where the fade-in had got to
  (`release()` carries the fade-in's line on to the release point, PR 133). Until then the
  release cancelled the fade-in's end along with what came after it, which removes it whenever
  it isn't before the release point (a 1-bar Attack, the factory's, ends exactly on the bar
  line, or a rounding error past it), and its step to the level left the gain at the fade-in's
  start, 0, until then: live the note fell silent for the last 0.1 s or so before the bar line
  (the engine plans that far ahead), with a click at each end; in an export, planned before
  rendering, for its whole run, joining only at the bar line. So only notes that end at a bar
  line with an Attack of a bar or more (the factory sound, Strings, Haze, Tide) and changed with
  the chord gapped, and only now and then, which is why it seemed random. A browser test plays A
  and G a bar each, Attack and Release 1 bar: the export rises through bar 1, and live the level
  never dips at a bar line (it fell to 0.006 of 0.164 before the fix). The fades are still
  linear, so a chord change where every note changes dips about 3 dB halfway; listen before
  changing their curve.
- **Straight to the reverb**: Drift's bus goes all to `preMaster` (the dry part) and its
  **Pedals** (the rail's second knob, "Drift into the reverb", default 60 %) into the reverb's
  send (its tone filter), skipping the overdrive and the delay; the reverb pedal's on/off and
  MIX apply, and REV too. Its stems add up (dry + reverb).
- **Live** (`liveEngine.ts`, the `Drift voice` section): at each bar line (`schedule()`, as it
  builds step 1) `driftBar()` works out the bar's pitches and `driftHold()` fades out the notes
  it doesn't hold and starts the ones it adds; notes are kept by pitch. An edit while playing
  (a plate, the length, the key, the mute) applies to the bar playing at once. Stop fades
  everything over Release, 1.5 s at most. Mute: the gain goes to 0 at once and the notes are
  let go. While stopped a plate or a bar clicked, or the swarm's screen, plays the bar's chord
  (`previewDriftBar()`: a quick fade in, 1.2 s held, out). MIDI notes play Rhythm while Drift
  is shown. `driftBarNow` is the bar playing (the pads and the rail light it). Its bars count
  from Play; until item 53, the Song dice, while playing, started Drift's bar 1 again with the
  chain (`restartDriftBars()`), which following the patterns made unneeded.
- **A–D: following the patterns** (item 53, the maintainer: "yes to A–D"; saved as
  `drift.follow`, false by default and in an older project). With the chain's cells repeated
  ×1–×8, a chord a bar from Play drifts away from the patterns, so **Bars 4 | 8 | A–D**: A–D
  sets 4 bars and makes bars 1–4 patterns A–D's chords; **the slot playing picks the bar**, so
  a cell ×8 holds its chord 8 bars. The bars read A B C D (the pads' numbers, the rail's,
  "Bar A: Am" to a screen reader; `barName()`), on the phone's pads too; 4 or 8 turns it off
  (`setDriftLength()`, `followPatterns()`; a progression too). **Six bars since item 70** (patterns E
  and F): following, `length` is 6 (`DRIFT_FOLLOW_LENGTH`, `SLOT_COUNT`; `clampLength()` takes 6
  only with `follow`), the button reads **A–F** ("A–F: a bar for each pattern"), and a project
  saved following four patterns opens following six, its chords as they were (bars E and F
  hold what its bars 5 and 6 held, nothing unless it once had 8 bars). A rolled song's intro
  leaves its bar empty unless it keeps Drift, and a higher last round has its chords as much higher (item 90). On the phone's pads the six bars go
  **three at a time**, halves **A–C | D–F** (`DriftPhonePads.vue`, `per`), the plates as big as
  with four. Live, the engine asks
  `driftFollow()` (the slot showing, or null) at each bar line and keeps which bar it played
  (`driftFollowed`), so the bar playing and an edit while playing use it. The export plays each
  bar's slot's chord (`driftExport()`'s `barSlots`: the chain's bars, or the slot showing for a
  pattern, one bar of it), so the runs of one chord are one note there too. The Song dice turns
  it on (see "The Song dice"); a Repetitive song's groove (item 69) is a bar with no chord, Drift
  sitting out, and the pattern die sets the bar of the slot it rolls (see "The pattern die"). The phone's and the Play view's Bars sheet: 4 | 8 | A–F. A
  browser test: the bars named A–F, saved, the export's MIDI notes (Am held through A×2's two
  bars, then G: six notes, nine without it), live (Am through A's two bars, then G), 4 bars
  again. **An exported song past 8 bars** (PR 187): those bar rows are one per bar of the chain,
  but `heldInBar()` and the Strike and Lift lists (`barOf()`) folded every list to Drift's 8
  bars, so an exported song played its first 8 bars' chords over and over, and one that began
  with 8 bars of a pattern without a chord had no Drift at all (the maintainer heard it missing
  in item 69's audition; the MIDI file had it too). Now a list longer than 8 repeats at its own
  length (`barCycle()`); Drift's own 4 or 8 bars are as they were, and live never folded (it
  asks the slot playing). A unit test and a browser test (A without a chord, A×8 B×2: G from
  bar 9) fail without it.
- **Export** (`scheduleStepSequencer.ts`): `state.drift` { voice, level, pedals, length,
  chords, plateHz, loop }; every run of bars one note. In a **seamless loop** (`loop`, To loop in
  the dialog) a plate held in the last bar and the first is carried round: it starts at full
  level (a 50 ms fade in) and fades out over 50 ms past the end, which the fold lays over that
  start; a note that ends at the loop's end fades out over Release, folded onto the start as it
  would ring live. Its random numbers are its own (`seededRandom(6)`), so the other machines'
  are the same with Drift or without. The tail is long enough for Release (`tailSeconds`). Its
  machine stem is `_drift.wav`; in the MIDI file, **channel 3**, a note per run (velocity 90).
  The dialog says when a loop is shorter than Drift's bars or not a whole number of them, with a
  **Use 4 bars** (or 8) button, and opens on that length (`driftBars`). Not in the one-shot or
  the hit behind the Envelope card.
- **The pads** (`DriftPads.vue`): the six plates across (brushed metal, a held one lit in its
  note's colour with its LED; its degree and octave on it), then **Bars 4 | 8** and the bars,
  each its plates as dashes (lowest at the bottom) and its chord's name. A click on a bar picks
  the bar the plates edit (`driftPick`, not saved); a click on a plate holds it there or lets it
  go (one undo step). The bar playing is lighter. **While playing, the plates show the bar
  playing** (item 59, the maintainer's 7: "could the view auto switch to the pattern currently
  playing?"; until then they stayed on the bar picked while the bars lit the one playing):
  `driftPick` follows `driftBarNow`, and with it the Sound section's swarm and keyboard; **a bar
  picked while playing holds them there** (`driftHold`, not saved) until Stop or until the bar
  playing is picked again, and so does the phone's Copy; a plate clicked while following edits
  the bar playing (as before, an edit applies to it at once). Stopped, the plates stay on the
  last bar shown; Play follows from bar 1. Browser test at 300 BPM: following, holding bar 1,
  following again, Stop. Under 640 px the plates are 3 × 2 and the bars
  4 a row. Under the bars, the roll of its notes (item 43, see "Drift's rows"). The header's Clear pads
  lets go of every plate in every bar, and clears Strike and Lift. No line of text under the
  bars since PR 133 ("The plates edit bar 1 · a chord a bar, from Play, round the chain · a note
  two bars share carries on" confused more than it told; the picked bar is outlined, and each
  plate's title names its bar).
- **The Sound section** (`DriftSound.vue`, `data-drift` on `.ds-sound`, kept mounted for MIDI
  learn). Since item 52 (option C of three mockups; the maintainer's 6 in the December plan) it is
  built from the Synth's cards' parts, a screen with its title and readout, mini knobs beside
  it, keys under it, one knob size, in three cards:
  - **Swarm** (grid area `swarm`): one big screen (a `ShapePad`, `.df-big`), the swarm's
    (`src/lib/driftView.ts`: the picked bar's notes as voiced, a line per voice, spread and
    wandering as set, faded in and out) with its **fades on it, from edge to edge** (item 111, A of two mockups; the
    maintainer's note 19 after PR 229: the screen was "often half empty on the right side … It makes it look like the sound is
    going to be cut off"): a line in from the left edge, held, out to the right one, whatever Attack and Release are, with
    "In 1 bar", "Held" and "Out 2 bars" over its three parts. It's dragged by its two corners, the left one for **Attack**, the
    right one for **Release** (`fadeDragged()`: quarter bars, 0.25 to 4; one undo step a drag,
    as the Synth's cards: the history waits while a pointer is held). A fade's share of the width goes by the square root
    (`fadeShare()`: 4 bars, the longest, 46 %, 1 bar 23 %), as the Envelope card spaces time, so a short one has room; 8 % at
    least is always held, and neither corner moves the other. The swarm fades in and out under the line (a mask from
    `fadeStops()`), and along its foot is what sounds: the voices, Drift, the wave, the grains. Until item 111 a ruler of 9
    bars (4 + 1 + 4) by the square root, its bar lines drawn and its end a grip at the foot: a sound in 1 bar and out 1 ended
    at 58 % of it. B of the two mockups showed the next chord coming in under the fade out, with more to read. **A click away
    from the grips plays the chord** while stopped, as the screen did before: the pad's `reach` (26 px) takes hold only
    near a grip (the cursor a hand there, a pointer elsewhere), and a press anywhere else is a
    click (`miss`). Beside it **six mini knobs**, two
    columns: Voices, Drift, Wave, Particle, Attack, Release (since item 59 Voices, Drift,
    Attack, Release, Wave, Particle, at the column's foot, the grains under the last two). Under
    both, Wave ↔ particle's grains, and Drops' keys while Drops is picked (see "Wave ↔ particle"
    below).
  - **Chord** (grid area `chord`, a column 210 px wide; group "Drift chord"): **a keyboard of
    the voiced notes** (`chordKeys()`, C1 to B6, a note outside on the end key), each lit in its
    plate's colour and **named** beside it with a stem (`chordLabels()`: pushed apart so two
    never overlap, as Open's B4 and C5), the title "Chord", the chord and the voicing (and the
    octave) at its bottom right. Upright from 1200 px, low at the bottom (between the swarm and
    Movement since item 83); **across under
    1200 px**, where the column is short (the names under the title). It is one button, "Hear
    Am" ("Nothing held in this bar"), which plays the chord while stopped: the keyboard's way to
    it. Octave and Voicing under it, a row each.
  - **Movement** (grid area `move`): the **X/Y pad** (the filter
    across, on a log scale, the spread up; a drag is one undo step; "SPREAD" up its left side, along
    the top with its arrow still up where the pad is under 84 px tall, a small phone's: item 85) with
    Filter and Spread mini knobs under it; **Motion** beside it; and **Pulse** along the bottom, a screen of its gate or
    duck over a bar (see "Pulse" below).
  The grid: from 1200 px the three side by side, `"title title title" "swarm chord move"` (item 83:
  the pedals are a part of their own; `"swarm swarm chord" "move fx fx"`, two rows, until then), as
  tall as the Synth's Sound, 379 px. Under 1200 px `"swarm chord" "move move"`
  (the pedals are the Pedals tab's) and Movement runs across, the X/Y pad, Motion and Pulse
  side by side (Pulse's screen 110 px tall); 469 px. One column under 720 px: the six knobs in
  a row under the screen, the keyboard across (96 px), Movement in two rows. Until item 52:
  the X/Y pad beside the swarm's screen, then a knob card beside the pedals, with two knob sizes,
  Chord squeezed beside In bars, Pulse a row at its bottom with a lone mini knob, and rows of
  dimmed keys. The phone's and the Play view's Sound page is its own component since,
  `DriftSoundPage.vue` (the old `compact` branch, unchanged); the tips the two share are in
  `driftTips.ts`.
- **Motion** (PR 137, the plan's item 19; `src/audio/driftMotion.ts`, unit-tested): the X/Y pad's
  dot moves by itself while playing. A **shape**: **Circle** (the filter and the spread together,
  from the top round to the right), **Sweep** (the filter up and back, the spread as set),
  **Wander** (both, smoothly at random: a few harmonics of the cycle at fixed phases, so the same
  path every cycle, live and exported) and **Swell** (the filter shut at each bar that starts a
  note, open again over Attack, linear on the pad's log scale); a **Rate** of 1, 2, 4, 8 or 16 bars
  a cycle (not Swell's); a **Depth** (0, the default, is off; full moves the dot up to half the pad,
  `MOTION_REACH`, about 2.9 octaves of filter). The dot moves round the point the pad is set to and
  stops at the pad's edges. The cycles start with Play's bar 1, as the LFO, so a loop of whole
  cycles repeats smoothly. **Both engines follow the same points**, two a step
  (`MOTION_POINTS_PER_STEP`, `motionAt()`), joined by straight lines: the filter's offset in cents
  on its `detune` (the knob stays on its `frequency`, so the two never fight) and the spread's on a
  `ConstantSourceNode` every voice of every note follows (`playDriftNote()`'s `spreadMod`: a gain
  per voice into its detune and its pan, let go when the note ends; made only once the spread moves,
  `follow()`, since PR 201: see "Smooth playback"). Live, `schedule()` adds each
  step's points as it builds the step (`motionStep()`), about 100 ms ahead, so a turn of the pad or
  a Motion setting is followed within that; Swell counts the bar lines that start a note
  (`driftHold()` returns how many it started; an edit while playing doesn't swell); Stop glides the
  dot home over the notes' fade; at rest and in previews nothing moves. The export lays the points
  over the bars and the tail, Swell at each run that starts a note (not one carried round a seamless
  loop's end; in the tail a loop's bars come round again). **Drawn** on the pad (`DriftXYPad.vue`),
  in the LFO's amber: its path, dashed, whenever Depth is above 0 (a cycle, or Swell's line from
  shut to open), and a dot where the motion has it now while playing (`driftMotionNow()` in the
  live engine, read each frame by `useDriftMotion.ts` into `driftMotionView`, which only the pad
  reads), the shape and Rate in its top-left corner; the mint dot you drag stays put. With
  `prefers-reduced-motion` the path only. **The controls** are beside the X/Y pad in Movement
  (`DriftSound.vue`, a group "Drift motion"; under its mini knobs until item 52): "Motion" with
  the **Depth** mini knob
  (`drift.motionDepth`, "Drift motion depth", MIDI-learnable: 68 knobs), the shapes as four keys
  and the Rate as five keys with "bars" (all of it dimmed while Depth is 0; `.sp-key`, as FM's).
  **Swell has no Rate** (it opens at each new chord, over Attack): while it's picked the Rate
  keys can't be pressed (`disabled`, dimmed to 0.3, none lit) and their caption reads "each
  chord" (item 37; until then they were only dimmed and could still be clicked, so a Rate seemed
  to do nothing). The phone's Mod page the same. **The Depth knobs stay put** (item 37): the value
  beside each ("Depth: off", "Depth 9%", "Depth 100%") is as wide as its longest (`.df-dval`,
  ten letters), so the knob no longer moves as it grows (it moved at Off → 1 %, 9 → 10 % and
  99 → 100 %: Motion's row is right-aligned, and Pulse's keys stretched to fill). The pad is shorter for it at 1600 px (the card the size it was); under
  1200 px the card is 87 px taller. Saved in `drift.sound` as `motionShape`, `motionRate` and
  `motionDepth` (a sound saved before: Depth 0, whatever was open before). **Part of a Drift
  sound**: Strings swells (Depth 50 %), Haze wanders (8 bars, 30 %), Tide sweeps (8 bars, 40 %),
  Trance sweeps (4 bars, 50 %), Glass and Pump don't move (Dust circled, 4 bars, 25 %, until item
  41 replaced it); the dice draws it last (so every roll is
  otherwise the sound it was), in half the rolls (any shape, 2–16 bars, Depth 15–50 %); with Depth 0
  the shape and Rate don't count when a sound is matched. **Export**: a seamless loop that isn't a
  whole number of cycles gets a note, "Drift's Motion takes 8 bars a cycle…", with **Use 8 bars**
  (none fits 16: As a song), and the dialog opens on a length that fits. **On the phone**:
  the Mod page (item 24, see "The Drift machine", On the phone).
  Browser tests: the controls, saved, one undo step, the dot moving (the filter only for Sweep) and
  going home after Stop, the dialog's note; exports measured for Sweep (brightest a quarter into
  each cycle) and Swell (darker after each new chord, against the same chords without it).
- **Pulse** (PR 138, the plan's item 20; `src/audio/driftPulse.ts`, unit-tested): rhythm for the
  held chords, a gain after Drift's level (`driftPulse` live, `pulse` in the export) that both
  engines move from the same events, a step at a time (`pulseStepEvents()`: live from
  `schedule()` as each step is built, as Motion's points; the export for every bar, and through a
  seamless loop's tail). **1/4, 1/8, 1/16, 1/32** (1/32 since item 39: two gates a step): a gate
  open for the first half of each division, the rest down, 4 ms edges (`PULSE_EDGE_S`), opening
  on the steps as they're played, swing included. **Depth in dB** (item 39, `pulseLow()`): down to
  (1 − Depth)², so 25 % is −5 dB, 50 % −12, 75 % −24, 100 % silent (until then 1 − Depth: 50 %
  only −6 dB, which a kick hid). **Duck**: a dip at every hit of the Drums machine's **slot 1** (its first row:
  steps on at a velocity above 0 that play that bar, their Every, Chance and Ghost since item 34,
  `duckHits()`; **with no step on in it, every beat**, item 39), down in 5 ms, **held** for 30 % of
  the way to the next hit (or a beat, whichever is sooner), then back up on an ease-in (six
  points of low + (1 − low)·x²), full 20 ms before the next hit (`duckEvents()`; item 39's
  audition picked it, its C, over PR 138's, which was most of the way back within 180 ms), the
  pumping of sidechain compression planned from the hits rather than listened for: on time, the
  same live and exported. (**Pump**, item 105, does it to everything but the drums: docs/effects.md, "Pump".) **The reverb's return dips with it** (item 39, the audition's C: every
  machine's reverb, the plain one and REV's, through `reverbReturn` in both engines; Drift's own
  reverb send comes after its dip, and the tail refilled it): live while Drift is heard and holds
  a chord, as the export (`layPulse()` in `scheduleStepSequencer.ts`, run for every stem, so the
  machine stems still add up). It follows
  slot 1's steps **heard or not** (Drums muted, the slot muted, soloed out: a "ghost kick", as a
  producer keys a compressor from a muted kick), so the export gets slot 1's row per bar of its
  own (`state.drift.duck`, `driftExport(barRows)`; the chain's per cell). **Off** (the default) or
  Depth 0 does nothing; turned off while a gate has the level down, it comes back up in 4 ms
  (`releasePulse()`); events planned before a mode changed are skipped rather than interleaved
  (`applyPulse()`); Stop brings it back to full in 10 ms; at rest it's full, so previews are
  whole. Linear, so Drift's stems still add up. **The controls**: Pulse in Movement
  (`DriftSound.vue`, a group "Drift pulse"; a row at the bottom of Drift's knob card until item
  52): **a screen of its level over a bar** (`pulseView()` in `src/lib/driftView.ts`, from the
  engines' own events, `pulseStepEvents()`, so it is what plays: a gate's square, Duck's dips at
  slot 1's hits with those steps' ticks lit in the LEDs' colour, a flat line while Off; from the
  level the bar ends at, as the pattern loops; the beats drawn; as the LFO card draws its wave),
  titled "Pulse · A" (the pattern it edits, `.df-ptitle`) with a readout ("1/8 gate · 70%", "duck
  at slot 1 · 75%", "off: the chords held"); six keys under it, **Off 1/4 1/8 1/16 1/32 Duck**
  (`.sp-key`), and the **Depth** mini knob beside (`drift.pulseDepth`, "Drift pulse depth",
  MIDI-learnable: 69 knobs; default 70 %, greyed out while Off). On the phone: the Mod page
  (item 24). Saved in `drift.sound` as `pulseMode` and `pulseDepth` (a sound saved before:
  Off). Part of a Drift sound: Pump ducks (75 %) and Trance gates in sixteenths (80 %), since
  item 41, the other four are Off; the dice draws it after Motion, a gate
  or Duck in a quarter of the rolls at Depth 40–90 % (never 1/32, so every seeded roll is the
  sound it was); Off counts as Off whatever its Depth when a sound is matched.
  **Each pattern A–F keeps its own** (PR 158, the plan's item 40; Pulse is Drift's rhythm, and
  rhythm lives in the patterns, as the Synth's waves and noise since item 13; its chords stay the
  project's, Motion the sound's): a slot holds a track `{ machine: 'drift', pulseMode, pulseDepth }`
  (`DriftTrack` in `slots.ts`), and Drift's own `pulseMode` and `pulseDepth` are the slot showing's
  as it's being edited, as the synth lane is. So the keys and Depth (desktop, the phone's Mod page,
  MIDI learn) edit the pattern showing, and its caption names it, **"Pulse · A"** (the letter in
  the LEDs' colour; the group "Drift pulse, pattern A"; not on the phone, which has no slots);
  switching slots loads its Pulse (`driftPulseOf()`: a slot never used plays **Off**, the Depth knob
  left where it is), Copy copies it, the chain switches it at the bar line (the live engine reads
  Drift's own each step, so it needs nothing new: a bar with Off brings it back to full), and the
  export plays each bar's (`state.drift.pulses`, one per bar from `exportChain`'s cells,
  `driftExport(barRows, barPulses)`; `barPulse()` in `layPulse()`, which releases at a bar with
  Off; the reverb's return dips in the bars with Duck). **A Drift sound and its dice set every
  pattern's** (`setSlotPulse()` in `setDriftSound()`: a slot never used gets a Drift track of its
  own, unless the Pulse is Off). A project saved before (no slot has a Drift track) gives every
  slot the Pulse it had, the ones never used too (`slotsFrom()`'s `shared.pulse`), so it plays as
  it did. Off compares as a slot never used, and the Pulse showing isn't compared on its own
  (`comparableProject()`), so picking a slot still isn't an edit. The Song dice gives each pattern
  its own (see "The Song dice"). Browser tests (item 40): the keys and Depth per slot, a slot
  never used Off, Copy, saved, one undo step, Tide setting every slot's; a chain A B exported (A's
  bar gated, B's held) and played live; the Song dice's. Browser tests: the
  controls, saved, one undo step each; an export with a 1/8
  gate (each 1/8 sounding for its first half, silent after, at full Depth), Duck from a muted
  Drums machine's four on the floor (low just after each beat and still a third of the way on,
  back just before the next, the machine stems adding up), Duck with nothing in slot 1 (every
  beat, −12 dB at 50 %, the reverb stem dipped too, the pedal stems adding up); live, a 1/4 gate
  opening and shutting.
- **Octave and Voicing** (PR 139, the plan's item 21; `voicedBar()` and `driftNoteRuns()` in
  `src/audio/drift.ts`, unit-tested): where the chord sits and how it's spread, both engines.
  **Octave** −1, 0 or +1 moves every note. **Voicing**: **Close** (the plates as they stack, as
  before), **Open** (every other note of the chord, from the lowest, an octave up) or **Low root**
  (the chord's root, as `chordLabel()` names it (`chordRootPc()`; the lowest note when no shape
  fits), doubled an octave under it). A bar's notes are its plates voiced: live, `driftTargets()`
  and the previews, kept by pitch as ever, so a note two bars share still carries on (Low root's
  doubled root too); the export and the MIDI file's channel 3 go by **runs of pitches**
  (`driftNoteRuns()`, which with Close gives exactly `driftRuns()`'s notes), no longer of plates;
  a seamless loop carries a pitch round its end as before. The chord names stay the plates'. A
  change while playing applies to the bar playing at once. The swarm's screen draws the notes as
  voiced, and the Chord keyboard names them (item 52). **The controls**: under the keyboard in
  the Chord column (a group "Chord" beside In bars in Drift's knob card until item 52): keys
  **−1 0 +1** ("Drift octave") over **Close Open Low** ("Drift voicing"; Low is "Low root").
  Not on the phone's Sound page yet (the Play view's has them). Not MIDI-learnable
  (switches). Saved in `drift.sound` as `octave` and `voicing` (a sound saved before: 0 and
  Close). Part of a Drift sound (item 41): Glass an octave up, Tide an octave down, Strings,
  Tide and Pump Low root, Trance Open; the dice draws them after Pulse
  (an octave down or up in a fifth of the rolls each way, Open in a third, Low root in a sixth);
  0 and Close don't count when a sound is matched, so a sound from before still lights its
  preset. Browser tests: the keys, saved, one undo step each; exports whose MIDI notes are A3 C4
  E4 voiced (Open: A3 E4 C5; Low root: A2 under them; −1: an octave down), and A alone an octave
  up sounding at 440 Hz.
- **Wave ↔ particle** (PR 154, the plan's item 36, from the quantum brainstorm; picked by ear from
  an audition page, `scripts/audition-quantum/`: its A, "halfway, fine grains", and C, "particle,
  drops", both kept): the held chord broken into short grains, a wave turning into particles.
  `createParticleGate()` in `src/audio/drift.ts`, both engines: after Drift's filter (before its
  level, Pulse and the reverb send), the left and the right each through a gain of 1 − Particle
  plus Particle times a grain envelope of its own. **Fine**: a looping stream per side
  (`grainEnvelope()`, unit-tested: 40 ms Hann grains, about 30 a second, from fixed seeds, looping
  7.3 s left and 8.1 s right, made once per context at 8 kHz), **evenly spread** since item 39
  (each grain at its even place, moved up to 40 % of the way to its neighbours: at random times
  they clumped and left gaps, which sounded chaotic; the audition's D, picked over grids locked to
  1/32 and 1/64, which sounded like Pulse's gate), scaled to the plain chord's average power, a
  grain at most 3 times the level (`GRAIN_MAKEUP_MAX`). **Drops** (item 39, `src/audio/driftSpin.ts`,
  unit-tested; until then 90 ms drops at random times, about 6 a second): **runs of drops on the
  bars**, a run every **1, 2 or 4 bars** from Drift's bar 1, or at **each new chord** (Chord: a
  bar whose held plates differ from the bar before's; one chord held all through Drift's bars
  starts one each time round), at most 8 bars (`spinStarts()`, `spinRun()`); its **shape**:
  **Spin** (a roulette ball, 16 drops a bar, fast at first and slowing evenly to rest before the
  next run: t = T(1 − √(1 − k/N)), its last drop three quarters through a 1-bar run, four fifths
  through a 2-bar one), **Bounce** (a dropped ball: a drop on the bar
  line, then each bounce 0.8 times sooner and softer, until it rests) or **Rise** (Spin backwards,
  slow then faster and louder into the next run), the drops left and right in turn, each 90 ms,
  in within 3 ms, falling away (`spinDrops()`, `dropShape()`). A run is scaled so it's on average
  as loud as Drops were (`SPIN_POWER`, 0.45 of the plain chord's power), a drop at most 4 times
  the level (`SPIN_MAKEUP_MAX`): Rise lands about 3 dB under Spin, Bounce, mostly the ball at rest,
  further, its first drop as loud as Spin's. Both engines lay each bar's envelopes (a bar and a
  drop long) on the gate with `spinBar()` (`spinBarEnvelopes()`): **live** at each bar line
  (`driftBar()` → `spinFor()`), the last two bars kept so a change while playing (Drops turned on,
  a shape, a length) lays them again from now (`respin()`); Stop carries the run on through the
  notes' fade; a preview (a plate, a bar, the screen) gets runs from its start (`spinFrom()`), so
  it isn't silent at 100 %; Play drops whatever was left. **The export** lays every bar, through
  the tail; a seamless loop's runs count round the loop (its bar 0 follows its last: a Chord run
  starts there only if the chord changes), As a song's from the first bar. A loop of whole Drift
  bars (the dialog's note, "The Drift machine", Export) holds whole runs. The knob and Fine | Drops
  follow at once (a 20 ms glide; a new shape crossfades). Nothing runs while Particle is 0: **at 0
  nothing runs and the gain is exactly 1**, so a sound without it plays as before (and the browser
  tests' probes, which count buffer sources as hits and nodes left on params, see nothing new).
  Fine's streams count from Play (`driftParticle.start()`; a stream started later begins where it
  would be by then) and from the export's start, so the grains fall the same live and exported;
  linear, so the stems still add up. A
  grain stream per voice was tried first: a chord's 15 or so voices smoothed each other out, and
  Fine sounded like the plain chord; the audition had gated the whole chord. **The controls**: a
  line under the swarm's screen: **Wave ↔ particle**, the Particle mini knob beside the screen
  (`drift.particle`, "Drift particle", MIDI-learnable: 70 knobs; Off at 0, a notch at 50 %) and
  **Fine | Drops** keys ("Drift wave or particle"; dimmed while 0); beside them, **only while
  Drops is picked** (item 52), a group "Drift drops": **Spin Bounce Rise** ("Drops shape") and
  "every" **1 2 4 Chord** ("Drops run, every"). With Fine their place is empty, so the screen keeps
  one height (a line of help until item 85, now the two keys' tips: "Fine: soft grains, many a
  second", and at 0 "Turn Particle up to hear it"); under 720 px the keys wrap to two rows. **Since item 59** (the
  maintainer's 5: the Particle knob "closer to the selectors for FINE and DROPS"): the knobs
  beside the screen are Voices Drift / Attack Release / **Wave Particle**, set down at the
  column's foot, and **Fine | Drops are right under Wave and Particle** (the key row a subgrid of
  the card: Drops' runs under the screen, the grains under the knobs, as wide as
  their column: `contain: inline-size`); until then Particle sat in the middle of the knobs
  (Wave Particle the middle row, the knobs centred beside the screen) and the grains at the
  row's start, under the screen's left end. Under 720 px (the knobs a row across) the grains
  stay first in the row. Every card keeps its size. Browser test: Particle's knob over the keys,
  less than 16 px above them, at 1600, 1280, 1024 and 820. Until item 52 the Drops line
  was always shown, under the grains, and couldn't be pressed with Fine (dimmed to 0.3). The
  screen draws each voice's line as dots (`particleDash()` in `src/lib/driftView.ts`: Fine small
  and close, Drops streaks further apart). Not on the phone yet. Saved in
  `drift.sound` as `particle`, `grain`, `spinShape` and `spinLength` (a sound saved before: 0,
  Fine, Spin, 2; unknown values the same); since item 41 Haze has Fine at 35 % and Glass Drops
  at 60 %, Spin every bar; the dice draws it last, in a fifth of the rolls (Fine 30–70 %, Drops 60–100 %, then
  with Drops a shape and a length); 0 doesn't count when a sound is matched, whatever its grains,
  and the shape and length count only with Drops. Browser tests: the controls (the Drops line,
  disabled with Fine, saved, one undo step each), the dots; exports (10 ms windows: the plain chord
  steady, Fine seldom silent, about 7 % of them, Drops in runs, Spin's run busier at first and at
  rest at its end, Rise louder at each bar's end, about as loud, the stems adding up); live, Spin
  a bar resting before each bar line, Fine never. Item 52: the Drops keys only with Drops, the
  swarm's card and screen one size with Fine and with Drops.
- **Drift's rows: Strike and Lift** (PR 161, the plan's item 43; option C of three mockups, "a
  roll of the notes", with the maintainer's fixes: bigger keys, a cap on each bar line that lights,
  a bigger Lift key named Oct ↑ (8va in the mockup), drag painting, a struck bar marked; A was two
  strips of keys under the bars, as the Synth's rows, B the picked bar's two switches; the phone's
  P1 of two, a switch and a strip as the Synth's rows on the phone, P2 the picked bar's switches
  beside the bars). Per bar, saved with the bars (not a pattern slot's), both engines:
  - **Strike**: the bar starts its notes again, even those the bar before held (at the bar line
    they fade out over Release as fresh ones fade in over Attack): a Hold progression struck every
    bar pulses.
    Everything that follows new notes follows it: Motion's **Swell** swells at a struck bar (it
    counts the bars that start a note), and Drops' **Chord** runs start there (`barChordKey()`
    names a struck bar's chord as new). A seamless loop with bar 1 struck carries nothing round
    its end.
  - **Lift**: the bar an octave up, after Octave and Voicing (so it stacks on Octave +1; the
    chord names stay the plates'). A note doesn't carry on between a lifted bar and an unlifted
    one (different pitches); two lifted bars in a row share their notes as ever.
  - **How**: `barPitches()` in `src/audio/drift.ts` is a bar's notes, voiced, lifted (the live
    engine's `driftTargets()`, the previews and the swarm's screen); `driftNoteRuns()` takes the
    marks too, a run ending at a struck bar (the export, the MIDI file's channel 3: a struck bar's
    held note is a new note). Live, `driftHold()` with `restrike` lets go of every note at a
    struck bar line and starts them again (`struckBar()`); a Lift turned on or off while playing
    applies to the bar playing at once, a Strike at the next bar line. `carriesOn()` in
    `src/lib/machines/drift.ts` knows both (the phone's dashes, the roll's lines).
  - **The roll** (`DriftPads.vue`, under the bars, captioned "Notes"; its tip, "Click a bar line: its
    notes start again", was written under the caption until item 85): a cell per bar, each held note a line across it in its plate's colour, lowest at
    the bottom, a line running across a bar line a note that carries on (cut there once struck).
    **Each bar line is a key** (`Strike bar 3`, 20 px wide to click, `aria-pressed`): a dashed
    line with a cap at its top that lights while struck (dimmed where nothing carries into the
    bar). **Oct ↑** in each bar's corner (`Lift bar 3 an octave`) lifts it: its lines move up and
    the bar has an Oct ↑ tag on its top edge; a struck bar's name ends ", struck", a lifted one's
    ", an octave up". A press sets a key the way it isn't and **a drag** sets the others of its
    kind it crosses that way, one undo step (the pointer is held); Enter or Space on a focused key
    toggles it. Rows 68 px (60 under 640 px, where 8 bars are two rows of 4); the Step Sequencer
    card is still 321 px.
  - **Saved** as `drift.strikes` and `drift.lifts` (8 booleans each; bars saved before have none).
    A progression and its dice clear them, and a progression with any lights nothing (the
    phone's stepper reads "Own"); the header's Clear pads and File → New clear them; the Song dice
    clears them with Drift following the song (they were bars 1–8's), and since item 76 **Roll a
    song in a style** strikes the song's bars A–D in some songs of the flavours that ask for it
    (Final boss 9 in 10, Uplifting 3 in 10: the recipe's `drift.strike`; docs/patterns.md,
    "Styles"); Copy → N (the phone's) copies the Lift, not the Strike. Share links
    include them.
  - **On the phone** (P1; `DriftPhonePads.vue`): beside the bars a radiogroup "Drift rows",
    **STRIKE** and **OCT ↑** ("Lift an octave"), and under the bars that row's strip, a key per
    bar shown (26 px, 22 with 8 bars in two rows), tapped or painted with a finger, one undo step: a
    Strike key draws the notes carried into its bar (cut and fresh once lit), a Lift key an arrow.
    A struck bar has a lit left edge, a lifted one Oct ↑ on its top edge. On a short screen
    **1–4 | 5–8** stays a column at the strip's left edge (a row over the bars took 20 px from the
    plates), so the plates are 84 × 84 at 568 × 320 (176 × 119 at 844 × 390, 93 tall with 8 bars);
    under 600 px both switches are narrower and a bar's name a size smaller, clipped without an
    ellipsis ("Am7" fits, "Cmaj7" reads "Cma": "Cm…" would read as C minor). Nothing scrolls at
    568 × 320, 683 × 331, 731 × 331 or 844 × 390.
  - Unit tests (`drift.test.ts`: runs cut at a struck bar, a loop's carried notes, lifted pitches,
    the chord key; `machines/drift.test.ts`: saving, older bars, File → New, Copy, `carriesOn()`;
    `export.test.ts`: channel 3). Browser tests: the roll (a click, a drag as one undo step, Enter,
    saved, a progression and Clear pads clearing them, the card's height); an export of A3 held four
    bars, bar 3 struck and bar 4 lifted (its MIDI file 57 57 69, A3 then A4 in the audio) and live
    (A3's swarm starting at Play and again at bar 3, A4's at bar 4); the phone's switch, strip and
    marks at 568 × 320 and 844 × 390.
- **Pattern Tools** are dimmed on Drift (a note says why). **The Melody Maker stays live** (its
  key and scale move the plates), with only Generate dimmed.
- **The rail**: a Drift row (its screens may shrink to 26 px and its gaps are 3 and 5 px, so it
  was still as tall as the transport and the pads beside it at 1600 px, until item 83), a cell per bar with its chord's name, the bar playing outlined
  (**where a name doesn't fit its cell**, item 37: at 8 bars a cell was about 16 px wide at 1600 px,
  room for "Am" but not "Cmaj9", which was cut; since item 83, from 1200 px, in the Song part, a cell
  is 39 px or more, so every chord with a name fits, and only a bar of notes that make none, spelled out
  ("A#·C#·D#·F#"), may not; **every bar draws its held plates as dashes** instead, lowest at the
  bottom, in their notes' colours as Drift's own bars draw them, the name on hover; `railNamesFit()` and `railBarDots()` in `src/lib/driftView.ts`, unit-tested: the row's
  width is watched and each name measured in the cells' own font, the app's since item 85, and again
  once it has loaded: until then the browser measures another's); its
  Level (38 % in a new project since item 87, 60 until then: about 4 dB softer, as it sat over everything
  else; the maintainer, by ear: "Softer"; a saved project has its own written down) and Pedals (the reverb send) and meter. MIDI learn: `drift.level`, `drift.pedals`,
  `drift.cutoff`, `drift.spread`, `drift.voices`, `drift.drift`, `drift.wave`, `drift.attack`,
  `drift.release` (68 knobs; 67 since PR 126 took PRE off the reverb; 68 again with Motion's
  `drift.motionDepth`, PR 137; 69 with Pulse's `drift.pulseDepth`, PR 138; 70 with Particle's `drift.particle`, PR 154).
- **Saved** as the snapshot's `drift` { sound: { voices, drift, wave, spread, cutoff, attack,
  release }, muted, level, pedals, length, chords: 8 bars × 6 booleans, strikes, lifts: 8
  booleans each (item 43) }, and in its `sound` a guitar's `body` (item 95, only while there is one) (`driftSnapshot()`,
  `applyDrift()`: values kept in their ranges, damaged chords nothing held). A project from
  before: nothing held, the factory sound; File → New the same. Not a sound setting: presets
  don't touch it. Share links include it. Undo covers it.
- **Drift sounds and Progressions** (PR 123, part 2; `src/lib/machines/driftPresets.ts`,
  unit-tested): while Drift is shown the headers' steppers (the transport's boxes until item 50,
  see "Sounds and Patterns") are **Sound presets · Drift**
  (Strings, Haze, Glass, Tide, Pump, Trance, and a dice "Random Drift sound"; "Drift sounds" until
  item 38) and the progressions, **Pattern presets · Drift** (Hold, Rise, Fall, Sway, Wander,
  Circle, and "Random Drift pattern"; "Progressions" and "Random progression" until item 38: a
  progression is Drift's pattern, as the other machines' patterns are theirs). A sound sets Drift's sound only (Voices,
  Drift, Wave, Spread, Filter, Attack, Release, and Motion since PR 137, Pulse since PR 138, Octave and Voicing since PR 139, Wave ↔ particle since PR 154; never its level, Pedals, mute or bars; its Pulse goes to every pattern, item 40, and a song then gives some patterns their own, the sound's name holding on each: `driftSoundKeys()`); a
  progression its bars only (Wander and Circle are 8 bars, the rest 4; the bars after its length
  emptied; Strike and Lift cleared, item 43) and picks bar 1. Progressions are written as plates (`progressionChords()`), so they
  play in any key and scale: three plates in a row are a triad, `[0,1,2]` the key's own chord,
  `[1,2,3]` a third up, `[2,3,4]` a fifth up, `[3,4,5]` a seventh up (in A minor Am, C, Em, G:
  Rise), and neighbouring triads share two notes, which carry on. **Neither plays anything**
  (item 37, the maintainer's call: no other machine's preset does; from PR 123 to 154, while
  stopped, a sound or a progression and their dice played bar 1's chord, or the picked bar's for
  a sound): the plates, the bars and the swarm's screen play it. One undo step each; a button
  is lit while Drift's sound or bars are exactly its (`driftSoundKey()`, `driftProgressionKey()`,
  compared live). A fresh page lights nothing (the factory sound isn't one of the six, and
  nothing is held). The dice: a sound (every setting within a range that keeps it a pad: Filter
  400–5000 Hz on a log scale, Attack 0.25–3 bars, Release 0.5–3; on the knobs' steps) and a
  progression (4 bars, or 8 a third of the time, starting on the key's chord, each next chord a
  neighbouring triad three times in four, else a leap, a 7th added to some, never the same chord
  twice in a row). Every sound on a four-note chord peaks between 0.27 and 0.47, Glass at 0.79 (its
  drops, brief and under the limiter; a browser test checks they're heard and under it). Counted (see "Analytics"):
  `preset/drift_sound`, `dice/drift_sound`, `preset/drift_chords`, `dice/drift_chords`.
  **The six sounds made again** (PR 159, the plan's item 41, picked by ear from an audition page
  of the app's own renders, `scripts/audition-drift-sounds/`: eight sounds, today's six as they
  were and in two or three new versions each, and two new ones; each clip Drift on Rise alone for
  4 bars, then with the Drums for 4). The maintainer's call: the six different from one another,
  using what Drift gained since PR 123, not each made to show off one feature. **Strings** (its
  Swell, and Low root: a cello under the section), **Haze** (its Wander, and Fine grains at 35 %),
  **Glass** (an octave up, Drops at 60 %, Spin every bar), **Tide** (its Sweep, an octave down,
  Low root), and two new ones in **Choir**'s and **Dust**'s places (dropped: the box holds six):
  **Pump** (Duck at 75 %, Low root: a bright pad ducking at every kick, or every beat while the
  Drums' first row is empty) and **Trance** (a 1/16 gate at 80 %, Open, the filter at 1600 Hz
  sweeping every 4 bars at 50 %). A sound sets every pattern's Pulse, so Pump and Trance pulse in
  every pattern, and Strings, Haze, Glass and Tide turn it off in every one. A project saved with
  Choir's or Dust's sound keeps it (a preset only sets settings); nothing lights for it.
  **Three more since item 95, on a guitar**: Strum, Reverse and Shimmer, the chords strummed on a heavily
  distorted guitar instead of the swarm (docs/guitar.md, "The wall"; Reverse once a bar since item 116, `body: 'backwards'`). A sound of the six puts the swarm back.
  The dice rolls the swarm only; a random progression goes with either.
- **On the phone** (PR 124, part 3, which finishes item 6; option C of three mockups: A was the
  desktop's six plates across, B a grid of a row per plate and a column per bar). **DRIFT** is a
  fourth machine key in phone mode's top bar (the keys lose their LEDs under 900 px, and under
  600 px are tighter, with a 32 px scope and no spacer, so the four fit at 568 px). While Drift is
  chosen:
  - **Pads** (`DriftPhonePads.vue`): the six plates **3 × 2 at every size** (about 180 × 120 px
    at 844 × 390, 90 × 99 at 568 × 320; 176 × 119 and 84 × 84 since item 43's strip), over the bars. As on the desktop a tap on a bar picks the
    bar the plates edit (and plays it while stopped), a tap on a plate holds it there or lets it
    go. Each bar its chord's name and its plates as dashes at its right edge; **a dash that runs
    off the edge** is a note that carries on into the next bar without starting again (the last
    bar's round into bar 1: `carriesOn()` in `src/lib/machines/drift.ts`). The picked bar, while
    empty, says "tap a plate". 8 bars are two rows of 4, or on a short screen (under 360 px tall)
    **four at a time, 1–4 | 5–8**, the half following the picked bar, so the plates keep their
    size; under 700 px a bar's number is tucked into its corner so "Cmaj7" fits. The steppers are
    Drift's sounds and its progressions (captioned Sound and Pattern since item 38, Pattern read
    Chords until then; it reads "Own" for bars that aren't one,
    "None" with nothing held), with their dice. Its Edit sheet ("Edit the bars", item 23; a row
    of its own until then): **Bars 4 | 8** (and **A–F** since item 53, A–D until item 70) and **Copy → N** (the picked bar's plates, and its Lift, into the next bar, which it picks and plays
    while stopped; `copyToNextBar()`; disabled on the last bar; one undo step; phone only for
    now). In the knobs' place, the **X/Y pad** (`DriftXYPad.vue`, the desktop's, moved out of
    DriftSound: the filter across, the spread up; one undo step a drag; the dot grows under a
    finger). The tiny pads in the top bar show the bars (each 16 / length of them, in its lowest
    plate's colour), the bar playing outlined.
  - **Sound**: `DriftSoundPage.vue` (`DriftSound compact` until item 52): the swarm's screen over one row of knobs, Swarm (Voices,
    Drift, Wave), **Tone** (Filter, Spread: the X/Y pad is the Pads page's), In bars (Attack,
    Release) and a **Mix** group (the meter, Level, **Reverb**: the rail's Pedals, its send).
  - **Key**: the Melody Maker live (its key and scale move the plates), Generate dimmed, as on the
    desktop. **Mod** (item 24; Rhythm's LFO and Noise until then): **Motion** and **Pulse**
    (`DriftModPage.vue`), the desktop's controls with keys 40 px tall (36 on a phone 320 px
    tall) and their Depth knobs, beside the **X/Y pad**, which draws Motion's path and, while
    playing, the moving dot, and can be dragged as on the Pads page. **FX** is everyone's.
    The Play view uses the same Sound and Mod pages, laid out for a tablet, with Chord on Sound
    (DriftSoundPage's `play`) and Pulse without 1/32 (DriftModPage's `play`): see "The Play view's
    pages". Since item 72 its Sound page is the screen beside the groups, without Tone and Level,
    and its Pads page has no Strike | Oct ↑ switch (DriftPhonePads' `noRows`; the bars still mark
    the notes struck and lifted): see "The Simple view, round 2". In Sunrise its screens are a mint
    tint with deeper lines, its held plates a deeper tint in a dark frame (item 72, 6B). Since item 97 its
    Reverb is on the FX page, as each instrument's Pedals, and its Mod page's keys have pictures.
  Nothing scrolls at 568 × 320 or 844 × 390 (a browser test checks). A stepper's "Random" no longer
  carries over to the next machine shown.
- Unit tests: `drift.test.ts` (the plates, their spelling, chord names, the runs, a loop's carried
  notes, the swarm), `machines/drift.test.ts`, `driftView.test.ts`, the snapshot round trip.
  Browser tests: the plates and bars (names, the rail, 8 bars, undo, saved, not a slot's, a new
  key, File → New); the export (the fade in, a note carried over the bar line, Release, the
  pitch, its stem, MIDI channel 3, a seamless loop starting at full level, a note whose fade-in
  lasts its bar heard all through it), live (plays, muted from the rail, Stop fades it, the Chord
  keyboard plays the chord, no dip at a bar line); the reverb send (no echoes, the
  stems adding up); a project from before; the dialog fitting a loop to its bars. Item 52: the
  fades dragged on the swarm's screen (edge to edge before and after, neither corner moving the other, one undo step a drag,
  saved; a click away from the corners plays the chord and makes no step); the Chord keyboard (the
  notes lit and named as voiced, Low root and an octave up, names apart, upright and across, it
  plays the chord); Pulse's screen (Off flat, a 1/8 gate's eight drops, Duck's four lit steps,
  Depth 0 flat); `driftView.test.ts` the fades, the drag, the keyboard, the names, the screen.
