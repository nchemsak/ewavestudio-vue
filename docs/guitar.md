# The shoegaze guitar

The guitar (PR 218, the plan's item 95): strummed chords for Drift, one long note for the Synth, and
Fuzz, the kind in Roll a song that plays both. Read it before changing `src/audio/guitar.ts`, Drift's
three guitar sounds, the Synth's three guitar waves or their keys, and update it in the same PR.
CLAUDE.md ("These notes, and docs/") lists the other files.

Asked for in the maintainer's note 5 after PR 214. It isn't a fifth instrument: a shoegaze song has two
guitar parts, the wall of chords and one note that hangs over it, and the app has a player for each, so a
song can have both at once. **While Drift plays the guitar, it can't play its strings.**

It's all Web Audio's own nodes: no recordings, nothing to load, so it opens offline and plays at any
pitch, and both engines and the audition build the same graph. `src/audio/guitar.ts`, unit-tested in
`guitar.test.ts` (the pure parts, and the graph on a stand-in for the browser's audio).

**Picked by ear** from a listening page (`scripts/audition-guitar-95/`, "Ephemeral Wave: your notes after
PR 217", private to the maintainer): three guitars, each heard as chords, as a long note and in a rolled
song, beside Drift's strings of today. The maintainer: "Guitar 1 and Guitar 2 and Guitar 3", all three.

| On the page | Drift's sound | The Synth's wave | Fuzz's version |
|---|---|---|---|
| Guitar 1 | Strum (`strum`) | Sing (`gtr-sing`) | `daydream-fuzz` |
| Guitar 2 | Reverse (`reverse`) | Howl (`gtr-howl`) | `daydream-fuzz-heavy` |
| Guitar 3 | Shimmer (`shimmer`) | Clear (`gtr-clear`) | `daydream-fuzz-bright` |

The app's render was compared with the clips the maintainer heard: the Synth's, Drift's and the mix's
levels are within about 0.2 dB of them, in nearly every band.

## The wall (Drift's guitars)

- **Three of Drift's sounds**, after the six (`DRIFT_SOUNDS`, docs/drift.md): **Strum** (strummed, the
  tremolo arm in the hand the whole time, so every strum sags and comes back), **Reverse** (struck
  twice a bar and turned round, each hit swelling from next to nothing, as a tape run backwards) and
  **Shimmer** (sixteenths brushed so fast they blur, brighter, less distortion). Settings: `WALLS`.
- **The graph** (`createWall()`): each held note is a string (a plucked string's harmonics, `stringSeries()`)
  with **a distortion of its own**, so a chord stays a chord: one distortion for them all makes notes that
  aren't in it, which is what a cheap fuzz does to a full chord. Every string is played twice, a few cents
  apart, once to each side; each side then goes through an amp, a speaker's roll-off and a chorus. It
  goes into Drift's filter, so the rest of Drift works on it as it is: Filter, Motion, Pulse, Octave,
  Voicing, Strike, Lift, Particle, its Pedals and level.
- **The strings start and end with the chords**, as the swarm's voices do: a `WallString` is a
  `DriftSounding`, so a note two bars share carries on. A string is silent until it's strummed.
  `step()`, which both engines call as they build each step, strums the strings held then, from the lowest
  up, or from the highest down on an upstroke (`strumHit()`: seeded, so an export plays what was heard),
  and moves the arm.
- **Drift's knobs on a guitar**: **Drift** is how far the arm dips (60 cents at most, `ARM_CENTS`); **Wave**
  how hard the strings are driven and how bright they are, as picked in the middle (`wallTone()`);
  **Spread** how far apart the two sides are; **Attack and Release** at their lowest are "at once" (a chord
  comes in with its first strum and stops a quarter of a second after it's let go), longer than that a
  fade as much longer as the knob says (`wallFades()`). **Voices rests**: each string is doubled already.
- **On screen**: the swarm's screen is titled "Guitar: Strum" and says "strummed · arm 70% · warm" over
  "in at once · out at once" (its words are in two lines since this PR, as they were meant to be: a new
  line inside one of them put the second line's first half up in the first). The dice never rolls a
  guitar: it's picked (`randomDriftSound()`).
- **Live** (`liveEngine.ts`): the two amps are made when a guitar is first held and put down once it isn't
  (`wallNow()`, `putDown()`): another sound picked, Stop, or a preview over. They go when their strings
  have rung out, so a sound without a guitar costs nothing. Picked while playing, the chord held goes over
  to it at once.
- **Export** (`scheduleStepSequencer.ts`): the same strings and strums, bar by bar. A seamless loop's
  carried note starts at full level at once.
- **Saved** as `body` in the snapshot's `drift.sound`, **only for a guitar**: a project without one is
  saved, and shared in a link, byte for byte as before, and a sound saved before reads as the swarm.

## The long note (the Synth's guitars)

- **Three waves for the pads** (`GUITAR_WAVES`; `PAD_WAVE_IDS` in `waves.ts`): **Sing** (smooth and dark,
  its own octave feeds back), **Howl** (two strings a fifth apart, bent up into the note, the most
  distortion) and **Clear** (clearer at first, then the harmonic an octave and a fifth up blooms over it).
  Settings: `RINGS`.
- **A note hangs until the lane's next one**, whatever wave that has: 8 s at most (`RING_MAX_S`). One at a
  time, as a hand would play it. After about half a second its own harmonic takes over from the string,
  slowly, with a vibrato that grows: that's the feedback, made rather than modelled, so it never runs away
  and is the same each time. Stop ends it. Heard by itself (a pad while stopped, a MIDI key, the one-shot)
  it lasts 2.5 s (`RING_ALONE_S`).
- **The Envelope's Decay doesn't shorten it**; its Attack brings it in. Unison rests (its strings are doubled
  already). The pitch envelope, FM, Slide, the LFO, the filter and its envelope work on it as on any wave
  (`createGuitarSource()` is a source as an oscillator is); a slide into a Howl replaces its bend.
- **How it's ended**: `playNote()` returns `cut(at)` for a long note, and each engine calls it as the lane's
  next note starts (`endRing()` live, `ringing` in the export; `cutRing()`). Cut while it's still coming in,
  it gets there first, so nothing jumps.
- **In a seamless loop** the last note rings on round the end, until the loop's first note
  (`lastRingEnds()`). **In the MIDI file** it's a note held until the next one.
- **Its keys** (`GuitarStrip.vue`): Sing, Howl and Clear under the wave tiles in the Full view, and in the Simple
  view's wave box, where they are keys like the waves' with a small guitar on each (item 97). On the phone they join the wave keys ("GTR" over the name), since a strip of their own
  didn't fit at 568 × 320. A pad's ⋮ pop-up has the three, each with an icon of its own (`WaveIcon.vue`).
- **Random never picks one**: each pad's note would cut the last one's short. So they have no tick box.

**Fuzz**, in Daydream's list, plays both: docs/patterns.md, "Styles".

**What it costs** (one core of a cloud machine, a four-note chord): the wall 2 to 3 % in Chromium and about
4.4 % in WebKit, where Drift's six-voice swarm is 3.7 %; the long note 2 to 3 %. A string is distorted at
twice the sample rate only where that's heard (`stringRate()`: a high string, driven hard): at twice the
rate for all of them the wall took about 10 % in WebKit, and what folds back down at the plain rate is 55 dB
under the string or less.
