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
| Guitar 2 | Reverse (`reverse`; `backwards` since item 116) | Howl (`gtr-howl`), until item 104 | `daydream-fuzz-heavy`, until item 104 |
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
  once a bar and turned round, swelling from next to nothing into the next bar, as a tape run backwards) and
  **Shimmer** (sixteenths brushed so fast they blur, brighter, less distortion). Settings: `WALLS`.
- **Reverse is once a bar since item 116** (the maintainer's note 7 after PR 233: it "swells twice"; it was made so, on steps 1 and 9).
  That's a body of its own, `backwards`, saved beside the old `reverse`, so **a song saved with the old one keeps its two swells**, under
  the same name. Its swell is as long as the bar at any tempo. Measured at 70, 120 and 160 bpm it's 1.6 to 2 dB quieter than the old one
  over a bar, and its loudest moment no louder.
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
- **Its key** (`GuitarStrip.vue`): a key like the waves' with a small guitar on it, in the row under them in the Full view (a
  strip until item 117) and in the Simple view's wave box (item 97), as wide as two beside Random there. On the phone it joins the wave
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
  two small views). **In the Full view under 720 px, and on a phone, there's no key**: the switch in the gear shows the window and hides it (item 120; the maintainer: "make that a show/hide from the settings menu in
  this view without the extra step"). `useGuitar.ts` keeps it, with Lefty and the capo's switch, in this browser (`guitar`): they're the
  person's, not the project's, so a project is saved and shared as before.
- **The screen** (`GuitarHelper.vue`, a chunk of its own, fetched when it's first opened): the chord now, the next one, and
  the neck. In Loop it follows the pattern showing: its one chord, or Drift's own bars. The screen doesn't go to
  sleep while it's open (a wake lock, where the browser has one).
  - **In the Full view a small window** (item 116, A of two mockups in `scripts/mockups-233/`; the maintainer's note 1 after PR 233:
    the strip along the foot, item 111's and their own pick of two then, moved the page; before that it was the whole screen). **Nothing
    behind it moves, and all of it still works**: no dark page, and it's no layer (docs/accessibility.md): opened, the keyboard goes
    to it, but Tab leaves it, and Escape closes it only from inside it. Its key in the top bar puts it away too. **Dragged by its top
    edge, pulled larger by its corner**, each a button for the arrows too; its letters and its neck grow with it. It opens where it
    was left, as large (`guitar-window` in this browser): first 430 × 306 px at the app's right edge, over the pads; under 1200 px at the
    foot (under 720 px above the instruments' keys there, item 112). 360 × 264 at the least, and never past the window's edge: a smaller browser window moves it in, and it goes back as that
    grows (`src/lib/floatingWindow.ts`, pure). Left out of it, as the transport has them: Play, the song's parts and the lamps. The
    quick tour puts it away.
  - **In the Simple view the same window** (item 119; the maintainer, with the picks after PR 238: "the guitar helper is too large on simple view"; it was the whole
    screen there until then). It opens at its smallest, 360 × 264 px, in the corner over the transport, so Play, the tempo and the patterns stay in reach, and keeps
    a place of its own (`guitar-window-simple`). It's under the ☰ menu and the sheets, and dragging it isn't a swipe to the next page. Its grip and its corner are larger for a
    finger, in both views. Its key puts it away again, as in the Full view.
  - **On a phone the whole screen**, as it was: the beats left of the chord as lamps that go out (at most its last four
    bars', in fours), and along the foot Play and **the song's parts by their chords**, each a jump (as the display's strip: at
    the next bar line, or where Play starts). A part too short for its chord's name is a bar without one; its tip and its name
    for a screen reader have it.
  - **"⋯"** has what's set once, the capo and which hand (item 111; in sight until then).
- **The neck** (`GuitarNeck.vue`) lies as tablature does: the thickest string along the bottom, the neck's end at the
  left; **Lefty** turns it round. A dot for each finger, numbered as in a songbook (1 the pointer), which slides to its
  next place as the chord changes; a dashed ring there meanwhile, solid on the last four beats. A circle is an open string, a cross one that isn't played, **and that string is dimmed from end to end** (item 118, the maintainer's own
  addition: "Can you also indicate visually by dimming the strings that shouldn't be played?"); in Play along every string is played.
  **The frets are numbered under the neck** (item 118, note 6b after PR 234: "can you add the fret numbers either above or below the fretboard?"), in Chords and in Play
  along: the neck's own numbers behind a capo too (on fret 1, the first is 2), those with a dot on a guitar (3, 5, 7, 9, 12) brighter; they and the fingers' numbers are never under 11 px, on the smallest phone too. It shows as many frets as the song's furthest chord needs, so it keeps still. As it opens, or is pulled larger, the
  fingers are at their places at once (item 116; they slid in from off the neck for a moment).
- **Chords | Play along** (item 111; Solo until then, twelve frets with every note of the key, about 47 dots: "I don't quite
  understand what the Solo mode is showing. I think there is too much information"). **One place for the hand and five notes that
  always fit**: four frets, a finger each, two notes on every string, named in words ("Frets 5 to 8"; "Your hand:" went in item 116).
  "Every dot fits. Green fits best right now." The ones in the chord now are larger and green, and a little house marks the key's own note. The
  hand stays through the song; only the green moves.
  - The five (`fiveNotes()`) are the key's pentatonic, major's or minor's; in harmonic minor, which has no flat seventh, the
    second takes its place. They leave out the two notes of a scale that clash with some of its chords.
  - The place (`handPlace()`) is the one nearest the fifth fret of those with two of the five on every string: between frets 3
    and 10 (2 and 11 in harmonic minor), never the open strings. With a capo it's past it, and the frets are still counted from the neck's end, as its dots are.
- **The capo** (`bestCapo()`) is offered only where one makes the song easier: by at least a whole barre chord, on frets 1
  to 5. **It's off until it's turned on** (item 116; on from the start until then, and the maintainer, whose note 2 after PR 233 asked what
  "G sounds as A" meant, has no capo in mind; taking it out altogether was the other choice). "No capo | Capo 3" is behind "⋯". On, the letters are the
  shapes the hand makes, with "Capo on fret 3" over the neck; in Play along they're always what's heard. Kept as `withCapo`: the
  old `capo`, saved as on for everyone who had opened it, isn't read.
- **Which chord a bar has** (`src/lib/guitarSong.ts`, pure): the chord the Song dice or Roll a song gave the pattern, its
  key change too; unless Drift's plates were changed since, then theirs, where they name a chord; with neither, the key's
  triad the Synth's and Bass's notes fit best, Bass's root counting twice; an empty pattern has the key's own chord. A
  muted instrument doesn't count.
- **The shapes** (`src/lib/guitar.ts`, pure, `shapeFor()`): a chord's usual shape where that's an easy one (open strings, no barre), **else a small one of
  three or four strings** (item 118; the maintainer's note 6 after PR 234, "look like bar cords which are too difficult", and then "i like the small shapes most"). F is
  xxx211, Bm xx0432, B♭ xx0331, F#m xxx222, Cm xx1013. Those with a string left open are written out (`SMALL_OPEN`); the rest slide (`SMALL`), the one
  nearest the neck's end, one finger laid over two or three thin strings at the most. A diminished seventh's usual shape stays where it's the nearer, and a power
  chord's always (two fingers). Of 1,920 rolled songs none has a hard chord left. A chord with a ninth or more is played as its plain seventh, and only that is shown ("Am7"; "for Am9" went in item 116, with
  "sounds as"). **Two chords the
  fingers play alike are one**: Am11 into Am7 isn't a change, in Chords. A diminished chord is written "dim" here, as in a
  songbook (Drift's plates write °).
- **How many songs are easy** (24 rolled from each of the 76 recipes, an F counted as easy): in the app's first key, A, 51 %
  as they are and 69 % with the capo; in any of the twelve keys 15 % and 56 %. The rest have a barre chord or more.
  (Counted by the usual shapes, as the capo still is, `usualShape()`: it's for the full, open chords, which ring more than the small ones.)
- **Wanting a guitarist's opinion**: no one has played along with it yet. The shapes are the common ones.
- Counted: `guitar/on`, `guitar/open`, `guitar/solo` (Play along, under its first name: docs/conventions.md, "Analytics").
- Tests: `guitar.test.ts` (every shape's notes are its chord's, and a hand can hold it; no barre chord in any key, and the easy ones as they were; the capo; the five notes, and the hand's place in every key, scale and capo) and
  `guitarSong.test.ts`; in the browser "item 98: …": off at first, turned on, kept; following a song, a jump, a loop;
  the capo and Drift's bars; a phone's four sizes, no word under 10 px and nothing past the edge; "item 116: …": the small window in
  four of the browser's ("item 119: in the Simple view…", its corner over the transport, under the menu, its own place kept), nothing behind it moved and all of it in use, its words at its smallest; dragged, pulled, by the arrows, kept;
  "item 118: a hard chord…", a small shape, its strings dimmed, the frets' numbers, behind a capo too;
  "item 111: Play along…", the dots still and the green moving; `floatingWindow.test.ts`.
