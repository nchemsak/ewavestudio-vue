# The machine rail, the views, the mixer, Play and REC

Where the big screen's views went, the machine rail and its mixer (meters, Level, Pedals, FX,
Solo, machine stems), and Play and REC with Record a take. Moved here from CLAUDE.md word for
word (PR 164, the plan's item 47; only a note's pointer to text now in another file was
changed). Read it before changing the rail, its scope and spectrogram, the cards' views, the
mixer or the transport keys, and update it in the same PR. CLAUDE.md ("These notes, and docs/")
lists the other files.

## The views (the big screen, spread around)
- **PR 108** (the plan's item 1; option A of three mockups, "the machine rail", with bigger
  screens until Bass arrives): the big screen beside the transport and the Step Sequencer is
  gone, and its views are where they mean something. No F-keys, and 1–4 no longer pick views.
  Until then (PR 70–107) it had F1 Scope, F2 Spectrum, F3 Spectrogram, F4 Tuner, the hit at rest
  (PR 94) and envelope and filter views while their knobs turned; see git history
  (`Screen.vue`, `filterView.ts`, `startEnvViz()`).
- **The rail's scope and spectrogram** (`MachineRail.vue`, `monitorViews.ts`): two small
  screens, side by side (the scope over the spectrogram until item 65, whose Chop row took a
  screen's height: see "Chop"), taking whatever height the machines' rows leave (so they shrink
  as Bass, Drums and Drift come); from 1200 px, in the Song part (item 83), under the rows and at
  least 74 px tall. Each theme's screen colours (`--mr-lcd-bg`,
  `--mr-ink`). The scope draws ~21 ms from a rising zero crossing (`risingZero()`); the
  spectrogram scrolls 60 columns a second (`SPEC_PX_PER_S`: by the time gone, so as fast as when
  it scrolled a column a frame, before item 54), 40 Hz–10 kHz on a log axis (`specRowHz()`; the old one
  squeezed the low notes into its bottom rows), each frequency in its pad's colour (see "Pad and spectrogram colours").
  They draw only while something sounds (playing, or a note in the last 1.5 s:
  `viewSource.active`); at rest the scope is a flat line and the spectrogram keeps its picture.
- **Another song empties the spectrogram** (item 109, the maintainer's note 2 after PR 229: "File > New should clear the
  image/colors in the Spectrogram"): File → New, a song opened, a file or a share link (`projectShown` in
  `DrumSequencer.vue` counts them; `clear()` in `startSpectrogram()`). What still rings of the song before isn't drawn
  into the empty screen; a song that goes on playing is. Save a copy… keeps the picture, as it's the same song. Browser
  test: "item 109: File → New, and another song opened…".
- **Their resting pictures** (item 48): until then both were empty strips until something
  played, and at a first visit the rail's top looked broken. Each now has a faint graticule
  (`GRID_ALPHA`, 0.16 of the ink, as faint as the XY view's guides), dotted: the scope's seven
  lines across, dividing it in eight, and the lines at half its reach above and below the centre
  (`scopeGrid()`); the spectrogram's lines at 100 Hz and 1 kHz (`SPEC_GRID_HZ`, `specHzRow()`,
  the inverse of `specRowHz()`), a dot every third column, drawn into each column as it scrolls
  in, so they run on under the sound and the sound covers them. Drawn once at rest, like the flat
  line: nothing more to draw each frame. Tests: `monitorViews.test.ts` (where the lines sit, and
  that they're faint) and the browser test "the machine rail: its screens draw…" (each screen
  shows its resting picture before Play, the spectrogram's never brighter than faint, and
  playing changes both).
- **The views' clock** (item 54; `src/lib/viewClock.ts`, unit-tested): everything that moves
  with the sound draws 30 times a second (`VIEW_FPS`), not on every frame of the screen (60, or
  120 on some tablets and phones): the rail's scope, spectrogram and meters, the spectrum behind
  the Filter card, the Play view's and phone mode's meters and tiny scope, the LFO's moving parts
  (see "LFO visualizer"), the Melody Maker's playhead and Drift's motion. `everyViewFrame(draw)`
  subscribes a view to one `requestAnimationFrame` loop shared by all, which runs only while a
  view is subscribed (and, as every `requestAnimationFrame`, not in a hidden tab), and gives each
  draw the time since its last (`dt`), so what moves by the time (the spectrogram's scroll) or
  falls (a meter, `fallAfter()`) keeps its speed. A view out of sight draws nothing:
  `watchOnScreen(el)` (one `IntersectionObserver` for all) tells it whether its element is on
  the screen, so a scope scrolled off, or on a page of the Play view not shown, costs nothing.
  The colours a canvas draws with are read once per theme (`themeVersion()`, which changes when
  `<html>`'s class or style does), not every frame. **At rest the clock stops**: a view's draw
  returns false once its resting picture is up (the scope's flat line, the spectrogram's last
  picture, the meters out, the Filter's spectrum faded) or it's out of sight, and once every
  view's has, no frame is asked for at all (until item 54 the views asked for 60 a second at
  rest, to draw nothing). `wakeViews()` starts it again, and each view draws once more: a note
  starting (`noteStarted()` in `liveEngine.ts`, so Play, a pad tapped while stopped, MIDI), a
  view coming on screen or changing size (the same `IntersectionObserver`, and a
  `ResizeObserver`), the window's size, the theme, the scope switched between Wave and XY. A
  view whose draw returns nothing keeps it going (the playhead, the LFO's marks and Drift's
  motion, which listen only while they move). The Play view's tiny scope (phone mode's too until
  item 62) draws its flat line once at rest (it drew 60 times a second always). The pads' light follows the steps (a class), not
  this clock, and the Generate hint waits while out of sight (see "Melody Maker"). Why 30: with
  the CPU slowed 4× (as a tablet's or a phone's), playing a song kept the computer's page 98 %
  busy at 38 fps and the Play view's 65 % (the plan's item 54); a scope or a meter at 30 a
  second still looks smooth (film is 24), and draws half as often. **A screen that can't keep up
  gets 15** (PR 201, "Smooth playback", docs/engine.md: an older iPad's was up to 150 ms late while
  its sound crackled): four or more frames in a second each over 50 ms after the one before, two
  seconds in a row (`createPace()`, `SLOW`), and the views draw half as often for a minute, then
  try the full rate again, two minutes the next time, and so on. A busy moment isn't enough, nor
  is a phone saving power, whose screen asks for 30 frames a second. Measured before and after
  (the figures in its Done row, docs/history.md): see "Measuring how hard the page works"
  (docs/checks.md). Unit tests:
  `viewClock.test.ts` (the rate on 60, 90, 120 and 144 Hz screens, `dt`, the rest and the wakes).
  Browser tests: "the views draw 30 times a second, and nothing while out of sight (item 54)"
  (the rail's spectrogram, scrolled away and back; no frame asked for at rest; Play wakes it)
  and, in the Play view, "the tiny scope draws only while something sounds" (a pad tapped while
  stopped wakes it, and it rests again).
- **The XY scope** (PR 148, the plan's item 31): a click on the scope (a `role="switch"` button,
  "XY scope") switches it between the wave and **XY**: the left channel across, the right up
  (`xyPoint()` in `monitorViews.ts`, unit-tested), each to its own half of the screen through one
  soft curve (`tanh`, `XY_GAIN` 2.5), so a quiet sound fills it and a loud one stays inside it.
  A mono sound is a line on the rising diagonal (drawn faintly as a guide, with the centre
  lines), a wide one (Unison, ping-pong, Drift's spread) a shape round it, a reverb a ball; a
  line on the falling diagonal would cancel summed to mono. Each frame fades the last (a
  phosphor's trail); at rest a dot in the middle. Its label reads "XY · L → R ↑". The engine
  splits the view tap into two analysers for it (`stereoScope` in `liveEngine.ts`; the others
  sum the channels). Which view is this browser's (`localStorage` `scope-mode`), not a
  project's; phone mode's tiny scope stays a wave. The screen is a wide strip, so shapes are
  stretched, and under 1200 px (the scope 26 px tall) flat; still mono or not at a glance. A
  browser test checks the switch, a mono sound on the diagonal and Unison off it, and that it's
  remembered.
- **The spectrum behind the Filter card's curve** (`startSpectrumUnderlay()` in `cardViews.ts`,
  FilterModule's `spectrum` prop, ShapePad's `under` slot): the live spectrum, faint, on the
  card's own 20 Hz–20 kHz log axis (`spectrumColumns()`, each column the loudest bin in its
  band), each column in its pad's colour, falling about 20 dB a second (`holdPeaks()`). It reads
  `fineAnalyser` (8192 points behind the 10 Hz high-pass), so the low end is drawn: the big
  screen's Spectrum read 2048 points (23 Hz a bin) and skipped the bottom three bins for the DC
  offset, so its curve started with a wall between C1 and C2 (`SKIP_BINS` is 1 now, DC only).
  Its loop rests while nothing sounds, once the columns have fallen.
- **The hit behind the Envelope card's curve** (PR 94's hit at rest; `drawHitUnderlay()`,
  EnvelopeModule's `hit` and `hitText`; the `THE HIT` section at the end of `DrumSequencer.vue`'s
  script): one hit of the current sound, the one-shot the Export dialog would make
  (`renderHit()` in `exportFiles.ts`, sharing `oneShotState()` with the one-shot: full
  velocity, the key's root in the pads' octave, the main wave, effects included), without the
  tape pedal's hiss, with fixed random numbers, rendered only as long as the sound can ring
  (`hitSeconds()`; 6 s at most) and cut where it fades below −80 dBFS, off the main thread
  (about 25 ms for a short hit, 350 ms for Bell). Drawn faintly, filled from the bottom in its
  pad's colour on the card's square-root time scale up to its 2.1 s (`hitHeights()`: a whole
  cycle of the note per column once a column is wider than a third of one), as tall as the
  curve's peak, so the curve you drag sits on the real hit. It shows all the time (not only at
  rest, as on the big screen) and renders again once the sound has been still for 120 ms
  (`HIT_SETTLE_MS`; one render at a time, a change during one renders once more after it);
  not in phone mode. A screen reader gets "Hit: A3 Sine, 420 ms, peak −11.7 dB" from the card.
- **The note badge** (PR 125, `NoteBadge.vue`; on the phone's Key page too): in the Melody Maker
  screen's bottom-right corner, **the note the pattern plays now, as written**: the hit under
  the playhead (`playingHit`: Rhythm's or Bass's pad, a repeat's own note), named in the key's
  spelling (`hzNoteName()` in `theory.ts`), 18 px, held until the next hit and faded once
  playing stops; while Drift is shown, **its chord** (MelodyMaker's `chord` prop, the bar
  playing's name). It's for playing along on another instrument. From PR 108 to 124 it was a
  tuner (`TunerBadge.vue`) that listened to the output, with cents and a needle: unison, FM
  and the pitch sweep led it astray, and the app is always in tune, so the cents told nothing;
  it showed MIDI notes and previews too, which the badge doesn't (nothing is playing).
- The Pitch card's sweep and the filter's response are drawn by their own cards (PR 77), which
  is why the envelope and filter views went with the screen.

## The machine rail
- **In a part of its own from 1200 px** (item 83; docs/cables.md, "The Full view in pieces"): the
  rail is the **Song** part, shown when its box is open, the page's width (`song`, `.is-part`): the
  machines' rows over the two screens at the left; Chop, the ambient sounds and the chain at the right. Closed, it isn't drawn and its screens rest. Until then it stood beside the
  transport and the Step Sequencer there, always in sight, so its machines' names and LEDs are also
  **four keys beside the pads** (`InstrumentKeys.vue`; "Show Bass", "Bass on", each with its picture
  and its meter), in sight whichever part is open. From 720 to 1199 px it is where it was, and those keys
  aren't there. **Under 720 px it's the Song tab's** (`tab`, item 112), laid out as it was, and the four keys are along the window's foot (docs/conventions.md, "Layout").
- **Room in the Song part** (item 96, the maintainer's note 2 after PR 217: "add more spacing to Song area
  for items: Level, Pedals, Steps", and for Cut, Fill, Every and Depth, whose words sat on strips 9 px tall):
  the part has the top line every part has (docs/conventions.md, "Layout"), **Mixer** at the left with its
  columns' names beside it, **Song** at the right with the pattern keys (`.mr-slots`, on a row of their own
  until then). The two knobs' columns are 42 and 46 px, so LEVEL and PEDALS stand apart; the rows are 40 px;
  **Chop's and the ambient sounds' rows are 58 px** (43 until then), their controls under their words with
  room between, and those words are 11 px. It came out of the song's cells, 178 px tall now, not 195.
  `.mr-patterns` is `display: contents` there, so its keys and its chain take places in the part's own grid.
  Under 1200 px nothing changed. A browser test measures the gap between any two of the words (at least 8 px,
  at 1600, 1280 and 1200 px) and their size.
- PR 108 (`MachineRail.vue`; `.ds-rail`, where the screen was: beside the transport under 1200 px,
  on top under 720 px). The groovebox's overview: the monitor (above), then **one row per machine**:
  its LED (a click mutes it, `role="switch"` "Rhythm on"; the Step Sequencer's dot does the
  same), its name, its **level** (a mini knob, `synth.volume` "Rhythm level", MIDI-learnable
  again: the lane's `channelVolume`, hidden since PR 92, default 0.5) and a tiny row of its 16
  steps in their pads' colours (brighter when louder), the playing one outlined.
- **"Synth" on screen** (PR 136, the plan's item 18): the Rhythm machine's row, the Step
  Sequencer's and Sound's headers ("· Synth" until item 71; its name in its colour since, see
  "The instrument shown" in docs/conventions.md), its switches' names ("Synth on", "Show Synth",
  "Solo Synth", "Synth FX", "Synth level"), the phone's machine key (**SYN**, RHY before), the
  Drums machine's notes ("Kept from Synth") and MIDI learn's names ("Synth level", "Synth into
  the pedals") say Synth, and its machine stem is `_synth.wav` (`_rhythm.wav` before). "Rhythm"
  beside "Drums" read as two drum tracks; "Melody" was turned down (it clashes with the Melody
  Maker, and Bass is melodic too). Only on screen: the code, the saved names (`rhythm` in
  `mixer` and the slots' tracks, `synth.*`) and the MIDI ids (`synth.volume`, `synth.pedals`)
  stay, so saved projects and MIDI links are untouched. It's still the DFAM-style percussion
  voice. This guide still calls it Rhythm.
- **Rhythm** (the synth lane) and **Bass** (PR 115, see "The Bass machine"). A click on a row
  (its name, `Show Bass`, `aria-pressed`, or its steps) picks the machine the pads and the
  Sound section show (`machine` in `DrumSequencer.vue`, not saved, Rhythm on a fresh page);
  the chosen row has a mint edge. The rows come from `railMachines` (`RailMachine`: steps,
  pitches, velocities, mute, level; Bass's pitches drawn two octaves up, `hueScale` 4). Each
  machine's level knob is written out once in the source (MIDI learn's ids). Drums and Drift
  add a row each (items 5–6). From 1200 px Play and REC were the rail's last row, under the chain
  (PR 149), until item 83 (see "Play and REC, Record a take"). Patterns A–F (A–D until item 70; each key in its
  pattern's colour: "Patterns A–F"; with Copy and the Song dice, item 35)
  and the chain's eight cells (16 in two rows since item 53, each with its ×N: "Longer songs") are under the rows. The screens shrink to a strip as they come (the mockups: a 46 px strip). Drift's
  row shows its chords per bar (or their plates, where a name doesn't fit: item 37).
- **Chop's row** (item 65, `ChopRow.vue`, MachineRail's `chop` slot) is under the machines' rows
  and over the patterns, an inset panel of its own: not a machine (a click picks none) and not
  part of the mixer. Its screen is under the machines' Steps column. See "Chop".
- **The song's crash and its sweep** (items 104 and 106, `SongKeys.vue`, MachineRail's `crash` slot): two small keys at the left of the patterns' row,
  so beside SONG in the Full view's Song part. A key's window opens down over Chop's and the ambient sounds' rows there, up
  over the machines in the narrower rail (`up`), whose cells are right under the key. In a rail too narrow for them (a row under
  440 px) the word PATTERN gives way, and the two keys and Copy are narrower, so the patterns keep their width. Each cell's third row has three marks now: Chop's, the sweep's wedge, the crash's. See "The song's crash" and "The song's
  sweep" in docs/patterns.md.
- **The ambient sounds' row** (item 82, `AmbienceRow.vue`, MachineRail's `ambience` slot) is under
  Chop's, over the pattern keys, whose sounds they are; the rail is 49 px taller for it. Eight keys since item 118, on a line of their own in a narrow rail. See "Ambient
  sounds".

## The rail's mixer
- PR 116 (the plan's item 4, part 2a). Each machine's row in the rail is a channel strip: its
  LED (mute), name, an **LED meter**, **Level**, **Pedals** and its steps, under a row of
  captions (`.mr-heads`: Level, Pedals, Steps).
- **Machine buses** (`liveEngine.ts`, "Machine buses"; the export engine the same): each
  machine's notes meet in a bus of its own (`rhythmBus`, `bassBus`). From it **Pedals** of it
  goes into the pedals (`driveIn`: through the drive while it's on, round it while it's off,
  crossfaded in 5 ms; then the delay and reverb as before) and the rest straight to
  `preMaster`, round them. The lo-fi pedal, last in the chain, takes both. At full Pedals (the
  default for both, and what a project from before gets) a machine sounds as it did. Rhythm's
  noise layer, which always skipped the pedals, still does (`rhythmNoise` → `preMaster`).
  Since item 65 what goes into the pedals goes through Chop first, so Pedals also decides how
  much of a machine Chop cuts (the noise layer as much as the Synth's Pedals says; Drift all
  of it: see "Chop"). Until PR 116 each note chose the drive's inputs itself (`toneOut`), so turning the drive on
  only changed the notes after it; now a note that's ringing follows the switch too.
- **The meter** (`.mr-meter`, `role="meter"`, "Bass level meter", `aria-valuenow` 0–8): eight
  LEDs, 6 dB apart from −42 dBFS, the last two (−6, −3) amber (`meterLeds()` in
  `src/lib/meter.ts`, unit-tested). Each bus feeds a small analyser (512 points; Rhythm's
  noise layer too); `machineLevel(id)` is its peak times the Volume knob. Each row's meter is a
  `LevelMeter.vue` (as the machines' Sound headers' and the Play view's are; until item 54 the
  rail had its own loop, `meterLoop`, which re-rendered the whole rail every frame): it reads
  the level on the views' clock (see "The views' clock") while something sounds (`active()`) and
  it's on screen, the lit count falling back 12 % a 60th of a second (`fallAfter()`), and only
  re-renders itself when its count changes.
- **Pedals** (a mini knob per row, "Rhythm into the pedals" / "Bass into the pedals",
  `synth.pedals` / `bass.pedals`, MIDI-learnable: 45 knobs).
- **Short titles** (the plan's item 28; they were sentences, "Drums goes through the pedals (as
  Pedals says): click to play it dry, round every pedal"): "Mute Bass" / "Unmute Bass", "Show
  Bass", "Level 60%", "Pedals 100%" (Drift's "Reverb 60%"), "FX on" / "FX off", "Solo" /
  "Solo on", "Pattern B", "Copy A", "Chain on" / "Chain off" (since item 85 "The song plays: its cells
  in turn" / "Off: the pattern showing plays over and over"), "Cell 3: B (Shift+click: back)";
  the screen readers' names stay descriptive ("Bass into the pedals"). The Level and Pedals
  knobs pop up their value over the knob while turned (`.mr-pop`, as the pedals'
  `.custom-tooltip`; `turning` in `MachineRail.vue`). Saved as `mixer.rhythm.pedals` and `bass.pedals` (0..1; a project from before: 1);
  File → New: 1. Not part of a sound, so presets leave it.
- **Machine stems** (the Export dialog's "Instrument stems" since PR 184, "Machine stems" before, `machineStems`): `_rhythm.wav` and
  `_bass.wav` (while Bass plays: unmuted, a step on; `_drums.wav` and `_drift.wav` likewise,
  and since PR 122 the dialog's hint names every machine that plays, its `machinesOn`), each that machine alone through the
  pedals (`state.machine` in `scheduleStepSequencer.ts`: the other's notes aren't played; REV's
  gates still open as in the mix), without the lo-fi pedal's noise (`tapeNoise.seconds` 0),
  which is `_tape.wav` of its own (unless the pedal stems have it). With the mix's limiter
  gains and Normalize's one gain, they add up to the mix, exactly while the overdrive and the
  lo-fi pedal are off (both bend the sum, not each machine; the dialog's hint says "nearly"
  then). The mix is rendered whenever they are.
- **In the Simple view** the Pedals knobs are on the FX page, one beside each instrument's card
  (`simple/PedalSends.vue`, item 97: docs/play-view.md, "The Simple view, tidied"), and Level is the card's stairs.
- **FX and Solo** (PR 130, the plan's item 12; option A of three mockups: B stacked the two as
  thin caps in one column, C put S beside the LED and FX as a badge on the Pedals knob): two caps
  on each row between Pedals and the steps (`.mr-fx`, `.mr-solo`, `role="switch"`, "Bass FX",
  "Solo Bass"; the row's gaps 6 px, 8 before, so the steps are narrower: about 145 px at 1600).
  **A narrow rail** (rows under 310 px, a container query on `.mr-rows`: beside the transport from
  720 to 1199 px) puts each row's meter and steps on a second line, under the name and under the
  knobs and caps (about 111 px of steps; with the caps on one line they had none at 820 px, and
  the page scrolled sideways), so the rail is 380 px tall there (328 before). **FX** is down and lit while the machine goes through the pedals as its Pedals
  says; up, it plays **dry, round every pedal, the lo-fi one too**: its bus goes straight to
  `masterGain` (`around` in `machineBus()`, crossfaded in 10 ms; Rhythm's noise layer too, Drift's
  reverb send shut), and its Pedals knob keeps its value. **S** (its letter amber while down):
  while any machine is soloed only the soloed ones are heard, a muted one stays muted, and the
  rows silenced dim (`.is-soloed-out`). `src/lib/machines/mix.ts` (unit-tested): `heard()` and
  `dry()`, which the live engine (`machineHeard()`, `machineDry()`), the export
  (`exportState`'s `pattern.active`, `bass`, `drumsExport()`, `driftExport()`, the chain's
  patterns, and `dryMachines` in `scheduleStepSequencer.ts`: `dryAround`, `noiseAround`, gates of
  the dry and noise parts straight to the master) and REV's hits (Pedals 0 while dry) read
  instead of the mutes. Previews, MIDI notes and auditions follow the mute only, not a solo.
  **Rhythm's mute now applies to the export** (its notes went into the audio and MIDI files even while muted until then;
  the other machines' mutes always applied). Saved as `mixer.fx` and `mixer.solo` (`{ rhythm,
  bass, drums, drift }`; a project from before: FX on, nothing soloed; File → New the same); not
  a sound, so presets leave them; each click is an undo step. Not MIDI-learnable (switches), not
  on the phone's pages (phone mode plays them as set). Browser tests: the caps, saved, undo,
  File → New; an export with Rhythm dry (its stem silent after its last note while Bass rings,
  the stems adding up), Bass soloed (Rhythm out of the mix and the MIDI file), live (a solo of an
  empty machine is silence).
- **Bass in the MIDI file** (`bassEvents()` in `src/lib/export/midi.ts`, unit-tested): on MIDI
  channel 2, from `bassPlan()`: each note as long as it's held (tied or slid into the next
  steps), a slide's new pitch a new note from the step it arrives on, velocity × 110, Accent
  at 127; with the chain, each bar's pattern.
- Browser tests: the meters light while playing and go dark when muted, Pedals saved and an
  undo step; an export with Bass at no Pedals (no reverb in its stem, Rhythm's ringing), the
  machine stems adding up to the mix sample for sample, Bass's notes on channel 2.
- Unit tests: `bass.test.ts` (the plan, timing, the note's shape), `bassView.test.ts`,
  `slots.test.ts` (the Bass track). Browser tests: the rail picks Bass, its pads and toggles,
  saved, undo; Bass alone in the export at its pitch, live, a slide that doesn't start again,
  muted from the rail; slots and a project from before.
- **A pattern's own mix** (item 73; docs/effects.md, "A pattern's own pedals and mix"): with
  JUST B on, the mixer's Level, Pedals and FX are pattern B's own, and a tag in B's colour,
  **B ONLY**, sits over the mixer by STEPS (`.mr-own-tag`) while B shows; a pattern key whose
  pattern has its own has a dot of its colour at its top-left corner (`.mr-own-mark`). Mute and
  Solo stay the song's.

## Play and REC, Record a take
- PR 149, the plan's item 32: three rounds of mockups. Round 1: a ring of 16 LEDs round Play, a
  window with the live wave, the logo's sun pulsing on the beat, with REC beside, under or in the
  top bar. Round 2, after the maintainer's notes: a disc in a bezel, rubber keys, a neon ring, a
  capsule; **E, the rubber keys**, was picked as the most like the rest of the app. Round 3: E
  with Play as a long key under the rail's chain.
- **The keys** (`TransportKeys.vue`): Play and REC are rubber keys in the pads' material, on a
  5 px lip, sinking while held; Play stays down while playing (3 px). **They're in the transport's
  row, at its right end, at every width** (REC 50 × 58 px, Play 128 × 58 with its word, ▶ PLAY /
  ■ STOP), and since item 92 **Loop | Song** right before Play (`TransportKeys`' `plays` slot: docs/patterns.md,
  "Loop | Song"); under 1200 px the keys fill the card's width: **from 720 px two even
  rows on one grid** (item 112), Loop | Song and Roll a song over REC and Play, the widest; under 720 px Loop | Song, Play and REC, then Roll a song under them (on two lines where one wasn't enough until then). From PR 149 until item 83 they were the rail's last row from 1200 px, Play a long key
  under the chain (`long`, MachineRail's `transport` slot, both gone): the rail is a part that can be
  closed since, and Play has to be there whichever part is open. (Where the page has moved down past
  it to show a part, in a window lower than the page, a second Play shows over the boxes: "The Full view
  in pieces"; in a small window Play itself is at the foot, beside the instruments, item 120.) Play's green LED (top
  left) blinks on each beat's step (`currentStep % 4 === 0`, as the pads light: up to 100 ms
  early); REC's red LED blinks while armed (steady with `prefers-reduced-motion`) and stays lit
  while recording, and REC reads **REC**, **ARMED** or the take's time (`0:42`). While
  recording, the Play key glows from inside and the **sun** (the logo's, a striped disc) sits in
  its middle with a dark Stop square on it, swelling on each beat and a little more on the bar's
  first (not with reduced motion). REC's accessible name stays "Record a take" (`aria-pressed`
  while armed or recording); a hidden `role="status"` says "Recording armed", "Recording",
  "Finishing the take", "Take saved: …". Phone mode keeps its own Play in its top bar (in this one's
  rubber and green since item 85, as the Simple view's) and has no REC yet (desktop first).
- **Play with nothing to play** (item 85): in an empty project (no step on in any pattern, no chord and
  no ambient sound: `nothingToPlay` in `DrumSequencer.vue`) Play was silence, with nothing to say why.
  It still starts, so a pad tapped is heard, and a notice says "Nothing to play yet. Tap a pad, or roll a
  song." (`ShareNotice.vue`, in every view): words only, which let a tap through to what's under them. It
  goes with the first pad, with Stop, or after 8 seconds. Not for a pattern cleared while it plays.
- **Play lit** (item 71, the maintainer's 2, way B of three mockups): Play's word and ▶ in the
  LEDs' green (`--hw-led`), glowing, a thin ring of it round the key and a soft glow outside
  (stronger while it's down), so Play is the first thing the eye finds. In the LEDs' colour, not
  the accent: Play doesn't make something (docs/conventions.md, "One accent, one job"). The
  others were a bigger key (A) and Play in a place of its own over the rail (C).
- **Roll a song** (item 50, option A of three mockups): a third key **between REC and Play**,
  the same rubber, ringed in the accent (it makes something), the die beside "ROLL A SONG"
  (TransportKeys' `song`; 58 px tall, as they are). It rolls every machine's sound and pattern, then a song from them (see
  "Roll a song"). From 1200 px the display is between the knobs and the three keys (item 83); under
  it, beside the rail (720–1199 px), it's on a row of its own over them (item 71), and the card is
  as tall as the rail beside it (see "The transport's display").
- **Record a take** (`useTakeRecorder.ts`, `src/audio/take.ts`, unit-tested): REC arms; the
  take starts on the next bar's first step: at Play (whose first bar starts at once) or, while
  playing, at the next bar line (`onBarStart(time)`, the engine's bar time, which it now passes;
  `take.barStart()` after the chain and the bar queue). REC while armed disarms; REC while
  recording ends the take at once, playing on. **Stop** ends it once the tail has faded: after
  the last chunk over −80 dBFS, 0.4 s under it (`tailEnd()`; a chunk's level is half its peak to
  peak, so the overdrive's steady DC offset counts as silence), at most 12 s; Play again before
  then ends it at once. It follows `isPlaying` (a `sync` watch), so every way of stopping (Space,
  File → New) counts. About **20 minutes** at most (`TAKE_MAX_S`, about 460 MB of samples at
  48 kHz): the take ends itself, playing on. **What it records**: the engine's `output` (after
  the limiter, what the speakers get), both channels, through a tiny AudioWorklet
  (`takeProcessorSource()`, from a Blob URL as the bit crusher's) that starts on the frame it's
  given (the bar's time plus the limiter's look-ahead, `outputDelay()`), interleaves and posts
  chunks of 4096 frames with their level; its output goes to a silent gain so it's pulled. So
  everything heard is in it: knob moves, mutes, solos, slots, the chain, MIDI notes, previews,
  presets clicked. Not saved, not undone, not in the project. **The file**: 32-bit float stereo
  WAV at the context's rate, its last 10 ms faded, written as `wavHeaderFloat32()` and the
  chunks (never copied into one buffer), downloaded as `Project_120bpm_Amin_take1.wav`
  (`takeName()` in `names.ts`, numbered from 1 each visit). Without AudioWorklet, REC is greyed
  out. Counted as `export/take` (see "Analytics"). Unlike Export audio, which renders the settings
  as they are when it's pressed, a take is the sound as it was played.
- Unit tests (`take.test.ts`: the worklet's own source run in a fake worklet scope, starting on
  its frame, its chunks and their level; the tail's end; the time; the fade across chunks; the
  header; the name). A browser test: the keys' places at 1600 and 1024 px, over the pads and at the
  transport's right end; armed then Play, a
  take whose first hit is at its start and the next bar's 2 s later to 3 ms, ending once the
  hit has faded; armed mid-bar while playing, starting on the next bar's first hit, and REC
  ending it while playing goes on.
