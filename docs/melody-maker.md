# The Melody Maker

The Melody Maker card: keys and scales, moving a pattern, Generate (melody or arpeggio) and its
screen. Moved here from CLAUDE.md word for word (PR 164, the plan's item 47; only a note's
pointer to text now in another file was changed). Read it before changing the Melody Maker, and
update it in the same PR. CLAUDE.md ("These notes, and docs/") lists the other files.

## Melody Maker
- `MelodyMaker.vue`, with its music theory in `src/lib/melody/theory.ts` (unit-tested).
- **The melody over the piano that plays it** (item 99, the maintainer's notes 5 and 6 after PR 220: "make better use
  of the space", and on a narrow screen "the piano/keyboard should be below the melody display"; look B of three,
  with look C as a switch: "can we add a switch or option to change the view to Falling notes so we can see
  both?"). This is the card in the Full view and the Simple view (`is-stacked`); phone mode's (`compact`
  without `tall`) is as it was, the piano beside the screen. A, the same parts with a longer screen, was the third.
  - **Top to bottom**: the screen; **two octaves of piano right under it**; then Scale, Range and Generate on one
    line. A narrow card (under 560 px of its own width, `is-wide` off: a `ResizeObserver`, its answer taken up a frame later, or Safari reports an error) has one octave, its keys
    132 px long, and Generate on a line of its own. An arpeggio's settings come in over the screen, on one line
    (`has-sets`), and take their height from it, so on a wide card the piano stays put and the card is as tall in
    both modes (288 px, as it was; under 640 px across it grows by them). Melody's note is there only while no
    scale is chosen.
  - **The keys light as the notes play**, in the pad's colour (`is-hit`, from `playingHit`, so nothing is redrawn
    between hits). **Which octaves**: a melody's own (Narrow's, C3 to B4; Bass's two lower), unless another two hold
    more of the pattern's notes (`pianoLow()`); a note outside them lights the same key in the nearest one
    (`foldTo()`). The Cs say which they are (C3, C4). Until item 102 a click on either octave picked the key by
    its name alone, the other octave's outlined.
  - **Each key is a place** (item 102, the maintainer's note 9 after PR 224: "It should go up and down an octave if I
    choose a note on either F3 or F4 … if I just click up to the next octave, it doesn't go up to that octave"). F3
    and F4 did the same: the song moved to the note's name by the shorter way. Now the song goes where the click is:
    from F3, F4 is an octave up and E4 eleven semitones, in every pattern, and only that key is filled. The key
    itself sounds (the very note clicked). `src/lib/melody/keyPlace.ts`, pure, unit-tested:
    - **Where the key is** (`placeOfKey()`): the one clicked, saved as `melody.keyAt` (a MIDI note for the Synth and
      one for Bass, written only once a key has been picked there), while the song still plays around it. A project
      from before, a rolled song, or one moved away since (Pattern Tools' Octave) has it worked out: the root in the
      piano's lower octave, or its upper one if every note is over that.
    - **The piano stays put** (`pianoAt()`) once a key is picked on it, for as long as it has that key on it, so the
      way back is there too. It goes by the notes of all six patterns, not only the one showing, so it doesn't
      slide as a song plays.
    - **Moving** (`createKeyMover()`): the instrument shown goes exactly as far; the other one (Bass, or the
      Synth while Bass is shown) as a whole, by the octave nearest that its range has room for. A note the pads can't play
      (over 2000 Hz, under 100) waits in the nearest octave they can. The mover remembers what was held back, so
      F4 and then F3 again gives the song as it was; an edit in between is kept.
    - **Too high or too low**: a key is greyed out, and says so, when more than half of the song's notes would have to
      play in another octave (`reaches()`). Measured on 22 rolled songs, a typical one starts at A3 and reaches C6 to
      E6, so greying a key for a single note would have left few keys going up.
    - All 24 are one radio group with one Tab stop: the arrow keys go along the piano, black keys too, and Enter picks.
      A key's name has its octave ("F4").
    - **One octave** (a narrow card, phone mode) has one key of each name, so it goes the shorter way, as before.
    - Test: "item 102: the piano's two octaves…"; `keyPlace.test.ts`.
  - **Notes across | Falling notes** (`MelodyModeSwitch.vue`, two small keys in the header before Melody |
    Arpeggio): the pattern from left to right, or standing on end over the piano and coming down onto it, each
    note in its key's column (`FallingNotes.vue`, a chunk of its own; `pianoColumn()`), the scale's lanes lighter
    and the root's in the LEDs' colour. A note reaches its key as it sounds and its pad lights: both run on
    `playView`. The next bar follows this one down, so the end of the bar is never a jump. **In Song mode that's the next
    pattern's own notes** (item 116; the maintainer's note 9c after PR 233; this pattern's again until then, which then jumped), at the
    place in the scale they'll have; in Loop, a pattern waiting its turn, or the same again. As the patterns change, the bar shown
    is kept until both the pattern and the playhead have, as they change a moment apart (`useBarShown.ts`); the key that lights and the
    note badge go by it too. **Which bar it is goes by its place in the song, not by its pattern** (`barAt`, item 119, the maintainer's note 6 after PR 238:
    "just before the pattern changes, there is a brief flash of the wrong notes falling"): a pattern played again is another bar, whose next may be another
    pattern. By the pattern alone, the last repeat's next notes came up as soon as the engine was on it, a beat early, went, and came again. While stopped the bar stands from its
    first step up. Only the group's `transform` changes with the playhead, set by hand. With
    `prefers-reduced-motion` it stands still and the note playing is ringed. Kept in the browser
    (`useMelodyView.ts`, `melody-view`), one for both views, not in the project. Counted as `melody/falling`.
    On a phone's width the name and both switches share one line (318 px at 390); when it's full the name goes
    onto two lines and the switches stay in the card.
  - **What's below is the history of its parts**, true still but for where each sits.
  - Tests: `item 99: the melody is over a two-octave piano…`, `item 99: falling notes…`, `items 116 and 119: falling notes
    in a song…` (every frame of a song A, A, B; it fails by the pattern alone); `useBarShown.test.ts`; `roll.test.ts`, "the
    piano under the screen".
- **The card** (PR 76; option E2 after four rounds of mockups, the same size as before and as
  tall in both modes; **no dropdowns**: the maintainer found a card of switches for every
  choice "chaotic", so words went on steppers and only numbers stayed switches):
  - **Generate** (PR 82, option A of three mockups: a bigger header cap and Generate beside
    the switch were the others) is the card's last line, the card's width, a cap in the
    accent's colours (as Play and Save) with the die for a melody (it is rolled; the preset
    boxes' dice until item 50, see "The die") and rising notes for an arpeggio (worked out, not
    rolled), naming what it makes:
    "Generate melody" or "Generate arpeggio" (`.mm-gen-bar`; 34 px tall, 28 under 1200 px,
    as tall as the switch row it replaced; since item 85 its word is at least 4.5 : 1 on its cap: white
    on a deeper pink in Synthwave, dark on Analog's orange). From PR 76 to 81 it was a small dark cap in the
    header, which a newcomer didn't see as the button to press. **Melody | Arpeggio** moved
    up into the header in its place (`MelodyModeSwitch.vue`, a group named "Generate makes",
    setting `melodyUi.mode`, which the card follows through `initialMode`). So the card is
    the size it was. Until Generate is first pressed in this browser
    (`useFirstGenerate.ts`, `localStorage` `mm-generated`, one flag for the desktop's and the
    phone's card), the screen says "Press Generate" with what it would make ("for a melody in
    A Minor", "for an arpeggio: Up · 1/16"), over a backdrop, with an arrow to the button (↓,
    ↙ on a wide card), and the button glows (`.is-fresh`; neither moves with
    `prefers-reduced-motion`, where the glow is steady). The glow is a layer of its own
    (`::after`) whose opacity pulses, which the compositor does alone (item 48): until then a
    drop-shadow filter pulsed on the cap, painting it again every frame, which kept the main
    thread about 8 % busy at rest (1 % without the hint; 2 % with it now). A browser test checks
    the hint animates only opacity and transform. Out of sight (the card scrolled away: at
    1600 × 1000 it's below the fold), both wait (`is-away`, from `watchOnScreen()`,
    `animation-play-state: paused`, item 54): running, they still had the page draw 60 times a
    second. In the Full view from 1200 px the card is in the Compose part (item 83), so the hint shows
    once that's opened, and it waits while the quick tour is on (item 57), which has a light of its own. Nor is it there for Drift, whose Generate is dimmed (item 99). The phone's Key page has the same card and header.
  - The **keyboard** as before, with the scale's notes lit on the keys (`inScale()`).
  - **Scale** is a **stepper** (it starts on Minor since PR 87, on a fresh page and after File →
    New, so the first Generate makes a melody; None gave every pad the key): ◂ and ▸ go to the neighbouring scale (round the ends), and a
    click on the name (a small window with a ▾) opens the whole list with full names, as the
    phone's Sound and Pattern do; Esc or a click elsewhere closes it (`openList`). The
    arpeggio's **Pattern** and **Tones** are steppers too. A list opens where there's room: downwards, but
    Scale's upwards on a wide card, where it's on the last line (item 99). Their
    buttons are named "Scale: Minor", "Arp pattern: Up", "Arp tones: Chord". Notched knobs
    were mocked up and turned down (you can't see the choices, and dragging to a scale moves
    the pattern through the ones between).
  - **Range** is **Narrow | Wide**, beside Scale, a melody's only. Low,
    Mid and High went (the same two octaves an octave apart; Pattern Tools' Octave arrows do
    that): Narrow is saved as `'mid'`, and `applySnapshot()` opens `'low'` and `'high'` as it.
    **Narrow is the default** since PR 97 (a fresh page, File → New; it was Wide). With
    Arpeggio, **Octaves (1 | 2 | 3) takes Range's place** beside Scale (PR 97): an arpeggio
    builds its notes from the pads' whole range, starting on the key's root nearest the
    middle of it, an octave lower at a time while its top wouldn't fit (`bakeArp()`). Until
    then it took Range's octaves, so on Narrow 3 octaves came out as two. **Range and
    Octaves share one box** (`.mm-span`, PR 102), the same share of the row in both modes, so
    the Scale stepper keeps its width when the mode changes (it narrowed with Arpeggio:
    "Octaves" and three caps took more room than Narrow | Wide). Moving Rate (1/8 | 1/16) into
    Range's place was the other idea; it would have put the arpeggio's span away from the
    melody's.
  - **The screen** (`.mm-screen`, `src/lib/melody/roll.ts`, unit-tested): the pattern across
    the bar, each step that's on at its pitch (log in Hz, fitted to the notes: below) in its
    pad's colour, a dashed line for every octave of the key, named at the left edge. It also shows what Generate would
    do: with Melody, a band over the notes a melody can use (random, so the notes themselves
    can't be drawn), which is what Narrow and Wide change; with Arpeggio, the notes it would
    write as dashed outlines where they differ from the pattern (`bakeArp(true)` works them
    out without writing them; the Shuffle pattern (Random until item 50: only dice roll; saved
    as `'random'` still) is shuffled afresh on every Generate, so it
    has none and the readout says "shuffled on Generate"). Readouts: the key and scale, and
    the pool ("A2–B6 • 30 notes") or the pattern and rate. The pool is built by C's octaves,
    so until item 61 the readout named its first and last notes, not its lowest and highest
    (A minor's Narrow read "A3–G4"; it is C3–B4, as the band showed).
  - **The screen's range** (item 61, `rollWindow()`): from the lowest of what it shows (the
    notes, the melody's band, an arpeggio's ghosts) to the highest, a whole tone spare above
    and below, and at least an octave and a half tall (`ROLL_SPARE`, `ROLL_MIN_SPAN`), so a
    few close notes don't fill it edge to edge. The band counts as notes, so Generate doesn't
    rescale the screen: it changes with the key, the range, or a note set out of the band by
    hand. With nothing to show it is the pads' whole range (100–2000 Hz on the Synth, 30–250
    Hz on Bass), as it always was until item 61, when a Narrow melody (two octaves of the
    Synth's four) sat in the lower half with the top empty. Each octave line is named (A3,
    A4…; `.mm-oct`, HTML over the svg, which stretches; under its line when it's near the
    top, clear of the readouts: never higher than 15 px, item 99, whose arpeggio screen is short). Picked from three mockups (the pick page "Item 61: the
    Melody Maker's roll"): A, fitted (this); B, centred on the key (its root in the middle,
    an octave or more either side: the key always in one place, but up to half the screen
    empty); C, A with a row for every semitone like a piano roll (the scale's lighter, the
    root's in mint: busier, crowded on Sunrise's paper screen).
  - **While playing** (PR 80): a line crosses the screen where the bar is, and the hit it's in
    glows (a white outline and a glow in its colour).
    `usePlayhead.ts` reads the engine's `barPosition()` on the views' clock (30 times a second
    since item 54, every frame before: docs/rail.md, "The views' clock") into one reactive object,
    `playView`, which `DrumSequencer` passes down and never reads (as `lfoView`); only
    `RollPlayhead.vue` (the line) redraws on each tick, and `playingHit` (a computed in
    `MelodyMaker.vue`) changes only from hit to hit. The playhead runs 87.5 ms ahead of the
    audio clock (`PAD_LEAD_S`), which is when the pads light (their step is scheduled up to
    100 ms early), so the line reaches a note as its pad lights. With
    `prefers-reduced-motion` there's no line, only the glow.
  - **Each note is as long as it sounds** (PR 80; `rollSegments()` in `roll.ts`): Attack +
    Decay at the tempo (`noteSteps`, from DrumSequencer; Decay alone with the envelope off),
    cut where the next hit begins (the next bar's first one too), at least 0.35 of a step,
    fading towards where its envelope ends (a gradient per hit, ids from `useId()`: the
    phone's Melody Maker is a second one), so a cut note ends brighter. A note that rings past
    the bar's end carries on from its start (`.mm-tail`, not `.mm-note`). A swung step starts
    late, as it plays. Repeats are 2–4 segments, at the pitches the engine plays (stepping up
    or down for Up / Down: `ratchetPitches()`). The voice itself isn't cut between steps (only
    a repeat's hits are); the screen cuts so notes don't overlap.
  - The **scale's dots** on the white keys are 9 px with a dark ring (PR 80: the LED's pale
    green, 6 px, hardly showed on white), in a deeper shade of the LEDs' colour (the accent from
    PR 80 to 92); the black keys keep the LED dot. **The key the pattern is in** is filled, a deep
    shade of the LEDs' colour with a white letter, and pressed down (PR 125: PR 93's mint ring
    hardly showed on a white key; before PR 93 it was filled with the pink wash), and a key
    waiting for the bar has a pulsing ghost in the LEDs' colour. **The flat names** (PR 125):
    the card's list of flat note names lacked E until then, so in a flat key (F, Bb, Eb…) E
    read F, F read Gb and B had no name (the pool's readout); the names are `theory.ts`'s now
    (`midiNoteName()`, `keyPrefersFlats()`, unit-tested).
  - The chosen maker's panel (Melody | Arpeggio is in the header), both in one grid cell so
    the card never changes height: Melody's note (what Generate does); the arpeggio's
    Pattern and Tones steppers over Rate (1/8 | 1/16) and Skip (Octaves is beside Scale).
    Then Generate. **On the desktop Melody's note is Generate's tip** since item 85, and is written on
    the card only while no scale is chosen (then it says why the pads all get one note); a finger has no
    tips, so the phone's card and the Simple view's always say it.
  - **Captions** only where the control doesn't explain itself: Key, Scale, Octaves (an
    arpeggio's, beside Scale). Range,
    Rate, Pattern and Tones have none (their names are tooltips and accessible names), so the
    tones name themselves: Chord, 7th chord, Whole scale.
  - A wide card until item 99 (a tablet's Compose tab, and the Compose part from 1200 px since item 83; from 640
    px): the screen beside the keyboard, Scale and the makers. Under 1200 px the screen is at least 110 px tall.
  - **Compact** (PR 106, the `compact` prop; phone mode's Key page, and until item 99 the Simple view's): the keyboard, Scale and
    the maker's settings in a column, beside the screen with Generate under it, a tighter Scale row (so the arpeggio's Octaves 1 | 2 | 3
    fit) and the Scale list in two columns, opening upwards over the keys: nothing scrolls at
    568 × 320, the list open or not. The list is as tall as its scales (eight until item 87, ten with
    **Harmonic minor**, whose raised 7th leads back to the root, and **Phrygian**, with its dark ♭2: Trap's
    Drill and Sigil, Drum and bass's Halftime and Soundtrack's own; item 77, the
    maintainer's note 9 after PR 196: it was 96 px with a scroll, a pixel short of them, so it
    showed scroll bars); in the Simple view's Key page the lists (Scale, the arpeggio's Pattern
    and Tones) take the page's type in rows 40 px tall (`_playView.scss`; tests "item 77: the
    Scale list…" in the Simple view and phone mode). **The keyboard takes the height left** (the plan's item
    24), **as tall in both modes** (the plan's item 27: from item 24 a melody's keys were taller,
    Melody's note left out and Scale level with Generate, and an arpeggio's screen shorter):
    under Scale the maker's settings, Melody's note or the arpeggio's, in one cell as tall as the
    arpeggio's, and the screen down to Generate on the right in both modes (white keys about
    140 px tall at 390, 70 at 320). Until PR 106 the phone's card was the
    wide one at 844 px (14 px too tall) and one column at 568 px (203 px too tall).
- Clicking a key on its keyboard moves the whole song to that key, every pad (on or off) by the same
  interval: on two octaves to the very key clicked (item 102: "Each key is a place", above); on one
  octave, a narrow card's and the phone's, the shorter way round (`shortestInterval()`: C → D up 2, C → A down 3,
  a tritone up), so it's the same melody in the same register, or the other way round (an octave apart) where
  that keeps more of its notes in the pads' 100–2000 Hz; a pad still outside them moves an octave. Then the key plays: the one clicked, or on one octave its root in the octave
  nearest the pattern (`nearestRootHz()` of `patternCenterHz()`), with the synth lane's sound,
  not while the lane is muted (`auditionNote()` in `DrumSequencer.vue`; the click lets audio
  start). People click the keyboard expecting a sound. While playing, the key waits for the
  next bar instead (see "Changes at the bar"), and doesn't play (it would clash with the old
  key still playing); the key it's in already plays at once.
- Picking a scale moves each pad to the same degree of the new scale when both have as many
  notes (minor → major: the 3rd, 6th and 7th go up a semitone), otherwise to the nearest note
  of the new scale, the lower when two are as near (`remapScale()`). From "None", every pad
  goes to the nearest scale note; to "None", nothing moves. Pads keep their fine tuning (their
  cents off the nearest note) through both.
- Only a person's choice moves pads: the component emits `key-chosen` and `scale-chosen` from
  the click and the select; `key-root-change` and `key-scale-change` (from watchers, also when
  a project loads, on undo and File → New) only record the setting (`onKeyRootChange()`).
  A project or an undo step brings its own pads and key together (`synth.tuning`). A key click
  is one undo step, pads and key together. (Before PR 39, a key change moved only the pads that
  were off and still on the old default note.)
- One Generate button (the card's last line since PR 82): a Melody / Arpeggio switch (in the
  card's header since PR 82) (`mode`, saved as `random` or `arp`; the
  Melody button read "Random" until PR 57, which clashed with the arpeggio's Random order).
  Melody: random notes from the scale and range on the pads that are on, the first one gets
  the key; with no scale, the key's note in the range's octaves, which the card's note says. **You set the rhythm, Generate picks the notes** (PR 98): it fills only the
  pads that are on, and with none on it fills all 16 and turns them on (`turnAllOn()` in
  `smartGenerate()`; one undo step). Until PR 98 an **Active Pads Only** toggle (on by
  default) could make it fill every pad, the ones that are off too, where nothing is heard; it
  went, with `melody.activeOnly` (a project that has it keeps the field, and nothing reads it). The arpeggio's Pattern, Rate, Octaves
  and Tones show only for Arpeggio. Melody's note and the arpeggio's settings sit in one grid
  cell, the other hidden (`visibility`), so the card is as tall in both modes and the module
  columns around it never move.
- The arpeggio (PR 57; `bakeArp()` builds the notes, `src/lib/melody/arp.ts` lays them out,
  unit-tested): **Rate places the notes**, as a hardware arpeggiator plays them: a note on
  every step at 1/16, every other step at 1/8 (`arpSlots()`), and the steps
  between go off (it emits `update:steps` with the pitches, one undo step). Before, Rate only
  grouped the pads that were on (1/4: four pads in a row one note), and every pad still played.
  An arpeggio sets its own rhythm. **Fitted to the bar** by
  default: the cycle becomes a block of 2, 4, 8 or 16 notes, which divides the bar, carrying on
  into the next octave when rising (a triad 1-3-5 → 1-3-5-8, a 7-note scale up to the octave),
  the octave below when falling, round again otherwise (`arpSequence()`; notes kept in the pads'
  range by octaves). Before, a triad's 3-note cycle ended mid-bar and jumped at the bar line.
  **1/4 was dropped** (PR 71: four notes a bar sounded like a slow bassline, not an arpeggio);
  a project saved with it gets 1/8 (`arpRateFrom()`). A 1/32 made from Repeats was turned
  down: a pad's repeats only stay or climb the key's chord, so it would be right only for Up
  or Down on chord tones, and each repeat is cut short where the next begins.
  The Pattern list's Shuffle (the chord's notes shuffled once; Random until item 50) stays.
- **Options on the card, no ⋯ menu** (PR 68; the menu was "Advanced Options", in the card's
  header): each mode's panel ends with its toggle (a cap with an LED, `.mm-toggle`), in the
  space that was empty at the card's bottom, so the card is as tall as before and the same in
  both modes. Melody: **Active Pads Only** (removed in PR 98, see above). Arpeggio: **Skip**
  (every other tone of the ladder, 1-5-3-7), saved (`melody.arpSkip`; older projects get
  off). Tones has a third choice, **7th** (`'seventh'`: the 7th chord, 1-3-5-7; "7th chord"
  wrapped in the narrow box), which replaced the menu's "7th on downbeats" (the 7th on every
  beat sounded repetitive). Dropped: Free cycle (the cycle is always fitted to the bar),
  Occasional octave hops (random, so chaotic) and the menu's Reset.
