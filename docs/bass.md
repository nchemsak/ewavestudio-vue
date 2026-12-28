# The Bass machine

The Bass machine: its voice, its steps (Accent, Slide, Tie), pads, Sound section, presets and
phone pages. Moved here from CLAUDE.md word for word (PR 164, the plan's item 47; only a note's
pointer to text now in another file was changed). Read it before changing the Bass machine, and
update it in the same PR. CLAUDE.md ("These notes, and docs/") lists the other files.

## The Bass machine
- PR 115 (the plan's item 4, part 1; option K of four rounds of mockups, desktop; the phone's
  is option P, a RHY | BASS switch in its top bar, for part 3). One note at a time, a saw or a
  square with a sine an octave down (Sub), through one resonant low-pass whose cutoff starts
  Env octaves up and falls back within Decay; per step **Accent**, **Slide** and **Tie**. The
  Drive knob of the plan was dropped (the overdrive pedal does it).
- **The sound** (`src/audio/bass.ts`, both engines; `playBassNote()`): saw (or square at 0.6,
  for its loudness) + sine at half the pitch × Sub × 0.9 → a `BiquadFilter` low-pass (Q
  0.7–14.7 from Reso, `bassQ()`), its envelope an offset in cents on `detune` (time constant
  Decay / 4, kept under 18 kHz) → the level's envelope (3 ms attack, held while the note is
  tied or slid, then a decay with time constant Decay / 3, ending at hold + 1.6 × Decay) → a
  cut gain → the drive, as the synth lane's notes (so the delay, reverb and lo-fi pedal too).
  At full velocity the peak is 0.5 × the machine's level. **Accent** (`accent`, 0–1): up to
  +6 dB, the filter's envelope up to 2 octaves further and up to twice as short
  (`bassNoteShape()`). **Slide time** (10–400 ms): each glide is a `setTargetAtTime` on both
  oscillators' frequency, time constant a third of it.
- **One note at a time**: each engine keeps the note sounding; a new one cuts it (`cut()`: its
  own gain down in 5 ms, the oscillators stopped), as a single-voice synth retriggers. MIDI
  notes play Bass while Bass is chosen (unless it's muted), cutting the same way.
- **What the steps play** (`bassPlan()`, pure, unit-tested): per step, the note that starts
  there or null. **Tie** holds a note through the next step whether or not it's on (the next
  step doesn't play); **Slide** glides into the next step's note if it's on (it doesn't start
  again: no new envelope, as on a 303); both on a step: Tie. They chain, round the bar's end;
  a bar tied all the way round starts on its first step that's on. A held note holds until
  its last step starts, then decays (`bassNoteFromHit()`; `stepOffset()` counts swing).
  Live, `schedule()` plays the note that starts on each step (the plan of the lane as it is
  then); the export, `bassNotesForBar()` per bar (with the chain, each bar's pattern; a note
  carried round the bar's end uses its own bar's pattern).
- **Settings** (`src/lib/machines/bass.ts`, like `rhythm.ts`): `createBass()` (refs:
  `wave`, `sub`, `cutoff` 40–4000 Hz, `resonance`, `envAmount` 0–5 octaves, `decayMs` 30–2000,
  `accent`, `slideMs`; `BASS_DEFAULTS`: saw, 50 %, 320 Hz, 55 %, +3, 260 ms, 60 %, 60 ms),
  `bassVoice()` (the plain voice), and the lane, `createBassLane()` (reactive: `steps`,
  `velocities`, `pitches` in Hz, `accents`, `slides`, `ties`, `muted`, `level` 0.6). The
  pads' range is 30–250 Hz (`BASS_MIN_HZ`, `BASS_MAX_HZ`); an untouched pad is the key's root
  two octaves under the pads' (A1, 55 Hz: `bassDefaultHz()` in `snapshot.ts`). The lane is
  the current slot's Bass track as it's being edited, as the synth lane is Rhythm's.
- **Saved** as the snapshot's `bass` { sound, muted, level, lane }, and in each pattern slot
  as a track `{ machine: 'bass', steps, velocities, pitches, accents, slides, ties }` (and
  `every`, item 75, only when a step uses it) beside
  the Rhythm one (`BASS_FIELDS`, `bassOf()`, `loadBassIntoLane()` in `slots.ts`; a slot
  switch, Copy and the chain carry it). A project from before has none: an empty lane and the
  factory sound; File → New the same. An empty Bass track compares the same as none
  (`comparableProject()`), so picking a slot from before Bass isn't an edit. A key or scale
  picked moves Bass's pitches too, in every slot, within its range. Share links include it.
- **The pads** (`BassPads.vue`): SynthStepGrid (pitches × 4 for the pads' colours: Bass's
  30–250 Hz would all be blue; its waves drawn as the bass's wave), then three **strips**,
  Accent, Slide and Tie (`StepStrips.vue`, the Synth's since item 42, see "The Synth's rows": a
  key per step that draws what it does, `Accent on step 3`..., a drag painting them; until then
  rows of caps with an LED, and the slide and tie drawn under the notes' names as an arc and a
  bar, which the Slide and Tie keys draw now), dimmed on a step that's off and not carried into
  (`toggleBassFlag()` in `src/lib/machines/bass.ts`). A step's Slide and Tie are one or the
  other. Two rows of 8 under 640 px, the strips in two lines of 8. A pad's ⋮ opens the pad settings with the note and,
  since item 75, **Every** (`bassPad`, `BASS_MIN_HZ`–`BASS_MAX_HZ`; a key previews it while
  stopped): a step played only in bar 1 or 2 of every 2, or bar 1 or 4 of every 4 ("a bass note
  only on the 4th bar, a turn before the loop repeats", the maintainer), marked with squares on
  the pad's foot; see "Every on the Synth's and Bass's pads". `bassBarPlan()` plays a bar with
  the steps it leaves out turned off, so a tie or slide into one ends there. The header's Clear pads
  resets the chosen machine's (Bass: every step off, A1, no accent, slide or tie); no Repeats
  brush for Bass. The header says **BASS** in its colour with its picture since item 71 ("Step
  Sequencer · Bass" before; see "The instrument shown" in docs/conventions.md), its dot mutes the
  chosen machine. On a narrow Full view its rows sit under pads 1–8 and again under 9–16, as the
  Synth's (see "The Synth's rows").
- **The Sound section** (`BassSound.vue`, `data-bass` on `.ds-sound`): Saw | Square tiles
  (`role="radio"`, "Bass wave") and Sub in a column, one big screen (`src/lib/bassView.ts`,
  unit-tested: a note of the sound worked out at a low rate, a state-variable filter
  oversampled 16 times, on the lane's first note or the key's root; its level's envelope
  dashed; the cutoff's fall in pink), and a card of knobs, **Filter** (Cutoff, Reso, Env) and
  **Note** (Decay, Accent, Slide), each with its value under it: from 1200 px the three in one row
  (item 83; the knobs were under the screen, beside the Effects card, until then); narrower, the
  knobs take a row of their own; one column under 720 px. The pedals, everyone's, are a part of their
  own (the Pedals tab under 1200 px). Rhythm's three rows are hidden (CSS). Kept mounted
  (`v-show`) so MIDI learn sees its seven knobs (`bass.*`; 43 learnable knobs with the rail's
  `bass.level`). The screen takes no drag yet.
- **The mixer** (PR 116, item 4's part 2a; option L's meter of the mockups): see "The rail's
  mixer".
- **Bass's Sounds and Patterns** (PR 117, part 2b; `src/lib/machines/bassPresets.ts`,
  unit-tested): while Bass is chosen the headers' steppers (the transport's boxes until item 50,
  see "Sounds and Patterns") are Bass's sounds, **Sound presets ·
  Bass** (Sub, Acid, Rubber, Pluck, Growl, Hollow, and a dice "Random Bass sound"; "Bass sounds"
  until item 38) and its patterns, **Pattern presets · Bass** (Root, Octaves, Offbeat, Rolling,
  Walk, Squelch, and "Random Bass pattern"; "Bass patterns" until item 38; **Rolling**, three of
  every four 16ths, leaving each beat to the kick, replaced Gallop in PR 147, picked by ear over
  "808", long tied notes sliding to the octave). A sound sets Bass's
  sound from its factory sound up (`bassSoundOf()`); a pattern Bass's pattern only, its notes
  semitones from the key's root in Bass's octave folded into 30–250 Hz (`bassPatternFrom()`;
  only the root, fifth and octaves, so in every scale), off steps on the root. One undo step
  each. A preset is named (its button lit, until item 50) while Bass's sound or pattern is exactly the preset's
  (`bassSoundKey()`, `bassPatternKey()`, compared live: Bass's knobs don't round what they're
  given, so no noting after the panels follow as Rhythm's presets need). The dice: a sound
  (saw 60 %, cutoff 90–900 Hz and decay 90–800 ms on a log scale, so never silent; values on
  the knobs' steps) and a bassline (a one-beat idea repeated, sometimes two alternating, step
  1 the accented root, mostly roots with some octaves and fifths, a fifth of the hits
  accented, slides into a note now and then and the odd tie, never more than four empty steps
  in a row). Counted (see "Analytics"): `preset/bass_sound`, `dice/bass_sound`,
  `preset/bass_pattern`, `dice/bass_pattern`.
- **Pattern Tools and the Melody Maker edit the machine shown** (PR 117): `editSteps`,
  `editVelocities`, `editPitches` in `DrumSequencer.vue` are Rhythm's lane's or Bass's, as are
  the Melody Maker's range (`editMinHz`, `editMaxHz`: 30–250 Hz for Bass) and its notes' length
  on the screen (`bassNoteSteps`: Decay × 1.6). Step Fills, Loudness (Humanize until item 87), Generate (melody or
  arpeggio) and the screen work on Bass's pads as on Rhythm's. Range's octaves move two down for
  Bass (MelodyMaker's `octaveShift`, `poolLo` / `poolHi`): Narrow is about 33–123 Hz, so a
  melody sits low, not at the top of Bass's range. Move: ↓ Oct / Oct ↑ move every Bass pad that
  stays in its range (not the key's octave, as Rhythm's do); Shift moves each step's lists
  together; Reverse keeps a slide or tie joining the same two notes (it now joins the step
  before, which comes after). The phone's pages too since PR 118 (below).
- **On the phone** (PR 118, part 3, which finishes item 4; option P of the mockups): a
  **RHY | BASS** switch in phone mode's top bar (`.pl-machines`, a radiogroup "Machine", "Instrument" since PR 184,
  before the tabs; it sets `machine`, as the rail's rows do). The tabs read P S M F K when
  there's no room for their names (under 720 px until PR 134; their full names at every width
  since item 22, see "Phone mode"), so the bar still fits at 568 px. While
  Bass is chosen (`phoneCtx.lane` is Bass's lane, `PhoneLayout`'s `lane`):
  - **Pads**: Bass's pads, the tiny pads too, the Synth's accent mark (**›**, item 42; an **ACC**
    badge until then) on an accented step and a mark in the corner for what it does to the next
    step, **⤳** (slides into it) or **═** (tied through it). Beside the pads the rows' switch,
    **ACC | SLIDE | TIE**, and under each row of 8 its strip (item 42, as the Synth's: see "The
    Synth's rows"). A hold opens the note sheet with notes in Bass's range (30–250 Hz) and
    Velocity (its Accent, Slide and Tie buttons, in Repeats' place, went in item 42: the strips
    have them).
    The Sound and Pattern steppers and their dice are Bass's presets (`chooseBassSound()`...);
    Octave, Note (item 87), Shift, Reverse and Loudness (the Edit sheet) move Bass's pads (`onEditOctaveShift`, `onEditMove`).
    The four macros are **Cutoff, Reso, Env, Decay** (Bass's own settings).
  - **Sound**: `BassSound compact` (Saw | Square one over the other, Sub, the screen, and the
    six knobs) with a **Mix** group in its knob card (its `mix` slot): the meter
    (`LevelMeter.vue`, Bass's `machineLevel()`), **Level** and **Pedals** (Bass's lane's). In the
    Simple view Level is its card's stairs, Pedals is on the FX page, and Saw | Square and Sub are on its
    Pads page too (`simple/BassWaves.vue`): item 97, docs/play-view.md, "The Simple view, tidied".
  - **Key**: the Melody Maker edits Bass's pads, as on the desktop. **Mod** is greyed out
    (item 24; Rhythm's LFO and Noise until then), **FX** is everyone's.
  Nothing scrolls at 568 × 320 or 844 × 390 (a browser test checks). The hit behind the Envelope
  card stays Rhythm's (Bass's screen draws its own note).

- **The screen plays its note** (PR 119, the maintainer's ask): a click on Bass's big screen (a
  button, "Hear A1") plays the note it draws, only while stopped (`auditionBass()`).
