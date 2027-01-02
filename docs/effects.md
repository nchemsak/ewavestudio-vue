# The pedals

The delay, overdrive, reverb and lo-fi pedals: their switches (CRUSH, PING PONG, REV, PHONE),
the lo-fi pedal in full, and the delay's time; Pump, which dips on the kick (item 105); Chop, a pedal in the rail (item 65);
the ambient sounds, in the rail too (item 82); and a pattern's own pedals and mix (item 73). Moved here from CLAUDE.md word for word (PR 164,
the plan's item 47; only a note's pointer to text now in another file was changed). Read it
before changing a pedal, and update it in the same PR. CLAUDE.md ("These notes, and docs/")
lists the other files. MASTER, in the Pedals card's header, isn't a pedal: it's on the whole
mix before the limiter (docs/engine.md, "The master switch", item 68). **The card and its tab are
called Pedals since item 85** (one name for each thing: the box from item 83 already was); Effects
until then, as in most of these notes.

## Effect switches
- **ON / OFF by each treadle** (item 71, the maintainer's 8, way A of three mockups, "as a real
  pedal's"): the footswitches say they turn a pedal on and off, printed on the pedal (a
  `::after` on `.footswitch`, so it takes no click and no screen reader reads it twice: the
  treadle's name is "Delay pedal"...). On the Full view's pedals "▲ ON / OFF ▲" under the treadle
  (the ink's colour; there's no room over it), on the lo-fi deck "ON/OFF" under its treadle;
  on the phone's and the Simple view's taller pedals "▼ ON / OFF ▼" over the treadle,
  under the lo-fi stomp box's ("▲ ON/OFF ▲", between its screws: its reels are over it). All 10 px
  as drawn since item 85 (6.5 and 7 on the Full view's until then).
  B was a hint while every pedal is off, C
  ON and BYPASS on either side of the LED.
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
- The last pedal in the chain (`src/audio/tape.ts`, both engines; `TapeEffect.vue`):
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
  seeded roll stays the sound it was). Not MIDI-learnable (a switch).
  - **It's a small telephone printed flat on the pedal, to press** (item 119, the maintainer's note 5 after PR 238: "make the phone image on the lo-fi pedal a little
    smaller and also design it in a way that makes it look like it is a part of a physical pedal, rather than just an icon on a computer screen"; of three in
    `scripts/mockups-238/` they took B's drawing, "but I don't like the button and metal nut that surrounds the phone. Can we try that phone logo just flat on
    the pedal without the circle and nut border?"; A was a handset in a slot, C the whole telephone on a plate). One cream shape with a thin dark edge,
    as the pedal's own print, no shadow, no key or ring round it, the dial a hole in it. **On**, it's lit from behind and its handset is up and tipped; the pedal off,
    it stays solid and is only duller (it went see-through before, which nothing printed does). 38 px on the deck, 58 in the Simple view, 76 % of its place on the stomp box;
    between VINYL and the deck's screws. What says it can be pressed, the switch and the narrow deck are as below.
  - **It was a red telephone** until then (item 117; B of three, the maintainer's note 5 after PR 234: "an image that looks like an
    old telephone that you click on and it goes to on and off … the handset either lifted up or down"; A was a black one on a
    cream cap, C a candlestick one). By itself, no cap round it, so three things say it can be pressed: the pointer's hand, the
    handset lifting a touch under the mouse, and the whole of it sinking as it's pressed. On, the handset is off its
    hook with sound coming out of it and its light is lit. An inline drawing in `TapeEffect.vue` (`.tel`), 58 px on the deck,
    84 in the Simple view, as wide as its half of the stomp box on a phone (where the pedal's own light is enough, so it
    has none). The same red in every theme. On a narrow deck (a phone held upright, in the
    Full view) the reels' window goes, as there's no room for both. Still one `role="switch"`, "Phone line". With reduced motion it's just up or down.
  - **The switch** it was (the plan's
  item 28; the pedals' small toggle, `PedalSwitch`, until then, smaller and higher than TAPE |
  VINYL): the same slide switch as TAPE | VINYL (`.mode-switch.phone-switch`, one `role="switch"`
  button), PHONE over the lever over OFF, the lever up while on, the word that's set full ink.
  Where it sits: on the stomp box (the phone's FX page) beside TAPE | VINYL (`'mode sw'`, as the
  other pedals' `'tone sw'`), both upright, level; on the deck after TAPE | VINYL
  (`'age wobble mode sw'`), both upright at every width (TAPE | VINYL lay flat on a deck over
  400 px until item 28, where PHONE, as wide, ran off the deck), the deck's window and gaps
  narrower under 360 px (a phone held upright) so it fits. Browser tests: the telephone (its handset at rest, under the mouse and
  on; inside the deck and clear of VINYL from 1600 to 360 px), and the switch (greyed out while off, beside VINYL,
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
  the pedal is off or AGE is 0); it has random numbers of its own, so the notes' are the same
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
  then). **Since item 83**, from 1200 px, the Effects card is a part of its own, **Pedals**, the page's
  width: the three pedals and the deck in one row, the deck level with their middle, all 1.32 times as
  large (docs/cables.md). **Since item 116** the two decks, lo-fi over pump, are together exactly as tall as the three pedals beside
  them, with the gap that's between those (the maintainer's note 9d after PR 233; they were 64 px of 183, and floated in the middle), and
  **their names are halfway from ON/OFF to the deck's foot**, a size larger, at every width ("can the label be lower"). "Not the
  song's" under lo-fi fits that gap.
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
  tempo: 0.5 s at 90 BPM, the starting tempo since item 99 (0.375 at 120 until then). `src/lib/delaySync.ts` works it out (`syncedDelaySeconds`), and
  `followDelaySync()` in `DrumSequencer.vue` keeps the time in step whenever the tempo,
  division or sync changes (synchronously, so every snapshot already has the matching time).
- `applySnapshot()` recomputes the time from the division when sync is on, so a time set from
  outside (a project, a preset, a share link) can't disagree with the knob. A project saved
  before the division was saved gets the division whose time matches its saved time (within
  1%), else the default. With sync off the saved time is kept.
- `DelayEffect.vue` only shows the division and time; turning its knob emits both. It never
  sets the time or tone by itself, so loading a project doesn't change them.

## Pump
- **Pump** (item 105, the maintainer's note 14 after PR 224: "everything dips on the kick"): the fifth pedal
  (`PumpEffect.vue`, `src/audio/pump.ts`). **Everything but the drums** dips on each kick and comes back before the next: the Synth and
  its noise, Bass, Drift, and what comes back from the delay and the reverb. On or off, and **Amount**, how far down
  (`pump.amount`, MIDI-learnable).
- **Planned from the kick, not heard from it**: the kick is Drums' **first row** (`pumpHits()`), as for Drift's Duck. So it's on
  time, and the same live and exported. Chance and Every count, a swung kick's dip is late with it, and the chain's bars each
  have their own kicks. **A kick that's muted still pumps** (a "ghost kick"); **a pattern with none doesn't**, and the deck says
  "No kick here: Drums' first row". Down in 4 ms, back within nine tenths of a beat, or just before a nearer kick.
- **The shape is Steady** (`pumpRise()`, x to the 1.6): picked by ear of three on a listening page (`scripts/audition-bass-105/`);
  Late rushed back at the end, Snappy was back halfway.
- **One moving source feeds every gain it dips** (`createPump()`), so the parts move together and an export's stems still add up
  to the mix. It starts the first time it's needed, so a song without Pump has none of it.
- **Where** (look A of two mockups; B was a switch on the rail's mixer): a low deck under the lo-fi's in the Pedals part, blue
  (`--pedal-pump`), as wide, with a picture of a bar of it and what it does in words. **The picture fills its window** since item 116 (a low AMOUNT
  had left the lower half empty): it dips further on the screen than in the sound (the cube root of how deep), filled under it to the foot. In the Simple view it's the fourth pedal
  across, narrower, lo-fi's deck still under them; on a phone the fourth of five. The two decks share `deckPedal.css`.
- **Saved** as `fx.pump` { enabled, amount }, only once it's been used, so a project from before has it off at 60 %. **A pattern
  can have its own** (below). It's the song's, not a sound's: picking a Synth sound, or the sound die, leaves it.
- **Pump and Drift's Duck** (docs/drift.md, Pulse): Duck is the same dip on Drift alone. Both can be on by hand, and then Drift
  dips twice. Roll a song never does that: where a song pumps, Drift's Pulse isn't Duck (`songPulse()`, `rollStyledSong`).
- **Pump and Chop** (the maintainer: "Does pump also overlap some of the usage that the CHOP CUT patterns … Or will they work well
  together?"). They don't do the same: Chop cuts on a grid, every 16th or 8th or a trance pattern, hard on and off, the whole
  mix with its drums; Pump follows the kick, once for each, smoothly, and leaves the drums alone. They work
  together (Chop comes first, then the pedals). 1/16 and 1/8 left Chop's list all the same in item 115 (the maintainer's pick),
  and Trance stays.
- **Roll a song** sets it in every song: on in three kinds (docs/patterns.md, "Styles"), off in the others.
- Tests: `pump.test.ts` (the dip and its way back, kicks close together, swing, Every, no kick), `ownSoundState.test.ts`; in the
  browser "item 105: Pump…" (the deck, a pattern's own, undone; the export's dips, its drums and stems; live) and "item 116: lo-fi and
  pump…" (how tall, their names, the picture).

## Chop
- **Chop** (the plan's item 65, the maintainer's 6 after PR 175): a pedal that cuts the
  whole mix in time, before the other pedals. Not the turned-down slicer (a live input chopped
  by the pattern, docs/plan.md); near the Maybe "Horizon", but in time and in the export.
  Settings in `src/lib/machines/chop.ts`, the sound in `src/audio/chop.ts`, the row in
  `ChopRow.vue`.
- **Picked by ear** from an audition page of the app's own renders (`scripts/audition-chop/`:
  `render.cjs` sets the project's `chop` group and exports with the app, `make_page.py` builds
  the page). The maintainer's picks: all three gates (1/16, 1/8, Trance), **Before** the other
  pedals (After, which cut the echoes and the reverb too, was the other), two stutters of three
  (Roll and Scatter; the dropped A repeated a bar's last beat's first 16th four times), all three tape stops (Stop, Brake, Spin), neither "one at a
  time" nor "a program" (so a Cut and a Fill side by side), and the name **Chop**.
- **Where**: the maintainer's worry, "there really isn't any room in the FX section for another
  pedal". Mockups of three places (the transport, a strip in the Effects card, a row in the
  rail), then two rail rows; **C1** picked: **a row of its own under the rail's four machine
  rows** (from 1200 px beside them since item 83, at the top of the Song part's right side), set apart from them (an inset panel of its own) as the patterns are, and not a
  machine (a click on it picks none; it isn't a fifth row of the mixer). From the left: the **Chop** toggle (a cap
  with its LED, as Song's, where the machines' LED and name are), **Cut** and **Fill** (windows
  in the LCD colours of the headers' preset steppers, each opening a list of its own (Fill's
  eight since item 101, Cut's five since item 115) with a word or two on each; ← → on a window steps it, ↑ ↓ move in the list, Esc or a click elsewhere
  closes it; it opens upwards where the window ends too soon under it, item 83; with Chop off the windows fade, but a list opens solid and on top: item 74, note
  6b, as it faded with its window it was see-through and under the things nearby; faded to 0.7 since item 85, as a window
  still says what it's set to, 0.45 until then), **Every** (a cap: 1, 2, 4, 8 bars and At change, item 75; Shift+click back) and **Depth** (a mini knob,
  `chop.depth` "Chop depth", MIDI-learnable), and **a small screen** (under the
  machines' Steps column until item 83): the bar, its open parts high and its shut parts as low as Depth
  leaves them, Scatter's, Skip's and Spread's repeats as ticks (`cutRepeats()`), the fill over the bar's end (a roll's slices, a
  stop's falling speed), a dash a bar of the fill's cycle (the fill's bar lit, the short roll's
  halfway, the bar playing bright) and the playhead. Under 1200 px, where the rail is narrower
  (a container query on `.chop-box`, 340 px), it takes two lines (toggle, Cut and Fill; the
  screen, Every and Depth), 67 px tall, 43 px on one line. To make room the rail's scope and
  spectrogram are **side by side** now, not one over the other (the rail is about 44 px taller
  under 1200 px, as mocked). Its four captions are on one line since item 85, each column as wide as its
  longest word at 10 px (Cut's window 46 px for SCATTER, Fill's 34 for BRAKE, EVERY and DEPTH 29; 48, 48,
  20 and 22 until then), so the screen still starts where the machines' steps do. In the Song part, from
  1200 px, the row is 58 px tall and its words 11 px since item 96 (docs/rail.md, "The machine rail").
- **The Cut list is Off, Skip, Spread, Scatter and Trance** (item 115, the maintainer's note 1 after PR 232: "The CHOP CUT section is now
  missing all the glitchy stuff I liked and kept all the stuff I was questioning"; "Cut list: Trance only"). Item 105 had taken the wrong
  ones out: "I know some definitely do not like SKIP SPREAD and SCATTER" was read as a dislike, and meant that these don't do what
  Pump does. They're back, first in the list and in Roll a song (Jersey's Skip, Garden's and Hyperpop's Scatter and Spread; Cut-up's
  Scatter all through, out of the list since item 94), and **1/16 and 1/8 are off it** (`LEFT_OUT`, `cutsOffered()` in
  `machines/chop.ts`). A song saved with one of those two still opens, plays and exports with it, and has it in its list, last, until
  another is picked; no song was ever changed, as what's saved is the cut's name. A new song's Cut is **Scatter**, to be switched on.
- **Cut**, through every bar (`gateWindows()`): **Off**; **1/16**, open for the first half of
  each 16th (2 ms edges); **1/8**, open for 60 % of each 8th (12 ms edges, softer); **Trance**,
  runs of open 16ths (`TRANCE`, 1 0 1 1 0 1 0 1 1 0 1 1 0 1 1 0; 3 ms edges, shut 4 ms before
  the next step); **Skip** (item 79), the gate open but now and then (a beat in four) the
  beat's 2nd or 3rd 16th plays the one before it again, a record catching; **Spread** (item 79),
  Scatter's beats (the same a beat in three, the same seed) but gentler: the beat's first 16th
  twice, or its first 8th twice (never Scatter's 32nds); **Scatter**, the gate open but a beat in
  three (seeded by the bar and the beat, `barRandom()`, so live and the export agree) repeats its
  first 16th, 32nd or 8th through the beat (never the first beat of all, a beat a stop comes back
  on, or a beat inside the fill; Skip and Spread neither). Every cut follows the swing
  (`stepTime()`, as the notes do). The three stutters' repeats are one list, `cutRepeats()`,
  which the plan and the screen both read.
- **A gentler Cut** (item 79, the maintainer's note 3 after PR 196: Scatter is a lot; "beside
  Scatter, not instead of it", as agreed in the review). Picked by ear from an audition page
  (`scripts/audition-sounds-79/`, the app's own renders of three songs with each): **Skip**
  (A), **Drop-out** (B, a 16th or an 8th gone silent now and then: dropped) and **Spread** (C);
  the maintainer kept A and C. In the list between the gates and Scatter, from gentlest to
  most. In Roll a song, Jersey has Skip (item 87) and Hyperpop's build Spread, beside Scatter (item 101).
- **Fill**, at the end of every 1, 2, 4 or 8 bars (`barMove()`, `moveStart()`): **Roll**, the
  last half bar from beat 3: its first 8th twice, its first 16th twice, then its first 32nd to
  the bar line (with Every 2 or more, a **short roll** halfway: the last 8th repeats its first
  32nd); **Climb** (item 94), the last half bar: its first 16th eight times, each played a little faster and so
  higher, an octave up by the last (`climbRate()`); **Stop**, a tape stop over the last beat (the speed falling evenly to nothing);
  **Brake**, a sudden one over the last 8th (the speed falling fast at first); **Spin**, a stop
  over the last beat, then the next bar spins back up over an 8th. A stop's head fades out over
  its last fifth; the next bar starts on the other head. The fill takes the gate over (open);
  a trance run that ends within 5 ms of it runs into it. **Echo out** (item 101): the music stops at beat 3, whose first
  dotted 8th is heard, then comes back a dotted 8th later each time and softer (`ECHOES`): at 60 and 38 %, then once more
  at 22 % under the next bar's first beat, as the music comes back. **Half speed** (item 101): the whole last
  bar at half its speed, so an octave lower and only its first two beats, and the next bar as it is.
- **Echo out and Half speed** are the maintainer's note 12 after PR 220 ("In CHOP, add another new fill"): two of four
  heard on item 101's listening page (`scripts/audition-songs-101/`); the others, Freeze and Triplets, were left out.
  Half speed and Triplets had been heard once before, beside Climb. Echo out reads one short slice of the tape again and
  again on one head (`PlanBuilder.echo()`) while the other brings the music back at the bar line, so the last echo and the
  music sound together, and a Cut of the next bar leaves that first beat alone (`ringing`). The window
  reads **Echo** and **Half** (`chopFillWindow()`), as it's 34 px wide under 1200 px; the list and the key's name have the whole words.
- **Climb** is the maintainer's note 8 after PR 214 ("Add 1 more fill for the CHOP section. Present some
  options"): one of five heard on that review's page (`scripts/audition-notes-214/`; the others Rewind, Half
  speed, Gap and Triplets), marked as the pick there since **none of the four fills builds up**: a roll repeats, the three stops fall. It lifts into the next part, so it's best with At
  change. A read head that gains on the tape plays it higher: each slice is one straight line of its lag
  (`playAt()`), so it costs what a roll does. At a tempo too slow for the heads' tape (`CHOP_BUFFER_S`) it is the
  short roll, as the roll is.
- **At change** (item 75, the maintainer's note 6, B: Every's fifth step, accepted with look B):
  the fill on the last bar before the chain moves to another pattern, and on the song's last
  (round again after it). A repeated cell (A ×4) gets one, on its 4th bar; A ×4 followed by
  another A cell gets none there. With cells marked (below), only the marked cells' changes.
  With Song off there's no change, so no fill; the Cut still plays. Saved as the word
  `'change'` in `every`. The cap reads **Chg** on its 20 px cap and **At change** where the unit
  shows (the row's two lines under 1200 px); the screen draws a change's fill while stopped and,
  playing, the fill only on a bar that ends one, one dash for its cycle.
- **Chop in the song** (item 75, note 6, A; look B of three mockups, the maintainer's pick: A
  was a Chop key under Chain that turned the cells' clicks into marks, C a ✂ in each cell's
  corner): **a third row on each chain cell** (`.mr-link-chop` in `MachineRail.vue`, 8 px, under
  ×N), a click marking the cell (a cut edge, a white zigzag, on a dark band; unmarked, the edge shows
  only with the mouse over its cell or the keyboard on it since item 85, faint on a touch screen and
  on every cell until then; dim while Chop is off, its title saying so; none on an empty cell). **With no cell
  marked, Chop plays everywhere**, as before; **with some, Chop (its Cut and its Fill) plays only
  in those**, each time the cell comes round: a cell, not a pattern, as a pattern can repeat
  with Chop and without. A cell emptied keeps its mark hidden, as its ×N is. **With Song
  off, Chop plays everywhere.** Room for it: each cell's letter row is 16 px (18 before) and
  its ×N row 11 px (13), and the rail's gaps 6 px (8), so the rail stayed as tall as the pads beside
  it from 1200 px (until item 83), its scope 34 px tall (the mockup let the scope
  shrink to 26 px, which squashed the XY view: a browser test caught it); under 1200 px the
  rail is 2 px taller.
  - How: `chopSongBar(chain, repeats, marks, pos)` in `src/lib/patterns/slots.ts` says, for the
    song's bar at `pos`, whether Chop plays there (`on`) and whether the bar ends a change
    (`change`); `chopSongBars()` the same for each bar of the song. `chopMoves(chop, song)` in
    `src/lib/machines/chop.ts` turns Chop's settings and that into the bar's Cut and Fill
    (nothing where Chop is left out; At change, the fill only on a change), which
    `chopBarPlan()` lays as ever. **Live**, DrumSequencer's `chopSongNow` (the chain's cell and
    repeat, set by `chainBar()` at the bar line before Chop's plan is built) through the engine's
    `chopSong`; the **export** of the chain, `state.chopSong` (one per bar, from `exportChain`),
    the same plan on all three choppers and every stem, so **the stems still add up**. An export
    of the pattern showing has none (as with Song off).
  - **Saved** as `patterns.chainChop` (16 booleans, only once one is marked; a project from
    before, none). Each click one undo step; counted `song/chop_mark`. A new song (the Song dice,
    Roll a song) clears the marks; File → New too.
  - **Roll a song in a style** (item 76) sets Chop in some songs, off in the others, and marks
    where it plays: a fill At change at two of the song's turning points at most (the drop, into
    a breakdown, the intro's end...), or a Cut in the build alone; Cut-up scatters all through
    (the maintainer: "It usually works better as an emphasis in a song, not as an overused effect
    that repeats 10x per song"; docs/patterns.md, "Styles").
- **How** (`src/audio/chop.ts`): a chopper is two read heads (a `DelayNode` and a gain each)
  summed into a gate (a gain), and Depth mixes that with the sound as it comes (`wet` Depth,
  `dry` 1 − Depth). A head at delay 0 plays the sound as it comes; a stutter reads from further
  back each time round, the heads taking turns so a jump always happens on the silent one (3 ms
  crossfades); a tape stop grows the playing head's delay as `setValueCurveAtTime` (lag =
  ∫(1 − speed): linear `dur·u²/2`, brake `dur·(u − (1 − (1 − u)³)/3)`, the spin back
  `spin·u(1 − u)²`). The heads read up to 3 s back (`MAX_LAG_S`: a roll's last repeat at
  40 BPM; slower, a roll is the short one). Each bar's plan (`chopBarPlan()`, pure) is laid as
  automation, carrying where the heads are (`ChopHeads`) from bar to bar. All of it is linear
  in the sound, so **the export's stems still add up**.
- **Before the pedals; each machine's Pedals decides**: what each machine sends into the pedals
  (the rail's Pedals, "The rail's mixer") goes through the main chopper, then into the overdrive
  (`driveIn`), so a machine at Pedals 0 is not chopped. The Synth's noise layer, which skips the
  pedals, goes through a chopper of its own, as much of it as the Synth's Pedals says. Drift
  skips the overdrive and its Pedals is a reverb send, so its chords go **all of them** through
  a third chopper, then to the dry part and the reverb's send as ever. A machine whose **FX is
  off** goes round it with the other pedals. All three lay the same plan.
- **Live** (`liveEngine.ts`, "Chop"): it cuts **only while playing** (it's in time with the
  bars): Play wakes the choppers (their heads made the first time and fed) and brings the wet
  up; each bar's plan is laid as its first step is built, its bars counted from Play (so Every
  4's fill is the 4th bar heard). A change to Cut, Fill or Every is heard from the next bar;
  Depth at once (5 ms). Off or Stop: the wet goes down in 5 ms, and 80 ms later the heads are
  put back and no longer fed, so a stopped app or Chop off costs nothing.
- **Export**: the same plans, every bar from the export's start (as live from Play), on all
  three choppers and every stem; only while Chop changes the sound (on, Depth above 0, a Cut or
  a Fill: `chopActive()`). **Not in a one-shot** (one note, no bars).
- **Saved** as the snapshot's `chop` group: `{ enabled, cut, fill, every, depth }`, default
  off, Scatter (1/16 until item 115, when that left the list), Roll, 4, 100 % (switched on, it chops at once). A project from before has it off;
  File → New too. It's the project's, not a sound's or a pattern's: presets, the dice, Roll a
  song and styles leave it, and a pattern switch doesn't change it. Each change is one undo
  step. A value that isn't one of the lists' is its default; Depth is clamped to 0..1.
- **Counted** as `tool/chop` (switched on, once a visit). Only in the Full view's rail for now:
  the Play view and phone mode don't show it, though a project with it on plays chopped there
  (the phone's catching up is item 62).
- Tests: unit (`src/audio/chop.test.ts`: the gate windows, each fill's plan, the roll's repeats,
  the stops' curves, Echo out's echoes and Half speed's one slow head (item 101), Scatter seeded and about a beat in three, Skip's one 16th again on a beat's
  2nd or 3rd, Spread on Scatter's beats with lags of a 16th or an 8th, within the fill, and
  every Cut × Fill × Every ×
  swing for 17 bars with nothing laid inside a curve or before its bar and no head past 3 s;
  `src/lib/machines/chop.test.ts`, with At change and `chopMoves()`; `slots.test.ts`, the song's
  marks and changes; `snapshot.test.ts`, a project from before), browser (the row
  under Drift's and over the patterns, its screen under the Steps, picking no machine, the
  lists (Cut's five since item 115, a saved 1/16 or 1/8 a sixth), Every, Depth, saved, one undo step each, File → New; the export: 1/16 halving each
  16th, Depth 50 % mixing it back, Stop's pitch falling and fading by the bar line, Echo out's two echoes at their
  levels, Half speed an octave down, Drift with
  its FX off and Bass at Pedals 0 uncut, the machine stems adding up with Trance and a roll; live:
  1/16 shutting half of every 16th while playing, and off, the chord holding; item 75's: the
  chain's third row, hidden on an empty cell, dim while Chop is off, saved, an undo step each,
  At change on the cap, a new song and File → New clearing the marks; At change exported (A×2 A
  B stopping bars 3 and 4, not 2), only B marked, a stop every bar in the single A cell alone,
  the stems adding up, and live, a tape stop's curve on bars 3 and 4, then on 4 alone with B
  marked).

## Ambient sounds
- **Rain, waves, crickets, wind, coyotes, a stream, morning birds and train tracks** under the song (the plan's items 82, part 2, and 118; the
  maintainer's note 1 after PR 200, and after the audition: "Ambient sounds: Add now … make sure
  there is a level control (right now in the examples you provided, the ambient sounds were too
  loud) and that each sound can be turned on or off for a pattern"). Not a pedal: they play round
  every pedal, Chop and the lo-fi tape, straight to the master, as weather outside the window.
- **Each sound is on or off in each pattern**, any number together (rain with a train), and **three
  knobs** are for all of them, MIDI-learnable: **Level**, **Near–Far** and **Breathe** (item 94, below).
  Settings in `src/lib/machines/ambience.ts`; saved as `patterns.ambience` (a list a slot) and
  `ambience` (`level`, `distance`, `breathe`), only once there's something to say (docs/projects.md).
- **Near–Far and Breathe** (item 94, the maintainer's note 7 after PR 214: "it's just on/off and LEVEL … What's
  the best way with the most impact a knob or 2 can do"; heard on that review's page). **Both rest in the middle,
  where the sound is as it always was**, so older songs play the same.
  - **Near–Far**: to the left all around you (more of the highs, 1.7 times as wide, 2 dB louder); to the right
    behind a closed window (the highs going down to a murmur, a quarter as wide, 5.5 dB quieter). Each sound has a
    shelf and a low-pass of its own (`ambientPlace()`), set where its own highs are: a 620 Hz low-pass leaves rain a murmur
    and crickets nothing. A gain after them (`AT_DB`) makes up for what each loses, measured in loudness on the
    loops themselves by `scripts/audition-new-94/distance.py`: change a filter or a loop, and run it again. The width is one pair of gains for all
    of them (`createAmbientBus()`).
  - **Breathe**: to the left they swell once a bar, quietest at the bar line and full halfway through; to the right
    they dip on each beat and rise again, as Drift's Duck does. One knob for the two shapes of the clip they heard, not a
    knob and a switch. Straight lines from step to step (`breatheStep()`, with Pulse's `applyPulse()`), so it keeps the tempo
    and a turned knob is heard at the next step; at the full end 18 dB down at its lowest and a third louder at its top.
  - For the whole song, as Level is, not a pattern's own. **Roll a song sets the two** (item 101; it never touches Level): in the
    middle, but where its kind wants the weather far away or in and out with the bar (docs/patterns.md, "Newer sounds in
    older kinds"), so a song's own don't stay on for the next. They read "Near 40%",
    "Middle", "Swell 40%", "Off", "Dip 40%". **A phone has no knobs for them** and plays them as saved; the sounds themselves are keys in its Song sheet since
    item 112 (docs/phone.md, "Songs on a phone"; their pictures are shared, `ambienceIcons.ts`).
- **The four of item 118** (the maintainer's note 4 after PR 233, picked by ear of nine: "New ambient sounds: Coyotes,
  Stream, Morning birds, Train tracks. Thunder: Take it out"; `scripts/audition-ambience-233/`; turned down: a café's crowd, a city street, wolves, a campfire, a
  steadier storm). Made in code as they're heard on that page (`src/audio/ambienceOutdoors.ts`): the coyotes' yips and the birds' phrases are those
  very ones, written out, with a place round them (a tail of noise, echoes off the hills). Each is −23 LUFS at gain 1, as the others, and its spectrum within about 1 dB of the page's.
  - **The train keeps the song's time.** Only its rumble is a loop; its wheels over the rail joints, *da-dum … da-dum*, are sixteen short hits, which both engines lay on
    the beat (`trainWheel()` in `ambience.ts`: steps 1, 2, 4 and 5 of every eight; over 130 BPM, where that would be a rattle, half as often). They follow the tempo and a
    slot's bars, and an exported loop's seam; Near–Far and Breathe turn them with the rumble.
  - **Thunder is out of the keys**, as its two claps in 24 s follow nothing. **A song saved with it still plays it**, and only such a song shows its key, last, so it can be turned
    off (`ambientKeys()`); its name and its loop stay. Roll a song no longer uses it.
- **Where** (two mockups of the Full view, `scripts/audition-changes/place-full.cjs`; the
  maintainer: "A above the patterns"): **a row of the rail between Chop's and the pattern keys**
  (`AmbienceRow.vue`): AMBIENCE, "in pattern A" in its colour, eight keys with a picture each (five until item 118), lit in
  the LEDs' colour, and the Level. B was a strip under the lo-fi pedal in the Effects card. The rail
  is 49 px taller with it (from 1200 px it's in the Song part's right side since item 83, 58 px tall
  since item 96); where it has 480 px or less the keys have a line of their own under the caption and the knobs (76 px tall; a chunk of its own, fetched at start). **The Simple view**
  has them on its FX page (`AmbienceStrip.vue`, a chunk of its own), a sky-blue strip under the
  lo-fi deck (muted in Dark and Analog, as the pedals are there), big pictures in colour and the level as Stairs, as the instruments' are, with the two knobs between (the strip's name stands on end where it's beside the Just A key). On a page
  600 wide there are 5 px to spare: the knobs' words are 10 px there, not 11, since some machines (GitHub's
  among them) draw each letter a whole number of pixels wide, and at 11 px the level stood 4 px out of the
  strip. **On a page narrower than 574 px** (a tablet upright, item 118) eight keys fill the strip, each at least 44 px wide, and **"⋯"** at its end swaps them for the two
  knobs and the level. The browser test sets the letters that way itself. **A phone
  plays them but has no keys for them** ("Don't overload with options", item 62).
- **When they come in**: at the bar line of the first bar whose pattern has the sound, over 0.6 s,
  and out at the first whose pattern hasn't; a pattern that has it after one that has it changes
  nothing. A key pressed while playing: at once. Stop fades them in 0.25 s. **Each starts from its
  loop's start** each time, so what a loop opens with comes at the start of the part it's in, not up to 24 s
  later. **An instrument soloed silences them.** Switched on while stopped, a sound is heard for two
  seconds (a key that does nothing you can hear would look broken).
- **Made in code** (`src/audio/ambienceSounds.ts`, fetched the first time a pattern has one): seeded
  noise and tones shaped by filters, as the audition's (`ambience.py`), 16 to 24 s long, their ends
  crossfaded onto their starts, at 22 or 32 kHz. Each is made once, a few ms at a time, so playing
  doesn't stutter; no sound files. Their filters and steps are in `ambienceTools.ts`. City traffic, a jungle and whales would need recordings
  (docs/plan.md, "A bank of CC0 sounds").
- **How loud** (`AMBIENCE_FULL` in `src/audio/ambience.ts`): each loop is −23 LUFS at gain 1. Six
  songs rolled in six styles, exported by the app, are −19.5 to −21.9 LUFS, their intros −23 to −33.
  **Level is 30 % to begin with** (item 85; 50 % until then: the maintainer's note 2 after PR 206, "At
  50% most of them are too loud"), **about 25 dB under a song**; at 50 % about 16 (10 in item 82's
  audition, "too loud"), at the top 4 or 5. Measured note by note, at 50 % the crickets and the waves
  were louder than the music round their own pitch. **Evened** (item 87; the maintainer, by ear:
  "Crickets and thunder: Even them out"): the crickets stuck out and the thunder was lost, though all five
  measured alike, as an ear hears a cricket's pitch best and a rumble's least; so the crickets are
  4 dB softer and the thunder 4 dB louder (their `gain` in `ambienceSounds.ts`). Saved as
  `ambience.even`: a song saved with a sound on before item 87 hasn't it, and keeps the levels it had. A quarter, a third: the maintainer's own numbers;
  30 % is three of the Simple view's ten bars. A song saved with a sound on has its Level written
  down, so it keeps the one it had; one with none on takes 30 % the day it gets one.
- **Both engines** play them with `startAmbient()`, `stopAmbient()` and `breatheStep()`: a voice has a gain that
  fades it in and another that fades it out, so nothing is cancelled. A sound that's off isn't in the
  graph (docs/engine.md, "Smooth playback"). In the export they are a stem of their own,
  `_ambience.wav`, with either kind of stems (docs/export.md); not in the MIDI file or the one-shot.
  A loop's last fade is folded onto its start, where they come in: equal power, so the seam is as
  loud.
- **Copy, Evolve and the Song dice** give the new patterns the sounds of the one they're made from.
  Roll a song uses them in some songs: docs/patterns.md, "Songs that keep changing". Presets and
  the machines' dice leave them alone.
- Tests: `ambience.test.ts` (which are on, saving, a project from before, where each plays, each loop
  joins its own start, Roll a song's choice; Near–Far in the middle changing nothing, Breathe with no jump from step to step); in the browser: the keys for each pattern, undo, copy,
  File → New; live, in at the bar line and out at the next pattern's, at once while playing, Solo,
  Stop, the two seconds; exported, only in its pattern's bars and the stems adding up, a loop's too, far away and dipping on the beat;
  the train's wheels on the beat, live, exported and round a loop's seam ("item 118: the train…"); the Simple view's strip at seven sizes, its "⋯", thunder's key only where a song has it; a rolled song in Horror with one, and one without.

## A pattern's own pedals and mix
- **A pattern can have pedals and a mix of its own** (the plan's item 73, the maintainer's 12
  and 13b after PR 182): the pedals (four, and Pump since item 105; on or off, and every setting of each) and the rail's
  mixer (each instrument's Level, Pedals and FX), **opt-in**: a pattern plays the song's until
  it's given its own. The first part of the Maybe "sound moves per pattern"; **never the
  instruments' sounds** (a sound per pattern was turned down, docs/plan.md, item 45). Chop,
  MASTER, the tempo and the key stay the song's.
- **The switch, as item 73 made it** (look B of three mockups; the maintainer: "Look Full view: B; Look Simple view:
  B; Look Phone: A"): **JUST B** (the pattern showing's letter), a PillSwitch in the Effects
  card's header (the Pedals part's from 1200 px, item 83) beside MASTER, in the pattern's colour, for the pedals and the mix together.
  On, the pattern starts with the song's as they are, so nothing changes until a knob is
  turned; off, it plays the song's again (one undo step each way), its own kept since item 102 (below). While
  the pattern showing has its own, a tag **B ONLY** over the rail's mixer (by STEPS) says so;
  a pattern key with its own has **a dot** of its colour at its top-left corner. The Simple
  view: a **Just B** key under the lo-fi deck on the FX page, lit in the pattern's colour.
  Phone mode: on the FX page, **SONG | JUST B** in the instrument switch's place (the instrument
  changes nothing there), the switch hidden under it so the bar keeps its size. Counted
  `song/own` when turned on. The other mockups: A, a ribbon (Song | B) on the Pedals card and
  another over the mixer, one each; C, a lamp under each pattern key. Their code is in commit
  326cd32 (no PR).
- **The patterns in the Pedals part, and back and forth** (item 102, the maintainer's note 5 after PR 224: "There needs to
  be a way when using the PEDALS to compare and contrast and flip back and forth between patterns without having to click
  off of the PEDALS tab"; look B of two mockups, `scripts/mockups-224/`; A had the keys alone). In the part's header
  (`PedalPatterns.vue`, a small chunk of its own):
  - **PATTERN A–F**, from 1200 px (narrower, the rail with its own keys is in sight): a click shows the pattern, at the
    next bar while playing, Shift+click at once, as the rail's do (`chooseSlot()`). A dot on each with its own.
  - **SONG | JUST B** (SONG'S until item 109, the maintainer's note 12 after PR 229; as the phone's has always been), a pair where JUST B
    was one switch. MASTER beside it is the same size since then (`.fx-master`). **What's B's own is kept while it plays the song's**
    (`chooseOwn()`; `patterns.ownAside`, saved only when there is one), and its dot is a ring. Until then turning it off
    threw it away, so the two could never be told apart by ear. Not kept when it's as the song's anyway. The Simple
    view's key and the phone's SONG | JUST B do the same. The engines don't know of it: a pattern whose own is put aside
    has none (`patterns.own`), so an older copy of the app plays such a song as it should.
  - **"not the song's"** under each pedal that differs (`pedalsThatDiffer()`: on in one only, or on in both and set
    otherwise; one that's off in both doesn't count, whatever its knobs say), in the pattern's colour. Under 1200 px it's
    on the pedal's top edge. The pair's tip names them.
  - To start again from the song's pedals: Undo, or the song's settings by hand; nothing throws an own away but Roll a
    song, the Song dice and File → New. Copy and Evolve take what's put aside along.
  - Tests: "item 102: the patterns A to F in the Pedals header…"; `ownSoundState.test.ts`, "back and forth".
- **The settings are the pattern showing's**, as the lanes are: the pedal and mixer refs hold
  what the pattern showing plays, and a slot switch swaps them (`swapOwnSound()`), the song's
  kept aside (`patterns.songSound`) while a pattern with its own shows. `patterns.own` holds
  one entry a slot (null: the song's). In `src/lib/project/ownSoundState.ts` (`setOwn`,
  `swapOwnSound`, `copyOwnSound`, `putOwnSound`, `clearOwnSounds`, `patternSound`) and
  `src/lib/machines/ownSound.ts` (the types, reading a saved one, `pedalsKey`, `pedalsThatDiffer`). Copy and Evolve
  give the pattern copied to its own too (or the song's), so it sounds the same.
- **A sound preset or a sound die** changes the pattern showing's pedals: its own while it has
  them, else the song's (`showingPedals()`). Roll a song first gives every pattern the song's
  again, so its dice set the song's (docs/patterns.md, "Roll a song's own pedals"). **The
  Synth's stepper names the sound** (a preset, or "Rolled") when it matches with the pedals of
  the pattern showing **or the song's** (`soundKeys()`, which since item 87 lets off a pattern's
  own waves too: docs/patterns.md, "Sounds and Patterns"): a sound picked or rolled for the
  song stays named while a pattern with pedals of its own shows. Until the PR's last fix it
  went to "—" whenever a rolled song played its intro (E showing, with its own tape), so the
  name flickered as the song went round (the item 50 test caught it in one roll in three).
- **Saved** as the snapshot's `patterns.own`, only when a pattern has its own, each pedal group
  and the mix as the snapshot's `fx` and mixer save them; the snapshot's `fx` and mix fields are
  always the song's, whichever pattern shows (`songMixIntoSnapshot()`). A project from before
  has none: every pattern the song's. A field missing from a pattern's own plays as the song's.
  What's put aside (item 102) is `patterns.ownAside`, the same way.
  Share links carry it.
- **At the bar line, in both engines, the tails ringing on**: a pattern's own starts on its
  first bar's line, and what was ringing goes on as it was (the echoes, the reverb's tail), so
  a breakdown's long reverb rings into the drop. **The export** builds one pedalboard per set of
  pedals the bars play (`pedalsKey()`), each bar's sound into its own board, the machines' gains
  following the bars (a 2 ms ramp before each line); `barSounds` on the export's state. The
  stems still add up. **Live**, see docs/engine.md, "Changes at the bar line".
- **Turned by hand while playing**, a pedal does what it always did: off cuts its echoes or
  its tail at once, a decay turned is heard as soon as the knob rests.
- Tests: `ownSoundState.test.ts` (setting, swapping, saving, old projects), `partSounds.test.ts`;
  the browser tests "item 73: …" (the switch in all three views, the export's tails and stems,
  the live bar line).
