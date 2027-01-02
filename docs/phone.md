# Phone mode

Phone mode, the layout of a phone held sideways, and the upright hint. Moved here from CLAUDE.md
word for word (PR 164, the plan's item 47; only a note's pointer to text now in another file was
changed). Read it before changing phone mode (`PhoneLayout.vue` and the pages it shows), and
update it in the same PR. CLAUDE.md ("These notes, and docs/") lists the other files.

## Phone mode
- Its big sibling is the Play view (item 51, PRs 168 and 169; see "The Play view"): the same
  `PhoneLayout.vue` with `play`, for tablets and the computer's Simple. Phone mode is unchanged
  by it; a phone never gets the Play view.
- Picked from mockups (PR 45, option B of three). On a touch phone held sideways
  (`usePhoneMode.ts`: `pointer: coarse` and a short side of 500 px or less, so tablets keep the
  normal layout; since PR 168 they open in the Play view), `DrumSequencer.vue` hides its layout (`v-show`, so the screen's canvases and
  the desktop panels stay mounted) and shows `PhoneLayout.vue`, fixed over the whole page: one
  screen, no scrolling. **No word is under 10 px** since item 85, on any page (docs/conventions.md, "The
  type"); a lit pad's note and a full drum step's number are dark on a pale colour (yellow, green, cyan),
  white with a dark edge on the others (`onLit()`, `paleHue()`).
  - **Pads** page (the tab was "Play" until PR 48, which read like a play button): the 16 pads in
    two rows of 8, with the machine's rows' switch beside them and that row's strip under each
    row of 8 (item 42, see "The Synth's rows") (a tap turns a step on or off; a finger drawn
    across pads paints them all the way the first one went, on or off, as a drag does on the
    desktop: the pad a touch began on lets go of its pointer capture, and the pads' container
    finds the pad under the finger; a hold, 400 ms, opens its note: 16 notes of the Melody
    Maker's key and scale around the pad's own, every semitone with no scale, within
    100–2000 Hz, plus Off, velocity and repeats; picking a note turns the step on and plays
    it; the playing step has a thick outline, a glowing bar along its top and a brighter
    colour: since item 54 each pad is a layer of its own (`will-change: filter`, so brightening
    the step doesn't draw the pads again) and its shadow eases only into a press, not into and
    out of the playing step; with the Play view's pads, which are these, that took a tablet's
    drawing while playing from 52 % to 25 % of a core (every thread; on the computer's pads a
    layer each cost more than it saved, and the Play view's Drums cells, already cheap, too);
    a step with Every, set on a computer, shows its squares under the note, `.pl-ev`, item 75;
    setting it stays the computer's: item 62 left it off the phone, see "Songs on a phone");
    beside them, **the right-hand column** (the plan's item 23, option B of three
    mockups: A put the strip in a column beside the pads, which took their width, C under them,
    which took their height): its rows are **44 px tall** (40 on a phone 320 px tall; until
    item 23 30 and 27 px, with 19 to 28 px buttons; a finger wants about 44), the steppers'
    arrows 40 px wide and shown at every width (they were hidden under 600 px), the − / + 34 px.
    At its top **the machine's channel strip**, the same on every machine (`.pl-strip`; the
    rail's row, `phoneCtx.strip`): its name with an LED, a tap turning it on or off ("Synth
    on", as the rail's), a **Level** slider ("Bass level", the rail's Level) and its meter
    (`LevelMeter`) and the level as a number; one undo step each. Then **Sound and Pattern, a half of the row each** (item 112, below: "Sound and Pattern share a row"), each a name and a dice; until then the Sound stepper alone (◂ name ▸ stepped through the six, the
    caption small above the name, a tap on the name listed them, a dice beside it (the die,
    30 px, since item 50, see "The die"; the desktop's headers work this way now); the name
    reads **Rolled** after its die or Roll a song while the sound is still what was rolled, as
    the desktop's (item 62; "Random", and only after its own die, until then); the Pattern
    stepper was the row under it, alike since PR 72, which removed Pattern's Clear: ☰ → Reset…
    clears the pads). Under it since item 62 **the patterns A–F and Song** (see "Songs on a
    phone"; the Pattern stepper moved into Edit), then the tempo (− / +) beside **Swing** (PR 73: − / + by the Swing
    knob's notches, 0, 8, 16, 24, 33, 42, 50 %, until item 72; since, 5 % steps and the triplet
    swing, `SWING_STEPS` in `tempoKeys.ts`, with `nextStop()` in `knobDetents.ts`; item 72 also
    made − / + run while held, faster the longer, and the tempo's number a key that drags up or
    down and, tapped, opens the dial of common tempos, its head beside it on a phone: see docs/play-view.md,
    "The Simple view, round 2"; since item 87 the swing's number is a key too, which opens **Swing and
    feel**, a slider each: docs/engine.md, "Feel") and **Edit**: a sheet ("Edit the pattern", `.pl-editsheet`; item 23)
    with **Build the song** in its heading (item 112, below; the Pattern stepper and its die were at its top from item 62 until then), **Octave and note** ↓ / ↑ (every pad, as Pattern Tools' arrows; ▾ Note / Note ▴, one note
    of the scale, since item 87), **Move** (◂ Shift, ⇄ Reverse,
    Shift ▸) and **Loudness** (Humanize until item 87; PR 73: Pattern Tools' velocity shapes, Peaks … Even (Reset until item 96), from
    `src/lib/patterns/velocityShapes.ts`, which Pattern Tools uses too; one undo step; its six
    on one line where they fit since item 62, whose Pattern row ran a second line off a 320 px
    tall screen), 44 px buttons with their names; it stays open for a few presses, ✕ or a tap outside closes it
    (until item 23 the three were a row of small buttons of their own and Humanize a list).
    Then four knobs on one line in what's left (scaled to 0.82 on a phone under 360 px tall,
    about 60 px; 119 before item 23):
    **Decay** (`ampEnvDecayMs`, 50–2000 ms, log), **Tone** (`filterCutoff`, 100 Hz–10 kHz, log;
    turns the filter on), **Sweep** (the pitch envelope's amount, −48…+48, as the Pitch card's
    knob) and **Space** (`reverbMix`, turning the reverb on above 0 and off at 0, and the delay's
    mix at 0.6 times it while the delay is on). The top bar: **☰** at its left end (the
    plan's item 22; its right end until then), **Roll a song** on the Pads page (item 62, in
    the place of a tiny oscilloscope of the output, the analyser's waveform from a rising zero
    crossing, which the Play view keeps), and in its place on the other pages **tiny pads** (PR 73: the 16 pads in
    two rows of 8 on the same screen, only to look at: the steps that are on in their notes'
    colours, each beat's first step a little brighter, the playing step outlined; Drift's bars).
    One at a time since item 22 (the maintainer's idea; both on every page before): the Pads
    page has the pads themselves to see, and the room went to the tabs. **Both 70 px wide**
    (item 23, the maintainer's catch: the scope was 64, 48 or 32 px, so the whole bar moved
    when the page changed; a browser test checks it doesn't). Then the tabs as one segmented bar
    (Pads, Sound, Mod, FX, Key; the chosen one filled and
    outlined in the accent; a horizontal swipe of 70 px moves between them too, not from a
    knob, slider or the pads), **Play / Stop** (on every page, PR 48; since item 85 the Full view's Play,
    dark rubber lit in the green of its LED: a pink one until then, the colour of what makes something),
    Undo and Redo (PR 72). It fits on one line from 568 px (the first iPhone SE) up (Play's word hidden under
    640 px; the scope's narrower widths under 720 and 640 px went in item 23). **The tabs take the room the bar has left** (PR 134,
    the plan's item 16: `.pl-tabs` is `flex: 1` and a container, its tabs share it). **Their
    **icons alone** since item 24 (the maintainer's call: skimmed faster than words; `TAB_ICONS`,
    20 px: four squares for Pads, a sine for Sound, a **patch cable** for Mod (option A of three:
    B was a fast wave over a slow one, C a knob with an arrow round it), the letters **FX**, keys
    for Key), each tab a share of the bar's room (34 × 34 px at 568 px wide, 43 at 683, 53 at
    731, 75 at 844), named for screen readers. **A page with nothing for the machine shown is
    hidden** (`pageOn()`, `disabled`, `.off`: `visibility: hidden`, keeping its place; greyed out
    from item 24 to item 59), and **Mod and Key are last** (item 59, the maintainer's 4d:
    **Pads, Sound, FX, Key, Mod**; Pads, Sound, Mod, FX, Key until then), so the tabs never move:
    Mod on Bass and Drums, Key on Drums; a swipe skips it, and picking a machine while it's
    showing goes to Sound. The Play view's tabs are these. Item 22 gave them their full names at every width (an icon beside each on the
    larger phones); from PR 134 to item 22 they read P S M F K under 270 px. Until PR 134 the names came back at 720 px,
    where they didn't fit: from 720 to 834 px wide the bar ran off the screen, Undo, Redo and ☰
    with it (at 731 px, a Pixel XL held sideways with gesture navigation, ☰ was 96 px past the
    edge), and 600–640 px were a few px over too (the tighter machine keys and scope apply under
    640 now, 600 before). A browser test checks the bar, the tabs' whole names, ☰ at the left
    and Redo on the screen at fourteen widths from 568 to 915 px, on Rhythm and on Drift.
  - **RHY | BASS | DRUM | DRIFT** (PR 118, DRUM since PR 121, DRIFT since PR 124) in the top bar picks the machine the
    Pads, Sound and Key pages show (see "The Bass machine" and "The Drums machine", On the
    phone).
  - **Sound**, **Mod**, **FX** and **Key** pages are the desktop's own panels again (slots in
    DrumSequencer's `PHONE` section), so they write the same settings. **Brought up to date in
    PR 106** (they had fallen behind the desktop's redesigns), and **nothing scrolls at
    568 × 320** (the first iPhone SE held sideways) or 844 × 390 (a browser test checks every
    page at both, the Key page in both modes and with the Scale list open):
    - **Sound** (the Synth's; item 25, option A): Envelope, Pitch and Filter as the desktop's
      screens, a finger dragging a grip (PR 107), their mini knobs at 34 px; under them the wave
      keys (five across, 36 px tall, a Random key two wide in the accent, lit only while every pad
      plays that wave; six across in item 95, the guitar's three after the eight; five again since item 104, Sing alone (six in a song that has Howl or Clear), "GTR" small over the
      name, and Random one wide) over the desktop's **Sample strip** (`SampleTile`, 44 px: REC, the
      recording, its dice, Length), and **FM over Unison**, the desktop's cards `compact` (the
      ribbon, the ratio or voices keys, 36 px, the mini knobs, 38 px; no screen; see "The shape
      cards"). Until item 25 classic cards with big titles and empty space, 28 px wave keys and
      24 px FM and Unison keys. Until PR 106: SAMPLE and REC buttons, and FM and Unison as a
      button and one knob each (no ratio, Detune or Spread).
    - **Mod** (PR 73): Drift's Motion and Pulse while Drift is shown (item 24, see "The Drift
      machine"); greyed out on Bass and Drums; else the desktop's **LFO card** (ribbon, screen, patch bay, RETRIG) **over its Noise card** with its ribbon (`noise-tv-bg`), each the page's
      width, and the two fill the page (item 112, B of the mockups in `scripts/mockups-229/`; the maintainer's note 6 after PR 229: "Right now it's just the LFO and
      Noise side by side with lots of empty space above and below them"): the LFO three fifths of its height, its knobs and waves in a column beside the
      screen (`LFOGroup`'s `column`, as in the Full view), Noise's six keys as tall as the card. The knobs are 44 px (54 from 700 px wide). Until then side by side from 700 px, one
      over the other below. Until PR 106 the
      classic LFO card (the power tile, its five targets on a line) and Noise with an ON pill.
      Noise was a switch and a knob on Sound until PR 73; the LFO wasn't on the phone at all.
    - **FX**: the pedals, **five across since item 105** (Pump the fourth, narrower, Amount its one knob; 5 px between them under 720
      px), the other four in PR 99's look (`.fx-pair.pedalboard`, see "The tape pedal"):
      the name on a ribbon with its LED (and REV under it on the reverb), screws, jack sockets,
      two knobs by two with their captions under them, a treadle; kept tall (236 px, a 48 px
      treadle), the lo-fi stomp box with its reels or record in a window. At most 150 px wide,
      centred (PR 72: the grid stretched them to 262 px). Until PR 106 the pedals of before
      PR 99, but for the name.
      Since item 73, **SONG | JUST B** in the top bar on this page, in the instrument switch's
      place (the instrument changes nothing here; the switch stays under it, hidden, so the bar
      keeps its size): the pedals and the levels the whole song's, or the pattern showing's
      own, lit in its colour (way A of two mockups; docs/effects.md, "A pattern's own pedals
      and mix"). The rest of it (the rail's tag, the dots on the keys) stays off the phone.
    - **Key**: the Melody Maker, `compact` (see "Melody Maker"): the keyboard, Scale and the
      maker's settings beside the screen and Generate. It scrolled at 568 × 320 before PR 106.
    Their knobs don't take MIDI learn's links: `PhoneLayout` provides
    `noMidiLearn`, which `Knob.vue` checks (a second registration would steal the desktop
    knob's link). MIDI isn't offered in phone mode.
  - **☰ opens the menu** (the plan's item 22, option C of three mockups: A was a drawer of
    big rows with Open as a page inside it, B the tabs as a rail down the left edge, which took
    56 px from every page). **The whole screen** (`.pl-menu`, a dialog "Menu"; Esc closes it),
    laid out by `ProjectControls` itself (its `menu` prop, the `PHONE MENU` section; it's moved
    there by a `Teleport` whose `to` changes with the mode, since a Teleport looks its target
    up again only when `to` changes), so Save, Open, Share and Import are the desktop's own code.
    `phoneCtx.menuOpen` opens it. On top the **name** (rename), **Save** with its dot (Saved
    while nothing's changed) and **✕** ("Close menu"); then, on the left, **eight tiles** with
    line icons (New song, Save a copy…, Share a link, Export audio, Download this song, Open a song file, Full view
    ("Desktop view" until item 85: it's the view the Simple view's own tile goes to), Reset…; at least
    44 px tall, about 76 × 103 at 568 × 320) over the **theme** buttons (four across), Install app…
    while the browser offers it, and **About & help** (the About panel, item 56: see "The About panel"); on the right **Open**: the saved projects, always
    shown (newest first, each its name and a short date, "Today 14:02", "Yesterday", "Nov 24",
    the open one with an edge in the LEDs' colour, a tap opens it, 🗑 deletes it after asking;
    since item 78 a ☆ before each name, starred saves first, and beside "Open" a search box from
    10 saves and ★ Starred once one is: docs/projects.md, "Stars, the Starred filter and a search
    box"; since item 84 each save's album cover before its ☆, and the three albums over the list:
    "Albums" there); under the list, in sight, "Saved in this browser only" with **Back up**
    (item 81; the one reminder to back up takes its place: docs/projects.md, "One reminder"); only
    the list scrolls, past about five projects. (Clear all saves… was at its end until item 84: the
    Full view's only now.) **A dot on the ☰** (item 84, `.pl-unsaved`: Save's own amber, ringed)
    says a song isn't saved, as Save is behind it here; a new, empty project has none. Since item 81 the theme keys are as wide as their
    names on a phone up to 720 px ("Synthwave" ran under the next key at 568 and 683 px). An action that's done
    with the menu closes it (New song, Open, Export audio, Download this song, Open a song file, Full view, Reset);
    Save, Save a copy… and Share link leave it open. **Reset…** asks first, in the tiles' place:
    **Clear pads** (the Step Sequencer's: every pad off, full velocity, on A, one hit,
    sine; "Reset pads" until item 86), **Pads and sound** (also `resetSoundToFactoryDefaults()`) or Cancel; one undo step,
    so Undo brings it back; closing the menu drops the question. Until item 22 the menu was a
    panel from the left with the File bar in it (PR 72), whose File dropdown was a menu in a
    menu, cut off at 331 px tall.
  - Export audio… in phone mode is shorter (`ExportDialog`'s `simple`): Bars and
    Ending only, and it exports one normalized mix; stems, MIDI, the one-shot and Normalize
    stay in the Full view, whose remembered choices it doesn't change (only bars and
    ending).
- The Full view is remembered on that phone (`localStorage` `phone-layout` = `full`). A
  "Phone view" button in the bottom-right corner (a pill in the accent, with a phone icon,
  above everything: z-index 2500, over the pad numbers' 1000) (`App.vue`, on a phone only, while it shows
  the Full view) brings phone mode back, and so does File → Phone view (PR 46: the
  maintainer didn't find the File item alone). While it shows, `html.phone-back-on` gives the
  page room under its frame, so the last cards scroll clear of the button, and puts every message
  above it (item 88: docs/conventions.md, "Messages"). The "new version" notice had the same corner and
  overlapped it, so item 74 (notes 1 and 1b) put that one at the top of the screen; the reminder to back up
  still lay under it.
- A phone or tablet whose screen turns off while playing stops, and its audio rests: see "The
  screen off" (item 74, note 2).
- **A phone held upright** gets a page of its own over the app (`PhoneHint.vue`, from `App.vue`; since
  item 85 also **where many people first meet it**, as a friend's link opens on an upright phone). From
  the top: the logo in the theme's colours (its icon until item 93), its name and "Make a song in your browser"; **Play**, the one look of every
  view, big; a small phone, its pads lit, turning (still, lying sideways, with
  `prefers-reduced-motion`); "Turn your phone sideways", why, and what to do when the screen doesn't turn
  (the rotation lock); "Use the Full view instead". Until item 85: "Turn your phone", a line, and nothing
  to hear.
  - **Play plays the app hidden behind it**, a first visit's starter beat, or a share link's song by its
    name ("Play “Moonlight”"), and it plays on as the phone is turned. `App.vue` reaches it through what
    `DrumSequencer.vue` exposes (`isPlaying`, `nothingToPlay`, `play`). With nothing to play there's no
    key; while the project opens its place is kept, so nothing jumps. A first visit's quick tour waits for
    the phone to be turned (item 57), and this Play is its first step done.
  - The app is hidden under it (`v-show`) and the page can't scroll (`html.phone-mode` in
    `_general.scss`, as in phone mode), and it sits above everything (the pads' numbers are at z-index
    1000) and is `100lvh` tall, so nothing shows through and no gap opens at the bottom while a phone's
    address bar slides away (PR 47); what it says keeps to the smallest height (`100svh`), the little
    phone left out under 520 px.
  - A page can't turn itself; Android's installed app could (the manifest's `orientation`, not
    set yet: it would turn tablets too).
- The top bar's gear (themes, MIDI) isn't in phone mode: the ☰ menu has the theme buttons, and
  MIDI isn't offered. **The menu's last row** (item 98): the five themes, three over two (item 103), Install app… while the browser offers it,
  the guitar helper's switch (docs/guitar.md) and About & help. Install and the guitar are pictures up to 1100 px
  wide, About & help is in two lines up to 760 px, and each theme's key is as wide as its name: with Install in
  words the themes' names had run out of their keys on every phone.
- Browser tests run on an emulated iPhone (844 × 390, touch) in landscape and portrait: the
  layout, tap and hold, steppers, the knobs, swipes, the menu and its File menu, Full layout
  and back, the upright page (its words, and its Play: item 85), every word 10 px or more on every page
  at 568 × 320, the tiny pads, Swing and Feel, Loudness and the Mod page (and the top
  bar and every page but Key fitting at 568 × 320), and the songs (item 62).
- **Songs on a phone** (item 62, PR 195; B of three mockups at the four phone sizes, the
  maintainer: "the phone view does NOT have to have all the various options that the full
  desktop version has … just what can reasonably fit that is easy to understand for the
  average phone user. Don't overload with options, make it as simple and as musical and as fun
  as possible"). Until then phone mode had no patterns, no song and no Roll a song: one
  pattern, the slot showing.
  - **Roll a song** in the top bar on the Pads page, where the scope was (`.pl-songs`, 70 × 30,
    as wide as the tiny pads, so the bar doesn't move): the die and SONG, ringed in the accent,
    with the style's ▾ joined to it (`StylePicker`, as the Simple view's; its list scrolls where
    the screen is shorter than it). The same Roll a song as everywhere (`rollWholeSong`).
  - **The patterns A–F and Song** in the right-hand column, the row under Sound
    (`.pl-songrow`): the six keys in a well, each in its colour (item 70's lit keys, washed as the
    rail's since item 85: docs/conventions.md, "Themes and colours"; an empty one fainter, the one queued ringed in the LEDs' colour), a tap switching at the bar while
    playing, as the rail's (`chooseSlot`: one picked by hand while the song plays turns the
    song off); then **Loop | Song** (item 92, docs/patterns.md; one Song key with an LED until then):
    LOOP plays the pattern picked over and over ("B" under it), SONG the whole song, under it the bar
    playing ("12/44") or its length ("44"). SONG is greyed out with no song yet (its title says
    Roll a song makes one). Each side 36 × 38 px, each pattern's key at least 34 × 26 px, at 568 × 320.
    What was rolled is in the style's list (▾), at the end of its style's row: the keys have no room for it.
  - **The Pattern stepper moved into Edit** (its top row, with its die), to make the room, and came back in
    item 112. Both names say Rolled, as the desktop's.
  - **Sound and Pattern share a row** (item 112; the maintainer's note 3 after PR 229: "In phone mode, we lost the preset for pattern
    presets that was near the sound preset … Is there enough room to add that back?"). A half each (`.pl-presets`, `.pl-preset`): a tap on
    the name ("SOUND ▾" over it) opens its list, and a dice makes a new one. No arrows: with them a half left the names no room, and the list
    is a tap away. A name that's neither a preset's nor rolled reads "—".
  - **The Song sheet** (item 112, `PhoneSongSheet.vue`, a chunk of its own; the maintainer's note 10 after PR 229: "without overwhelming the phone view
    with too many options, we want it easy to use on a phone, but still able to create songs"). It was the one thing the phone had no way to do. **A smaller
    version of the Simple view's**, over the whole screen: the patterns A–F (the brush), the 16 cells in two rows of eight, each in its
    pattern's colour with its ×N, and how long the song is ("48 bars · 1:27"). A tap puts the brush's pattern in a cell or takes it out, a hold steps ×1, ×2, ×4, ×8:
    `useSongBrush.ts`, shared with the Simple view's sheet (docs/play-view.md, "The Song sheet").
    - **It opens from SONG pressed again** (`LoopSong`'s `phone` look: "Song ▾" while it's lit, or while there's no song yet, when it reads "new"; it was
      greyed out until then), and from **Build the song** in Edit's heading, for who looks there first.
    - **Copy A to…**: the letters at the top then wait for the one it goes to, and the copy is the brush, ready to put in the song. What plays
      doesn't change. One row of letters for both jobs (the mockup had a second one), as two rows alike asked which was which.
    - **Ambience in A**: the eight ambient sounds as keys, on or off in the pattern picked (docs/effects.md, "Ambient sounds").
    - **A song begun in an empty chain turns SONG on**, so Play plays it.
    - Chop, the crash and the sweeps are left out, and still play.
  - **Left off the phone** (agreed in the pick: "3 yes"; building a song and Copy were on this list until item 112): Evolve, the Song dice, the pattern
    die on the slot's key, Every on the pads, Chop's controls and the chain's Chop marks (a
    rolled song still chops where it was rolled to), and the master switch. Turned down for the
    phone in docs/plan.md, "Decided in item 62".
  - The other two mockups: A, a sixth tab, **Song**, with Roll a song, A–F, the 16 cells to build
    on and the Song key (roomy, but Roll a song two taps from the pads and no A–F on the Pads
    page); C, a strip under the pads on the Pads page with a bar of the song's cells, each as
    wide as it is long, opening a Song sheet (the pads shorter, the Pattern stepper in Edit too).
  - Tests: `item 62: Roll a song, A–F and Song on a phone` (the four
    sizes: no scrolling, the keys' sizes, the Edit sheet and the style's list on the screen); `item 112: on a phone…`
    (the shared row, the Song sheet built, copied and saved, the Mod page filled).
