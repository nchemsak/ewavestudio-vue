# The Drums machine

The Drums machine: its kit, Keep as drum, pads, Sound section, presets, saving, export and phone
pages, each step's variations, Snap, and the drummer (item 106). Moved here from CLAUDE.md word for word (PR 164, the plan's
item 47; only a note's pointer to text now in another file was changed). Read it before changing
the Drums machine or its kit, and update it in the same PR. CLAUDE.md ("These notes, and docs/")
lists the other files.

## The Drums machine
- PR 119 (the plan's item 5, part 1; option A of the mockups, the phone's D1 with D2 on small
  phones for part 3). **Four slots × 16 steps**, each slot playing **one recorded hit**, as a
  sampler plays it (`src/audio/drums.ts`, both engines): **Tune** (−12…+12 semitones: faster
  and higher, or slower and lower), **Decay** (5–100 % of the hit, fading over its last 35 %),
  **Level**, per slot; each slot one hit at a time (a new hit on a slot cuts its last, 5 ms).
  Through the machine's bus as the others (the rail's Level, Pedals and meter). No pitch, so no
  key: the key and scale don't move Drums, and MIDI notes play Rhythm while Drums is shown.
- **The kit** (`drumKit.ts`, `drumKitData.ts`; `KIT_IDS`, `KIT_NAMES` and `FACTORY_KIT` in
  `drums.ts`): fifteen recordings, frozen, so a saved project's drums don't change when a preset
  or the synth does. **The first four** (PR 119): Kick, Snare, Metal and the old Hat (**"Tin hat"**
  on screen since PR 135), the Rhythm presets Kick (on A2), Snare (D3) and Metal (A4) and Metal
  on E6 with a 60 ms Decay, rendered once by the app itself, dry. **Eleven more** (PR 135, the
  plan's item 17): **Sub** (a sine falling from 160 to 48 Hz, gently saturated, ringing a second,
  an 808 kick), **Sub click** (deeper, 44 Hz, with a click on top), **Round** (52 Hz, half a
  second), **Clap** (three quick bursts of noise and a tail), **Rim**, **Tom** (a sine falling
  from 190 to 125 Hz with a soft stick noise), **Conga**, **Wood** (a wood block), **Shaker**,
  **Hat** (filtered noise, 55 ms) and **Open hat** (filtered noise, about half a second), made
  by recipes of their own (`scripts/drum-recipes.js`: a few Web Audio nodes each, not the Rhythm
  voice, whose only filter is a low-pass, which is why the old Hat was a higher, shorter Metal).
  The maintainer picked them by ear from an audition page of candidates (the hats: noise, over
  the 808's six square waves; slot 3: the Tom, over a zap, a water drop, an FM ping and a
  cowbell). Each cut 46 dB under its peak, at −1 dBFS, 16-bit PCM in base64, as the
  microphone's sample; the kicks, Tom and Conga at 22.05 kHz (nothing above 11 kHz), the rest at
  44.1. `scripts/render-drum-kit.mjs` (run by hand, no server: it renders the recipes in an
  OfflineAudioContext in Chromium) copies every sound already in the current `drumKitData.ts` as
  it is (the first four only, until item 68), renders only the recipes whose id isn't there yet,
  and writes the file (generated: don't edit it). Re-rendered, the Crash came out one 16-bit step
  different (−117 dB) in Chromium 153, and a saved sound must never change. 377 kB in a chunk of its own
  (`import('./drumKitData')`; 90 kB before PR 135), loaded a moment after the page opens; a kit
  hit before then is silent. **The factory slots** (a fresh page, File → New, the Kit button, and
  what a slot falls back to when its kept sound is gone) are **Kick, Snare, Tom, Hat** (`FACTORY_KIT`;
  Kick, Snare, Metal and the old Hat until PR 135). **A saved project keeps its sounds**: a slot
  names its recording (`'kit:metal'`, `'kit:hat'`), and the first four are still in the kit, so
  a project saved before PR 135 plays and exports as it did. Ids are saved: never rename one, and
  add a changed sound under a new id. **Item 29** (the maintainer's picks by ear from an audition
  page of three crashes and three chinas): **Crash** (a slower bloom, darker, about 1.5 s: noise
  through a high-pass and a bump at 4.2 kHz, with the 808's six square waves an octave up, faint),
  **China** (trashy: a band of noise at 2.8 kHz, clipped, about 0.8 s) and **Pang** (the audition's
  China C, a sharp hit through three narrow peaks and a short tail, about 0.7 s), all at 44.1 kHz;
  the kit is 726 kB now (377 before). **Item 68** (the maintainer's pick by ear, A of four new
  snares on an audition page, alone and in three of the app's own songs; see "Snap"): **Crack**
  (`'kit:crack'`: a tight body falling from 330 to 190 Hz, a strong crack round 3.2 kHz and bright
  wires, 176 ms, 44.1 kHz), the Snare's other snare: the Snare is mostly hiss. Rendered 4.5 dB under
  the kit's −1 dBFS peak (its recipe's `trimDb`), so it's as loud as the Snare (−28 LUFS alone,
  as the audition matched them); the kit is 746 kB. Named Crack, not the item's `'kit:snap'`, so
  the kit's sound and the Snap switch don't share a name. The others (Piccolo, Big, a Clap snare)
  weren't picked; their recipes are in git history (item 68's audition commit). The styles that
  roll a snare have it in their snare slot's sounds (see "Styles"). **Item 79** (the maintainer's
  pick by ear, A of three cymbals on an audition page, `scripts/audition-sounds-79/`): **Sizzle**
  (`'kit:sizzle'`: a bright ride, bands of noise round 6 and 9 kHz with rivets riding on it,
  tiny clicks a few milliseconds apart that thin out as it rings; 2.03 s at 44.1 kHz, 2 dB under
  the kit's peak, its recipe's `trimDb`), the song's crash (see "The song's crash" in
  docs/patterns.md; played backwards too since item 104) and a sound for any slot, in the Cymbals; the MIDI file's 57 (General MIDI's
  Crash Cymbal 2). The others (B, darker; C, with more rivets) weren't picked. **The kit is two
  files since**: the Sizzle (239 kB) would have taken `drumKitData.ts` to 986 kB, past Vite's
  800 kB chunk warning, so `render-drum-kit.mjs` writes a second, `drumKitData2.ts`
  (`DRUM_KIT2`), where a new sound goes; each sound stays in the file it was first written to
  (`fileOf`), the first file as it was (746 kB). `loadDrumKit()` fetches both together and
  merges them. A recipe may say how many `seconds` to render (2 before; the Sizzle 3.5, cut
  where it fades). **Metal and Tin hat aren't offered** any more (the
  maintainer's call): not in a slot's ◂ ▸ or list; they stay in `KIT_IDS` and the
  data, so a project that uses them plays as saved and its slot names them. **The sounds by kind**
  (`KIT_ROWS` in `drums.ts`; `OFFERED_KIT`, which `soundsOffered()` steps through): Kicks (Kick,
  Sub, Sub click, Round), Snares (Snare, Crack, Clap, Rim, Pang), Percussion (Tom, Conga, Wood, Shaker),
  Cymbals (Hat, Open hat, Crash, China, Sizzle); a slot's ◂ ▸ steps through them in that order, then the
  kept sounds (a slot on Metal steps on from the first). Not in the dice's pools (a crash on every
  hat step would be loud), nor in any kit preset.
- **Keep as drum** (the maintainer's call: only on Rhythm's side, not a button per slot): caps
  **1 2 3 4** at the right of Rhythm's Sound title (`.keep-drum`, each underlined in its slot's
  colour): a click renders one hit of Rhythm's sound as it is now (`renderHit()`, the hit behind
  the Envelope card, but dry: delay, reverb and lo-fi off), `hitToSound()` makes it mono at
  −1 dBFS, cut where it fades (1.5 s at most), and `keepSound()` keeps it with the song's as
  "Kept N" (up to 8, `KEPT_MAX`; a ninth drops the oldest that no slot plays) and puts it in that slot; the caption says "Kept as Kept 2, in Drums slot 3" for 3.5 s. One
  undo step. Counted as `tool/keep_as_drum` (see "Analytics").
  **The hit Keep would save** (PR 129, the plan's item 11; option A of three mockups: B was a
  small screen with the note and length, C a cap with ▶ and them): a chip between the caption and
  the caps (`.keep-hit`, 58 × 18 px, an arrow → to the caps), the hit in
  its pad's colour on the screens' colours. It's rendered with the hit behind the Envelope card
  (`renderKeepHit()` beside `keepAsDrum()` in `DrumSequencer.vue`: dry, through
  `hitToSound()`, so exactly what Keep saves), only while Rhythm is shown (back on Rhythm a
  changed sound renders again). A click plays it while stopped, as a Drums slot plays it
  (`playDrumSound()`; while playing it does nothing, its title says so); its name says the note
  and length ("Hear the hit Keep would save: A3 Sine, 420 ms"). The head keeps its height. A
  browser test checks it plays, its length is the kept sound's, a new sound redraws it, and it's
  silent while playing.
- **Your own file** (item 118; the maintainer's note 5 after PR 233, "all 4 drum tracks could potentially be replaced by custom wav/mp3 type custom sample files", "from their PC/phone"; the plan's item 44 until then; "Your files: Drums"): any sound file the browser can play, in **any of the four
  slots**. **"Your own file…"** is the first thing in a slot's list; or **drop a file on the slot**, whose screen says "Drop it here" (one dropped beside the slots does nothing: the browser would leave
  the app for it). It's heard at once while stopped, named after the file, and one undo step; the slot's Tune, Decay, Level, Snap and pads work on it as on any drum.
  - **Nothing is uploaded**: it's read in the page (`src/audio/drumFile.ts`, a chunk fetched with the first file). Up to 10 MB; **its first 5 seconds**, from where it starts, are kept in
    the song, in mono, as a kept sound with `file: true` (`keepSound()`; one of the eight, and the same file again isn't kept twice). Its slot says "Its first 5 s" when it was
    longer, and "Over 10 MB", "Can't play it" or "Silent" when it can't be used, which leaves the slot as it was.
  - **As loud as the kit**: its peak at −1 dBFS, as a kit sound's, but never louder to an ear than the kit's Kick (K-weighted over its loudest 0.1 s), so a loud, squashed
    sample doesn't jump out of the song; the slot's own Level is still on top.
  - In every slot's list under **Your files**, right below the key that adds them, each with a ✕; its row of pads says **File** under its name. A long name ends in "…" there.
  - **A share link leaves it out**, as it does every kept sound; a project, a JSON file, a backup and an export have it. The drummer's three slots take none while it plays them.
  - Not in the Synth's Sample strip: docs/plan.md, "Put off", 44. Tests: `drumFile.test.ts`, `drums.test.ts`; in the browser "item 118: your own file…".
- **The pads** (`DrumPads.vue`): a row per slot, its LED (mutes the slot), its name and where it
  came from (Kit, Kept, File; a click **picks the row**, outlined), then its 16 steps in the sound's
  colour (`drumColours.ts`: the kit's from where each sits on the pads' blue-to-red scale, a
  kept one's from its number; the new sounds' since PR 135, the kicks blue, the tom and percussion
  between, the hats red). A click turns a step on or off; **a lit step dragged up or down
  sets its velocity** (60 px the whole range), its fill showing it. Two rows of 8 under 640 px.
  A drag sideways paints the row it started in (PR 127); arrows up and down on a focused lit step
  set its velocity. Each row is one Tab stop, the arrows inside it (item 86). The header's Clear pads empties every row; no Repeats brush.
- **The Sound section** (`DrumSound.vue`, `data-drums` on `.ds-sound`; a chunk of its own since item
  84, fetched at start: docs/checks.md): a **card per slot**
  across (its colour along the top, its LED, ◂ name ▸ stepping through the kit's four then the
  kept ones, **a picture of its hit, which plays it when clicked while stopped** (the
  maintainer's ask), Tune, Decay and Level, each MIDI-learnable: `drums.1.tune`…); **a click on
  the sound's name opens the list** (item 29; as Scale's stepper does): your own files first (item 118), the kit by kind under small
  captions, then the ones **Kept from Synth**, two columns over the card (the right-hand slots' open leftwards,
  and a list opens upwards, no taller than the room, where below it would be cut off by the
  window or a card or page that clips: item 74, note 13, the 4th slot's list on an iPad ran 39 px
  past the Simple view's frame), Esc or a click elsewhere closes it. 
  - **A sound picked is heard, while stopped** (item 115): from the list or with ◂ ▸ (`hearDrum()`), as the slot plays it.
  - **Each kept sound has a ✕** at the end of its row (item 115), which deletes it; the list stays open, and the keyboard goes to the next
    one's. A slot playing it goes back to its own kit sound.
  - **The Sounds shelf is gone** (item 115, the maintainer's note 7 after PR 232: "a little bit excess information on the screen that
    doesn't add anything other than clutter"; "Drums: Bigger drums"). It showed the kit's sounds under the cards again, lit if a slot had
    them, to be heard with a click, and the kept ones with their ✕: the two things it alone did are in the list now. **The four
    cards have its room** (`.tall`): a taller picture, larger knobs and names. With the drummer on they're as low as
    before, its card under them.
  - **No readings on the screens** (item 115, note 8: "It's just extra clutter that I don't think anyone really cares about how many
    milliseconds a sound is"): "KIT · 568 MS" and the drummer's "8 KICKS" (how many recordings of it there were; not a thing to pick)
    are gone in every view. A word is there only while the drummer's kit is on its way ("DRUMMER…") or if it couldn't come ("NO
    DRUMMER").
- **Pattern Tools** (the maintainer's call): Step Fills and Loudness (Humanize until item 87) work on the **picked row**
  (Kick at first), named in the card's title and on its screen ("Pattern Tools · Snare", "Pattern A · Snare");
  Earlier, Later and Reverse move **every row** (the screen shows the picked one's); Octave and Note are
  greyed out (`noOctave`). **The Melody Maker is dimmed**
  (inert) with a note: "The Melody Maker works on Synth and Bass: pick one of them first." ("in the
  rail" until item 83, whose rail may be closed)
- **Drum kits and Drum patterns** (PR 120, part 2; `src/lib/machines/drumPresets.ts`,
  unit-tested): while Drums is shown the headers' steppers (the transport's boxes until item 50,
  see "Sounds and Patterns") are the kits, **Sound presets ·
  Drums** (Kit, Sub, Deep, Tin, Boom, Dub, and a dice "Random Drums sound"; "Drum kits" and
  "Random kit" until item 38) and **Pattern presets · Drums** (Four, Backbeat, Halftime, Breaks,
  Electro, Follow, and "Random Drums pattern"; "Drum patterns" until item 38). A kit sets the four slots' sounds (the
  frozen kit's only), Tune, Decay and Level, never the slots' mutes, the kept sounds or the
  rows (`kitSlots()`); **Kit** is the factory kit, so a fresh page names it. A pattern sets the
  four rows only (`drumRowsFrom()`: per row its hits, a step and a velocity, and since item 49 a
  hit's variations: `DrumHit`'s repeats, ghost and every; never a chance). One undo step
  each; a button is lit while the slots or rows are exactly the preset's (`drumKitKey()`,
  `drumRowsKey()`, compared live, as Bass's). **Since PR 135**: Kit is Kick, Snare, Tom and Hat;
  **Sub** (in Tight's place: Sub, Clap, Open hat, Hat) and **Dub** (in Click's: Round, Rim, a low
  Tom, Shaker) are new; Deep keeps its kick and snare and has a deep Tom and the Hat; Tin a Wood
  block and the Hat, tuned up; Boom a low Conga and the Hat (their Metal and old Hat went, the
  maintainer's call). **Follow** (PR 147, in Gallop's place; `followBass()` in `drumPresets.ts`,
  unit-tested): a beat from the Bass machine's pattern as it is when pressed (`drumPatternRows()`
  in `DrumSequencer.vue`; lit while the rows are what Follow would make now, so a new bassline
  unlights it until pressed again). From `bassPlan()`'s notes: the kick with the bass's notes on
  beats 1 and 3 (2 and 4 are the snare's), on a downbeat a rolling or off-beat bass leaves empty
  (two notes or more in the beat, or one short note on its off-beat eighth: four on the floor),
  on an off-beat eighth whose note is accented or held while the beat before has no kick, and on
  an accented 16th with no kick beside it; always on step 1. The snare on 2 and 4, the hat on
  the eighths the kick leaves and at full velocity wherever an accented note is off the beat;
  slot 3 empty. An empty Bass gives its rows in the library (kick on 1 and 3, snare on 2 and 4,
  eighths). The dice: a kit (each slot its factory sound half the time, else one of its
  kind, `DICE_POOLS`: kicks; snare, crack (item 68), clap, rim; tom, conga, wood, rim, open hat; hat, open hat,
  shaker; never Metal or Tin hat (80 % its own of the first four until PR 135); Tune within a
  fifth, the kick a little lower, Decay 25–100 %, Level kept heard; on the knobs' steps) and a
  beat (a kick idea always on step 1,
  the snare on 2 and 4 or on 3 for half-time with the odd Ghost snare, the hat in eighths,
  sixteenths or off-beats accented on the beat, the metal now and then on an off-beat).
  **Item 49** (the maintainer's 9): the patterns and the pattern dice use the variations (see
  "Drum variations"). **Backbeat**: Ghost snares on 8 and 12 (the 16ths before beats 3 and 4) and
  a snare roll ending every 4th bar (14, 15, 16 getting louder, the last ×2, Every 4 of 4: a fill
  on the phrase's last bar); **Halftime**: hat rolls, ×2 on 8 (before the snare on 9) and ×3 on 16
  (into the next bar); **Breaks**: its soft snares on 8 and 16 are Ghost snares (heard in half the
  bars); **Electro**: a ×2 hat on 16 and a snare roll ending every 2nd bar (15, 16 ×2); Four and
  Follow stay plain. **The dice** (`randomDrumPattern(r, kinds)`): in half the rolls a ×2 or ×3
  hat roll on the 16th before a beat (the downbeat's most often; now and then two); in a third a
  snare roll ending the bar (the last three 16ths getting louder, the last ×2 or ×3; on the 4th
  bar of 4 half the time, the 2nd of 2 a third, every bar a sixth); Ghost snares (each of four
  places in a fifth of rolls); and **a crash on bar 1 of 4** (step 1, Every 1 of 4) in 40 % of the
  rolls **where slot 3 holds a cymbal** (an Open hat, a Crash or a China: the slots' sounds' kinds,
  `drumKind()`, which the Song dice uses for its lift's crash; a Crash there takes nothing else,
  an Open hat keeps its off-beat hits). A pattern sets rows, never sounds, so the factory kit (a
  Tom in slot 3) gets no crash; Sub's Open hat does, and the kit dice puts an Open hat in slot 3
  now and then. Never a Chance (a random pattern with random hits on top doesn't loop as heard).
  Rolls are always on a beat's last 16th (`DICE_HAT_ROLL`, `DICE_SNARE_ROLL`, `DICE_GHOST`,
  `DICE_CRASH`; unit-tested over 500 seeded rolls, and in a browser test).
  Counted (see "Analytics"): `preset/drums_kit`, `dice/drums_kit`, `preset/drums_pattern`,
  `dice/drums_pattern`.
- **A song's own hits** (item 90, `src/lib/machines/madeHits.ts`; the maintainer: "take a few different sounds
  from the Synth and use the KEEP AS DRUM and create a drum pattern with those sounds in addition to using the
  synth"). A Homemade song (docs/patterns.md, "Styles") has **four sounds of its own**, `drums.made`, ids
  `made:1` to `made:4`, one a slot: Thud, Tonk, Tick and Hiss. **What's saved is how each is made** (a wave, a
  note and the Synth's settings that differ from its factory sound: `hitSynth()`, each in its range), about
  150 characters a hit, not a recording: so a file and **a share link keep them**, and **none takes one
  of the eight kept sounds' places**. They're rendered as the song gets them (`renderMadeHit()` in `exportFiles.ts`, dry, by the
  Synth's own voice, as Keep as drum does it, always at 48 kHz; `renderMadeHits()` in `DrumSequencer.vue`), a
  moment's silence as the kit's loading is; a visit keeps each render, so undo makes none again; an export
  waits for them. In a slot's list they're "From Synth", after the kit; their colours by their slot, low to high.
  A new song empties them; a kit preset leaves them in the list. An app from before opens the song with the
  kit's sounds in their places (a slot whose sound is missing). Tests: `madeHits.test.ts` (the voice is what the
  Synth would play with that sound; saved, checked, offered); a browser test (rolled, named, heard, none of them kept,
  the file, a link opened in another tab, the export's drums, gone with another song, undo).
- **Saved** as the snapshot's `drums` { slots: [{ sound, tune, decay, level, muted }], kept:
  [{ id: 'kept:N', name, data, sampleRate }], muted, level, pedals, lane: { rows } } (a slot's
  `sound` is 'kit:kick'…, a kept id or a made one; one that's gone plays its own kit sound; `made` only in a
  song that has them), and in each
  pattern slot as a track `{ machine: 'drums', rows: [{ steps, velocities }] × 4 }` (each row
  also `repeats`, `chances`, `every`, `ghosts` since item 34, each list only when a step uses it:
  `savedDrumRow()`, `fitDrumRow()`)
  (`drumRowsOf()`, `drumsTrackFrom()` in `slots.ts`; a slot switch, Copy and the chain carry it;
  an empty one compares as none). A project from before: the kit, empty rows (or the old hidden lanes' steps, PR 120); File → New the
  same. **Share links leave the kept sounds out**, your own files with them (too big), so their slots play their kit
  sounds there.
- **Export**: in the mix; the machine stems' `_drums.wav`; the chain (each cell's rows); the MIDI
  file's **channel 10** (General MIDI drums), each slot's note its sound's since PR 135
  (`drumNote()` in `midi.ts`: Kick and Sub click 36, Sub and Round 35, Snare 38, Clap 39, Rim 37,
  Tom 45, Conga 64, Wood 76, Shaker 82, Hat 42, Open hat 46, Metal 56, Tin hat 42; item 29's
  Crash 49, China 52, Pang 55, a splash; item 68's Crack 40, an electric snare), a kept
  sound's by its slot (`DRUM_NOTES`: 36, 38, 45, 42; until PR 135 every slot's, with Cowbell 56
  third), muted slots left out; since item 34 each repeat a note of its share of the step, only
  in the bars a step plays (`drumHitsForBar()`, as the engines), a ghost at 30 % (velocity 38).
  Not in the one-shot.
- **The rail**: a Drums row, its four rows stacked in each step (`stack` on `RailMachine`), its
  Level and Pedals (`drums.level`, `drums.pedals`: MIDI learn's 59 knobs) and meter.
- **On the phone** (PR 121, part 3, which finishes item 5; option D1 of the mockups, with D2's
  halves on a small phone): **DRUM** beside RHY | BASS in phone mode's top bar (the machine keys
  lose their LEDs under 600 px, so the three fit at 568 px). While Drums is chosen:
  - **Pads**: four rows (`.pl-drums`), each its LED (mutes the slot), its name (a tap **picks
    the row**, outlined) and its steps in its sound's colour, the fill its velocity. A tap turns
    a step on or off, a finger drawn along a row paints it (the first step decides, as on the
    other machines' pads; it stays in its row), and a hold opens its **Velocity** (and turns it
    on), with Off, and since item 34 its **Repeats** with **Ghost**, **Chance** and **Every** (keys
    40 px tall, 32 on a phone 320 px tall; the sheet fits at 568 × 320), each turning it on; its
    cells show them as the desktop's do (DrumMarks, the ×3 on the right of its number). Under 700 px a row shows eight steps at a time, **1–8 | 9–16** above the rows
    (a radiogroup "Steps shown"; the half the playing step is in has a dot), the steps
    numbered. The steppers and their dice are the kits (its caption reads Sound since item 38,
    Kit until then) and Drums' patterns; Shift and Reverse move every row; Loudness shapes the picked row (`phoneCtx.lane`
    is `drumPickedRow`, Pattern Tools' `editSteps` / `editVelocities`); the octave arrows are
    greyed out. The macros: the picked row's name, then its slot's **Tune, Decay, Level** (the Simple
    view has four keys to pick a drum by, its Tune, Decay, hit and Snap, and how loud it is as stairs
    under its name: item 97, docs/play-view.md, "The Simple view, tidied"). The
    tiny pads in the top bar show each step's first unmuted row that's on, in its colour.
  - **Sound**: `DrumSound compact` (the four slot cards across, their pictures playing their
    hits while stopped), with a **Mix** card (the meter, Level, Pedals). Under 700 px
    a slot's name takes the list's ▾'s place (item 85: its letters are 10 px now); a tap on it opens
    the list all the same.
  - **Key** and **Mod** are greyed out (item 24; until then Key had the Melody Maker dimmed with
    its note and Mod Rhythm's LFO and Noise), **FX** is everyone's.
  Nothing scrolls at 568 × 320 or 844 × 390 (a browser test checks).
- Unit tests: `drums.test.ts` (the hit's timing, a bar's hits), `machines/drums.test.ts` (the
  kit in the slots, stepping, keeping, eight kept, deleting, saving, `hitToSound`),
  `slots.test.ts` (the Drums track), `export.test.ts` (channel 10). Browser tests: the pads,
  velocity by dragging, mutes, the picked row and Pattern Tools, saved, undo, slots, File → New;
  the export (the kit at its steps, the stem, MIDI), live, muted, the pictures playing; Keep as
  drum (its slot, the list, undo, delete); a project from before; item 115's part (its height, a sound heard as it's picked, the ✕).

## Drum variations
- PR 151 (the plan's item 34, the brainstorm's "Superposition" scaled back to the drums; option A of
  two mockups, "marks in the rubber": B split the glow into slices, printed "50" and "4/4", and
  opened the pop-up on a right-click only). Each Drums step can have:
  - **Repeats** (×1–×4): that many hits, evenly from the step to the next (swing included), each
    as loud as the step, the slot cutting its last as ever (trap hat rolls, snare rolls).
  - **Chance** (100, 75, 50, 25 %): the share of bars it plays in.
  - **Every** (the maintainer's call, all five): every bar, **bar 1 or 2 of every 2**, **bar 1 or
    4 of every 4** (a crash on a phrase's downbeat, a fill on its last bar), since item 82 also **the
    first 3 or the last 2 of every 4** (a hit that stops for a fill, a drum that joins), counted from
    Play across the chain live and from the export's first bar. Since item 75 the Synth's and Bass's
    pads have it too, with the same keys and squares (see "Every on the Synth's and Bass's
    pads"; `everyBars()`, `fitEvery()` and `everyUsed()` in drums.ts are shared).
  - **Ghost**: a soft hit (30 %, `GHOST_VEL`) that plays half the time (`GHOST_CHANCE`); the step
    keeps its own velocity and chance for when it's turned off; its Chance keys are greyed out
    meanwhile.
- **A chance is a fixed roll** (`drumRoll(bar, slot, step)`, a hash; the maintainer didn't object
  to the recommendation): every press of Play goes the same way, and an export, its stems and its
  MIDI file play what was heard from Play. Pure parts in `src/audio/drums.ts` (`everyPlays()`,
  `drumStepPlays()`, `drumStepRepeats()`, `drumStepHits()`, `drumHitsForBar()` with the bar's
  number), used by the live engine (per step, `barCount − 1`), the export (per bar), the MIDI
  file, REV's Next hit (`pedalHitSteps()`'s `bar`) and Drift's Duck (`duckHits()`'s `bar`).
- **On the pads** (`DrumMarks.vue`): ×3 in the cell's corner; a chance or a ghost as a speckled
  cloud in its colour instead of its glow (fewer specks for less); Every as two or four small
  squares along the bottom, the bar it plays on lit; a ghost's dashed outline. A cell's title
  lists them.
- **The brushes** (the Step Sequencer's header while Drums is shown, "Drum brushes": Repeats ×1–×4
  and **Ghost**, as the Synth's Repeats brush): a press paints along the row the pointer crosses,
  the first step deciding (one that has it already takes it off), turning steps on; one undo step a
  stroke. Its tag sits on the frame's bottom edge (its top is under the header's caps). Esc, the lit
  cap, a click elsewhere, another machine or File → New puts it down. The cursor carries it.
- **The pop-up** (PadSettingsPopover's drum step, item 33's design): a step's **⋮** (in its corner
  while the mouse is over it, on a lit step on a touch screen; not a Tab stop), a right-click or the
  context-menu key opens it under the step: the screen draws the slot's hit (`hitPeaks()`, its Tune
  and Decay) once per repeat, as loud as the step, specks for a chance, beside "100% vel", the
  chance and the bars; a click on it plays the step's hits while stopped (`playDrumNow(slot, hits)`).
  Under it ×1–×4 and Ghost, Chance and Every (keys with the bars as squares). A change turns the
  step on; one undo step.
- **Saved** per row (the lane's and each pattern slot's), each list only when a step uses it, so a
  project or a share link without variations is as before; an older project has none. Shift and
  Reverse move them with their steps; Step Fills and Loudness leave them; a Drum pattern preset,
  its dice, Follow and Clear pads start the rows with only their own (item 49: Backbeat, Halftime,
  Breaks and Electro have some, the dice its rolls, ghosts and crash), and a change to them unlights its
  preset (`drumRowsKey()`).
- Unit tests (`drums.test.ts`: the rolls' spread, Every, Chance and Ghost, repeats with swing, a
  bar's hits by its number, saving; `export.test.ts`, `driftPulse.test.ts`, `reverse.test.ts`).
  Browser tests: the brushes, the pop-up (⋮, right-click), saved per slot, undo, Shift; an export
  of 4 bars (the 4th-of-4 kick in the MIDI file and the mix, the hat's three hits, the snare and the
  ghost in their rolled bars, the stem the mix) and live (the same bars from Play); the phone's
  sheet at 568 × 320.

## Snap

**Snap** (the plan's item 68, the maintainer's 17: a snare with a sharp crack, and a switch for
any slot "only if a kit sound isn't enough"; the maintainer picked both, the Crack and this):
**SNAP**, a toggle on each slot's screen (`DrumSound.vue`; `PillSwitch`, as the cards' VEL),
sharpens the start of whatever the slot plays, a kit sound or a kept one.
- **What it does**: each hit's first moment louder, +9.5 dB (`SNAP_GAIN`, 3×), falling back to
  the hit's own level with a 6 ms time constant (`SNAP_TAU_S`) and reaching it exactly by 30 ms
  (`SNAP_S`, or sooner on a hit shorter than that), so the rest carries on without a step.
  `snapCurve()` in `drums.ts`, a `setValueCurveAtTime` on the hit's level in `playDrumHit()`, so
  both engines (and the preview click) play it. Nothing is added, so a sound keeps its
  character; the output limiter catches what goes over. The audition's A of two: B laid a 40 ms
  burst of noise round 3 kHz on the hit's start, a click any sound could take.
- **Snap evened** (item 79, the maintainer's note 5 after PR 196: with Snap on, the Snare came
  out louder, and a song saved with it should come out a little quieter). Candidates on an
  audition page (`scripts/audition-sounds-79/`): A, Snap as it was; B, **Matched**; C, a fixed
  −3 dB; D, half the rise. The maintainer couldn't hear a difference between them in the songs
  and asked for Claude's suggestion: **B, Matched**, measured to keep each hit exactly as loud
  as with Snap off (within 0.1 LU on the Snare, the Crack and the Clap). How: with Snap on, the
  hit's level is trimmed by its own amount, `snapTrimOf()` in `drums.ts`, √(E off / E on), the
  hit's energy K-weighted (`kWeighted()`, BS.1770's two filters at the buffer's rate) with and
  without Snap's curve, over what plays (`drumHitShape()`: its Tune and Decay). Worked out on
  the hit's first play with each Tune and Decay and kept (`snapTrim()`, per buffer, at most 256
  each, a dragged knob's values), in `playDrumHit()`, so both engines play it. About 4 dB off the
  Snare, 3.5 the Crack, 1 the Clap; a long hit (a kick, a crash) hardly any. Its start is still
  sharper, about 1.4× the Snare's peak; its body quieter. A song saved with Snap on plays its
  snare a little quieter than it did, as agreed.
- **Where**: in the screen's top-right corner, beside its reading; on the phone's narrow cards
  (`.compact`) in its bottom corner, under the reading, where a hit has faded; in the Simple view
  beside the screen (`_playView.scss`), as the Play view's caps are a finger's size and would
  cover a third of it, and on its Pads page beside the picked drum's hit (item 97).
- **Saved** per slot (`DrumSlot.snap`; a project from before it, or a damaged value: off). A kit
  sets it off, as it sets the slot's sound (`kitSlots()`: the presets, the kit dice and Roll a
  song), and a kit's button is lit only with it off (`drumKitKey()`); since item 76 **Roll a song
  in a style** turns it on for the snare's slot in some songs of Drum and bass, Driving,
  Industrial, Synth-pop, Boss and Final boss (the slot recipe's `snap`, a chance; `DrumKitSlot`'s
  `snap`; docs/patterns.md, "Styles"). One undo step. Counted as
  `tool/snap` (see "Analytics"). Not MIDI-learnable (a toggle).
- Tests: `src/audio/drums.test.ts` (its curve; the trim keeping a sharp and a long hit's
  K-weighted energy, a deeper one for a shorter Decay), `src/lib/machines/drums.test.ts` (saved,
  an older project), `drumPresets.test.ts` (a kit sets it off); a browser test (the switch, saved,
  undone, counted; an export of the Snare with it louder in its first milliseconds, its body
  quieter and its energy within 1 dB; a kit and an older project leaving it off; the Crack heard,
  in a slot's list and the MIDI file).

## The drummer
- **Who plays Drums' pattern: the machine or a drummer** (item 106, the maintainer's note 14 after PR 224: "it sounds like a
  generic representation of what drum and bass is"; Claude's word for what was missing, "a break that's never quite the same, in a
  room"). Picked by ear on a listening page (`scripts/audition-drummer-106/`), six songs with each of two drummers and as they were:
  "Jungle: Recorded. Liquid: Recorded. Trip hop: Recorded. Downtempo: Recorded. Dream pop: Made. Fuzz: Recorded … Drummer place: A."
- **It plays slots 1, 2 and 4**, the kick's, the snare's and the hats' rows, **and adds to them**: the pattern stays the song's, each
  hit as hard as it's set, with its chance, its every and its repeats. **Slot 3 stays the machine's** (a conga, a shaker, a clap).
  What it plays in a bar is `drummerBar()` in `src/audio/drummer.ts`, one function for the live sound, the export, the MIDI file and the card.
  - Round the pattern's hits: soft snares between (`GHOSTS`, sometimes a drag), a kick moved or added, a turn in the fourth bar, and
    **a fill in the eighth**. Busy is how much of it there is; the turns and fills are there at any Busy.
  - **Nothing is random**: each choice is a fixed sum of the bar, the step and the pattern (as Chance's `drumRoll()`), so each bar
    differs but a song plays the same each time, in an export, in every stem and in the MIDI file.
  - **In a song the fill leads out of a part** (`songPhrases()` in `src/lib/patterns/slots.ts`: each bar's place in the drummer's
    eight): the last bar before another pattern, or every eighth bar of a longer part, **never within eight bars of the last**, so a
    song of two-bar parts doesn't fill every other bar; the song's own last bar after four. In a loop, every eighth bar from Play.
  - **It leaves alone** a bar with no kick or no snare (an intro, a break), one with more than five loud snares (a build's roll), and
    a pattern that isn't 16 steps long: only what's written is played.
- **Two kits**, a switch on its card: **Recorded | Made**. Each has 67 takes in all, of nine drums (kick 8, snare 16, rim shot 5, closed hat 12, half-open 6,
  open 4, ride 6, the two toms 5 each), soft to hard, by the close microphones and by the room's, so a hit plays a take as hard as it is and **never the same take
  twice running**.
  - **Recorded**: a real drummer's, from Virtuosity Drums (CC0 1.0, so free for any use; played by Austin McMahon in Boston; credited in
    About and in `src/assets/drummer/README.md`). **Made**: every hit worked out in code, from numbers measured on the recorded ones.
  - **A file of 1.6 MB each** (`src/assets/drummer/*.mp3`, stereo; the listening page had said 900 kB for mono ones, and 26 kB for
    Made as numbers, which would have had to be worked out on each visit). Fetched the first time a drummer plays on that kit, and kept by the
    service worker then, not at install (docs/deploy.md). `drummerTakes.ts` (GENERATED by `app_kit.py`) says where each take is. An MP3
    decoder may leave silence in front, so each file starts with a 10 ms tone and `decodedLate()` finds it. One kit is kept decoded (40 MB).
  - **Until it's here, or if it can't be** (offline before the first time), **the machine plays**; Play asks again. **On its way, a small
    ring turns on the kit's own key** (item 116; the maintainer's note 3 after PR 233), the first time only and after a quarter of a second: a kit
    fetched once comes back from the browser at once (`drummerHad` in `liveEngine.ts`: 'waiting', not 'loading'). A screen reader hears
    "Fetching its drums". Only if it can't come are there words: "No drums without internet: the machine plays for now".
    An export waits for it, and has the machine if it can't come.
- **Six styles** (`STYLE_KNOBS`, `DRUMMER_HOW`): Steady, Breaks, Rolling, Dusty, Lazy and Heavy. Each sets the four knobs and the tuning,
  and has its own fills, its looseness, its highs and whether the hats are half open or the ride comes in. **While the drummer plays
  they are the Sound section's presets** (the header's stepper, its list; the dice picks another style and nudges Busy, Room and Grit),
  as the kits say nothing of it; the kit stays as it was.
- **Busy, Room, Grit, Behind**: how much it adds; how much of the room is heard; driven, as a break off a record; how late the snare
  comes, −10 to 25 ms. MIDI-learnable (`drums.busy`, `drums.room`, `drums.grit`, `drums.behind`).
- **Each of its three drums has its own Tune (half steps), Decay and Level** (`drummer.parts`), which the slots' knobs turn while it
  plays (`knobsOf()`), so changing over and back leaves the machine's as they were. Its cards have no sound list and no Snap. The slots'
  mutes are its mutes.
- **Drum solos** (item 113; the maintainer's note 2 after PR 234: "A drum solo would sound cool (if it's possible to implement well) on a song like Lofi
  Downtempo for instance"). Two, **four bars each, written by hand** as the fills are, picked by ear of three (`scripts/mockups-234/`), then kind by kind
  (`scripts/audition-rolls-113/`). Question and answer was turned down.
  - **The groove opens up** (`open`): the beat never leaves, more and more between it, round the toms to the end; **the bass stays**. **Round the kit** (`round`): from almost
    nothing, in threes over the beat, the toms, a roll that swells; **everything else stops**. They're in `src/audio/solo.ts`, in the drummer's chunk, played by `drummerBar()`
    (its `solo`), so the live sound, the export, the MIDI file and the card have the same one. Each style plays them with its own looseness, tuning and Behind;
    a muted slot leaves its drums out. Over about 150 BPM (a step under 0.1 s) the hits between two steps are left out. A solo is for 16 steps: a pattern of another length plays its beat.
  - **A solo is a pattern's own** (`patternSolos` in `DrumSequencer.vue`, each pattern's `'open'`, `'round'` or null), not a mode over the song: so it's seen among the
    song's cells, and can be moved, repeated, copied or taken out as any pattern. It plays in place of the kick's, the snare's and the hats' rows, whose pads are
    dimmed; **slot 3 goes on being the machine's**. What else plays is the pattern's own.
  - **The key**: **Drum solo** on the drummer's card, and in its row in the Simple view and on a phone (not under 655 px wide, where there's no room: a pad changed ends one there).
    It gives the pattern showing the open one where it has a bass line, round the kit where it hasn't. Not "Solo", which is the mixer's word.
  - **A pad of the kick's, the snare's or the hats' changed ends it** (a pad, a preset, a dice): what's written is what plays, or the pads would seem broken. One undo step with the change.
  - **Which bar**: in a song its cell's, **counted from the cell's end** (`soloBarIn()`), so a cell of two bars has the solo's last two; in a loop from the bar its pattern came in. The bar after it
    starts the drummer's eight again (`songPhrases()`), as a solo is a fill in itself.
  - With the machine, or with the kit not here, the pattern's beat plays.
  - **In Roll a song**: in about one song in three of the kinds with the recorded drummer (docs/patterns.md, "Styles").
  - **Saved** as `patterns.solos`, only once a pattern has one; a project from before has none. Counted `tool/drum_solo`.
- **Where** (look A of two): **Played by, Machine | Drummer** in Drums' Sound header (`PlayedBy.vue`); its card (`DrummerCard.vue`, in
  the same chunk as Drums' Sound since item 120: as one of its own it came a moment after, and the Simple view's four rows jumped up for it, the maintainer's note 2 after PR 239) is under the four slots' cards, which are lower while it's there, so the part is no taller: the bar as it's played, the pattern's hits filled and its own outlined,
  the kit, the four knobs, and by its name "Your beat, plus fills" ("Plays your pads, and adds to them" until item 116). Up to 700 px wide the knobs are under the screen. In the Simple view and the phone it's a row on the Sound
  page (`small`). The drums' pictures are one of its takes of each (`useDrumPictures()`, for the slots' cards and the Simple view's keys).
- **How loud**: each style is as loud as the drums it was heard instead of (K-weighted; its `gain`), within a decibel for most of the
  twelve songs measured in the app; a slow Downtempo and a Trip hop are 2.6 and 1.6 dB quieter.
- **The sound**: both engines' `createDrummer()`, into the Drums machine's bus, so its Level, pedals, FX, mute, solo, meter and stem are
  its too, and Pump still dips on the pattern's own kicks. Feel doesn't move it: it has a looseness of its own. **The MIDI file** has what
  it plays, its own hits and timing with them (`DRUMMER_NOTES`; a half-open hat is the pedal's, 44; its low tom 43 since item 113, as slot 3's Tom is 45).
- **Saved** as `drums.drummer`, only once it isn't as every project starts (the machine). One undo step a change. Counted `tool/drummer`,
  `tool/drummer_kit`, `preset/drummer`, `dice/drummer`. **Roll a song** has one in the eight kinds it was picked for (docs/patterns.md, "Styles") and puts
  the machine back in the others; the Song dice leaves it as it is.
- Tests: `src/audio/drummer.test.ts` (the pattern kept, what it adds, the fills' places, the same each time, the saved values), `solo.test.ts` (the solos,
  their bars, a rolled song's), the MIDI file's
  in `export.test.ts`, `usePwa.test.ts` (the kits kept on first use), `styles.test.ts` (the kinds that have one); in the browser
  "item 106: Machine | Drummer…", "…where its kit can't be fetched…", "item 116: the drummer's drums on their way…", "…in phone mode and the Simple view…", "items 106 and 113: Roll a song has a drummer…", "item 113: Drum solo on the drummer's card…", "…Roll a song has a drum solo…".
