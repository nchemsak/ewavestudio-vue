# The pedals

The delay, overdrive, reverb and lo-fi pedals: their switches (CRUSH, PING PONG, REV, PHONE),
the lo-fi pedal in full, and the delay's time. Moved here from CLAUDE.md word for word (PR 164,
the plan's item 47; only a note's pointer to text now in another file was changed). Read it
before changing a pedal, and update it in the same PR. CLAUDE.md ("These notes, and docs/")
lists the other files.

## Effect switches
- Two pedals have a mini toggle (`PedalSwitch.vue`, `role="switch"`, in the corner right of
  the TONE knob; greyed out while its pedal is off, like the knobs); the reverb's REV is the
  same switch (the lo-fi pedal's PHONE was until item 28, see "The tape pedal"). Saved as
  `fx.drive.crush` and `fx.delay.pingPong` (default off; a project saved before them gets off,
  not the current value). Sound settings, so presets reset them (`resetSoundToFactoryDefaults`)
  and the Sounds dice turns them on sometimes (ping-pong in 40 % of rolls with the delay, crush
  in 30 % of rolls with the overdrive). Not MIDI-learnable (they're switches, not knobs).
- **CRUSH** (`src/audio/crusher.ts`): the overdrive's driven path goes shaper → TONE → bit
  crusher → makeup → MIX. It rounds to fewer bits (quiet tails fall to silence) and holds each
  sample (a lower sample rate: aliasing). DRIVE sets how hard: 8 bits at 12 kHz to 4 bits at
  3 kHz (`crushSettings()`). After TONE, not before it: a filter after the hard steps
  overshoots them (peaks 1.26 instead of 0.83 at full DRIVE and MIX). Sample-and-hold needs an
  AudioWorklet; its processor is built from `crushBlock()` (pure, unit-tested, so it must use
  no outside names) and loaded from a Blob URL (`loadCrusher()`, once per context), so the build
  has no extra file. Live, the crusher joins once loaded (a moment after the page opens) and the
  switch crossfades it in; the export's `render()` loads it before scheduling.
- **PING PONG** (`src/audio/pingPong.ts`): the sound, summed to mono, goes into a left delay;
  its echo plays left, then crosses to a right delay (one pass of the feedback and its tone
  filter), and back: left, right, left... Each echo is as loud and as dark as the plain
  delay's same echo. The switch moves the send between the two delays, so echoes already
  ringing in the other carry on. Browser tests check the echoes' sides live (per-channel
  probes, `__channelPeaksOver`) and in the export, and that the crusher quantizes live.
- **PRE** on the reverb (a pre-delay before the convolver, PR 103, in note values since PR 104)
  **went in PR 126** (the plan's item 8, the maintainer's call: PRE, not TONE, which darkens
  the tail and is what the presets set). The pedal is three knobs and REV: DECAY · MIX / TONE ·
  REV (`'tone sw'`, REV in PRE's corner, as the delay's and the overdrive's switches). A
  project's `fx.reverb.preDivision` and `preDelay` are ignored (not saved again), and a MIDI
  link to `reverb.preDelay` is dropped on load. The Sounds dice still draws PRE's numbers and
  drops them, so every roll is the sound it was otherwise. `src/audio/reverb/preDelay.ts` is in
  git history. A browser test checks the three knobs, REV beside TONE, and that a project saved
  with PRE at 1/8 exports its reverb starting with the hit.
  **Notches and dots on the pedals** (PR 104): a knob's notch ticks and position dots are in
  dark ink on the pedals' pale faces (`--knob-detent`, `--knob-marker` and their `-on` /
  `-active` colours, set with the pedals' ink in `_themes.scss`); the panel's mint and violet
  all but vanished there. The delay's TIME keeps its own violet and yellow dots.

- **REV** on the reverb (PR 105; the plan's item after PR 104; `src/audio/reverb/reverse.ts`,
  both engines): the reverb backwards. After each hit the reverb rises instead of decaying,
  then cuts off, so the hit is "sucked into" the next one. The swell comes after its hit, so it
  needs no look-ahead: it works live, in the export, with MIDI notes and inside the reverb's
  stem (the stems still add up). The "pre-reverb" that swells *before* a hit stays a Maybe.
  - **The switch**: a `PedalSwitch` ("REV", "Reverse reverb") on the face, in the corner beside
    TONE where PRE was (PR 126; the desktop's and the phone's pedals); greyed out while the
    pedal is off. From PR 105 to 125 it was on the ribbon under the LED (option A of three
    mockups). The Play view leaves it out (PR 169, `noReverse`; TONE then in the middle of its
    row): REV's swells are the Full view's (see "The Play view's pages").
  - **SWELL**: while REV is on the DECAY knob reads SWELL (the maintainer's call) and steps
    through **Next hit, 1 step, 2 steps, 1 beat, 2 beats** (`SWELLS`; saved as
    `fx.reverb.swell`: `'next'`, `'1/16'`, `'1/8'`, `'1/4'`, `'1/2'`), one position each with a
    dot; DECAY keeps its own value meanwhile. One `<Knob midi-id="reverb.decay">` whose range
    switches, so a controller linked to DECAY sets SWELL while REV is on.
  - **Next hit** (the default): each hit's swell lasts until the next hit, round the bar's end
    (a lone hit a bar swells for the bar), swing included (`nextHitGaps()`, from the patterns
    as they are when the step is scheduled; a step's repeats share its one swell). **A hit is
    any machine's that goes through the pedals** (PR 126; until then only Rhythm's steps, so
    with Rhythm empty nothing swelled): Rhythm's steps, the steps a Bass note starts on (not
    those tied or slid into), any unmuted Drums slot's steps that play that bar (their Every,
    Chance and Ghost, item 34: `drumStepHits()`), each machine while it's unmuted
    and its Pedals is above 0 (`pedalHitSteps()` in `reverse.ts`, unit-tested; both engines,
    the export per bar with the chain's patterns). Drift has no hits (held chords). The
    engines keep one reversed impulse response per length in whole ms (`revKey()`), each
    behind a gate; a hit opens its own gate (3 ms glide) as it reaches it and shuts the others, and a convolver whose gate shuts plays on, so a swell
    already rising finishes. Live, `revForStep()` from `schedule()`; up to 10 chains, the
    longest-unused dropped. A note with no next hit swells for a beat (`FALLBACK_STEPS`): MIDI
    notes and previews while stopped (that gate is open at rest, `openRevAtRest()`; the export
    opens it at its start too, as live), the one-shot and the hit behind the Envelope card (the
    export state's `oneShot`).
  - **Fixed lengths**: one gate open all the time.
  - The impulse response is the swell's length, 20 ms to 6 s (`revIrSeconds()`; until PR 126
    less PRE).
  - **The impulse response** (`reverseIrChannels()`): smoothed noise rising from −60 dB to full
    over its length, its last 4 ms faded (no click), two channels, fixed random numbers, the
    same energy whatever its length, times `REV_LEVEL` (0.075), measured against the plain
    reverb, whose convolver normalizes its response (this one's doesn't): hits on steps 1 and
    5 at 120 BPM, REV's reverb stem 0.023 RMS, the plain one's 0.023.
  - Saved as `fx.reverb.reverse` (older projects off) and `fx.reverb.swell` (unknown: Next
    hit); a sound setting, so presets and File → New put it off; the Sounds dice turns it on in
    two of five rolls with the reverb (mostly Next hit; drawn last). MIX and TONE apply
    as to the plain reverb; DECAY's value is kept but unused while REV is on.
  - Browser tests: the switch, SWELL's values, saving and undo; the export (each swell rising
    into the next hit where the plain reverb decays, about as loud, the stems adding up; with
    Rhythm empty, into the Drums machine's next hit); live (a hit's swell stopping where the next hit would be).

## The tape pedal (named lo-fi since PR 99)
- **Named lo-fi** (PR 99, the maintainer's call: it has a vinyl mode, and "tape" reads as a tape
  delay; "Worn" was the other idea): its name on the panel, its title, its switch ("Lo-fi pedal")
  and MIDI learn's names ("Lo-fi age", "Lo-fi wobble"). The code, the CSS and the saved
  `fx.tape` keep "tape", and TAPE | VINYL is still its mode switch.
- The fourth pedal, last in the chain (`src/audio/tape.ts`, both engines; `TapeEffect.vue`):
  the synth with its drive, the echoes, the reverb and the noise layer all go through it.
  Saved as `fx.tape` { enabled, age, wobble, mode } (off, 0.4, 0.3, `'tape'`; a project saved
  before it gets it off at those values; knobs kept within 0–1, an unknown mode is tape). A
  sound setting: presets and File → New reset it (`resetSoundToFactoryDefaults`), and the
  Sounds dice turns it on in a quarter of its rolls (age 0.15–0.7, wobble 0.1–0.6, vinyl in
  30 % of them; drawn last, so every roll from before the pedal is the same sound). AGE and
  WOBBLE are MIDI-learnable (`tape.age`, `tape.wobble`, named "Lo-fi age" and "Lo-fi wobble" since
  PR 99; 33 learnable knobs then, 32 since PR 92).
- **AGE** (`tapeSettings()`): soft saturation (k from 0 to 3; a makeup gain keeps a level of
  0.4 where it was, so quieter sounds come up and louder ones are squeezed), a duller top (a
  12 dB/octave low-pass from 20 kHz down to 3.2 kHz, flat below its cutoff) and the tape's own
  noise (its gain 0.03 × age^1.5). At 0 the pedal changes next to nothing.
- **The saturation is a gain, not a curve the sound passes through**: a WaveShaper reads the
  level of the whole mix (`sidechain`) and adds to a GainNode's `gain` what makes it
  `makeup · tanh(k·x) / (k·x)` (`tapeGainCurve()`, an odd number of points, 0 at silence, so
  no offset). The mix comes out as `tanh(k·mix) / k`, a plain soft saturation, and any part of
  the mix gets the very same gain, which is what lets the export's stems still add up to the
  mix (a curve on each stem wouldn't). Both channels get one gain (the two channels' average).
- **WOBBLE**: a `DelayNode` whose time three sines move (`WOBBLE_PARTS`: for tape a 0.8 Hz wow
  that bends the pitch 1 % at full, a 0.31 Hz drift, 0.4 %, and a 7.5 Hz flutter, 0.2 %; for
  vinyl 33⅓ turns a minute, 0.9 %, and twice that, 0.3 %, no flutter), by `wobble^1.5` so the
  knob's first half stays subtle. The delay rests in the middle of its swing (4 ms at most, so
  a MIDI note is that much later while it wobbles) and is 0 with WOBBLE at 0.
- **TAPE | VINYL** (`mode`): what the noise is (hiss: white noise through 2–11 kHz; or a
  record's crackle, about nine ticks a second and the odd pop, `fillCrackle()`, over hiss at
  20 %) and how the pitch sways. The noise loops in 4 s and 11 s buffers. The crackle's gain
  is 0.3 × age^0.75 (0.15 at the starting AGE), so it's heard sooner than the hiss. **PR 97**:
  each tick is a burst of noise 0.1–0.4 ms long, falling away fast; until then it was a spike
  flipping sign every sample, all its energy at half the sample rate (about 24 kHz), at a gain
  of 0.12 × age^1.5 (0.03), so only the rare pops could be heard (the maintainer heard hiss
  and no crackle). A unit test checks the ticks' energy is in the clicks' band.
- **PHONE** (PR 132, the plan's item 14; a `PedalSwitch`, "Phone line"): the sound as a
  telephone carries it, **300 Hz–3.4 kHz in mono** (`createPhoneBand()` in `tape.ts`, both
  engines): the pedal's output summed to one channel (a GainNode with `channelCount` 1,
  `explicit`: ½ left + ½ right) through a 4th-order Butterworth high-pass and low-pass (two
  biquads at each edge, `PHONE_QS`; 24 dB an octave), crossfaded with the sound as it came
  (5 ms live), after the wobble. The tape's hiss and crackle go through a band of their own (a
  line carries them too). Linear, so the export's stems still add up (a browser test sums
  them). No makeup gain: a kick loses most of itself, as on a phone. `phoneGainAt(hz)` is the
  band's response (unit-tested). Saved as `fx.tape.phone` (older projects off); a sound
  setting, so presets and File → New put it off; **not rolled by the Sounds dice** (every
  seeded roll stays the sound it was). Not MIDI-learnable (a switch). **The switch** (the plan's
  item 28; the pedals' small toggle, `PedalSwitch`, until then, smaller and higher than TAPE |
  VINYL): the same slide switch as TAPE | VINYL (`.mode-switch.phone-switch`, one `role="switch"`
  button), PHONE over the lever over OFF, the lever up while on, the word that's set full ink.
  Where it sits: on the stomp box (the phone's FX page) beside TAPE | VINYL (`'mode sw'`, as the
  other pedals' `'tone sw'`), both upright, level; on the deck after TAPE | VINYL
  (`'age wobble mode sw'`), both upright at every width (TAPE | VINYL lay flat on a deck over
  400 px until item 28, where PHONE, as wide, ran off the deck), the deck's window and gaps
  narrower under 360 px (a phone held upright) so it fits. A browser test checks the switch (greyed out while off, beside VINYL,
  saved, undone) and an export: 110 Hz all but gone, 880 Hz kept, left and right the same, the
  stems adding up.
- **Live** (`liveEngine.ts`, the `Tape` section): the switch crossfades between round the
  pedal and through it. The noise plays only while something does: while the sequencer plays,
  and for a note played by hand (MIDI, a preview) until 1 s after it ends; then it fades and is
  gone 2 s later (`holdTapeNoise()`), so the app is silent at rest. Its buffers are made when
  the pedal is first switched on.
- **Export** (`scheduleStepSequencer.ts`): the parts' gates meet in `partBus`, which goes
  through the tape; `fullBus` gets every part whatever is rendered, for the saturation. The
  tape's noise is a part of its own, `'tape'` (a fifth stem, `..._tape.wav`, left out while
  the pedal is off or AGE is 0); it takes its random numbers last, so the notes' are the same
  with the pedal on or off. Each sway's rate is moved to the nearest one with whole cycles in
  the bars (`tapeSettings()`'s `loopSeconds`), so a loop repeats without a jump in pitch. The
  noise plays for the bars and stops there (a loop then has no doubled stretch of it where the
  tail is folded on); with the tail it fades for 1.5 s (`tapeNoise.fade`). A **one-shot**
  can't be trimmed where it fades, since hiss never does: it ends where the hit has faded
  under the hiss (the mix less the `'tape'` part, rendered with the same seed), with a 40 ms
  fade (`subtract()`, `fadeOut()` in `src/lib/export/audio.ts`).
- **The panel** (`TapeEffect.vue`): AGE and WOBBLE knobs and a little slide switch between the
  words TAPE and VINYL (a radio group; either word picks it, the lever flips it), greyed out
  while the pedal is off. Green, shaded per theme (`.tape-pedal` in `_themes.scss`). Two reels,
  or a record under its arm, turn while the pattern plays (not with `prefers-reduced-motion`).
- **Where it sits** (PR 90, option C of three mockups; A was four pedals at 87 px in the card
  as it was, too tight, B a wider Effects card that squeezed Noise and the LFO's screen): on the
  desktop a low **deck** across the bottom of the Effects card, under the three pedals and as
  wide as them (`layout="deck"`: a short footswitch and its name on the left, a window with the
  reels, the knobs, the switch, the LED in the corner). The three pedals keep their width and
  knobs, and their footswitch is a 19 px bar (75 px tall before), the name's half in the
  pedal's lighter shade (the `.module.fx .fx-pair` rules at the end of `DrumSequencer.vue`'s
  styles), so the card is the size it was. Under 1200 px (the Effects tab) the same, three
  pedals across at 120 px (about 110 under 720 px; they were one under another there). The
  phone's FX page keeps four tall pedals across, the tape as a stomp box (`layout="pedal"`;
  since PR 106 its reels or record turn in a window over its treadle, beside its name until
  then).
- **The pedals' look** (PR 99, option D1 after four rounds of mockups: A tidied the old
  layout, B three knobs in a row, C the name on a ribbon that was the switch; then C with a
  chrome stomp, hardware, or both (C3); then C3 with a rubber treadle (D1), a rocker, the app's
  cap or a hex footswitch). PR 90's pedals were squashed: TONE's caption sat between the two
  top knobs and its knob ran into their captions. Now (the `EFFECTS PEDALS` section at the end
  of `DrumSequencer.vue`'s styles, `.fx-pair.pedalboard`: the Effects card's and, since PR 106,
  the phone's FX page's, whose pedals stay tall, 236 px, with a 48 px treadle, and include the
  lo-fi stomp box; the Effects card's own rules are `.module.fx .fx-pair`), each pedal is still 183 px tall and the card the size it was
  (407 × 321 px at 1600): its **name runs down a painted ribbon** on its left edge (the pedal's
  colour, darker, light letters) with its **LED at the top**; its face has **corner screws** and
  a bevel, with **two jack sockets** on its top edge; the knobs and its mini switch sit **two by
  two, every caption under its own knob**; and its footswitch is a **ribbed rubber treadle**
  across the foot of the face. The three footswitches have names now ("Delay pedal",
  "Overdrive pedal", "Reverb pedal"). The **deck** has the same: a painted stripe across its
  left end with its LED, name and treadle, screws and a bevel. Its TAPE | VINYL switch stands
  upright, TAPE over the lever over VINYL, at every width since item 28 (until then only while
  the deck was under 400 px wide, a container query; the desktop's deck is 363–377 px), so VINYL
  doesn't run off the deck at phone width (it did at 390 px), and PHONE stands beside it. A browser test checks the captions, the ribbon, the treadles and
  the deck at 1600, 1024 and 390 px.
- **The overdrive and stems** (found while testing this, on `main` too): with the overdrive
  on, the stems don't reliably add up to the mix. Its curve turns silence into a small steady
  offset (see "Dropped after PR 30"), and Chrome renders that offset differently from one
  offline render to the next (a steady difference of up to 0.01 in some exports, a tiny click
  where a note ends in most). The tape's stems test leaves the overdrive off for that reason.
  The fix would be the odd-count curve dropped after PR 30.
- **Keep-alive in the export** (PR 91): a silent `ConstantSourceNode` (`keepAlive` in
  `scheduleStepSequencer.ts`) feeds `driveSum` and the parts' buses for the whole render. Chrome
  stops processing a node once every source feeding it has finished, at a moment that depends
  on how busy the browser is, so a delay's echoes, the reverb's tail or the tape's path could be
  cut short in one render and not another. PR 90's tape stems test then failed on the deploy's
  machine (the mix 0.07 off its stems); with one CPU core kept busy it failed in 5 of 10 runs
  before and in none of 10 after. It doesn't reach the overdrive's own nodes (above `driveSum`),
  so the overdrive's offset (below) still varies.
- Unit tests (`tape.test.ts`): the knobs' meanings, whole cycles in a loop, the gain curve,
  parts adding up through the mix's gain, the noise. Browser tests measure exports (duller,
  squeezed, hiss between hits, the pitch swaying about 1 %, the stems adding up for tape and
  vinyl, the one-shot's end) and the live path (hiss while playing, gone after Stop).

## Delay time
- The Delay panel's TIME knob picks a note division (`fx.delay.division`, default dotted 1/8,
  `'1/8.'`); the time is saved as `fx.delay.time` in seconds. With sync on (`fx.delay.sync`;
  its switch is in the commented-out Advanced menu, so only a project can turn it off), the time is the division at the
  tempo: 0.375 s at 120 BPM, the starting tempo. `src/lib/delaySync.ts` works it out (`syncedDelaySeconds`), and
  `followDelaySync()` in `DrumSequencer.vue` keeps the time in step whenever the tempo,
  division or sync changes (synchronously, so every snapshot already has the matching time).
- `applySnapshot()` recomputes the time from the division when sync is on, so a time set from
  outside (a project, a preset, a share link) can't disagree with the knob. A project saved
  before the division was saved gets the division whose time matches its saved time (within
  1%), else the default. With sync off the saved time is kept.
- `DelayEffect.vue` only shows the division and time; turning its knob emits both. It never
  sets the time or tone by itself, so loading a project doesn't change them.
