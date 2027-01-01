# The audio engine and the Synth's voice

The live engine, the export engine, one note of the Synth (note.ts) and everything that shapes
it: the Rhythm machine's settings, the limiter, the pitch and filter envelopes, the waves,
velocity, ratchets, unison and the LFO. Moved here from CLAUDE.md word for word (PR 164, the
plan's item 47; only a note's pointer to text now in another file was changed). Read it before
changing anything in `src/audio/` that isn't a machine's or a pedal's own, and update it in the
same PR. CLAUDE.md ("These notes, and docs/") lists the other files.

## Audio engine (live), in `src/audio/liveEngine.ts`
- `DrumSequencer.vue` calls `useLiveEngine(settings)` once during setup. `settings` holds the
  component's own refs: the transport, synth and effect groups of `projectState` (see
  "Saving / projects"), plus the pattern lanes. The engine only reads them, and follows
  changes with watchers. It returns `audioCtx`, `analyser`, `isPlaying`,
  `currentStep`, `playSynthNote`, `startLfoIfNeeded`, `togglePlay`, `hardStopSequencer`,
  `loadSample`, for the LFO visualizer `lfoNow` and `soundingRecently`, for the Melody
  Maker's playhead `barPosition`, and for Record a take `output` and `outputDelay` (PR 149). A new sound setting is passed in here (see "If you add a parameter").
- One `AudioContext` is created when `useLiveEngine` runs. It is resumed on the first Play
  click.
- **The audio's rest** (item 54; `src/composables/useAudioRest.ts`, unit-tested, wired in
  `DrumSequencer.vue`'s `THE AUDIO'S REST` section): a running `AudioContext` keeps the audio
  thread working (and the device's audio output open) even when nothing sounds, about 5 % of a
  computer's CPU. So after a minute of silence (`AUDIO_REST_MS`) the context is suspended. Every
  2 s (`AUDIO_REST_CHECK_MS`) it checks: nothing playing, no take or microphone recording (or
  its asking), no note in the last 4 s (`soundingRecently()`), and the output
  silent (the views' analyser, after the Volume knob and the 10 Hz high-pass, so the drive's DC
  offset doesn't count: `analyserPeak()` under 1e-4, so a reverb's or delay's tail keeps it
  awake). A minute of that, and it rests; a minute again after each wake. Nothing needs waking
  it on purpose: the browser starts every context suspended, so every way to make a sound
  already resumes it first (Play, a pad or a slot tapped while stopped, the Sample strip's
  picture, Drift's bar preview, a Bass note, MIDI, REC and the microphone). Suspended, the
  engine's clock stands still, which nothing stopped needs. A browser test ("after a minute of
  silence the audio rests, never while playing, and Play wakes it") runs it on Playwright's fake
  clock.
- **Waking the audio** (item 74): every way to make a sound wakes the context with `wake()` in
  `liveEngine.ts`, which resumes any state but `running` and `closed`: `suspended` (the
  browser's start, and the rest above) and Safari's `interrupted` (after a phone call, or the
  screen locking). Until item 74 only `suspended` was woken, so an interrupted context stayed
  silent until a reload. A refused resume (no tap yet) leaves it as it was.
- **The screen off** (item 74, note 2; the `The screen off` section of `liveEngine.ts`): on a
  touch screen (`(pointer: coarse)`: a phone or tablet), a page hidden while playing (the screen
  turned off, the phone locked, another app) stops, as the Play key does, and the context is
  suspended. On a Pixel left playing as the screen slept, the sound came back broken: a hidden
  page's timers slow down and the phone may take the audio device away, so the scheduler fell
  behind and the context came back garbled. Shown again, the context runs again (a take that
  was recording finishes its tail), and Play starts the song from bar 1, cleanly. On a computer
  a hidden tab plays on, as music does in the background (the ticker's Worker is there for
  that). Browser tests: a tablet (the Play view's "the screen turning off stops the song…") and
  a computer ("on a computer a hidden tab plays on"), the page hidden by `visibilitychange`.
- **The iPhone's silent switch** (item 48; `src/audio/audioSession.ts`): just before the context
  is made, the page sets `navigator.audioSession.type` to `'playback'` (the Audio Session API,
  Safari 16.4+; other browsers have none and are left alone). Safari's default treats Web Audio
  as "ambient", which the silent switch mutes, so with it on the app played nothing. While the
  microphone records a sample it's `'play-and-record'`, then `'playback'` again
  (`useSampleRecorder.ts`). A browser test checks the order with a stand-in API (Chromium has
  none); on a real iPhone, check by ear with the switch on.
- **The drummer and the song's sweep** (item 106; `drummer.ts`, `drummerKit.ts`, `sweep.ts`, each fetched when first needed): the drummer plays into
  the Drums machine's bus in three of its slots' place (docs/drums.md, "The drummer"); the sweep goes straight to the Volume, round the
  pedals and Chop, as loud as the Drums machine is (docs/patterns.md, "The song's sweep").
- Graph: per-note synth voices → drive (dry + shaper → tone → [bit crusher] → `driveSum`).
  From `driveSum` two paths run in parallel: delay (dry + wet, with a feedback loop and tone
  filters; the plain delay or the ping-pong one, each with its own send) and a reverb send
  (tone filter → convolver → wet gain; with REV, after the tone filter a gate and a
  reversed convolver per swell length → its own wet gain, both through `reverbReturn`, which Drift's Duck dips, item 39). Both go to `preMaster`, and so does the noise layer, which bypasses drive, delay and reverb. From `preMaster` everything
  goes through the tape pedal, or round it while it's off (see "The tape pedal"), to
  `masterGain` (the Volume knob) → the master switch (see "The master switch") → the output limiter → `output` → destination. The views are tapped from `masterGain` through a 10 Hz high-pass
  (`viewTap`, PR 108, so the drive's DC offset doesn't show): `analyser` (2048 points) for the
  rail's scope and spectrogram and phone mode's tiny scope, and `fineAnalyser` (8192 points,
  about 6 Hz a bin) for the spectrum behind the Filter card (and the tuner until PR 125).
- **Pump** (item 105; docs/effects.md, "Pump"): gains of their own, all moved by one source, after what each part would be
  without it: the Synth's way out, its noise layer, Bass, Drift, and the delay's and the reverb's returns; the drums have
  none. Live, `schedule()` lays each step's dip as it's built, and Stop lets go of it in 10 ms; the export lays every bar's.
- **Changes at the bar line** (item 73, a pattern's own pedals and mix: docs/effects.md). The
  scheduler switches the lanes to the next pattern in `onBarStart`, about 100 ms before its bar
  sounds; the pedal and mix watchers run straight after. While they do, `barChange` holds the
  bar's time (set before `onBarStart`, cleared by a microtask after it), and `when()` gives it
  in place of `currentTime`: every gain, filter and curve the watchers set (the delay, the
  overdrive and its CRUSH, the reverb and REV, the lo-fi pedal and PHONE, each machine's Level,
  Pedals and FX, Drift's sends) changes on the line, not 100 ms early (`atTime()` for what isn't
  an AudioParam: the drive's curve). A knob turned changes at once, as ever.
  - **The delay's lines**: the echoes go round a line (a mono loop and a ping-pong pair, each
    fed by a send at MIX, the echoes coming back at full; the dry path shared, at 1 − MIX). A
    bar line whose pattern has a delay of another shape (time, feedback or tone) feeds a fresh
    line from the bar, and the old one's echoes finish as they were; a bar line that turns the
    delay off shuts the sends only. Up to three lines, the quietest reused. Off with the switch
    cuts the line's echoes, as before.
  - **The reverb's chains**: the plain reverb is a send (MIX) → a convolver → a return, per
    decay. A decay turned (120 ms after the knob rests) or a bar line with another opens a new
    chain with that decay's impulse response (the last six kept, `irFor()`), and shuts the old
    one's send, so its tail rings on; it's let go once the tail has died. Off at a bar line
    shuts the send; off with the switch cuts the tail, as before. A chain is in the graph only
    while it's fed or ringing ("Smooth playback"). Until item 73 a decay change
    crossfaded the whole reverb's output over 250 ms, cutting what was ringing.
  - A browser test checks the bar line (B's own delay opens on B's line, set ahead of it, shuts
    on the next A's) and that B's echoes are heard in the next A.
- Scheduler: `schedule()` runs every 25 ms, driven by a ticker in a small Web Worker
  (`src/audio/ticker.ts`), so playback keeps going in background tabs; it falls back to
  `setInterval` if a worker can't be created. Each run schedules the steps that start within
  the next 100 ms (`SCHEDULE_AHEAD_S`), using `audioCtx.currentTime`. Play's first bar starts
  50 ms ahead of the clock (`PLAY_LEAD_S`, PR 158): started at "now", its first notes reached
  the audio thread a block or two after their time and sounded late (5.3 ms now and then, their
  attack partly gone), which made Record a take's test fail now and then. If the clock falls more
  than a step behind (computer asleep, page busy), it skips ahead instead of playing every
  missed step at once. Swing delays every second step (steps 2, 4, 6, ... counting from 1).
  Just before it builds a bar's step 1 it calls `onBarStart(time)`, with the time it sounds
  (see "Changes at the bar"; a take starts there).
- `playSynthNote()` builds a new set of nodes for every note (oscillator per unison voice,
  biquad filter, panner, FM modulator, noise buffer sources, envelope gain). Pitch envelope and
  FM come from `src/audio/pitchEnv.ts` and `src/audio/fm.ts`.
- **One function builds a note, for both engines** (PR 112, the plan's item 3, part 1):
  `playNote(voice, note, wiring)` in `src/audio/note.ts`. `voice` is the synth's settings as a
  plain object (`VoiceSettings`: the export state's `synth` has that shape, and the live engine
  builds one from its refs for each note, `voiceNow()` until PR 113, `rhythmVoice()` since); `note` is what to play (pitch,
  loudness, velocity, time, wave, noise, a ratchet's cut); `wiring` is where it goes (the tone's
  ways out, the noise's, the shared LFO, the noise buffers, the recording, the random numbers,
  and live only `release`, which disconnects a note's LFO taps once it has ended). It returns
  when the note ends. `playSynthNote()` (live) and the export's step loop only call it. Until
  then each engine had its own copy, kept in step by hand; the one difference left between
  them went: with the envelope switched off (a project can have it), the export's attack was
  10 ms whatever Attack said, the live engine's Attack, which both use now. Its pure parts,
  `noteTimes()`, `noiseMorph()` and `noiseBurstEnd()`, are unit-tested. Exports of the six
  presets, six dice rolls and four projects with everything on, from `main` and from PR 112,
  matched (see the PR). The effects graph is still built by each engine.
- **The Rhythm machine's settings** (PR 113, the plan's item 3, part 2): the synth lane's
  sound settings are refs made by `createRhythm()` in `src/lib/machines/rhythm.ts`
  (`RhythmSettings`: the snapshot's `synth` group less the key), from one table of factory
  values, `RHYTHM_DEFAULTS`, which `resetRhythmSound()` puts back (File → New and every preset,
  through `resetSoundToFactoryDefaults()`). Until then each was declared on its own in
  `DrumSequencer.vue` and its factory value written again in `snapshot.ts`. `DrumSequencer`
  makes one (`rhythm`, the `RHYTHM MACHINE` section) and keeps the names it always used for the
  refs (`filterCutoff`, `lfoDepth`...); `projectState.synth` is `rhythm` plus the key
  (`tuning`). `rhythmVoice(rhythm, tempo)` is the plain voice `note.ts` plays, for the live
  engine (which takes `rhythm` as one setting) and the export state's `synth` (with the noise
  mask and the recording), so the two can't read the settings differently. The Bass, Drums and
  Drift machines each get a file like it. Unit-tested (`rhythm.test.ts`).
- **The output limiter** (PR 114, the plan's item 3, part 3, which finishes it;
  `src/audio/limiter.ts`): a brickwall at −1 dBFS (`LIMITER_CEILING`, 0.891) on the whole mix,
  after the Volume knob. One voice rarely reaches it (the presets peak at 0.2–0.65); four
  machines summed will. **Below the ceiling it does nothing at all**: the gain is exactly 1,
  so a sound that never goes over plays and exports bit for bit as before (exports from `main`
  and PR 114 matched). Over it, the gain comes down across a 1.5 ms look-ahead
  (`LOOKAHEAD_S`: the sound is that much later live, so the gain is already low when the peak
  arrives and no wave is clipped flat; a "min then box" look-ahead, which can't be late) and
  goes back up with a 100 ms time constant (`RELEASE_S`), to exactly 1 once within 0.0001;
  both channels get one gain. `limiterGain()` is the whole algorithm, a sample at a time; it
  and `limiterState()` are self-contained, because their source is copied into the live
  engine's AudioWorklet (from a Blob URL, as the bit crusher's). **Live**: it joins a moment
  after the page opens, once loaded (`loadLimiter()`); `output` is the one node connected to
  the speakers, so only what feeds it changes (the browser tests' probe hooks connections to
  the speakers). The views still read `masterGain`. **Export**: the same code over the
  rendered mix without the delay (`limiterGains()`), after a loop's tail is folded on, as it
  plays looping; the mix's gains go onto every stem too (`applyGains()`), so the stems still
  add up to the mix, which is why the mix is now rendered for stems alone too. The one-shot
  and the hit behind the Envelope card are limited on their own (`limit()`), before Normalize.
  Not switchable: nothing to see. Unit tests (`limiter.test.ts`: nothing done under the
  ceiling, a loud sine kept under it smoothly and steadily, the release, stems adding up, live
  as exported); a browser test (noise at full Amount: under −1 dBFS live, in the mix, the stems
  adding up, the one-shot; 1.18 without the limiter). White noise since PR 121: every hit starts
  its noise buffer at its beginning, and each export draws a new buffer, so brown noise's slowly
  wandering opening reached the ceiling only now and then and the test failed now and then.
- Pitch envelope (`pitchEnv.ts`; panel `PitchEnvModule.vue`, the "Pitch" card next to Envelope
  and Filter): each note starts Amount semitones up, down or at a random offset, as an offset in cents on the
  oscillator's `detune` that decays exponentially (`setTargetAtTime`, time constant Decay / 4,
  so after Decay it's about 2% of where it started) to the voice's unison detune. That's the
  curve of an analog decay envelope into an exponential oscillator: fast, then settling. The
  frequency itself stays at the note's pitch. The offset is picked once per note
  (`pitchEnvStartCents`), so unison voices sweep together. Amount 0 (the default) is off.
  In the panel, Amount is one bipolar knob (−48…+48): right of centre is mode `up` (starts
  above, drops), left is `down`; the **Scatter** toggle (Random until item 50, labelled RND until PR 74,
  which could be read as "Round") is `random`. Saved as before: `semitones` (0–48)
  and `mode`.
- Waves (`waves.ts`, shared by both engines): `createVoiceSource()` builds each voice's
  source; the engines set its `osc` (frequency, detune, FM, LFO pitch) and connect its `output`
  to the voice's filter. sine, triangle, sawtooth and square are the oscillator's own; `pulse`
  is one oscillator with a wave of its own for each width (PR 201, "Smooth playback"); while
  the LFO moves the width (PW), and under 10 %, it's
  the voice's sawtooth through a steep, oversampled tanh comparator whose threshold a
  `ConstantSourceNode` sets from Pulse Width (`synth.pulse.width`, 5–50 %, default 50 = a
  square; a width w and 100 − w sound the same, the wave upside down, so the knob covers one
  side: 5 % thinnest to 50 % fullest, and `foldPulseWidth()` mirrors an older project's width
  above 50 %), and the same source cancels the pulse's DC; `organ`, `hollow` and `glass` are fixed
  harmonic recipes (`createPeriodicWave`). `waveGain()` balances their loudness (the harmonic
  shapes are RMS-matched to the sine). An unknown wave name plays as a sine. Beside the eight, the
  recording (docs/synth.md, "Sample a sound") and the guitar's three long notes, which hang until the next
  note (docs/guitar.md). The LFO's third
  target, `pwm` (labelled "Pulse" in the LFO's Target switch; "PW" meant little to a
  newcomer; depth in % width), moves the pulse's threshold, kept within 5–95 %
  (past 50 % the sound comes back the way it went).
- Velocity routing (`velocity.ts`, both engines): a step's velocity (its pad, dragged up or down; a MIDI
  note's velocity) also shapes Decay, Cutoff (up to 2 octaves), the pitch envelope's Amount
  and the noise mix, each by an amount (−100…+100 %, 0 = off, the default). A full-velocity
  step plays the card's settings exactly; above 0 softer steps get less, below 0 more
  (`routeVelocity()`). `playSynthNote()` takes the step's own velocity as `opts.vel` (its
  `velocity` argument is the loudness, with the lane volume). Saved as `synth.velocity`
  { decay, cutoff, pitchEnv, noise }; older projects get none.
  **VEL switches** (PR 59, replacing PR 28's "Vel →" pop-up of four knobs, which people didn't
  find and whose effect was hard to hear): a pill with an LED in the top-right corner of the
  Envelope, Pitch (before Random) and Filter cards' headers and of the Noise card
  (`VelSwitch.vue`, `role="switch"`; greyed out while its card is off). On sets one fixed
  amount, `VELOCITY_SWITCH_AMOUNT` (+75 %: a half-velocity step gets about 60 % of the
  Decay, sweep or noise, and its cutoff ¾ octave lower), off 0. Mini knobs beside the targets
  were mocked up first and turned down (the maintainer's call: they pushed the knob rows
  apart and overflowed Noise's buttons). So the reverse direction and in-between amounts are
  gone from the panel; a project that has one plays it as saved, its switch lit, until
  switched off. Presets and the Sounds dice use the switch's amount. Not MIDI-learnable
  (switches). The tooltip is one line ("Softer steps decay sooner"). Turning one on shows
  what it does (`VEL SWITCHES` section of `DrumSequencer.vue`; until PR 108 it also showed the
  big screen's envelope or filter view for 1.5 s, softer steps dashed): if every step that's on
  is at full velocity (so it can't change anything yet), a note under the switch says "Every
  step is at full velocity: try Peaks or Stairs, in Compose" (in Edit in the small views; "try Loudness" until
  item 96, which took that word off Pattern Tools) and Pattern Tools' loudness keys glow
  (`PatternTools`' `nudge`). The phone's Sound page has the three cards' switches too.
  **Only Filter's is left** (PR 67, the maintainer's call): Decay's and the pitch sweep's were
  hard to hear, and Noise's seemed to do what its Amount knob does (it lowers the noise mix on
  softer steps, which are already quieter). Velocity still shapes the cutoff, from the Filter
  card's switch (and on the phone's Sound page). The engines still route all four
  (`velocity.ts`), but `applySnapshot()` sets the other three to 0 on every load
  (`VELOCITY_SWITCHED`), so no amount plays that no switch shows: an older project's or a
  preset's amount for them is dropped. Presets Kick, Snare, Metal and Bell lost theirs; the
  Sounds dice still draws two destinations, as before (so the rest of a seeded roll stays the
  same), and turns Cutoff's on when either is the cutoff. The Pitch card's `vel` slot went
  with its switch.
- Ratchets (`ratchet.ts`, both engines; "Repeats" ×1–×4 in each pad's ⋮ menu, a "×3" badge
  at the top of the pad): the step plays that many quick hits, evenly spaced from its start
  to the next step's start (`stepSpan()`: swing makes an on-beat step longer and a swung one
  shorter). Each hit is a whole note (its own pitch and filter sweeps, the step's velocity,
  noise mask and wave), but it ends where the next hit begins (`opts.maxDuration` →
  `cutNoteEnd()`, never before its attack is done), the way a single-voice synth retriggers,
  so a long sound repeated doesn't pile up into a louder smear; the last hit rings out as
  usual. Saved per step as the synth lane's `ratchets` (1–4; projects saved before get 1s,
  other values are clamped by `clampRatchet()`); the header's Clear pads, the ×1 brush (one pad at
  a time) and File → New put them back to 1.
  The **Repeats brush** (PR 50; `×1 ×2 ×3 ×4` beside the title in the Step Sequencer header,
  `repeatBrush` in `DrumSequencer.vue`, not saved): while one is lit, a click or a drag across
  pads (`SynthStepGrid.vue`'s `paintRepeats()`, like painting steps) gives them that many hits
  and turns them on; a pad that has the brush's count already goes back to one (the first pad
  decides, as with steps). The pad under the mouse shows what a click would give (a dashed
  badge). **×1** (PR 127; ⋯ → Clear Repeats until then) gives
  every pad it crosses one hit, so it takes repeats off; its tag reads "Clearing repeats". Enter on a focused pad paints it; Esc, the
  lit button or File → New puts the brush down. A drag is one undo step.
  **It stays picked, and says so** (PR 74; the maintainer's worry: someone who wants to turn
  pads on and off doesn't realise the brush is still picked). It stays picked from pad to pad
  on purpose, so repeats on every other pad are one click each (a brush that put itself down
  after one stroke was turned down for that). While it's picked: a dashed frame round the pads
  (`.step-card__grid.is-brushing::after`) with a tag on its bottom edge, "Painting ×3 repeats ·
  Esc or click elsewhere to finish" (`.brush-note`; neither moves anything; on the top edge until item 92,
  where it lay over the brush's own ×2, ×3 and ×4; the Drums' was at the bottom already), and the cursor
  over a pad is an arrow carrying "×3" (an SVG data URL per count in `SynthStepGrid.vue`,
  from the grid's `data-brush`; it was `copy`). **A click elsewhere puts it down** and still
  does its own job (`onBrushPointerDown()` in `DrumSequencer.vue`): anywhere but the pads'
  frame, the brush's buttons, and what goes with painting (`data-keeps-brush`): Play / Stop,
  to hear it, and Undo / Redo, to take a stroke back and carry on. The brush still turns an off pad on: a repeat on a silent step can't be heard, so
  leaving pads as they are would make a click seem to do nothing.
  Ratchets are part of the pattern: sounds (presets) and their dice leave them alone; patterns
  set them.
  **Repeat notes** (PR 58; the pad's ⋮ menu, "Notes" under Repeats: Same / Up ↑ / Down ↓,
  only with ×2–×4): the hits play the pad's note each time (Same, the default and how every
  step played before), or step up or down the key's chord from the pad's own note, an arpeggio
  within the step (a ×4 on the root: 1-3-5-8). The chord is the Melody Maker's key and scale's
  1st, 3rd and 5th (`chordPitchClasses()` in `theory.ts`, as the arpeggio's "Chord" tones; no
  scale: major), passed to both engines as `repeatChord`; `ratchetPitches()` in `ratchet.ts`
  works out each hit's pitch (keeping the pad's fine tuning, inside the pads' range), for the
  live engine, the export engine, the MIDI file and the pad's preview. Saved per step as the
  synth lane's `repeatNotes` (projects saved before get Same; unknown values are Same,
  `clampRepeatNotes()`); a pattern, Clear pads and File → New put them back to
  Same. The pad's badge shows ×3↑ or ×3↓; the phone's hold sheet has a button that goes
  Same → Up → Down.
- Unison (`unison.ts`, both engines; the Unison card: its ribbon, the Voices keys, Detune, Spread):
  2–4 voices (3 at most on a small screen), spread from left (lowest) to right (highest) by
  Detune (default 12 cents, a notch on the knob) and Spread (pan; default 100 % since PR 52,
  was 50). Since PR 52 the voices also start at different points of their cycle, as far as
  ±0.12 cycles at full Spread and less with less (`unisonPhase()`, in steps of 0.02), so a
  hit is wide from its first moment: started in step, the voices drifted apart only as the
  detune built up, and a short hit's loud start was nearly mono whatever Spread was (side/mid
  of an exported hit's first 50 ms at 100 %: 0.35 before, 0.87 after, for 0.9 dB of level).
  Further measured worse: at 0.2 two voices nearly cancel summed to mono. A shifted voice's
  wave is the same shape moved in time: `waves.ts` rebuilds the oscillator's own shapes from
  the Web Audio spec's series (`waveSeries()`; a browser test checks they match Chrome's
  built-ins) and turns each harmonic (`shiftSeries()`), keeping up to 64 such waves per
  context; the live engine builds them when the setting changes (`prepareVoiceWave()`), not
  on the first note. Spread 0 plays exactly as before. One voice with unison on sounded the
  same as off and six measured narrower than three, so a project saved with 1 voice opens with
  unison off (and 3 voices for when it's turned on), with 5 or 6 as 4 (`applySnapshot()`).
- Filter envelope (`filterEnv.ts`; the Filter card's Env Amt and Decay knobs): each note's
  cutoff starts Env Amt octaves away (−5…+5; right of centre above, so the filter closes;
  left below, so it opens) and returns to Cutoff within Decay, as a decaying offset in cents
  on the filter's `detune` (time constant Decay / 4, like the pitch envelope). Saved as
  `synth.filter.envAmount` (octaves, 0 = off, the default) and `envDecayMs` (default 200);
  older projects get none. The Filter card's screen draws where each note's cutoff starts (dashed).
- Envelope: the on/off switch is hidden in the interface (`EnvelopeModule` with
  `:showToggle="false"`), but saved or imported projects can have the envelope off. A note
  then holds the level the envelope would peak at (waveform balance and noise mix included),
  in both the live and the export engine.
- The LFO is one shared oscillator → `lfoGain` (its wave times Depth, in the target's units).
  Each note connects a tap from it to what it moves, and `releaseLfoTap()` disconnects it when
  the note ends. Anything else per-note that connects to a long-lived node needs the same
  cleanup. The oscillator also feeds a tiny `AnalyserNode` (`lfoProbe`, not connected onward),
  which `lfoNow()` reads: where the LFO is now, −1..1 (null while it isn't running).
  - **Targets** (PR 61; `src/audio/lfo.ts`, both engines; `LFO_DEPTH_MAX` per target): Pitch
    (cents on `detune`), Filter (Hz), Pulse (`pwm`, % width), **Level** (`amp`: the note,
    tone and noise, through a tremolo gain that swings between full and 100 − Depth %) and
    **FM** (`fm`: the FM card's Amount, the modulator's deviation that `startFM()` returns,
    ±Depth %; nothing while FM is off, so its button is dimmed and the LFO's tile reads
    "FM off", as Pulse's reads "No Pulse"). Pan was turned down (the maintainer's call).
    **A new project's target is Filter** (PR 184, the plan's item 67, the maintainer's 6e;
    Pitch until then: `RHYTHM_DEFAULTS.lfo.target`), at Depth 0, so it sounds as before (no
    LFO is built at Depth 0) and turning Depth up sweeps the cutoff, which shows on the Filter
    card. A saved project keeps its own target (every snapshot since the first has one); one
    this version doesn't know gets the default.
  - **Retrigger** (PR 61; `synth.lfo.retrigger`, saved since long before but read by neither
    engine until then; the **RETRIG** pill in the LFO card's header, `PillSwitch.vue`, greyed
    out while the LFO is off; off by default): each note gets its own LFO, started with it
    (`startNoteLfo()`), so every hit gets the same movement, which is what makes an LFO
    useful on drums; off, each note hears whichever part of the free-running wave comes along.
    The note's LFO sets its rate and depth as plain values, not events at its start: Chrome
    applies an event for a start partway through a 128-sample block late, and the wave began
    at 440 Hz (each hit's LFO started somewhere else; a browser test measures the exported
    hits: under 3 % apart with Retrigger, over 30 % without). The LFO visualizer, with
    Retrigger, shows where the latest note's LFO is (`lfoWaveAt()`), not the shared one.
    `synth.lfo.bipolar` is saved but still unused.
  - **Each target remembers its depth** (PR 65): `lfoDepth` is the current target's (what the
    engines read), and `lfoDepths` (saved as `synth.lfo.depths`, one per target) keeps the
    others. Picking a target (`chooseLfoTarget()` in `DrumSequencer.vue`; `LFOGroup` only
    emits the target) stores the old one's depth and recalls the new one's; a target picked
    for the first time gets `LFO_DEFAULT_DEPTH` (Pitch 25 cents, Filter 1500 Hz, Pulse 15 %,
    Level 40 %, FM 40 %), so the LFO doesn't seem to switch off (until PR 65 every change set
    Depth to 0). The snapshot's `depths` always shows the knob's own depth for the current
    target; a project without them gets the defaults (`lfoDepthsFrom()` in `lfo.ts`, which
    clamps each to its range). Presets and File → New put them back to the defaults. One undo
    step puts the target and its depth back together.
  - **Rates locked to the bar** (PR 66): the Rate knob steps through `LFO_DIVISIONS` (`lfo.ts`):
    16 bars and 8 bars (item 87: a filter that opens over a whole part of a song), 4 bars, 2 bars, 1 bar,
    1/2 … 1/32, 1/64 (saved as `'16/1'`, `'8/1'`, `'4/1'`, `'2/1'`, `'1/1'`…; the knob
    reads "4 bars"…, `lfoDivisionLabel()`), always the division at the tempo
    (`divisionToHz()`, which reads `p/q` with a dot or T as a fraction of a bar,
    `divisionBars()`). The free rate in Hz and the LFO card's ⋯ menu (its only option) are
    gone; `synth.lfo.rate` and `sync` are still saved, but nothing reads them, and a project's
    division that the knob doesn't have is ignored. While playing, the shared LFO starts its
    cycle with bar 1 and again on each bar line where a cycle begins (`lfoAlignBars()`: every
    bar for a division of the bar, every 2 to 16 bars for the long rates, every 3 for a dotted
    1/8): `restartLfoAt()` in `liveEngine.ts`, from `schedule()` as it builds step 1, starts a
    new oscillator there and stops the old one, so the wave moves with the pattern and comes
    back into step after a tempo change. Before PR 66 it ran free from whenever it first
    started. The export's LFO starts with its first bar, as before. With RETRIG each note's own
    LFO is unchanged (a 4-bar rate barely moves within a hit).
  - **The card** (PR 75, options A + B of four mockups; `LFOGroup.vue`; the same size as
    before, 189 px beside Effects, and Noise above it unchanged; since item 83, from 1200 px, beside
    Noise under the shapes, 185 px). No header: a **ribbon** down
    its left edge names it and is its switch, as Noise's (amber, `--lfo-mod`, while on; an LED
    at its top). A **screen** (`.lv-screen`, in each theme's screen colours) draws the wave
    across one bar over the pattern's 16 steps, the ones that are on marked along the bottom:
    Rate shows as cycles per bar, Depth as the wave's height, and with RETRIG the wave starts
    again at each step that's on (`src/lib/lfoPlot.ts`, unit-tested; a 2- to 16-bar rate shows
    its whole cycle, "4 bars · 4 bars shown"). Its readout names the rate, and the target and
    depth ("Pitch 25 cents"), or in amber why the LFO moves nothing ("No Pulse", "FM off":
    `.lfo-status`). Under it Rate, Depth, the wave and RETRIG (`PillSwitch`, now inside
    the card) on one line (the wave: two **keys** with the wave drawn on them, the chosen one
    down with its wave in the LEDs' colour like FM's ratio keys (in the accent until PR 93), `.lk-key`, PR 83, option 1 of two mockups; the other lit them
    in amber with the names; 52 × 36 px, 46 × 26 under 1200 px so the card stays 154 px; a
    small switch with LEDs before), and a **patch bay** (`.lv-bay`): an "LFO out" socket and the five
    targets' sockets (still `role="radio"` buttons, named as before), with one cable from LFO
    out to the target's, hanging under the sockets between (`cablePath`); a click on a socket
    moves it. One cable, because the LFO has one target; the plugged socket is where the patch
    cables would leave from (since item 83 the Sound part's back has the LFO's as one of them:
    docs/cables.md). A target that does nothing right now is dimmed, with a
    title saying why. Rotary selectors for Wave and Target (option C) were turned down.
    Under 1200 px the card isn't stretched (154 px), so the knobs sit over the Wave switch and
    RETRIG beside the screen (a media query, not a container query: the desktop's card is
    narrower than a tablet's but taller); a narrow screen shows the rate and depth only. The phone's
    Mod page has this card too since PR 106 (until then the card as
    it was, `classic`: the power tile, the Target switch's five buttons on a line of their own,
    option C of PR 61's mockups; unused since, it was removed in item 97).
- Audio export uses a **separate** offline engine (`scheduleStepSequencer.ts`), fed by the
  `exportState` computed. It renders every machine, the notes a bar at a time as the render goes
  (item 86: docs/export.md, "Built a bar at a time"). Its notes come from `note.ts`, as the
  live engine's (PR 112); its effects graph is its own, so changes to the effects (new
  parameters, changed gain staging) must be mirrored there, or exports will sound different.
  (Until PR 34 it sent the noise layer through drive, delay and reverb, unfiltered; now it
  matches the live engine: 40 Hz–16 kHz, straight to the master.) See "Export audio".

## Feel
- The plan's item 87; the maintainer's note 6 after PR 206: "what (if anything) can be added as a feature
  that could help the music sound more human and less robotic?" The musician of that review designed it; the
  maintainer heard three beats at three amounts (`scripts/audition-kinds-87/`): "Feel: Add it".
- **A knob beside Swing**, from **Tight** (0, the default: every note as its step says, as before) to
  **Loose** (100 %). Pure, unit-tested: `src/audio/feel.ts`. Towards Loose:
  - **the kick never moves**; the **snare** (claps and toms too) comes a touch late, up to 14 ms, growing as
    Feel squared (at half, a quarter of it); a cymbal stays;
  - **the hats** and small percussion are softer between the beats, as a hand plays them (3 dB on the "e"
    and "a", 1 on the "and"), and drift slowly round the beat, up to 5 ms either side;
  - **no two hits are quite alike** in loudness, tune (a few cents) and length, and a soft hit is duller too;
    a ghost note varies the most;
  - **the Bass lands with the kick** where they share a step, else up to 4 ms off, as **the Synth** is, their
    loudness and filter a little different each time.
  - Drift, the delay, the LFO, Chop, the ambient sounds and each bar's start keep the tempo's own time: a
    bar's first step is never early, a snare never is, and nothing moves more than 8 % of a step.
- **It isn't random** (what was turned down: a Humanize that rolls anew, docs/plan.md): each amount is a
  fixed sum of the bar, the instrument and the step (`drumRoll()`, as Chance's), the bars counted from Play
  or the export's start. So a bar plays the same live, in an export, in every stem and in the MIDI file,
  the stems still add up, and a song exported is what was heard.
- **Where it's applied**: `feltDrums()` on a bar's hits, `feltBass()` and `feltSynth()` a step at a time, in
  both engines (`liveEngine.ts`'s `schedule()`, `scheduleStepSequencer.ts`) and in `lib/export/midi.ts` (a
  note's loudness and time). A drum's part is by its sound (`feelKind()`: a rim in the snare's slot plays the
  snare's); a kept sound's by its slot. A step played off its time keeps its repeats evenly spaced.
- **Controls**: the Full view's knob (`transport.feel`, MIDI-learnable, between Swing and the display), read out "Tight",
  "20%", "Loose". The Simple view and phone mode have no room for a second number, so **their Swing number
  opens a sheet** (`SwingFeel.vue`, "Swing and feel": a slider for each, their ends in words, a line saying
  what they do); its − and + still step the swing.
- **Saved** as `transport.feel`, only above 0, so a project, a share link and an undo step without it are as
  they were; an older project has none and plays Tight. File → New is Tight. **Roll a song in a style sets
  it** (docs/patterns.md, "Styles"); Any style, presets and dice leave it.
- Tests: `feel.test.ts` (Tight changes nothing; the kick still, the snare late, never past 8 % of a step, a
  bar's first step never early; the same each time; the Bass with the kick; ghosts; the hats' beats),
  `export.test.ts` (the MIDI file's times and velocities), `snapshot.test.ts`'s round trip. Browser tests: the
  knob, its words, saved and undone; the same hits at the same times playing and in an export, the kick on
  its step and the snare late; the sheet in the Simple view and on a phone.

## The master switch

**The master switch** (the plan's item 68, the maintainer's 11; `src/audio/master.ts`):
**MASTER**, a toggle in the Pedals card's header (`PillSwitch`, as the cards' VEL), off by
default. On, the whole mix, after the Volume knob and before the output limiter, gets what a
mastering engineer's first pass would give it:
- a **low cut** at 30 Hz (a 12 dB/octave Butterworth high-pass), so nothing under the music eats
  headroom; **air**, +2 dB above 10 kHz (a high shelf of slope 1);
- a slow **2:1 glue compressor** from −20 dBFS (a peak detector on the louder channel, a 6 dB soft
  knee, 30 ms attack, 300 ms release, smoothed in dB), so the parts sit together;
- **+6 dB into the limiter**, which catches the peaks. The app's songs came out at −15 to −21
  LUFS before it (the limiter and Normalize work on peaks, not loudness); with it about −13 to
  −17, near released music on streaming (−14).
- **Picked by ear**: A of three on an audition page (`scripts/audition-snare-master/`: five of the
  app's own songs rolled in their styles, each clip's loudness under it, and a Match loudness
  switch to hear the tone apart from the level). B (only +2.5 dB into the limiter) and C (gentler:
  from −18 dB, +1 dB of air, +3 dB, to about −16) weren't picked. Rendered through the built
  switch, the songs match the audition's A to within −134 dB.
- **Off, nothing changes**: live, the worklet passes its input through bit for bit (and starts
  from rest, so switching it on again doesn't carry an old state); the export skips it. Switched
  while playing, the mastered sound crossfades in or out over 30 ms (`MASTER_FADE_S`): no click.
- **One algorithm for both engines**, as the limiter's: `masterState()`, `masterEq()` and
  `masterGain()`, self-contained and a sample at a time, their source copied into the live
  engine's AudioWorklet (`loadMaster()`, `createMaster()`, `setMaster()`), which joins with the
  limiter once both have loaded (`masterGain` → master → limiter → `output`). **The export**
  (`masterFiles()`, in `exportFiles.ts` after a loop's tail is folded on, before the limiter): the
  EQ on each file (it's linear, so the stems still add up), then the compressor's gains worked out
  on the mix and put on every stem, as the limiter's are; a loop goes round once first, so the EQ
  and the compressor start where they'd be as it plays round, not from rest. The one-shot gets it
  with the switch on; the hit behind the Envelope card and Keep as drum don't (a hit, not a song).
- **Not on the views**: the scope, the spectrogram and the meters read `masterGain`, before it, so
  they show the mix as it is. Record a take records `output`, after it, as heard.
- **Saved** as the project's own group, `master: { enabled }`, not in `fx`: a Synth sound preset
  sets the whole `fx` group, and the master is the song's. A sound preset or a sound reset leaves
  it; File → New turns it off; a whole project saved before it opens with it off (a part of one,
  as a share link's settings, leaves it as it is). One undo step. Counted as `tool/master` (see
  "Analytics"). Not MIDI-learnable (a toggle).
- **Only in the Full view** for now: the phone's FX page and the Simple view's are full with four
  pedals, so it waits for their mockups (items 62 and 72). It's the project's, so it plays in
  every view.
- Tests: `master.test.ts` (the EQ's curve, the compressor's gain and timing, the stems adding up,
  a quiet sound 6 dB louder, a loop primed), `snapshot.test.ts` (saved, older projects, presets);
  browser tests (the switch saved, undone, counted, File → New; a quiet song about twice as loud
  exported and live, under the limiter, and as it was once off; a loop's stems adding up).

## Smooth playback

**Smooth playback** (PR 201; the maintainer's 18 after PR 188: an older iPad, 2019, an A10 chip,
crackled and lagged, the Simple view as much as the Full one). The ?perf readout's photo from that
iPad (docs/checks.md) showed the scheduler on time (ticks 47 ms apart at most, steps 73 ms ahead,
none skipped) and the screen up to 154 ms late: it's the sound's own thread, and the drawing beside
it, that run short of time. An A10 runs on two fast cores, so one takes from the other.

**A bigger buffer isn't on offer in Safari**: `latencyHint: 'playback'` was the first idea, and
WebKit ignores it (measured: every hint gives the same 2.9 ms blocks). So the way to steadier sound
there is less to work out for each block. Measured in WebKitGTK, one core of a 2.8 GHz Xeon, with
the drawing hidden, a seeded song in the Simple view (the sound's thread and its reverb helper):

| Seed | Before, playing | After, playing | Before, after Stop | After, after Stop |
|---|---|---|---|---|
| 7979 | 61 % | 30 % | 39 % | 14 % |
| 5 | 71 % | 33 % | 42 % | 12 % |
| 23 | 46 % | 38 % | 19 % | 12 % |

What a part costs there: the reverb's convolver 8–12 % (as much on silence); the drive's shaper,
worked out at twice the sample rate, 3 %; a Pulse voice's comparator, at four times, 11 % for each
voice of each note; the lo-fi pedal 2 %; a Drift chord of 4 notes × 5 voices 8 %; the limiter 1 %;
a filter or a delay 0.1 %. Apple's own devices do convolution and the oversampling faster than
WebKitGTK, so the iPad's share may differ: only it can say.

- **What's off is out of the graph** (`src/audio/idlePath.ts`, unit-tested: `createIdlePath()`).
  A pedal that was off was passed round, but still fed and still worked out. Now each has a path
  that joins just before it's needed (`use()`, about 100 ms ahead at a bar line) and leaves once its
  tail has died away (`rest(at, tail)`, on the audio's clock, so a suspended context waits):
  the lo-fi pedal, the overdrive, its CRUSH, each reverb chain (its decay and 2 s), each REV swell,
  each delay line (its echoes' length). Nothing changes in the sound: it leaves only when silent.
  The overdrive fades in and out of it (`driveOut`): its shaper gives a constant offset of about
  0.004 even on silence, which would tick joining at once (measured: no step over −95 dB).
  `rest()` told again on the way keeps its first time (REV tells its other swells at every step).
  A new effect should get one too. MASTER off costs 0.2 % and stays where it is.
- **Pulse as one oscillator** (`pulseSeries()` in `waves.ts`; both engines, through
  `createVoiceSource()`): for a width that stands still, the comparator's own shape as a
  `PeriodicWave`, not normalized, so it's as loud: the harmonics are within about 0.3 dB of the
  comparator's from 15 to 50 %, and 1.5 dB at 10 % (checked against it in Chromium). Two things it
  copies: the curve's steepness (`EDGE`) and the browser's own sawtooth, which reaches only 0.849
  (`sawHeight()`), so a pulse is thinner than its Width says, as it always was. The comparator
  stays while the LFO moves the width (PW), and under 10 %, where the sawtooth crosses the
  threshold only by its ripple, which no one wave has (the app's own sounds use 10–50 %).
- **Drift's voices** (`playDriftNote()`): each voice's detune is worked out once a block
  (`automationRate = 'k-rate'`: what moves it, its wander and Motion, is slow), and the taps for
  Motion's spread are made only once it moves (`follow()`), not for every note. A chord costs
  about half. Both engines.
- **Fewer frames on a slow screen**: the views' clock gives half as many ticks while the screen
  keeps coming late (docs/rail.md, "The views' clock").
- **Not done**, as each changes the sound or the feel: the sound at 32 kHz (duller), a shorter or
  lighter reverb, fewer unison voices or Drift voices on slow devices. `?perf=32k` and
  `?perf=plain` try two of the ways on the device itself (docs/checks.md, "The ?perf readout").
- **The guitar** (item 95) costs about what the swarm and a wave do: docs/guitar.md, "What it costs".
- **Possibly also in it**: a WebKit fault in iPadOS 17.5 (bug 274507: distortion with a worklet
  and a 44.1 kHz context, fixed later in 2024). The app always uses worklets (the limiter). The
  readout names the Safari version, and `?perf=plain` plays without them.
- Tests: `idlePath.test.ts`, `waves.test.ts` (the wave is the comparator's; one oscillator),
  `viewClock.test.ts` (the pace), `perf.test.ts`; browser tests: "Smooth playback: what's off is out
  of the graph…" (each pedal joins switched on, and leaves after its tail) and "Smooth playback: a
  Pulse is one oscillator…" (as loud as with the comparator).
