# The Full view in pieces, and its cables

The Full view from 1200 px (the plan's item 83): the pads' piece, four boxes with one part open
under them, and the backs, where the cables are. Read it before changing what sits where in the Full
view, the boxes (`PartBoxes.vue`), the instruments' keys (`InstrumentKeys.vue`), the backs
(`CableBacks.vue`, `src/lib/cables.ts`) or the cords (`cord.ts`, `useCords.ts`, `CordShape.vue`,
`cordLight.ts`), and update it in the same PR. The sizes, and the layout under 1200 px, are in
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
  - **A cord from the top bar into the pads' piece** (`TopCord.vue`, item 117; E of five ways, the maintainer's note 1 after PR 234:
    "a connector cord between the top section and the middle section so it doesn't look too disconnected"). The middle's own
    cord in the theme's colour, out of a round socket on the bar's face, over its edge and into the pads' top edge; it gets slightly
    lighter on each beat and sways as Play starts, as the middle's does (`useCords.ts`). Turned down: A, a short lead lying in
    the gap; B, a ribbon cable with a strand for each instrument; C, a telephone's curly cord; D, two steel hinges. It's a picture:
    it takes no press, a screen reader doesn't hear of it, and it stays as the four parts turn round. Its socket
    is in the bar's middle, 672 px along at every width (the bar is never over 1302 px); a song's name longer than about 26 letters
    pushes it to the right, and near the keys at the bar's end it gets shorter, so a name keeps its 50 letters (item 110; 43 at 1200 px). In a low window the gap is 14 px (`--top-gap`) and the cord thinner.
  - **The pads' piece**: Volume, Tempo and Swing, the display, and REC, Roll a song and Play in one
    row; under it the four instruments' keys down the left, and the pads of the one picked.
  - A gap of 92 px (56 in a low window: below), where a cord in the theme's own colour (`--cord-front`, below) hangs from the pads' piece to the open
    box, in the backs' rubber (item 89), whichever way round the parts are (item 119).
  - **The Flip tab** (item 119, A of three in `scripts/mockups-238/`; the maintainer's note 1 after PR 238: "eliminate the "All cables" button and
    instead move it the side as a tab that says something like "turn over" or "flip over" or just "flip""; B was a rack's metal handle, C a pull of
    cloth): on the open part's right edge, half-way down it, an LED, a turning arrow and FLIP down it. In a window under 1400 px wide, where
    only 16 px are left beside the parts, it lies half over the edge, in the part's own margin and over no control (a test at seven widths, with
    scroll bars that take room). Its tip has the words that lay over the backs: what can be pulled. On a laptop it's in sight once a part is, a little later than the key was.
  - **Four boxes** (`PartBoxes.vue`), 82 px tall: **Compose** (Pattern Tools, Melody Maker), **Sound**
    (the instrument's), **Pedals** and **Song** (the machine rail: mixer, scope and spectrogram, Chop,
    the ambient sounds, patterns A–F and the chain). Each has a picture of its part, live: a keyboard
    with the key lit, a wave as tall as the instrument is loud, the pedals (five since item 105) with their lights, the
    chain with the cell playing; and a line of words (`A minor`, `Synth · Pluck`, `Reverb on`,
    `Mixer · 40 bars`).
  - **One order, front and back** (item 96, the maintainer's note 2 after PR 217): you write it, shape it,
    send it through the pedals, then mix it into a song. The boxes began with Song until then, and the
    backs, which stand in the order the sound travels, with Compose: a part changed places as it
    turned round. Under 1200 px the tabs have the same order (Compose, Sound, Pedals).
  - **The one part that's open**, the page's width, joined to its box. Sound is open at first.
- **One part at a time** is what makes it less to look at: 145 to 196 controls on show, where the
  view had 305, and a page 1042 to 1186 px tall instead of 1410. Nothing was taken away.
- A click on another box opens that part, and the cord's plug moves over (380 ms, in an arc, swaying
  as it comes to rest). `openPart` says which is open: `activeTab`, the same ref as the narrower
  window's tabs, and `songOpen` for Song, which has no tab there as the rail is always in sight. Not
  saved, and counted once a visit (`part/song`, `part/compose`, `part/sound`, `part/pedals`).
- **The open box clicked again stays on its front** (item 85), and only brings its part into sight. It
  turned the part round until then, and every box opened after that on its back: on a laptop, where the
  open part is under the window's edge, that's what a newcomer's first click on Sound did. A box opens
  its part's front (`openBox()`), and since item 89 a part has no other side of its own: only the **Flip
  tab** turns anything round.
- **The page moves down by itself** when what a click opens ends under the window's edge (a laptop's
  window is about 720 px tall), just enough to show it, the boxes still in sight. In the mockups a
  click there seemed to do nothing.
- **In a low window** (under 720 px tall, a laptop's with its browser's bars) the gap is 56 px, not 92
  (`--parts-gap` in `DrumSequencer.vue`'s LAYOUT, which the boxes and the backs read), and the top bar's
  margins 22 px less, so **the boxes' pictures and names are in sight** under the pads as the app opens
  (at 1366 × 657 and 1280 × 640 only their top edges were: nothing said there was more). The cord hangs
  less there, thinner, with smaller plugs (`LOW` beside `TALL` in `PartBoxes.vue`).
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
- **Under 1200 px** there are no boxes and no cables: the same pieces as before with gaps between
  them (22 px, 18 under 720), as in A, and the tabs with the part they show are one piece. Under 720 px Song is a tab too, and the
  instruments' keys are along the window's foot (item 112: docs/conventions.md, "Layout").
- **Phone mode and the Simple view didn't change**: every page of both was compared pixel by pixel
  with the build before, at five sizes.
- A box is no place for the first-Generate hint: it shows when Compose is opened.
- Tests: "laid out like hardware…" (what's where, at 1600, 1280 and 1200 px, and the tabs), "steady:
  switching instruments moves nothing", "every control can be clicked…" (every part and the backs),
  "Play and REC (item 32)…" (the second Play) and the "item 83: …" tests at the end of
  `e2e/app.spec.ts`. A test opens the part it works on with `openPart(page, 'Song')`, which picks the tab in a narrower window, and picks an instrument with
  `showKey(page, 'Bass')`. In a low window `openPart` waits until the page has stopped moving (`atRest`):
  a place measured before that is one it was passing.

## The backs and their cables
- **One way round** (item 89): the **Flip tab** (the All cables key until item 119) turns all four parts round at once, in the boxes'
  places, with the cables that run between them, and turns them back. The pads and Play stay at the front,
  so what a cable does is heard at once.
- **The cord from the pads stays** (item 119, the maintainer's note 4 after PR 238: "Show the cable that connects the middle section to the bottom
  section even when the All cables mode is enabled … right now it disappears when it's flipped around"): the parts turn round under it, and it's in
  the same socket before, after and meanwhile. Each back has that socket on its top edge (`.cb-nut`, where the box's `.parts-jack` is; `PartBoxes`
  measures the box's own place, not where it's drawn, as that turns), so it also says which part is open. It gets lighter on the beat there too, and can't be pulled: it isn't a switch.
- **No words over them** (the same round: "remove the message that says "Pull a plug a put in where you want it. Black cables stay.""): a strip of
  embossed tape until item 119. They're the Flip tab's tip, and a socket's own says what it does.
- **What item 89 changed, and why** (the maintainer's notes 2 and 3 after PR 211, drawn on the review page
  and picked there; until then each part had a back of its own as well, the page's width, opened by its box's
  "See the back" or a magnifier on its plate):
  - "Remove the backs of the individual panels and keep the "All cables" mode." Nothing was lost: every
    switch on them is on the front.
  - "Some of the cables move when I switch in SONG … They don't move to a different input, they become
    different lengths or arranged differently, so it looks strange." A cable's length and lean went by its
    place in the list, so one more or less moved the others. Now **each cable has a hang of its own**,
    written beside it in `cables.ts`, which nothing else switched can change (a unit test tries them, a
    browser test measures them).
  - "It's confusing as a user because right now if I click on one of the pedals like Drive and try moving the
    cable just to any random other input, it seems the cable just disappears." A pedal was two sockets with a
    cord between them while it was on: a cable that said "on", though a cable says "goes there". So the rule
    is now: **a key with a lamp turns something on; a cable says where something goes.** The pedals and the
    kit's drums are keys. Song, Chop, Master, Snap, the ambient sounds, the key and the range left the back:
    they only turn on, or don't go anywhere, and the front has them.
  - "Change the patch cords to be less AI-looking and a little more human-created looking or realistic
    looking": look **A, rubber**, of three (below).
- **A cable is a switch the front has**, along the sound's real way. Nothing new can be patched, so nothing is
  saved that wasn't, and the front always says the same. **Coloured cables are yours to move, black ones
  stay** (the pedals' links, their way into the mix, the speakers'), which a strip of label tape beside the
  key says: "Pull a plug and put it where you want it. Black cables stay."
  - A click on a socket puts its cable there; on one that's in, it pulls it out.
  - **A plug in hand** (a mouse or a finger): the sockets it fits are ringed, everything else but its other
    end dims, and a paper label under it says where it goes ("Drift fits here: the pedals, or straight to the
    mix"). Near a socket it fits, it sits in it already.
  - Dropped there, it's in. **Dropped in one it doesn't fit, in a bay or off the board, it swings back** to
    where it was: nothing changes. **Dropped on bare metal, it hangs loose**, and a label says what that
    means ("Drift is unplugged: silent"; one label however many are out). It's clicked, or taken, to put it
    back.
  - One that is always in something (Melody or Arpeggio, who Compose writes for, Bass's wave) swings back
    from the metal too.
  - A socket that would do nothing now is dimmed, and its title says what's missing, in the words of
    the front's own switch (Pulse with no pad playing it; FM while it's off).
- **What's where**, in `src/lib/cables.ts` as plain data (`allBacks()`: plates, rows of bays, sockets, cables,
  labels; an `Act` is what a socket does, and `patch()` in `DrumSequencer.vue` does it with the front's own
  functions, so an undo step, a count or a wait for the bar is the same). **The plates stand in the order the
  sound travels**, which is the boxes' too since item 96:

  | Plate | On it |
  |---|---|
  | Compose | It writes a melody or an arpeggio; its tunes, into the Synth or Bass on Sound (loose while Drums or Drift is on the pads: "Tunes are for the Synth or Bass"); a sticker with the app's logo and name |
  | Sound | The bay of the instrument on the pads: what the Synth's LFO moves; Bass's wave (five since item 105: Saw, Square, Churn, Growl, Wobble); a key for each drum; what Drift pulses in. Under it, tunes in, and each instrument's sound out |
  | Pedals | A key for each pedal, in the sound's order, joined by short black cables; Pump's key on its own, under "Kick", as it isn't a step on the sound's way (item 105); the four instruments in; their way out |
  | Song | Into the mix: the pedals, and each instrument that goes past them; the speakers |

- **A cable gets lighter as notes pass** (item 109, the maintainer's note 4 after PR 229: "get rid of sand animation (and
  the sand itself) in the patch cables. If there is any animation, make it very subtle like a slight change in the
  color or hue of the cable"). Nothing moves along a cable. When a note of an instrument it carries plays (`by`;
  `after` is how long the sound takes to get there; `playsAt()` in `DrumSequencer.vue`, so a muted or soloed-out one
  does nothing), the whole cable is slightly lighter for a moment (white at 20 %, 11 % on a black one: `LIGHT` in
  `cord.ts`) and its own colour again within a second. Notes close together keep it light rather than flicker (`createGlow()`).
  A cable that's out never does, nor one that only says where something goes (the Generate's: `lightIn()` in
  `cables.ts`). On the front, the cord is lighter on every beat. Not in Flat, nor with `prefers-reduced-motion`,
  with which the backs change at once too.
  - `src/lib/cordLight.ts` draws it, a stroke along the cord between its plugs, on a canvas of its own (a chunk, 2 kB).
    Where one cord lies over another, the light of the one below is hidden.
  - **Before it**: a ball of light ran along each cable (item 83), then hundreds of fine dark grains lay in it and were pushed
    on by each note (item 100: sand, the maintainer's note 10 after PR 220, picked of six); `src/lib/sand.ts` is in git history.
- **The shaking screen** (item 102, the maintainer's note 1A after PR 224: "it sometimes makes the entire screen
  vibrate … a lot when clicking on All cables"). Two things, each only with scroll bars that take room (Windows):
  - The canvas over the cords (the sand's then, the light's since) ends at the page's side, where the speakers' cable goes, and its width was rounded up: a pixel
    past it. So a bar came along the foot, which made the window shorter, so one came down the side, so the page was
    narrower, the canvas made again and both bars gone: in a window about 1145 px tall, nearly every frame. `fit()`
    never goes past the side now, not by part of a pixel.
  - A plate turning round is up to 51 px taller than flat (its near edge), so the page was, and a bar could flash by
    at any size. From a turn until the fronts are back (`data-turning`), what sticks out of `#app` is clipped
    (`overflow: clip` in `_general.scss`): it makes no bar. Clip, not hidden: nothing in it becomes a scroller.
  - Playwright hides scroll bars, so no test had seen it: "item 102: with scroll bars that take room…" starts a
    browser that shows them, at two such sizes, and fails if the page takes a second place in any frame.
- **Colours**: an instrument's cable is a deeper shade of its colour, as rubber has it (`CORDS`), and the
  name over its socket the colour itself (`MACHINE_COLOURS`; a unit test compares them with
  `_themes.scss`'s `--mc`); the LFO's amber (blue in Analog, as its card: `--cord-lfo`), Compose's tunes the
  accent (what makes something); a pedal's name in its own (`--pedal-drive`...). The name is coloured only
  while the cable's in, so the colour isn't the only sign: the plug is.
  - **The front's one cord** (`--cord-front` in `_themes.scss`; item 109, the maintainer's note 5 after PR 229: "Change each to
    be a better color match to the theme"; each picked of three): amber in Analog, violet in Synthwave, blue in Dark;
    Flat keeps its orange. It was the LEDs' green, as rubber, in the first three.
- **The turn**: `cables` is what was asked for, which the key says at once; `turned` is what the pieces
  show, set two frames after the back is there, so front and back turn together (`data-cables="all"` on the
  grid; 460 ms, the four plates 65 ms apart). `turning` (`data-turning`) is on from just before a turn
  until the fronts are back: only then does anything have a transform, so a pop-up on the front is placed
  as ever, and at rest the backs aren't in the page at all. The side turned away is `inert`.
- `CableBacks.vue` is a chunk of its own (15 kB), fetched as the layout shows; offline before that, the
  key turns nothing. It holds what it showed while it's turned away, so it doesn't change on its way
  round. The cords are measured once the plates lie flat, and swing in.
- **The cords** (look A, rubber; B was woven cloth, C the old ones made thinner): matte, one soft light along
  the top instead of a shine, moulded plugs with ribs, seen from the front in their sockets and from the
  side when loose or in hand, deeper colours. `cordPath()` (`src/lib/cord.ts`) is a cubic that hangs, each end
  leaning its own way; `shadowPath()` is its shadow, close beside the plugs and further off where the cord
  stands off the metal; `useCords.ts` gives each a damped spring (moved, it sways, then rests) and moves
  plugs and light in its own frames, none at rest; `CordShape.vue` draws one, the shadows of all of them
  first, under every cord.
- **No CSS filters in them, and their light in a layer of its own**, a canvas as large as the cables that can be lit: a blur
  is drawn again at every frame of anything in its `<svg>`. Playing at 1600 × 1200 (measured with software
  drawing, the worst case; the page before item 83 took 65–72 % of a core), All cables took 220 % with
  blurred shadows and glowing lights; with a few strokes for the shadow and the lights apart, 76 % at 60
  frames a second. Rubber costs the same as the cords before it (126–129 % beside 122–130 %, every process,
  a rolled song playing), and so did the sand beside the ball of light (79 % beside 82 % on the backs, 85 % beside
  77 % on the front, every process, the same rolled song at 1600 × 1000): only the canvas is drawn again, not
  the cords, and the light since item 109 is one stroke a cable where the sand was hundreds of grains. Safari has no filters inside an `<svg>` either.
- **For a screen reader or a keyboard**: each socket that does something is a button, named by what's true
  when it's in ("The LFO moves Pitch"), pressed when it is, as is each key ("Reverb is on"); Tab goes in the
  order the sound travels. The loose plugs and the labels are for the eye and the mouse: the
  sockets say the same.
- **A new switch on the front** needs nothing here. To give it a place, first ask what it is: something that's
  on or off is a key (`key: true`), something that goes somewhere is a cable, with a hang of its own. Then a
  `Jack` with an `Act` in `cables.ts`, its case in `patch()`, its state in `cableState` and `PatchState`.
  `cables.test.ts` then checks that it's down when a cable ends in it.
- Tests: `src/lib/cables.test.ts`, `cord.test.ts` and `cordLight.test.ts`; the "item 83: …" and "item 89: …" tests in
  `e2e/app.spec.ts` (Flip by click, by hand and by keyboard, the front's cord in its socket either way round, heard, and against the saved project; a plug
  dropped where it doesn't fit; no cable moving but the one switched; the light, read off its canvas; the front's colour in each theme ("item 109: the front's cable…"); a low window; reduced
  motion; no name over its key), and "item 85: a laptop's window…" (the boxes' names, their second click,
  ↑ Pads), "item 119: the Flip tab…" (over nothing, never past the window); `scripts/webkit-check.mjs` turns them round in Safari's engine.
