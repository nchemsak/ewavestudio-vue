# The Play view

The Play view, the layout tablets open in and the computer's Simple (the plan's item 51), and
the design tokens it is built on. Read it before changing the Play view (`PhoneLayout.vue` with
`play`, `usePlayView.ts`), Simple | Full or the tokens, and update it in the same PR. Phone mode,
its small sibling, is in docs/phone.md. CLAUDE.md ("These notes, and docs/") lists the other
files.

## The Play view
- Picked from mockups (item 51, option C of three: "go with C, four by four, yes to the rest").
  A was phone mode grown, with the transport along the bottom and all three of the Synth's rows
  under the pads at once; B phone mode grown, with Play and Roll a song in the top bar; C the
  four machines down the side. The mockups (behind `?mock51`, photographed at 1180 × 820,
  1133 × 744, 820 × 1180, 1366 × 1024 and 1600 × 1000) were removed when C was built.
- **Part 1** (PR 168): the view, Simple | Full (a key and the ☰ menu since item 71), its Pads
  page and its transport on the tokens.
  **Part 2** (PR 169): its Sound, Mod, FX and Key pages for a finger, the advanced controls left
  to the Full view (see "The Play view's pages").
- **For children** (item 60, PR 178; the maintainer's 4, 4b and 4c: "if going to make it easy to
  use for even children"): **a picture for each machine** over its name, **the rows' switch a
  brush**, and **a size cap on wide screens**. Picked from mockups behind `?mock60`,
  photographed at 1180 × 820, 820 × 1180 and 1920, 2560 and 3440 px wide: the pictures B of
  three (A the picture alone, its name only for a screen reader; C an ink drawing on white), the
  rows A of three (B today's strips with each key a raised cap and its word, "› ACC"; C three
  buttons under every pad and no switch, 48 small buttons), the cap A of two (B 1720 × 1080). A
  second round drew the pictures four ways (B's sticker in the machine's colour, D in the
  instruments' own colours, E a toy, F soft, without outlines); the maintainer liked D's colours
  and asked for other pictures, so a third drew three more for each machine (the Synth a modular
  synth and its cables, a keytar, a synth with a wave on its screen; Bass an amp, a double bass,
  a bass and its amp; Drums a drum and its sticks, a drum machine's pads, bongos; Drift a harp,
  an accordion, a violin on a cloud) and five more styles (flat, glossy, crayon, pixel, faces).
  Picked: the synth with the wave, the bass guitar, the kit, and the violin given the cloud (no
  notes), outlined in D's colours. The mockups were removed when they were built. **Drawn again in item
  88** (the maintainer's note 9 after PR 211: "shrink the size of each of the 4 instrument images slightly on
  larger screen sizes … I'd like to see at least one that is just a cloud or something along those lines
  without a violin. Synth is good as it is"): of four each, Bass A, a longer bass guitar (B a speaker,
  C a bass clef, D a double bass); Drums A, a snare and two sticks (B a drum machine, C a simpler kit, D
  bongos); Drift C, a cloud, the moon and stars (A just a cloud, B a cloud and long waves, D a balloon over a
  cloud). **Drums again in item 93** (the maintainer's note 10 after PR 214, with a photo of theirs "as
  inspiration": "I still don't think I like the current one"): B of four drawn from the pose in it, close up (A the
  drummer behind a whole kit, C a round sticker with rays, D the kit alone). Drawn from scratch: the photo
  isn't in this repo, which is public, nor traced.
- **The Simple view, round 2** (item 72, PR 194; the maintainer's 6a–6g and notes 7, 8, 17, 19 and 22 after PR
  188). Picked from three mockups of each part (behind `?mock72=a|b|c`, photographed at
  1080 × 740 and 810 × 1000 in Sunrise and Synthwave, and as colour blindness sees them; the code
  kept on the branch as commit c018d6f, without a PR, and removed when the picks were built):
  "1C 2A 3A 4A 5B 6B 7B 8A 9B".
  - **The ☰ menu** (1C, a home screen; the logo in its head since item 93: docs/conventions.md, "The logo"; A was bigger line icons on keys, B a list): each action a
    round icon in a colour of its own over its name (`data-tile` on ProjectControls' tiles, the
    colours in `_playView.scss`, "The ☰ menu": New song green, Save a copy… blue, Share a link pink, Export
    audio orange, Download this song violet, Open a song file teal (the words since item 110), Full view slate, Reset… red, its name in
    red too), 150 px rows (120 under 700 px tall, the icons 60 px then). In all three: its ✕
    where the ☰ was (top left), the name box and Save 44 px tall, the icons and the saves at most
    1100 px wide in the middle of the screen, Open's list a well (its ☆, search box and ★ Starred
    since item 78 a finger's size, and under it "Saved in this browser only" with Back up, item 81;
    the three albums over it, item 84, their keys 44 px or more, in sight as it scrolls:
    docs/projects.md). Phone mode's menu is as it was. Since item 98 its last row has the guitar helper's switch too
    (docs/guitar.md). Since item 84 it has no Clear all saves…, and
    the ☰ wears a dot while a song isn't saved, as phone mode's does (docs/phone.md).
    **Since item 77** (the maintainer's note 10 after PR 196) the menu is the app's frame: the
    frame's padding (its size cap from 1440 × 960 too) and a head the top bar's height (48 px,
    44 upright, where the top bar is two rows), so the ✕ is exactly on the ☰ at every size; it
    was in the 1100 px column, 16 to 250 px in. And its body shrinks to the screen (`flex: 0 1
    auto`, one `minmax(0, 1fr)` row; upright the list takes the height left, at least 160 px):
    it was as tall as its content, so in landscape a long list of saves ran off the bottom with
    nothing to scroll (40 saves: the last 2,255 px down an 820 px screen). A short list is in the
    middle of the screen as before.
    **A sheet since item 85** (the maintainer's note 7 after PR 206: "have a border or something that
    separates it from the background"): the menu lies over the app, which shows dimmed behind it, as
    tall as what it holds and never taller than the frame, with **a lilac edge** (4 px and a darker line
    outside it, the same in every theme). A tap beside it closes it (`menuTap()` in `PhoneLayout.vue`,
    which reads the way the tap came, `composedPath()`: asked for the target's parents, a tap on Save,
    whose words are replaced at once, closed the menu too). Its padding goes outside the frame it was, so
    the ✕ is still exactly on the ☰. Until then it covered the whole screen in the page's own colour, and
    looked like another page of the app. Its keys are the view's raised ones, no thin outlines. Phone
    mode's menu is still the whole screen: there's no room round it.
  - **No level strip over Sound** (2A, note 8: "wider for Drums than Synth"; B was a slim one in
    the machine's colour, C the strip and the steppers in one box): the machine's card on the
    left has the same LED and slider, so the Pads page's column is the steppers, Edit, the waves
    and the knobs, each up a row (`.pl-play`'s rows are `--row` × 3, then the rest). Phone mode
    keeps its strip. It also ends the upright Drums' "Kick" caption touching a knob's name.
  - **The beats stand out** (3A, note 19: "pads 1, 5, 9 and 13"; B a darker column, C a beat
    number on each row): the beat pads' frame darker and their lip deeper, unlit or lit (`.beat`
    on `.pl-pad` and Drums' `.pl-dcell`; Sunrise's in `_sunrise.scss`, a lilac key when off).
  - **Drums sideways in two lines of eight** (4A, 6f and note 10: about 20 × 130 px each until
    then; B 8 steps a page, C shorter rows): each row its name down the left, steps 1–8 over
    9–16, each step numbered in its corner, so a step is about 40 × 62 px at 1080 × 740. Upright
    (and under 700 px across) it stays 16 in a row.
  - **Whose page it is** (5B, 6d and 6g: "the instrument's colour behind its pages"; A a band
    across the top, C a tinted page): a 6 px ring round the page's frame in the machine's colour
    (`--mc`, from `data-machine` on `.pl-pages`: Synth blue, Bass yellow, Drums salmon, Drift
    mint), drawn outside the frame (a `box-shadow`) so nothing inside moves; the FX page's
    charcoal and the Key page's lilac, as they're the whole song's.
  - **Sunrise's contrast** (6B "tinted", 6b and 6c; A deeper lines alone, C ink): Drift's
    screens (the swarm and the X/Y pad) in a mint tint, their lines deeper (`--df-sat`,
    `--df-lit` on DriftSoundPage's lines); Drift's held plates a deeper tint in a dark frame; an
    off card's keys less faded (0.8, not 0.5). The labels were already the ink.
  - **Drift's Sound page** (7B, side by side; A the screen over two rows of boxes, C the screen
    smaller): see "The Play view's pages".
  - **What the LFO moves** (8A, 6e; B a fader at the screen's edge, C the target's own little
    screen): a box under its knobs, "Moves" over the target's name in amber, a knob drawn for the
    control it moves with the swing an arc round it and a dot riding it, and the value under it, or
    why nothing swings. Item 97 made it five tiles, one for each thing it can move, and item 103 took the knobs
    off them ("The look of item 103", below).
  - **Tempo and swing, faster** (9B, note 17; A tempo keys with styles, C a ruler), here and in
    phone mode (`useHoldRepeat.ts`, `src/lib/tempoKeys.ts`): **− / + run while held**, after
    400 ms, every 150 ms, each wait 15 % shorter, down to 30 ms (about 33 BPM a second, reached
    in under 2 s; the step lands when the finger does, a key from the keyboard steps once);
    **the number drags**, up for faster, a BPM every 5 px (↑ / ↓ from the keyboard); **tapped, it
    opens the dial** (`TempoDial.vue`, a chunk of its own): ten common tempos round a dial, each
    named for its style (70 Ambient, 85 Lo-fi, 90 Hip-hop, 100 Pop, 110 Disco, 120 House,
    128 Club, 140 Trap, 160 Footwork, 174 Drum & bass), a tap on one sets it, a finger on the
    dial turns it (60–180 over 300°, landing on a named tempo within a BPM), the needle in the
    accent, the style's name under the number, **Tap** (the Full view's TAP: four taps on the
    beat) and ✕ (Esc too). Over the transport in the Simple view; on a phone the dial beside
    its head. **Swing in 5 % steps**, 0 to 50, and the triplet swing (33 %) between 30 and 35
    (`SWING_STEPS`; the knob's notches until then); its number tapped opens **Swing and feel**
    (`SwingFeel.vue`, item 87), a slider for each, as the transport has no room for a third number:
    docs/engine.md, "Feel". The counter counts the dial opened
    (`tool/tempo_dial`).
  - **Drift's pads without Strike and Oct ↑** (note 7, one way): the Simple view's Pads page has
    no Strike | Oct ↑ switch nor its keys (DriftPhonePads' `noRows`); the bars still show the
    notes struck and lifted. The Full view and phone mode keep them.
  - **As colour blindness sees it** (note 22): the mockups photographed with Chromium's
    emulation of protanopia, deuteranopia, tritanopia and achromatopsia. The rings, like the
    rack's cards, tell the machines apart by colour alone for no one: Drums' salmon and Bass's
    yellow are close under red–green blindness, so the rack's pictures and names, and the tab
    showing, still say whose page it is.
- **The Simple view, tidied** (item 97, PR 220; the maintainer's notes 5 and 1 after PR 217: bigger wave
  buttons with their names, the Pads page's knobs that differed from one instrument to the next, a drum that
  took a tap on its row's name to pick, loudness set in three ways, a Mod page half empty, and the pictures).
  Picked from two mockups each of the drums and the Mod page (`scripts/mockups-217/`): "Drums on Pads: A. Mod
  page: A."
  - **One order for the Pads page's column**: the steppers and Edit, **the instrument's own box**, then
    **its four knobs, one size in one place** on the Synth, Bass and Drums (`.has-box` on `.pl-play`:
    `--knob` 68 px in a row 124 px tall, `--knobs-h`; two by two at 84 px from 940 px tall; 60 px under 760,
    48 under 700; 72 upright, 56 under 1100). Until then they were 60 px under the Synth's waves, 76 px
    filling Bass's column, and Drums' five in rows. One list says which knobs (`MACROS`, PhoneLayout.vue,
    phone mode's too), one `v-for` draws them.
  - **The Synth's box: twelve keys, each its picture over its name** (four by three; twelve in a row
    upright): the eight waves, the guitar's as keys like them (three until item 104, Sing alone since) (`GuitarStrip`, a small guitar
    in three colours; its "Guitar" caption went) and Random; the Sample strip under them. They were 44 px
    tall without words.
  - **Bass's box** (`BassWaves.vue`): its Saw and Square keys, Churn, Growl and Wobble under them (item 105), and Sub, the ones on its Sound page; there
    was nothing. **Drums' box** (`DrumKeys.vue`): **four keys to pick a drum by** (look A; B kept the rows'
    names as the way to pick and gave the space to the picked drum's picture), each in its drum's colour with
    its hit's picture, the picked one lit, its hit heard while nothing plays. The knobs under them are that
    drum's, ringed in its colour: Tune and Decay, and beside them **◂ its hit ▸** and **Snap**
    (`DrumHit.vue`), which were the Sound page's only. While the drummer plays (item 106) the keys show its takes, and its
    three have no ◂ ▸ and no Snap; **Machine | Drummer**, its kit and its four knobs are a row on the Sound page (docs/drums.md, "The drummer"). A tap on a row's name still picks it.
  - **How loud something is is always the stairs beside its name**, in this view: the instruments' on their
    cards (item 80), now **each drum's under its name**, on the Pads page's rows and the Sound page's. The
    Level knobs of Bass's and Drums' pages went, so a knob is only ever for the sound. (Phone mode keeps its
    own: its Pads page has a strip and Drums' Level knob.)
  - **How much goes into the pedals is on the FX page** (`PedalSends.vue`), a knob in each instrument's
    colour beside its card, upright in a row under the cards: the rail's Pedals. It was on Bass's, Drums' and
    Drift's Sound pages, called Pedals on two and Reverb on the third, and the Synth's was nowhere. To make
    room, the FX page's short layout is used up to 760 px tall, and upright up to 1160 px.
  - **The Mod page in five tiles** (their dials went in item 103, below; look A; B kept the patch bay and drew the picked one large):
    **Pitch, Filter, Pulse, Level, FM** side by side, each with a dial of the setting it moves; a tap moves
    that one, ringed in amber, the swing an arc round its dial and a dot riding it (`LfoTiles.vue`,
    `src/lib/lfoMoves.ts`, through LFOGroup's `targets` slot in the patch bay's place). A tile whose target is
    silent is faint and says why ("No Pulse pads", "FM off"). The Full view and phone mode keep the patch bay.
    **Drift's** has a picture on each of Motion's and Pulse's keys, which fill the page; Pulse's aren't dimmed
    while it's off, as Off is one of them.
  - **The parts** are in `src/components/simple/`, a chunk of their own (`parts.ts`, 8 kB, fetched as the
    Simple view shows), so the app's own chunk got smaller.
  - **The pictures**: Bass's a lowrider (a fish since item 103) and Drums' drummer in a T-shirt ("The pictures", below).
- **The look of item 103** (the maintainer's notes 1, 2 and 4 after PR 224; the mockups: `scripts/mockups-224/`):
  - **The Mod page without false knobs** ("It's confusing that it looks like knobs you can turn. I also don't like
    how large the LFO section is compared to how small the Noise section is"; look A of three). Each of the five
    keys is its name over a picture of what it does to a wave: bent up and down, its top cut off, its pulse as wide as it
    is, louder and softer, metal (`LfoTiles.vue`). The one chosen is ringed in amber, and while something plays **its picture moves as
    the LFO does** (`lfoLean()` in `src/lib/lfoMoves.ts`, −1 to 1 of its swing; still at Depth 0). **No words under them** but
    why a greyed-out one does nothing: "No Pulse pads", "FM off", "Filter off" (the maintainer: "I don't
    like the explanations under the images… The notes can stay on the greyed out buttons").
  - **Noise has a screen of its own** (`NoiseScreen.vue`): the sixteen pads along its foot, those with noise lit, over each
    that plays it the grain, as long as Burst and as tall as Amount and the pad's loudness. Only to look at. The LFO's card and Noise's
    share the page 1.42 to 1 (1.12 to 1 in a low window), their knobs one size (`--mod-knob`: 88, 68 or 54 px), and
    Noise's keys are as tall as a finger. Low windows lose a caption before a key.
  - **The four drums told apart while they're off** ("it's just a bunch of pads that blend together"; look A of three): each drum's
    row is a panel of its colour, its pads that are off a shade of it, the beats' a shade stronger; the one picked has the stronger
    ring. In every theme; phone mode's rows are as they were.
- **When it shows** (`usePlayView.ts`):
  - A tablet opens in it, a computer in the **Full view** (the whole synth). A tablet is a touch
    screen more than 500 px each way (`TABLET`: `pointer: coarse`, `min-width` and `min-height`
    501 px), read once as the app opens, so a trackpad attached to an iPad later doesn't swap
    the view under the hand.
  - **Simple | Full, one way easy** (item 71, the maintainer's 9, way C of three mockups): the
    Full view's top bar has a **Simple view** key beside the ? key (`.simple-key`, a cap with a
    four-squares icon, which is all of it under 768 px since item 110, for the song's name; on a computer it's the only way to find the Simple view, so it stays in
    sight), and the Simple view's only way back is its ☰ menu's **Full view** tile (phone mode's
    too since item 85, "Desktop view" there until then), so a child on a tablet can't leave it by a
    stray tap; back to Simple is always one tap. Until item 71 both top bars had a Simple | Full switch
    (`.view-switch`, `.pv-view`). The choice is remembered on the device (`localStorage` `view`,
    through `storageKey()`: `simple` or `full`). The counter counts each view a visit showed
    (`view/simple`, `view/full`, `view/phone`; see "Analytics").
  - **It opens in Sunrise**, the light theme (item 66), on a tablet or a computer, until
    another is picked in the ☰ menu (all five are offered there). The pick is the Simple view's
    own (`ui-theme-simple`), so changing view changes the look too: the Full view keeps its
    dark one (docs/conventions.md, "A theme per view").
  - Never on a phone, whichever way it's held: phone mode is its small sibling. A phone keeps
    phone mode, or the Full view it chose (File → Phone view), whatever `view` says, and
    its Full view has no Simple view key.
  - Not in a window under 600 × 560 px (`FITS`, followed as the window changes; the smallest
    tablets are about 600 × 960): the Full view, and no Simple view key (at 390 px the top bar
    would wrap). **A window 870 px wide may be any height** (item 86): zoomed in to 200 % a full-size
    window is about 960 × 470, and the ones who zoom are the ones who need this view. Under 560 px it
    stays as tall as at 560 and scrolls (docs/accessibility.md, "Zoom and high contrast").
- **How**: `PhoneLayout.vue` with the `play` prop (its root gets `.pv`). In `DrumSequencer.vue`,
  `phoneActive` means "the layout covers the page" (phone mode or the Play view), so all that
  phone mode does applies: the desktop grid hidden with `v-show` (its canvases and panels stay
  mounted, the pages' slots show them), the top bar the ☰ menu, no hit renders, the simple
  Export audio. `App.vue` puts `phone-mode` on `<html>` for either, so the page doesn't scroll
  under it. No machine keys and no Play in its top bar; it adds the rack and the transport.
- **Sideways**: a grid, "top top" / "rack pages" / "foot foot", the rack 210 px wide.
  - The top bar: ☰, the scope (the mini pads on the other pages), the tabs with their words
    (only their icons under 460 px, a container query), Undo and Redo (Simple | Full too until
    item 71: the Full view is the ☰ menu's). Since
    item 59 the tabs are **Pads, Sound, FX, Key, Mod**, a page with nothing for the machine
    hidden in its place (Mod on Bass and Drums, Key on Drums), so no tab moves (phone mode's:
    docs/phone.md).
  - **The machines** (`.pv-rack`, a radio group "Machine"): four cards, each **its picture over
    its name** (item 60; a tap shows the machine on the pads), its LED ("Synth on", mutes it, as
    the rail's) and a Level slider ("Bass level", the rail's Level) side by side along the bottom.
    **The Level is Stairs** since item 80 (look A of three mockups, the maintainer's note 1, "a
    fader for children"; B was a big fader with a grip cap, C a speaker whose waves light up,
    Claude had recommended B): **ten bars rising**, 44 px tall (the slider was 32), lit in the
    instrument's colour up to the level (`--mc`; in Sunrise, where the card is that colour
    already, a deeper shade of it, `--mc-deep` in `_sunrise.scss`), greyed while muted. **A tap
    on a stair sets its level** (the third, 30 %), **a drag slides along them** (left of the
    first: silence), on an iPad too (pointer events on the stairs, captured). The slider is
    still there under them, unseen and untouchable, for the keys (the arrows a stair up or
    down, Home and End) and screen readers ("30%"); the card keeps its size. MIDI learn stays
    the rail's Level's, the same setting.
    The one shown is lit in the LEDs' colour (in Sunrise its colour, in the ink's frame). One undo
    step each, as the rail's. Until item 60 the card was its name over its 16 steps in its notes'
    colours, the LED beside them.
  - **The pictures** (`MachinePicture.vue`, item 60): our own drawings, one SVG each (120 × 80,
    no image files): the Synth a synth with a wave on its screen, four coloured knobs and a short
    keyboard; Bass a bass, the fish, its mouth open and the low notes coming out of it (item 103, "Boom", the maintainer's
    joke: "I know they aren't pronounced the same. But I think it'd be funny and unique"; the open mouth shows the card
    behind it, as they wanted no red in it; a lowrider from item 97, a bass guitar until then); Drums a shouting drummer in a T-shirt, both arms straight up with the sticks, close up behind
    the bass drum and two cymbals on stands (item 93; his arms and sleeves drawn again and the stands added in
    item 97: "something looks strange on his arms/shirt sleeves"); Drift a cloud before the moon and two stars
    (Drift drifts). A cherry-red bass, a blue kit and a violin over a cloud until item 88, and a snare with two crossed sticks for
    Drums until item 93. Each in the instrument's own colours,
    outlined in the ink, whatever the theme: the card's colour says which machine. Only to look at (`aria-hidden`): the card's name is what a screen reader
    says. In the dark themes each has a thin white edge (two white `drop-shadow`s), so its ink
    outline and stands show on a dark card. A muted machine's picture fades (45 %, greyed).
    **88 px tall at most** (item 88; about 120 on a large screen until then), the names a little larger: 87 at 1440 × 900, 67 at
    1180 × 820, 46 upright; a browser test measures them.
    Sideways under 700 px tall (960 × 600) the picture sits beside its name, 38 px tall; over it,
    it was a 15 px sliver.
  - **The Pads page**: the 16 pads four by four, a beat a row, the brush beside them (item 60;
    no strips); then the machine's column, 320 px: the Sound and Pattern
    steppers with their dice, Edit, the instrument's own box and its knobs since item 97 ("The Simple
    view, tidied"; the four knobs filled the column until then, and its channel strip was over them
    until item 72). Drums has its rows, Drift its plates, bars and X/Y pad. Tempo and swing are in the transport instead of the column.
  - **The brush** (item 60, the maintainer's 4b: "it would seem that you'd click one of those and
    then touch a pad, but instead you have to touch under the pad, which isn't clear"): the
    switch beside the pads (a radio group "Brush") is **NOTES** (a rounded square), then the
    machine's rows: the Synth's **ACC, SLIDE, NOISE**, Bass's **ACC, SLIDE, TIE**. With Notes a
    tap turns a pad on or off and a hold opens its note, as before. With a row picked, every pad
    shows the row's mark, large, faint and dashed, and **solid white where the row is set**; a
    tap sets or clears the row on that step (the note stays as it is: an off step can be set, as
    the strips allowed), a finger drawn across pads paints them all the way the first went, and
    Enter on a focused pad does the same. A pad then says "Accent on step 1" to a screen reader,
    pressed while it's set. A row's tap plays nothing (a note's still does). It is
    `brush` (not saved, Notes at first, and Notes on a machine without the row picked: Noise on
    Bass), `brushRow`, and the pads' `isOn` / `setOn`, which the tap, the drag and Enter share.
    The small marks (›, ⤳, ═, specks) stay on the pads for every row. **No strips under the
    pads**, so they're taller: 151 px at 1180 × 820 (111 before), 106 at 820 × 1180 (76), 70
    at 600 × 960 (47), though the cards above them grew. Phone mode keeps its switch
    and strips (round 2's P1, docs/synth.md, "The Synth's rows") until item 62.
  - **The Synth's waves** (part 2) are under Edit (`.pl-wavecol`, DrumSequencer's `#padwaves`
    slot; the Synth only): the eight tiles (their pictures over their names since item 97; without
    words, 44 px tall, until then), Random with them (its dice, as the Full view's; the tick boxes, the tiles' and the
    Sample strip's, stay in the Full view: `showDice` off, SampleTile's `noTick`), the guitar's
    key (item 95, `GuitarStrip.vue`; Sing alone since item 104) and the Sample strip under them. **Random lays itself out by its cell's size** (item 59, the maintainer's
    2d; `.pv-rtile` is a size container, `rw`): under 130 px tall the die and the mix's bars side
    by side, under 72 px a smaller die with its word, under 52 px no word; until
    then the bars stacked 46 px under the die and pushed it out of the tile's top after a roll
    (92 px tall sideways). Browser test: the die inside the tile after a roll at 1180 × 820,
    820 × 1180 and 768 × 1024. A tile gives every pad its wave, as the Full view's
    tiles do. Sideways under 700 px tall (960 × 600) there's no room for them and the knobs, so the
    waves take the knobs' place (the same four are on the Sound and FX pages: Decay, Tone, Sweep,
    Space). Upright, the waves are a row across under the pads, the Sample strip under it (they took the
    knobs' place there too under 1100 px tall, until item 97: the pads had the room).
  - **Play is the largest key** (item 99, the maintainer's note 7 after PR 220: it "needs to stand out more and/or
    be bigger"; look B of three): **solid green**, in every theme (deeper in Sunrise, its word white), and **as wide as the instruments' cards over it** (198 px and
    the foot's padding make a card's 210), its word 25 px. A was the same green at the old size, C a round key
    standing out of the foot. Upright it takes the room its line has, up to 198 px. The rest of the foot moved
    closer for it: under 1400 px the Pattern caption goes, under 1230 px − and + are 27 px wide (48 tall), the
    patterns' keys 34 and Loop | Song's sides 46; Roll a song keeps its words down to 1110 px (an 11-inch iPad's
    1180), and under 960 and 940 px, two sizes only a small window has, Play is 176 and 132. (Widths of the foot
    less its padding.) The song's cells keep 16 px or more at every size: `foot.cjs`'s 24, from 960 × 600 to
    1920 × 1080 and 600 × 960 to 1200 × 1920. The numbers below are the ones before it.
  - **The transport** (`.pv-transport`, on every page): Play (above; from item 85 to 99 the Full view's dark
    rubber lit in the green of its LED, in Sunrise a white cap ringed in it; the accent's key until
    then), **Roll a song**
    (the big die and its words, ringed in the accent; the die alone where the bar is under
    1120 px wide), tempo and swing (− / +, as phone mode's; held, dragged and the dial since item 72, see
    "The Simple view, round 2"), the patterns A–D (A–F since item 70,
    each key 36 px in its pattern's colour, the rail's own wash of it since item 85, the one picked
    lit in it with a dark letter, an empty one faint; the song's cells in their patterns' colours, the one playing lit; the Pattern
    caption hides from 1160 px down, and where the bottom is 1000 px or less (and upright under
    640 px) the keys are 30 px with 2 px between, so the song's cells stay as wide as with four
    keys: 19 px at 960 × 600, 23 at 600 × 960; the transport keeps its size at 1180 × 820,
    1080 × 740, 810 × 1080 and 1366 × 1024; a radio group; a
    tap while playing waits for the bar, as the rail's) and the song's chain (its eight cells,
    the one playing lit; "Song: A A B C" or "Song off" to a screen reader; since item 53 its 16
    cells in two rows, each with its ×N, the song's bar of its bars under "Song", and "Song:
    A×4 B×4 …, 44 bars": see "Longer songs"). Under 1040 px the two captions go. Since item 64
    Roll a song's key holds its style's ▾ (30 px, past a groove: see "Styles"); to keep the
    song's cells 16 px or more, Play's padding narrows where the bar is 1160 px or less (28 px
    in all, from 40) and 1120 px or less (24 px), and the key's words have 8 px after them.
    From 1160 px down, tempo's and swing's numbers are 44 px wide, not 56 (their words are about
    40). That keeps the cells at 19 px or more at 1180 × 820 and 960 × 600 (18 on main). The
    Checks' Chromium sets the words about 8 px wider than Claude's cloud browser, so without it
    the cells were 15.7 there and 16.7 here.
  - **Loop | Song beside Play** since item 92 (`LoopSong.vue`, its `simple` look: docs/patterns.md, "Loop |
    Song"), 44 px tall or more, in every size of the foot; the Song box has the patterns and the cells, faint
    while Loop plays. Roll a song's key says under its words the kind it rolled ("What was rolled").
    To keep the cells 16 px or more beside it: from 1180 px down − and + are 38 px wide and the sides 50;
    from 940 px down 34 and 44, "44" without "bars"; upright under 640 px the Pattern caption goes. Measured:
    21 px at 1366 × 1024, 17 at 1180 × 820 and 960 × 600, 21 at 1024 × 768, 17 at 600 × 960.
  - **The Song box since item 62** (PR 195): "Song" and its bars gave way to a **Song key**
    (until item 92: an LED lit while the song played, under its name
    the bar playing or the song's length), so a song can be gone back to after a
    pattern was picked (only the Full view's key, Chain then, could until then). The cells became a
    button ("Song: A×4 B×4 …, 44 bars. Build the song", or "Song off. Build the song") that
    opens **the Song sheet** (see "The Song sheet"). The key is wider than the caption was, so
    where the bar is under 1040 px across (sideways) the transport's gaps and padding are 8 px,
    not 12, the box's padding 4 px and the cells' gaps 2 px: the cells measured 18 px at
    960 × 600, 18 at 1180 × 820, 21 at 1080 × 740, 26 at 1024 × 768 (17 at 960 × 600 without the
    narrower cell gaps).
  - **The Song sheet** (item 62, the brush: B of three ways the maintainer was shown, "Tap a
    cell" stepping it A … F and "Add to the end" being the other two): a sheet over the page
    (`.pv-songsheet`, 900 × 440 at most): "Build the song", the patterns A–F (the brush, a
    radio group, starting as the pattern showing each time it opens) and Loop | Song (the Song key until item 92), the 16
    cells in two rows of eight, and a line: "Tap a cell to put B there, again to take it out.
    Hold a cell for ×2, ×4, ×8." A tap paints the brush's pattern into a cell, or empties it
    where it's there already (`phoneCtx.paintCell`, which turns the song off when no cell is
    left, as the Full view's cells do); a hold (400 ms, as a pad's) steps its ×N, ×1 → ×2 → ×4
    → ×8 → ×1 (`setChainRepeat`), and the tap that ends the hold does nothing. Picking the brush
    doesn't change what plays (a pattern picked would stop the song while it plays: the brush
    is only the brush). The cell playing is lit, those with the brush's pattern ringed. Each
    change is one undo step. ✕, Esc or a tap outside closes it. Counted as `song/sheet`. Like
    the Full view's chain, the cells' Chop marks stay the Full view's. The brush is
    `useSongBrush.ts`, which **phone mode's smaller sheet** uses too (item 112: docs/phone.md, "Songs on a phone"; it had none until then).
  - **No ▶ on the cells** (item 99, the maintainer's note 8 after PR 220: "remove the Play buttons on the BUILD THE
    SONG popup...it's confusing"): a cell is only painted, cleared or held for its ×N, and its letter sits in its
    middle. The jump below is the Full view's alone now (docs/patterns.md, "The transport's display").
  - **A jump**, until item 99 (item 80, look A of three mockups, the maintainer's note 4): with Song on, **a
    round ▶ in each filled cell's corner**, 44 px ("Play from cell 6, C"; beside the cell on the
    grid, not in it: a button can't hold one). A tap asks for that cell, as the Full view's
    strip does (docs/patterns.md, "The transport's display"): playing, the song goes there at
    the next bar line; stopped, Play starts there. Until then the cell is ringed (dashed, in the
    LEDs' colour; Sunrise's ink), "next" in its corner, its ▶ lit; tapped again, taken back. A
    tap on the cell itself still paints, as before. The line under the cells adds "▶ goes there
    at the next bar." (stopped: "▶ is where Play starts."). B, a Build | Jump switch, and C, the
    song as one strip over the cells, were the other two; Claude recommended A too (no modes;
    C's short parts narrower than a finger).
- **Upright** (`orientation: portrait`): "top" / "rack" / "pages" / "foot". The tabs in a row of
  their own; the machines in a row of four, 136 px tall for their pictures (98 before item 60);
  the pads over the column (the strip and the steppers on the left; the knobs in a row of four,
  64 px, with Edit under them, on the right); the transport in two rows. Under 640 px across,
  Roll a song is its die. (Until item 60 the strips under the pads were 28 px under 1000 px tall,
  so the pads stayed 44 px or more.)
- **The size cap** (item 60, the maintainer's 4c: "if someone has a really wide monitor, the
  entire app stretches across it, making everything huge"): sideways, from 1440 px across, the
  frame (top bar, machines, pages and transport together) stops at **1440 × 960** and sits in
  the middle, the theme's page around it: `.pv`'s padding is `max(the usual, (100vw − 1440px) /
  2)` across and the same with 960 and `100vh` down. Under 1440 px across nothing changes, so a
  tablet (an iPad Pro is 1366 × 1024) and a laptop fill the screen as before. Upright from
  1440 px tall, 1100 × 1440. At 1920 × 1080 the frame is 240 px in from each side, at
  2560 × 1440 560 px and 240 px down.
- **For every beginner**: a pad (or a drum cell) tapped on while stopped plays its sound, as the
  pattern will (`phoneCtx.tapStep`: the Synth through `auditionPad`, its wave, noise and repeats;
  Bass `auditionBass`; Drums `auditionDrumStep`, its repeats and velocity), not when the tap
  turns it off, not while its machine or slot is muted, and while playing the pattern plays it.
  Drift's plates played when toggled already. Undo and Redo are always in the top bar; icons
  carry their words only where there's room.
- Test: `item 62: the Song key, and the Song sheet builds a song with a brush` (in "The Play
  view"); `item 80: each card's level is ten Stairs` (a tap, a drag, the keys, muted); `item 99: Play
  is the largest key, solid green and as wide as the cards; the Song sheet has no ▶`.
- **Sizes**: checked at 1180 × 820 (an iPad Air sideways), 1133 × 744 (an iPad mini),
  820 × 1180, 1366 × 1024 (an iPad Pro), 1024 × 768, 768 × 1024, 960 × 600 and 600 × 960 (small
  Android tablets), and the computer's Simple at 1600 × 1000, 1280 × 800 and 1024 × 768: no
  scrolling, the top bar on one line, pads at least 44 px, the machines' pictures at least 36 px
  tall, the song's cells at least 16 px, no text under 10 px in the top bar, the machines, the
  Pads page and the transport. The desktop's
  top bar with its Simple view key (Simple | Full until item 71) is as tall as `main`'s at 1600,
  1280, 1024 and 820 (81 px).
- Tests for round 2: "item 72: the ☰ menu…" (and item 77's "the ☰ menu is the app's frame…",
  40 saves at six sizes; item 85's "the ☰ menu is a sheet…"), "item 72: no strip, the beats framed, Drums in two
  lines of eight, the pages ringed…", "item 72: Drift's Sound page side by side…", "item 72:
  what the LFO moves…" and "item 72: tempo held, dragged and the dial; swing in 5 % steps…"
  in "The Play view"; "tempo held and dragged, swing in 5 % steps" in phone mode's; and the
  unit tests `src/lib/tempoKeys.test.ts` and `src/lib/lfoMoves.test.ts`.
- Tests: "The Play view" (five tests for part 1: what a tablet opens, Full and back, the
  machines and their pictures, a tap's sound, the transport and Roll a song's one undo, the
  sizes; three for part 2, see "The Play view's pages"; two for item 60: "item 60: the brush…"
  (each row set by a tap, a drag and Enter, saved, Bass's TIE, Notes back) and "item 60: on a
  wide screen the frame stops at 1440 × 960…") and "Simple | Full on a computer" in
  `e2e/app.spec.ts`; phone mode's first test and its menu test check a phone stays in phone
  mode.

## The Play view's pages
- **Part 2** of item 51 (PR 169): the Sound, Mod, FX and Key pages for a finger. Picked from
  three rounds of mockups (behind `?mock51b`, photographed at the five sizes; removed when C was
  built): A all at once, grown ("too cluttered"); B one card at a time, keys along the top ("too
  little on each view"); **C rows, as a rack**, every card a row across the page. Round 2 moved
  the waves to the Pads page (the maintainer: "too much happening on the synth sound page") and
  capped the pedals and the Melody Maker ("not stretched"); round 3 grouped each card's controls
  ("everything is still pretty spread out"): each group as big as what's in it, its knobs close
  together, the room left over around the groups. "Looks good to build. We can bring phone
  switch back."
- **How**: the same panels as phone mode's pages (DrumSequencer's `#sound`, `#mod`, `#fx` and
  `#key` slots), with a `pv-page` class and the page's own (`pv-sound`, `pv-mod`, `pv-fx`,
  `pv-key`, `pv-bass`, `pv-drums`, `pv-drift`, `pv-driftmod`) while `playActive`; phone mode's
  pages are as they were (a browser comparison of every machine and page at its four sizes found
  no pixel changed). Their styles are `src/assets/styles/_playView.scss`, global and nested in
  `.pv` because they reach into the cards' own parts; DrumSequencer imports it after its
  components, so it wins their ties, and its page selectors are two classes
  (`.pv-page.pv-bass`) to beat the cards' scoped rules, as the mockups' were. Knobs are 52 px
  (`--pv-knob`; 60 on Bass's, Drift's and the pedals' pages), every key 44 px tall (`--touch`),
  no text under 10 px (the pedals' 8 px switch words, the LFO's jacks, the readouts raised).
- **Sound, the Synth's**: five rows, one over the other: **Envelope, Pitch, Filter, FM,
  Unison**, each its name on the left (104 px; FM's and Unison's ribbons the same, their LED on
  it, the word across), its screen, its keys and its knobs in a row (Scatter and VEL 44 px
  tall). The screens keep their numbers, not their titles (the row says what it is). FM and
  Unison have their screens here (phone mode's compact cards don't). The waves are on the Pads
  page.
- **Sound, Bass's**: the wave keys (56 px tall) and Sub on the left, the screen beside them;
  under them **Filter, Note and Mix**, boxes side by side, each its caption over its knobs
  (wrapping on a narrow tablet upright; 52 px knobs under 700 px tall, so they stay in a row). Since item 97
  two boxes, Filter and Note, their knobs 72 px (Level is the card's, Pedals on the FX page).
- **Sound, Drums'**: a row a slot, its name (the arrows 32 px wide, the LED's reach a finger's)
  over its stairs (how loud: item 97, a Level knob until then), its hit, Snap, its Tune and Decay.
- **Sound, Drift's** (item 72, 7B; the maintainer's 6b: "fewer controls on show, the space
  used"): the swarm's screen on the left, its groups as boxes beside it, one under the other: **Swarm**,
  **In bars**, then **Chord** (Octave and Voicing as keys, which phone mode leaves out: DriftSoundPage's
  `play` prop), the knobs 68 px (52 on a small tablet). Until item 97 a Mix box with Reverb alone was
  beside In bars (now on the FX page). **Tone**
  (Filter, Spread) is the X/Y pad's, on the Pads and Mod pages, and **Level** and its meter the
  card's on the left, so neither is here (DriftSoundPage's and DrumSequencer's `play`). Until
  item 72 the screen over the groups in rows, Tone and Level among them. Wave ↔ particle and its
  Drops stay in the Full view.
- **Mod, the Synth's**: the LFO card, then Noise as tall as what's in it; their ribbons as the
  Sound page's names; the LFO's Rate and Depth 64 px with its keys under them, its screen beside them, and
  under both the five keys of what it can move; Noise's screen over its keys (items 97 and 103: see "The look of
  item 103").
- **Mod, Drift's**: the X/Y pad beside Motion and Pulse (over them upright), all three filling the
  page since item 97, a picture on each key. **Pulse without 1/32** (DriftModPage's `play` prop): a project that has it still
  plays it, with no key lit; the Full view has it.
- **FX** (since item 71; the maintainer, after its picks: "a lot of space above and below the
  pedals… moving the lo-fi pedal underneath the others and horizontally long (similar to how it
  currently is in the Full desktop view)… evenly distributed and symmetrical"): **delay,
  overdrive and reverb across, in the Full view's shape (118 × 183), the lo-fi deck under them**
  (TapeEffect's `deck` layout, as the Full view's Pedals have it), as wide as the three (**four since item 105**: Pump after the
  reverb, 0.7 of their width, one knob and its picture; `--pv-pedal` is the page's width over 3.7). The
  group is in the middle of the page, as large as it fits with at least 32 px round it, the
  pedals at most 240 px wide (the same upright). The page is a size container (`cqw`, `cqh`):
  `--pv-pedal` is the pedals' width from the page's size, the deck's height is `--pv-deck-h`
  (140 px). Knobs 60 px, the treadle 72 px tall, ON / OFF over it (item 71) with room kept for it
  (the knobs' names never touch it). The deck for a finger: its treadle 96 × 52 over its name,
  the window with the reels (or the record) larger, AGE, WOBBLE, TAPE | VINYL and PHONE spread
  along the rest, its light in its corner. **At its foot** (`.fx-foot`, as wide as the deck), since
  item 82: **the ambient sounds' strip** (`AmbienceStrip.vue`, 88 px: a picture key a sound, eight since item 118, for the pattern showing,
  then Near–Far and Breathe, item 94, and their level as Stairs, behind "⋯" on a page under 574 px; docs/effects.md, "Ambient sounds") and under it
  the **Just B** key (item 73, way B of two mockups): the pattern showing's own pedals and levels,
  lit in its colour while it has them (docs/effects.md, "A pattern's own pedals and mix"; until item
  82 in a band of its own at the page's foot). To make room the deck is 116 px, not 140, with 14 px
  between and at least 12 round the group (24 and 32 before): the pedals are 177 to 240 px wide.
  **How much of each instrument goes into the pedals** is down the page's left edge since item 97 (112 px, 76
  under 1100 px wide), upright across its top.
  **A short or narrow page** (under 760 px tall or 640 wide, and upright under 1160 px tall since item 97: the
  row of knobs over the pedals takes 60 to 100 px, and at 834 × 1112 the pedals ran into the lo-fi): the strip and the key are side by side,
  56 px, a 104 px deck, 10 px between and 6 round, so the pedals keep the height their knobs need;
  52 px knobs and a 50 px treadle under 660 px tall or 640 wide, 44 and 42 under 640 px tall (at 960
  × 600). That treadle's size never took effect before item 82 (another rule outranked it). The deck
  is at least 600 px wide when it can be (the group then as wide as it, the pedals at its ends and in
  its middle), and a deck under 660 px, then under 540 px, closes up (a smaller treadle and window,
  then 52 px knobs; container queries on the deck). Until item 71: four stomp boxes in a row, at most
  220 × 340 (two by two upright), the lo-fi's window over its treadle. **REV is left out** (ReverbEffect's `noReverse` prop, TONE then in
  the middle of its row): its swells are the Full view's; a project with REV on still plays it
  (TONE's neighbour then reads SWELL). **PHONE stays** on the lo-fi pedal (round 3 hid it; the
  maintainer: "bring phone switch back"). PING PONG and CRUSH are a bigger lever (56 × 44 to
  press), TAPE | VINYL and PHONE bigger words and slots.
- **Key since item 99**: the Full view's own card (`is-stacked`), as tall as the page: the melody, across or
  falling, over the piano (36 % of the height, at most 320 px; 30 % upright; two octaves from 560 px of card, one
  under it), then Scale, Range and Generate, on one line where the card is wide. An arpeggio's settings come in on
  top and take their height from the screen (docs/melody-maker.md, "The melody over the piano that plays it").
  Until then:
- **Key**: the Melody Maker as tall as its keyboard and settings, at most 1200 px wide, in the
  middle; its keys no taller than 3.5 × their width (at most 320 px; the Full view's are 1.8);
  its arrows 44 px, Generate 44 px tall. Upright, the keyboard and its settings across the
  page, the screen and Generate under them (side by side, a 600 px tablet's black keys were
  22 px wide), the keyboard and the screen sharing the height left.
- **A computer's Simple**: every page's contents at most 1100 × 720, in the middle (the Pads
  page still fills its frame).
- **Left to the Full view** (item 51's list): Wave ↔ particle and its Drops, REV's swells,
  Pulse's 1/32 and Pulse width (the Pulse wave's knob), Random's tick boxes, the XY scope, Keep
  as drum, MIDI learn, drum Chance and Every, Pattern Tools, Copy and Evolve, the Song dice,
  the pattern die and the chain's Chop marks (item 62 built songs here with the Song sheet, and
  left these); since item 72 Drift's Strike | Oct ↑ switch and its keys (note 7),
  Drift's Tone (Filter, Spread: the X/Y pad's) and Level (the card's) on its Sound page. Until
  item 72 Strike and Lift stayed on the Pads page as in phone mode (part 1). The machine cards down the side are as in part 1.
- **Sizes**: every page of every machine checked at the eight tablet sizes: no scrolling,
  nothing past the page's frame, no text under 10 px. On a small tablet (under 760 px across, or 1000
  sideways) the screens leave out their small hints ("drag to…"), Unison's keys are numbers and FM's as
  wide as their words, since the letters are the app's own (item 85).
- Tests for item 97: "item 97: the Simple view, tidied" (four: the knobs one size in one place and the
  waves' names; the drum keys, hit, Snap and stairs; the pedals' knobs in line with their cards, the pedals
  clear of the lo-fi at three sizes; the Mod pages, nothing to scroll and no word under 10 px at four sizes)
  and "item 72: the LFO's page says what it moves…", now of the tiles.
- Tests: "part 2: every page fits tablets either way…", "part 2: the Synth's Sound page in five
  rows, its waves on the Pads page…" and "part 2: the pedals capped, PHONE on lo-fi, REV left to
  the Full view; Drift's Pulse without 1/32" in "The Play view", and "item 71: the Simple view
  key and the way back; the Simple view's FX page, the lo-fi deck under the three pedals, in the
  middle" (`e2e/app.spec.ts`).

## Design tokens
- The Play view is built on tokens from its first line (`.pv` in `PhoneLayout.vue`'s styles);
  the Full view comes onto them in v3. Why: the desktop has 26 text sizes, 114 of its 255
  pieces of text under 10 px (the review page, 7 December 2026).
  - **Type**: `--fs-1` to `--fs-6`, 10, 12, 14, 16, 20 and 28 px (captions, keys' words, names
    and values, Play and the steppers, numbers, the largest), in the app's own letters since item 85.
    Nothing under 10 px, which is every view's rule now (docs/conventions.md, "The type").
  - **Spacing**: `--sp-1` to `--sp-5`, 4, 8, 12, 16 and 24 px.
  - **Radii**: `--r-1` 6 px (keys and cells), `--r-2` 12 px (pads and controls), `--r-3` 20 px
    (panels).
  - **Elevations**: `--e-1` a key raised, `--e-2` a panel, `--e-3` a sheet.
  - **Colours**: from the theme's variables, mixed in OKLCH with `color-mix()`: `--c-accent`
    (the theme's accent) and `--c-accent-soft`, `--c-led` and `--c-led-soft` (the LEDs' mint),
    `--c-panel`, `--c-well`, `--c-key`, `--c-line`, `--c-text`, `--c-muted`. One accent, one job
    still: the accent for Roll a song's ring and the page showing; the LEDs' colour for
    what's lit or chosen (the machine shown, the pattern, Simple), and Play's (item 85).
  - **Sizes**: `--touch` 44 px (every key a finger presses), `--row` 56 px, `--knob`.
  - **Sunrise** (item 55) sets its own: type a step larger (`--fs-1` to `--fs-6` 11, 13, 15,
    18, 22 and 30 px), rounder corners (`--r-1` to `--r-3` 10, 18 and 26 px), lilac-grey
    shadows for `--e-*`, and light colours (`--c-panel` #fffcf6, `--c-well` #f0eaf4, `--c-key`
    white, `--c-text` #2b2541, `--c-muted` #5d5672); each machine's card in its colour
    (docs/conventions.md, "Themes and colours"). The Play view's layout fits it unchanged.
    Since item 66 the Simple view opens in it, and its pads are framed keys, a lit one tinted
    in its colour at any level (docs/conventions.md, "The Simple view's and phone mode's pads
    are keys at any level").
