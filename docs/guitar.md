# The shoegaze guitar

The guitar (PR 218, the plan's item 95): strummed chords for Drift, one long note for the Synth, and
Fuzz, the kind in Roll a song that plays both. Read it before changing `src/audio/guitar.ts`, Drift's
three guitar sounds, the Synth's guitar waves or their keys, and update it in the same PR.
CLAUDE.md ("These notes, and docs/") lists the other files. The last section is something else: the guitar helper,
for playing along with a real one.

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
| Guitar 2 | Reverse (`reverse`) | Howl (`gtr-howl`), until item 104 | `daydream-fuzz-heavy`, until item 104 |
| Guitar 3 | Shimmer (`shimmer`) | Clear (`gtr-clear`), until item 104 | `daydream-fuzz-bright`, until item 104 |

**Howl and Clear left the Synth** (item 104, the maintainer's note 10 after PR 224: "I don't like the guitar sounds on the
synth. Keep SING … Get rid of howl and clear and the ROLL A SONGs that use them need them removed"). Three new ones, "more
scooped mid, smooth distortion", made with a string, a pick and a speaker (Velvet, Glide and Stack), were heard on a listening
page and none was picked, so Sing is the Synth's one guitar. **A song saved with Howl or Clear still has them**: their sounds
and ids stay in the code, and their keys show in that song only (below). Drift's three weren't in the note and stay.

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

- **One wave for the pads, Sing** (smooth and dark, its own octave feeds back); and, for the songs that have
  them, **Howl** (two strings a fifth apart, bent up into the note, the most distortion) and **Clear**
  (clearer at first, then the harmonic an octave and a fifth up blooms over it). `GUITAR_WAVES`;
  `PAD_WAVE_IDS` in `waves.ts`; settings: `RINGS`.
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
- **Its key** (`GuitarStrip.vue`): Sing under the wave tiles in the Full view, and in the Simple view's wave box, where it's
  a key like the waves' with a small guitar on it (item 97), as wide as two beside Random. On the phone it joins the wave
  keys ("GTR" over the name), since a strip of its own didn't fit at 568 × 320. A pad's ⋮ pop-up has it too, with an icon of
  its own (`WaveIcon.vue`).
  - **Howl's and Clear's keys show while a pad of the song plays them**, in any of its patterns (`guitarsFor()`, item 104),
    beside Sing: so an old song shows what it plays, and can go back to it. A pad's pop-up has the one that pad plays.
    Once no pad uses it, its key goes; Undo brings it back.
- **Random never picks one**: each pad's note would cut the last one's short. So they have no tick box.

**Fuzz**, in Daydream's list, plays both (Strum and Sing since item 104): docs/patterns.md, "Styles".

**What it costs** (one core of a cloud machine, a four-note chord): the wall 2 to 3 % in Chromium and about
4.4 % in WebKit, where Drift's six-voice swarm is 3.7 %; the long note 2 to 3 %. A string is distorted at
twice the sample rate only where that's heard (`stringRate()`: a high string, driven hard): at twice the
rate for all of them the wall took about 10 % in WebKit, and what folds back down at the plain rate is 55 dB
under the string or less.

## The guitar helper

For someone with a real guitar on their lap (PR 224, the plan's item 98; the maintainer's note 5 after PR 206, note 3
after PR 214 and note 7 after PR 217): the chord now and the next one in big letters, over a guitar's neck that shows
where the fingers go. **Off until it's turned on**, the maintainer's "secret option": "Make it as a "secret" option that
has to be turned on in settings". Nothing else in the app mentions it, the help and the tour included.
- **Look B of three mockups**, "the neck" (`scripts/mockups-guitar-98/`, each playing along with two songs the app made;
  A was the letters with a songbook's chord box, C the whole song as a sheet of chords). The letters come first, as
  someone playing sits back from the screen with both hands busy.
- **Turning it on**: the gear's **Extras** in the Full view, a guitar in the ☰ menu's last row in the Simple view and
  phone mode (which opens it at once). From then a small **guitar key** is in the top bar, before "?" (before Undo in the
  two small views). `useGuitar.ts` keeps it, with Lefty and the capo's switch, in this browser (`guitar`): they're the
  person's, not the project's, so a project is saved and shared as before.
- **The screen** (`GuitarHelper.vue`, a chunk of its own, fetched when it's first opened): the chord now, the next one, and
  the neck. In Loop it follows the pattern showing: its one chord, or Drift's own bars. The screen doesn't go to
  sleep while it's open (a wake lock, where the browser has one).
  - **In the Full view a strip along the window's foot** (item 111; the maintainer's note 1 after PR 229: "too large and
    doesn't need to cover the entire screen"; the other mockup was a small window to drag about, its neck harder to read from
    a chair). As wide as the app, 206 to 250 px tall (264 under 720 px wide, the chords side by side over the neck). **The
    app over it stays in use**: no dark page, and it's no layer (docs/accessibility.md): opened, the keyboard goes to it, but
    Tab leaves it, and Escape closes it only from inside it. Its key in the top bar puts it away too. The page makes room
    (`--dock`, on `<html>` while it's open): it can be scrolled clear of the strip, the messages and the Phone view button
    sit over it, and a part opened from its box comes into sight above it. Left out of it, as the transport over it has them:
    Play, the song's parts and the lamps. The quick tour puts it away.
  - **In the small views the whole screen**, as it was: the beats left of the chord as lamps that go out (at most its last four
    bars', in fours), and along the foot Play and **the song's parts by their chords**, each a jump (as the display's strip: at
    the next bar line, or where Play starts). A part too short for its chord's name is a bar without one; its tip and its name
    for a screen reader have it. Upright, the letters are larger and the lamps under them.
  - **"⋯"** has what's set once, the capo and which hand (item 111; in sight until then).
- **The neck** (`GuitarNeck.vue`) lies as tablature does: the thickest string along the bottom, the neck's end at the
  left; **Lefty** turns it round. A dot for each finger, numbered as in a songbook (1 the pointer), which slides to its
  next place as the chord changes; a dashed ring there meanwhile, solid on the last four beats. A circle is an open
  string, a cross one that isn't played. It shows as many frets as the song's furthest chord needs, so it keeps still.
- **Chords | Play along** (item 111; Solo until then, twelve frets with every note of the key, about 47 dots: "I don't quite
  understand what the Solo mode is showing. I think there is too much information"). **One place for the hand and five notes that
  always fit**: four frets, a finger each, two notes on every string, named in words ("Your hand: frets 5 to 8"). "Play any dot,
  in any order: they all fit." The ones in the chord now are larger and green, and a little house marks the key's own note. The
  hand stays through the song; only the green moves.
  - The five (`fiveNotes()`) are the key's pentatonic, major's or minor's; in harmonic minor, which has no flat seventh, the
    second takes its place. They leave out the two notes of a scale that clash with some of its chords.
  - The place (`handPlace()`) is the one nearest the fifth fret of those with two of the five on every string: between frets 3
    and 10 (2 and 11 in harmonic minor), never the open strings. With a capo it's past it, and the frets are still counted from the neck's end, as its dots are
    (the title says so).
- **The capo** (`bestCapo()`) is offered only where one makes the song easier: by at least a whole barre chord, on frets 1
  to 5. It's then on from the start ("Capo 3"), with "No capo" beside it; the letters are the shapes the hand makes, and
  under them what's heard ("Am, sounds as Cm"), and over the neck "Capo on fret 3" (item 111). In Play along the letters are
  always what's heard. Its switch is behind "⋯".
- **Which chord a bar has** (`src/lib/guitarSong.ts`, pure): the chord the Song dice or Roll a song gave the pattern, its
  key change too; unless Drift's plates were changed since, then theirs, where they name a chord; with neither, the key's
  triad the Synth's and Bass's notes fit best, Bass's root counting twice; an empty pattern has the key's own chord. A
  muted instrument doesn't count.
- **The shapes** (`src/lib/guitar.ts`, pure): open ones first, then barre shapes on the A, E or D string, the lowest on
  the neck. A chord with a ninth or more is played as its plain seventh, and says so ("Am7, for Am9"). **Two chords the
  fingers play alike are one**: Am11 into Am7 isn't a change, in Chords. A diminished chord is written "dim" here, as in a
  songbook (Drift's plates write °).
- **How many songs are easy** (24 rolled from each of the 76 recipes, an F counted as easy): in the app's first key, A, 51 %
  as they are and 69 % with the capo; in any of the twelve keys 15 % and 56 %. The rest have a barre chord or more.
- **Wanting a guitarist's opinion**: no one has played along with it yet. The shapes are the common ones.
- Counted: `guitar/on`, `guitar/open`, `guitar/solo` (Play along, under its first name: docs/conventions.md, "Analytics").
- Tests: `guitar.test.ts` (every shape's notes are its chord's, and a hand can hold it; the capo; the five notes, and the hand's place in every key, scale and capo) and
  `guitarSong.test.ts`; in the browser "item 98: …": off at first, turned on, kept; following a song, a jump, a loop;
  the capo and Drift's bars; a phone's four sizes, no word under 10 px and nothing past the edge; "item 111: …": the strip in
  four windows, the app over it in use; Play along, the dots still and the green moving.
