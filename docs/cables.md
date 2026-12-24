# The Full view in pieces, and its cables

The Full view from 1200 px (the plan's item 83): the pads' piece, four boxes with one part open
under them, and the backs, where the cables are. Read it before changing what sits where in the Full
view, the boxes (`PartBoxes.vue`), the instruments' keys (`InstrumentKeys.vue`), the backs
(`CableBacks.vue`, `src/lib/cables.ts`) or the cords (`cord.ts`, `useCords.ts`, `CordShape.vue`,
`CordLights.vue`), and update it in the same PR. The sizes, and the layout under 1200 px, are in
docs/conventions.md, "Layout". CLAUDE.md ("These notes, and docs/") lists the other files.

## The Full view in pieces
- **Why** (the maintainer's note 7 after PR 200): "What if we separated sections so they weren't all
  attached as 1 big hardware piece … One issue I have with the full view is that it would be
  overwhelming for a user to look at. If each section were split out, it might be easier for a user to
  digest … and connect them all together with patch cable visuals."
- **The pick** (three rounds of mockups behind `?mock83`, eight looks, each photographed and to try
  live; their code was removed when it was built, the last of it in commit ea82e26):
  - A, B, C: today's layout in separate pieces (A), with patch cables between them (B), and with a
    lid on Sound and Compose (C). The maintainer: "I like A the most. I liked the idea of cables, but
    I don't like your implementation."
  - D, E, F: long cords at the sides (D), the pieces turning round to their backs, where the cables
    are (E), the pads across the page with four boxes under them and one cord to the open one (F).
    "I really like both E and F … I also like the order and layout in F. It makes more sense than my
    current layout."
  - G, H: F's front with E's cables behind it, all four parts turning at once (G), or only the open
    one, its back the page's width (H). "Let's do H. Is it also possible to incorporate a "full"
    cables back like G offers? … I like how G shows each of the sections as a whole connected as
    well." So it's both.
- **From 1200 px** (`wideFull` in `DrumSequencer.vue`; `// PARTS AND CABLES START`), top to bottom:
  - The top bar.
  - **The pads' piece**: Volume, Tempo and Swing, the display, and REC, Roll a song and Play in one
    row; under it the four instruments' keys down the left, and the pads of the one picked.
  - A gap of 92 px (56 in a low window: below), where a mint cord hangs from the pads' piece to the open
    box. The **All cables** key is at its right end, where the cord never comes.
  - **Four boxes** (`PartBoxes.vue`), 82 px tall: **Song** (the machine rail: mixer, scope and
    spectrogram, Chop, the ambient sounds, patterns A–F and the chain), **Compose** (Pattern Tools,
    Melody Maker), **Sound** (the instrument's) and **Pedals**. Each has a picture of its part, live:
    the chain with the cell playing, a keyboard with the key lit, a wave as tall as the instrument is
    loud, the four pedals with their lights; and a line of words (`Mixer · 40 bars`, `A minor`,
    `Synth · Pluck`, `Reverb on`).
  - **The one part that's open**, the page's width, joined to its box. Sound is open at first.
- **One part at a time** is what makes it less to look at: 145 to 196 controls on show, where the
  view had 305, and a page 1042 to 1186 px tall instead of 1410. Nothing was taken away.
- A click on another box opens that part, and the cord's plug moves over (380 ms, in an arc, swaying
  as it comes to rest). `openPart` says which is open: `activeTab`, the same ref as the narrower
  window's tabs, and `songOpen` for Song, which has no tab there as the rail is always in sight. Not
  saved, and counted once a visit (`part/song`, `part/compose`, `part/sound`, `part/pedals`).
- **The open box clicked again stays on its front** (item 85), and only brings its part into sight. It
  turned the part round until then, and every box opened after that on its back: on a laptop, where the
  open part is under the window's edge, that's what a newcomer's first click on Sound did. A box shows
  its part's front, whatever the last one showed (`openBox()`); its key, **See the back**, is the only
  thing that turns it.
- **The page moves down by itself** when what a click opens ends under the window's edge (a laptop's
  window is about 720 px tall), just enough to show it, the boxes still in sight. In the mockups a
  click there seemed to do nothing.
- **In a low window** (under 720 px tall, a laptop's with its browser's bars) the gap is 56 px, not 92
  (`--parts-gap` in `DrumSequencer.vue`'s LAYOUT, which the boxes and the backs read), and the top bar's
  margins 22 px less, so **the boxes' pictures and names are in sight** under the pads as the app opens
  (at 1366 × 657 and 1280 × 640 only their top edges were: nothing said there was more). The cord hangs
  less there, thinner, with smaller plugs (`LOW` beside `TALL` in `PartBoxes.vue`), and All cables' key
  is 34 px tall.
- **Play stays in reach.** In a window under about 1000 px tall that leaves the transport over the
  window's top, so **a second, smaller Play** shows meanwhile at the left end of the gap over the boxes
  (`playAway`, an IntersectionObserver on the transport's; `TransportKeys` with `play-only`), clear of
  the cord to the first box, and goes as the first comes back. Since item 85 it's its sign alone, 56 px
  wide, and **a key beside it goes back up**: "↑ Pads" (`.ds-up`, `upToThePads()`), as the page had come
  down by itself. Until item 83 the rail's Play was in a
  900 px window with Compose, so without it the new layout would have been a step back (its own test
  found it). It's a mouse's and a finger's: hidden from the keyboard and from screen readers, which have
  the first, and the space bar ("↑ Pads" is everyone's: from the keyboard it hands on to the
  instrument's own key). Turned down: the transport's row kept at the window's top (photographed:
  its 123 px cover the pads, a fifth of a laptop's window).
- **The instruments' keys** (`InstrumentKeys.vue`) are what picks an instrument now that the rail may
  be closed: its picture and name (a click shows it on the pads: "Show Bass"), a light that mutes it
  ("Bass on") and its meter. The Step Sequencer's own mute light and picture are only shown under
  1200 px, where these keys aren't. The rail's rows still do both.
- A part that's closed is `display: none`: its screens stop drawing (docs/rail.md, "The views'
  clock") and its controls are out of the keyboard's way.
- The boxes are a tab list (`role="tablist"`, "Parts"): the arrow keys, Home and End open a part.
  "See the back" is a button on the open box but not in it, as a button can't hold a button.
- **Under 1200 px** there are no boxes and no cables: the same pieces as before with gaps between
  them (22 px, 18 under 720), as in A, and the tabs with the part they show are one piece.
- **Phone mode and the Simple view didn't change**: every page of both was compared pixel by pixel
  with the build before, at five sizes.
- A box is no place for the first-Generate hint: it shows when Compose is opened.
- Tests: "laid out like hardware…" (what's where, at 1600, 1280 and 1200 px, and the tabs), "steady:
  switching instruments moves nothing", "every control can be clicked…" (every part and every back),
  "Play and REC (item 32)…" (the second Play) and the nine "item 83: …" tests at the end of `e2e/app.spec.ts`. A test opens the part it works on
  with `openPart(page, 'Song')`, which picks the tab in a narrower window, and picks an instrument with
  `showKey(page, 'Bass')`. In a low window `openPart` waits until the page has stopped moving (`atRest`):
  a place measured before that is one it was passing.

## The backs and their cables
- **Two ways round.** The open box's key (**See the back**) turns that part round to its own back, the
  page's width (a click on the open box did too until item 85); another box opens on its front. **All cables**
  turns all four round at once, in the boxes' places, with the cables that run between them; a
  plate's magnifier opens that part's own back, and the key again goes back to what was showing. The
  pads and Play stay at the front, so what a cable does is heard at once.
- **A cable is a switch the front has**, along the sound's real way: plugged in is on, pulled out is
  off. Nothing new can be patched, so nothing is saved that wasn't, and the front always says the
  same. The maintainer's rule for cables from B on: plainly fixed, or true.
  - A click on a socket plugs it in or pulls it out.
  - A plug can be taken in hand (a mouse or a finger): the sockets it fits are ringed; dropped in one
    it goes there, **dropped anywhere else it's out** and hangs from its other end. A loose plug can be
    taken where it hangs, or clicked to put it back.
  - One that is always in something (the key, Melody or Arpeggio, the range, who Compose writes for,
    Bass's wave) goes back in when it's dropped elsewhere.
  - A switch that leads nowhere (Song, Chop, Master, a pedal, an ambient sound, a drum's Snap) is two
    sockets with one name and a short cord between them while it's on. The two share a groove: eight
    sockets in a row didn't say which belonged together.
  - A few cables can't be moved: they show the sound's way (inside an instrument, the pedals' way back
    into the mix, the speakers').
  - A socket that would do nothing now is dimmed, and its title says what's missing, in the words of
    the front's own switch (Song with no cell filled; Pulse with no pad playing it; FM while it's off).
- **What's where**, in `src/lib/cables.ts` as plain data (plates, rows of bays, sockets, cables; an
  `Act` is what a socket does, and `patch()` in `DrumSequencer.vue` does it with the front's own
  functions, so an undo step, a count or a wait for the bar is the same):

  | Back | Its own (the page's width) | In All cables |
  |---|---|---|
  | Song | Each instrument on or off; the ambient sounds of the pattern showing; Song, Chop, Master; the speakers | Song, Chop, Master; the instruments that go past the pedals; the speakers |
  | Compose | The key; Melody or Arpeggio; the range; Synth or Bass | Melody or Arpeggio; its tunes, into Sound |
  | Sound | The inside of the instrument on the pads: the Synth's waves, filter and envelope with the LFO, FM, Unison and Noise plugged into them; Bass's wave; each drum and its Snap; Drift's Pulse | The same instrument's one patch bay; each instrument out |
  | Pedals | Each instrument through the pedals (FX), past them, or out; the pedals in the sound's order | Each pedal; the instruments that go through them; their way back |

  The pedals' cables skip what's off, and the delay and the reverb are side by side, both fed by the
  overdrive, as they are (docs/engine.md; `pedalCables()`). A plug taken from one pedal's In to
  another's turns the one off and the other on.
- **Lights** run along a cable as the notes of the instruments it carries play (`by`; `after` is how
  long the sound takes to get there): `playsAt()` in `DrumSequencer.vue`, so a muted or soloed-out
  instrument has none. A light takes 420 ms along any cable. On the front, one runs down the mint cord
  on every beat. None with `prefers-reduced-motion`, and then the backs change at once too.
- **Colours**: an instrument's cable is in its colour (`MACHINE_COLOURS`; a unit test compares them
  with `_themes.scss`'s `--mc`), a drum's in its pads', the LFO's amber (blue in Analog, as its card),
  Compose's tunes in the accent (what makes something), what's on in the LEDs' mint, a pedal's in its
  own. The name over a socket is in the cable's colour while it's in, so the colour isn't the only sign:
  the plug is.
- **The turn**: `cables` is what was asked for, which the keys say at once; `turned` is what the pieces
  show, set two frames after the back is there, so front and back turn together (`data-cables` on the
  grid; 460 ms, the four plates 65 ms apart). `turning` (`data-turning`) is on from just before a turn
  until the fronts are back: only then does anything have a transform, so a pop-up on the front is placed
  as ever, and at rest the backs aren't in the page at all. The side turned away is `inert`.
- `CableBacks.vue` is a chunk of its own (20 kB), fetched as the layout shows; offline before that, the
  keys turn nothing. It holds what it showed while it's turned away, so it doesn't change on its way
  round. The cords are measured once the plates lie flat, and swing in.
- **The cords**: `cordPath()` (`src/lib/cord.ts`) is a cubic that hangs; `useCords.ts` gives each a
  damped spring (moved, it sways, then rests) and moves plugs and lights in its own frames, none at rest;
  `CordShape.vue` draws one: a shadow, an edge, a body, a shine and its plugs.
- **No CSS filters in them, and the lights in a layer of their own** (`CordLights.vue`): a blur is drawn
  again at every frame of anything in its `<svg>`. Playing at 1600 × 1200 (measured with software
  drawing, the worst case; the page before item 83 took 65–72 % of a core), All cables took 220 % and
  Sound's back 245 % at 41 frames a second with blurred shadows and glowing lights; with a few strokes
  for the shadow and the lights apart, 76 % and 80 % at 60. Safari has no filters inside an `<svg>` either.
- **For a screen reader or a keyboard**: each socket that does something is a button, named by what's true
  when it's in ("The LFO moves Pitch"), pressed when it is; a cable's second end, the holes and the loose
  plugs are for the mouse only.
- **A new switch on the front** needs nothing here. To give it a socket: a `Jack` with an `Act` in
  `cables.ts`, its case in `patch()`, its state in `cableState` and `PatchState`. `cables.test.ts` then
  checks that it's down when a cable ends in it.
- Sound's back is signed, as a maker's plate: "Ephemeral Wave Studio. Made in a browser. No batteries
  needed." (`.cb-serial`; it said Studio 2 until item 85, one name for the app).
- Tests: `src/lib/cables.test.ts` and `cord.test.ts`; the "item 83: …" tests in `e2e/app.spec.ts` (each
  back by click, by hand and by keyboard, heard, and against the saved project; the lights; a low window;
  reduced motion; no name over its key), and "item 85: a laptop's window…" (the boxes' names, their
  second click, ↑ Pads); `scripts/webkit-check.mjs` turns them round in Safari's engine.
