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
  Decay / 4, kept under 18 kHz) → the level's envelope (3 ms attack; while the note is tied or slid it
  eases to half its peak, then a decay to nothing, each with time constant Decay / 3, ending at hold + 1.6 × Decay) → a
  cut gain → the drive, as the synth lane's notes (so the delay, reverb and lo-fi pedal too).
  At full velocity the peak is 0.5 × the machine's level. **Accent** (`accent`, 0–1): up to
  +6 dB, the filter's envelope up to 2 octaves further and up to twice as short
  (`bassNoteShape()`). **Slide time** (10–400 ms): each glide is a `setTargetAtTime` on both
  oscillators' frequency, time constant a third of it.
- **How loud a tied note is** (item 109, the maintainer's note 18 after PR 229: "when using the TIE in bass, it makes
  the bass volume much louder. Is that just the way it works or is there a fix?"): a fault. A held note stayed at its
  peak until its last step, while every other one starts to die away at once: four steps tied were 5.5 to 11.5 dB over
  the same four pads played (the loudest 0.4 s, as the ear weighs it, each of the seven sounds). It settles to half its
  peak now (`HELD` in `bass.ts`), as quickly as it dies away. Tied over four steps it's within 1.3 dB of the four pads
  played, and two tied within 3 (the maintainer, after trying it: "I think the bass sounds fine"); a note that isn't tied or slid is as it was. The moving sounds have the same level
  under them. Songs saved with ties are a little softer there.
  - **Roll a song keeps its balance**: half its kinds hold their bass, and their trims, and the maintainer's picks by
    ear, were made with it at its peak. They'd have lost 2 to 4 dB. So a rolled line with held notes plays harder, as
    loud over the bar as it was (`evenHeld()` in `roll.ts`, with `bassBarPower()`'s sum). Rendered with the old code and
    the new, fifteen kinds, six lines each: thirteen within 0.4 dB. A kind whose notes are at full velocity already can't
    play harder: Trip hop and Downtempo are 2 to 2.5 dB softer, and by the sum Lofi, Desk lamp and Beach's Dub about 1.5. The
    bass's dice in a style do the same.
  - Tests: `bass.test.ts` (the level's own automation, tied and not; four pads tied beside four played), `styles.test.ts`
    (every kind's lines as loud as they were balanced, none over full velocity).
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
  (`role="radio"`, "Bass wave"; five since item 105, below) and Sub in a column, one big screen (`src/lib/bassView.ts`,
  unit-tested: a note of the sound worked out at a low rate, a state-variable filter
  oversampled 16 times, on the lane's first note or the key's root; its level's envelope
  dashed; the cutoff's fall in pink), and a card of knobs, **Filter** (Cutoff, Reso, Env) and
  **Note** (Decay, Accent, Slide), each with its value under it: from 1200 px the three in one row
  (item 83; the knobs were under the screen, beside the Effects card, until then); narrower, the
  knobs take a row of their own; one column under 720 px. The pedals, everyone's, are a part of their
  own (the Pedals tab under 1200 px). Rhythm's three rows are hidden (CSS). Kept mounted
  (`v-show`) so MIDI learn sees its seven knobs (`bass.*`; 43 learnable knobs with the rail's
  `bass.level`). The screen takes no drag yet.
- **Three sounds that move** (item 105, the maintainer's note 14 after PR 224: Claude had measured that in Drum and bass and
  Dubstep "the bass is almost only a low hum that never moves"). Heard first on a listening page made in the app itself
  (`scripts/audition-bass-105/`): **Churn**, **Growl** and **Wobble** kept, Talk (a vowel) turned down. Each is built by
  `buildMove()` in `src/audio/bassMove.ts` in place of the plain voice, for both engines (`playBassNote()` calls it):
  - **Churn**: on the left and on the right, two saws a little out of tune and one an octave up, pulling apart and back together;
    a filter that breathes, and a notch that wanders the other way on each side. What drum and bass calls a reese.
  - **Growl**: the same saws and a rough FM tone, driven hard through two peaks shaped like a mouth that opens and shuts.
  - **Wobble**: the plain voice's two waves, its filter swinging open and shut, with a little drive.
  - Under each **a clean sine at the note's own pitch**, as loud as Sub says, which never moves (a plain bass's Sub is an octave
    down). Cutoff, Reso, Env, Decay, Accent, Slide and Tie work as on a plain one.
  - **The movement is one line from 0 (shut) to 1 (open)**, `moveAt()`, a cosine worked out from where the note is in the song, so
    a note that starts halfway through a swing starts there and the export moves as the app does. **Speed** (`moveSpeed`): a swing
    in 2 bars, 1 bar, 1/2, 1/4, 1/4T, 1/8, 1/8T or 1/16, **Mixed** (another speed each half bar, four bars round:
    `MIX_SWINGS`) or **By note** (once over each note, however long). **Depth** (`moveDepth`): how far either way from
    the middle. A note played by hand, or the screen's, starts shut.
  - **How loud** (the maintainer, after the page: "pay attention to the loudness of these basses. I noticed a lot of the new ones in the
    examples provided were too loud compared to the rest of the music"). They were: 3 to 6 dB over the plain saw with the same
    knobs. `LEVELS` sets each one's moving part and its clean low note apart. Measured now, bass against the rest of the song, over
    three rolled songs of each kind (`scripts/audition-bass-105/README.md` says how): the whole bass within 1 dB of the same
    song's plain one (Growl 3 dB under it), and above 180 Hz, all that a phone's or a laptop's speakers play, 1 to 4 dB **under** the
    rest of the song, where the page's were up to 11 dB over it (Growl; 7 in Dubstep, 6 in Minimal). Change a sound, and measure again.
  - **Where** (look A of two mockups; B had a switch, MOVE, beside Saw | Square): **a tile each**, beside Saw's and Square's, one
    lit (`src/lib/bassTiles.ts`: the tiles, and what each sets; one that moves is always a saw), two across and three down with
    Sub the sixth, and **a group Move** after Note (`BassMove.vue`): Speed a stepper, ◂ and ▸, whose window opens a list of the ten,
    and Depth a knob (`bass.moveDepth`, MIDI-learnable). Move is dim on Saw and Square, as it does nothing there. The screen draws
    a bar of it (two bars for "2 bars"), its wave and, in pink, how open it is (`moveView()`, a picture, not its
    sound). **Its Sub is a line of its own** there (item 115, the maintainer's note 2 after PR 232: "I don't see a visual difference in the
    bass sound screen when turning the Sub knob when Churn, growl and wobble are selected"; B of two): behind the wave, in the blue of
    the picture beside its knob, as tall as Sub is up, and the same all along, as that low note never moves. "+ SUB" over it is that blue
    too. On Saw and Square the wave is still drawn with its Sub in it. The Simple view's Pads page has the five as keys, its Sound page the tiles and Move; on a phone Move is under
    the screen. The backs' cable "Bass plays a" has a socket for each (docs/cables.md).
  - **Saved** in the sound as `move`, `moveSpeed` and `moveDepth`, only while it moves, so a project without is as it was; a value
    that isn't one (`talk`, say) is off. An older copy of the app plays a saw.
  - **Roll a song** uses them in six kinds (docs/patterns.md, "Styles"). The sound die moves one roll in four. No
    preset does: the six are as they were, but **Growl is called Snarl** now (its id, `growl`, stays), as Growl is a sound.
  - Tests: `bassMove.test.ts` (the speeds, Mixed, Depth, By note, the tiles, the screen), `bassPresets.test.ts`; in the browser
    "item 105: Bass's three that move…" and "…a moving bass exported…" (opens as often as Speed says, no louder than the saw).
- **The mixer** (PR 116, item 4's part 2a; option L's meter of the mockups): see "The rail's
  mixer".
- **Bass's Sounds and Patterns** (PR 117, part 2b; `src/lib/machines/bassPresets.ts`,
  unit-tested): while Bass is chosen the headers' steppers (the transport's boxes until item 50,
  see "Sounds and Patterns") are Bass's sounds, **Sound presets ·
  Bass** (Sub, Acid, Rubber, Pluck, Growl (Snarl since item 105), Hollow, and a dice "Random Bass sound"; "Bass sounds"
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
