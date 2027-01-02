# The app and its files

What the app has, in full, and the map of its files with what each does. Moved here from
CLAUDE.md word for word (PR 164, the plan's item 47; only a note's pointer to text now in
another file was changed). Read it to find which file does what, and update it in the same PR
when a file comes or goes. CLAUDE.md ("These notes, and docs/") lists the other files.

## What the app is

Browser-based 16-step percussion synthesizer and step sequencer. This repo is **version 2**,
served from https://www.ephemeralwave.com/studio2/. The original version stays at
https://www.ephemeralwave.com/studio/ and is never updated or overwritten, so the two can
be compared; never deploy this code to `/studio/`. Everything runs client-side with the Web
Audio API; there is no backend. Features: one 16-step synth lane with per-step pitch,
velocity, waveform (sine, triangle, saw, square, a pulse with adjustable width, and three
harmonic shapes, and a sound recorded from the microphone) and ratchet (2–4 quick hits within the step), and per step Accent, Slide and Noise in rows under its pads; a Bass
machine (one note at a time, saw or square, or one of three that move, with a sub, a resonant filter, per step Accent,
Slide and Tie), shown on the pads by its key beside them (its row in the rail, in a narrower window); a Drums machine (four slots × 16
steps, each slot one recorded hit: a frozen kit, or a sound of Rhythm's kept as a drum); a Drift
machine (held chords: six plates, the key's chord in thirds, a chord a bar for 4 or 8 bars, each
note a slowly drifting swarm, an X/Y pad); amp envelope, pitch envelope (a drum-style sweep), filter with its own
envelope, noise, FM,
unison and LFO; tempo, swing and Feel (every part a little off the grid, the same each time, item 87); delay (with a ping-pong switch), overdrive (with a bit-crusher switch), reverb, a lo-fi pedal (wear, wobble, tape or vinyl, a phone line) and Pump (everything but the drums dips on the kick); Web MIDI note
input, and MIDI learn (a controller's knobs turn the app's); a melody maker (random notes or an
arpeggio in a key and scale; a new key or scale moves the pattern with it); six patterns per
project (A–F since item 70, each in its colour, with Copy) and a chain that plays them in order (16 cells, each ×1 to ×8: a song of up to 128 bars); a machine rail (a small scope and
spectrogram, and a row per machine: Synth (the Rhythm machine), Bass, Drums and Drift; ambient sounds, rain, waves, coyotes,
a train in time…, on or off in each pattern, items 82 and 118), the live spectrum behind the Filter card's
curve, one hit of the sound behind the Envelope card's, and the note playing in the Melody Maker; six built-in sounds that set the sound (not the pattern) and six built-in patterns
that set the pattern (not the sound), each with a dice for a random one; a quick tour for someone new, once (item 57); audio export (seamless N-bar loops, whole songs, stems of the pedals or the instruments, a MIDI file and a one-shot), and Record a take (what's heard, to a WAV); projects
saved in IndexedDB with JSON import and export, and share links (the project in the URL); undo/redo; it installs as an app that
works offline (a PWA); and a phone held sideways gets a layout of its own (phone mode), a tablet
the Play view, which a computer gets with Simple (see "The Play view").
Earlier versions also had sample drum lanes (kick, snare, hihat and user-loaded samples),
hidden for years; PR 120 removed them and their code (the Drums machine took their place, and
an older project's steps on them open in its rows).

Design intent: a percussion synthesizer in the spirit of the Moog DFAM and Behringer Edge
(sounds shaped by short envelopes on pitch, filter and level, played by a step sequencer), but
not a copy of either. The maintainer wants it to stand on its own without drifting far from
that idea; weigh new features against it.

History: the app began as an Angular app (about 2015) and was rewritten in Vue 3 + Vite in 2025.
Some files and assets left over from earlier versions are unused (see "Dead code" in docs/conventions.md).

## Architecture

```
index.html               Entry HTML: the http → https move (item 74, see "Deploy"); the build adds
                         the counter's script
build-plugins/goatCounter.js  Vite plugin: GoatCounter's script, in builds only, once its site
                         code is set (docs/conventions.md, "Analytics")
build-plugins/flatTheme.js  PostCSS plugin: the Flat theme's twin of every rule with a shadow, a gradient or
                         a round corner (item 103; docs/conventions.md, "Themes and colours")
build-plugins/serviceWorker.js  Vite plugin: writes dist/sw.js (builds only), the service worker
                         (serviceWorkerSource.js) with the build's files and checksums; see
                         "Install as an app"
src/main.ts              createApp + Pinia, imports the global SCSS (Bootstrap + theme)
src/App.vue              The frame: <DrumSequencer/> +
                         <PwaNotice/> (the "new version" message: docs/conventions.md, "Messages") and, on a phone held upright,
                         <PhoneHint/>
src/components/
  DrumSequencer.vue      ~7300 lines; holds nearly all app state (as refs); groups the saved
                         settings as `projectState` for saving and the live engine, and decides what a MIDI note plays; its template's
                         LAYOUT section lays out the panel (see "Layout" under Conventions)
  AppLogo.vue            The logo in the theme's colours, with the app's name or without (item 93; its drawing
                         is src/lib/logo.ts; docs/conventions.md, "The logo")
  PhoneHint.vue          A phone held upright: the logo and the app's name, Play, "turn it sideways" and
                         the Full view's key (item 85; App.vue's own until then; see "Phone mode")
  PartBoxes.vue          The Full view's four boxes, Compose, Sound, Pedals and Song, the cord to the
                         open one and the Flip tab (items 83 and 119; docs/cables.md)
  InstrumentKeys.vue     The four instruments' keys beside the pads in the Full view, from 1200 px, and along a small window's foot (`foot`):
                         a picture, a name, a LED and a meter each (item 83)
  CableBacks.vue         The four parts' backs and the cables between them, all at once (a
                         chunk of its own; docs/cables.md); CordShape.vue draws a cord in rubber
                         (src/lib/cordLight.ts their light as notes pass, on a canvas of its own)
  modules/*.vue          Synth and effect panels: Envelope, Filter, PitchEnv, Noise, FM,
                         Unison, LFOGroup, Delay, Drive, Reverb, Tape, Pump (UI only; mostly v-model);
                         the five pedals a chunk of their own through pedals.ts (item 105);
                         deckPedal.css, the lo-fi's and Pump's two shapes (a low deck, a stomp box);
                         PedalSwitch.vue, a pedal's mini toggle (CRUSH, PING PONG)
  SynthStepGrid.vue      16 synth step pads (a drag up or down sets a lit pad's velocity,
                         sideways paints; see "The pads")
  StepStrips.vue         The rows under the Synth's and Bass's pads (Accent, Slide, Noise; Bass's
                         Tie): a key per step that draws what it does, a drag painting them; the
                         phone's one row at a time (see "The Synth's rows")
  PhoneLayout.vue        Phone mode's layout (see "Phone mode"): pads, Play, steppers, macros;
                         its Sound, FX and Key pages are DrumSequencer's slots. With `play`, the
                         Play view (see "The Play view")
  PhoneSongSheet.vue     Phone mode's Song sheet (item 112; a chunk of its own; see "Songs on a phone")
  LfoBendMark.vue        The LFO's pitch bend drawn on a lit pad (see "LFO visualizer")
  simple/                The Simple view's own parts (item 97), a chunk of their own through parts.ts:
                         BassWaves.vue (Saw, Square, Churn, Growl, Wobble, Sub), DrumKeys.vue (a key for each drum) and
                         DrumHit.vue (its hit and Snap) on the Pads page, PedalSends.vue (how much goes
                         into the pedals) on FX, LfoTiles.vue (what the LFO can move) and NoiseScreen.vue
                         (the pads with noise) on Mod; see "The Play view"
  TempoDial.vue          The tempo's dial of common tempos: the Simple view's and phone mode's
                         tempo number tapped (item 72; a chunk of its own)
  SwingFeel.vue          The Simple view's and phone mode's swing number tapped: Swing and Feel, a
                         slider each (item 87; a chunk of its own; see "Feel")
  RollPlayhead.vue       The Melody Maker screen's playhead line (it alone redraws on each tick of the views' clock)
  MelodyMaker.vue        Key, scale and range, a screen, the makers' settings and Generate (the
                         card's last line); a key or scale picked moves the pattern (see "Melody Maker");
                         `compact` on the phone's Key page
  MelodyModeSwitch.vue   Melody | Arpeggio, in the Melody Maker card's header (desktop and phone)
  PatternTools.vue       What changes all 16 steps at once: a live screen that shows what a key will do
                         before it's pressed (item 96), which steps are on (all, every 2/4, invert, Random
                         steps' dice, clear), velocity shapes ("Loudness") and Move: an octave, a note of
                         the scale, earlier, later and reverse (see "Tap tempo and Move"); fetched on its
                         own since item 87, as BassSound.vue is. What each key does, and its preview:
                         src/lib/patterns/tools.ts (pure)
  ProjectControls.vue    The top bar: the logo (its `brand` slot), File menu (New song, Open a song,
                         Save, Save a copy…, Rename…, Share a link, Export audio or MIDI…, and Song files: Download this
                         song, Open a song file…, Back up every song), Undo/Redo, the saved dot and the
                         song's name, neither of them pressed (items 110 and 115: docs/projects.md); in phone mode the ☰ menu (`menu`,
                         see "Phone mode")
  albums/                The three albums over the Open lists (item 84: docs/projects.md, "Albums"; a
                         chunk of its own, albumParts.ts): AlbumBar.vue (All, the albums, the shown one's
                         name and picture, and the fourteen to pick from), AlbumPick.vue (a save's four choices),
                         AlbumCover.vue and its fourteen pictures (.svg)
  ShareNotice.vue        "“Moonlight”, shared with you" and Play, once a share link's project has opened;
                         "Your song is as you left it, not saved yet" (item 84, "The safety copy"); and
                         Play with nothing to play: "Tap a pad, or roll a song" (item 85, docs/rail.md)
  ExportDialog.vue       The Export audio dialog (see "Export audio")
  PedalPatterns.vue      The Pedals part's header (item 102): the patterns A–F, and SONG | JUST B; a chunk of its own; the
                         Simple view's "Pedals for: Whole song | Just B" too (`simple`)
  PresetStepper.vue      A machine's presets as a stepper (◂ name ▸, the name opening the list)
                         and its dice, in the Sound section's and the Step Sequencer's headers
                         (item 50; PresetButtons.vue's boxes in the transport card until then;
                         see "Sounds and Patterns")
  SongDisplay.vue        The transport's display: bar.beat, the time, the key with what was rolled
                         under it, the song as a strip (see "The transport's display")
  DiceFace.vue           The die every dice shows, tumbling when rolled (see "The die")
  SettingsMenu.vue       The top bar's gear: Theme and MIDI (see "MIDI"), and under 576 px
                         About and help and the link home
  AboutPanel.vue         The About panel: what the app is, the tour's steps and Show me, keys, privacy, Send
                         feedback and Support (see "The About panel"; a chunk of its own,
                         fetched when first opened, item 79)
  QuickTour.vue          The quick tour: the page dark and one thing lit, five steps for someone new,
                         in all three views (item 57; see "The quick tour"; a chunk of its own)
  PerfReadout.vue        The hidden ?perf readout: the scheduler's tick gaps and margin, late
                         and skipped steps, frames, the audio's latencies (see "The ?perf
                         readout"; item 74)
  ThemeToggle.vue        The four theme buttons (in the gear, and the ☰ menu's foot)
  MidiToolbar.vue        "MIDI Controller": Enable MIDI button, then the input list and Learn
                         (and the MIDI learn bar, at the bottom of the screen)
  DriftPads.vue, DriftSound.vue  The Drift machine's pads (six plates, its bars, the roll of its notes
                         with Strike and Lift) and Sound section (item 52: Swarm, its fades
                         dragged on its screen; Chord, a keyboard of the voiced notes;
                         Movement, the X/Y pad, Motion and Pulse's screen; see "The Drift
                         machine")
  DriftSoundPage.vue     The phone's and the Play view's Sound page for Drift (DriftSound's
                         `compact` until item 52); driftTips.ts, the tips the two share
  DriftXYPad.vue         Drift's X/Y pad (Filter across, Spread up): DriftSound's and the phone's
  DriftPhonePads.vue     Phone mode's Pads page for Drift: the plates 3 × 2 over its bars, the
                         STRIKE | OCT ↑ switch and its strip
  DriftModPage.vue       Phone mode's Mod page for Drift: Motion and Pulse beside its X/Y pad (this
                         and DriftSoundPage chunks of their own since item 82)
  everyChoices.ts        Every's seven choices, their names and squares, for each view's pads
  DrumPads.vue, DrumSound.vue  The Drums machine's pads (a row per slot) and Sound section
                         (the slot cards, each with its list of sounds; see "The Drums machine")
  DrumMarks.vue          A Drums step's variations drawn on its cell (×3, specks, squares,
                         a ghost's outline), the desktop's and the phone's (see "Drum variations")
  BassPads.vue, BassSound.vue  The Bass machine's pads (Accent, Slide and Tie strips) and Sound
                         section (see "The Bass machine"); `compact` on the phone's Sound page;
                         BassMove.vue, its Move group, Speed and Depth (item 105)
  LevelMeter.vue         Eight LEDs for a machine's level (the rail's rows, the Sound headers, the
                         Play view and the phone; on the views' clock since item 54)
  MachineRail.vue        The machine rail, where the big screen was (PR 108): the scope and the
                         spectrogram (monitorViews.ts), a row per machine (see "The machine rail");
                         from 1200 px the Full view's Song part (`song`, item 83)
  SongKeys.vue, SongSoundWindow.vue, CrashWindow.vue, SweepWindow.vue  The song's crash and its sweep: their
                         keys beside SONG, the window both share and what's in each (chunks of their own), items
                         104 and 106 (docs/patterns.md, "The song's crash", "The song's sweep")
  PlayedBy.vue, DrummerCard.vue, DrummerKitSwitch.vue, drummerNow.ts  The drummer (item 106): Machine | Drummer, its
                         card (with DrumSound.vue) or its row on a small screen, its two kits, and what the card is
                         told (docs/drums.md, "The drummer"); the slots' pictures are composables/useDrumPictures.ts
  ambienceIcons.ts       The ambient sounds' pictures, for their row and the phone's Song sheet
  AmbienceRow.vue        The ambient sounds' row over the pattern keys (item 82; a chunk of its own); AmbienceBox.vue,
                         the Simple view's box of them (item 120; a chunk of its own); Stairs.vue, the
                         Simple view's levels, that box's and the rack's
  TransportKeys.vue      Play, REC and Roll a song, rubber keys in the transport's row (see "Play
                         and REC, Record a take"); Roll a song's key holds its style's ▾
  LoopSong.vue           Loop | Song beside Play, in all three views: what Play plays (item 92; see
                         "Patterns A–F")
  StylePicker.vue        The style's ▾ joined to Roll a song, and its list (item 64; see "Styles")
  NoteBadge.vue          The note playing (or Drift's chord) in the Melody Maker screen's corner
  WaveButton.vue, WaveIcon.vue  A wave's big tile (Waveforms panel) and small line icon (pads)
  RandomWaveTile.vue     The Waveforms card's Random: a tile that rolls the pads' waves and
                         shows their mix (see "Layout" under Conventions)
  GuitarStrip.vue        The Waveforms card's guitar: Sing; Howl and Clear in a song that has them (docs/guitar.md)
  GuitarHelper.vue, GuitarNeck.vue, GuitarIcon.vue  The guitar helper (item 98, off until it's turned on): the
                         chord now and the next over a guitar's neck, a chunk of its own, a small window to
                         drag in the Full and Simple views, the whole screen on a phone; its neck; its
                         key's picture (docs/guitar.md, "The guitar helper")
  TopCord.vue            The Full view's cord from the top bar into the pads' piece (docs/cables.md)
  SampleTile.vue         The Waveforms card's Sample, a key among the waves (`tile`) or a strip: REC, the recording to pick, its tick
                         box (in Random's mix) and Length (see
                         "Sample a sound")
  NoiseSteps.vue         The Noise row's name as a key: the six ways to lay noise (docs/synth.md)
  VelSwitch.vue          The Filter card's VEL switch: velocity routing (the only one since PR 67)
  PillSwitch.vue         The small on/off pill with an LED in a card's header (VEL, RETRIG)
  ShapePad.vue           A card's screen that you drag (Envelope, Pitch, Filter, FM, Unison), and
                         those cards' shared styles (see "The shape cards")
  cardViews.ts           The views in the cards: the spectrum behind Filter's curve, the hit
                         behind Envelope's (pure helpers and drawing)
  monitorViews.ts        The rail's scope (Wave or XY) and spectrogram (pure helpers, and their
                         drawing on the views' clock)
  spectrumView.ts        Reading the spectrum: a band's level, peak hold
  hitView.ts             The hit: how long to render it, its columns, its length and peak
  LfoModKnob.vue         A Knob that draws the LFO visualizer's dot and arc itself (the Volume knob)
  Knob.vue, KnobGroup.vue, WaveButton.vue, PtSelect.vue, InfoPopover.vue, SectionWrap.vue, ...
src/audio/
  liveEngine.ts          The live sound engine (`useLiveEngine`), see "Audio engine (live)"
  synthHelpers.ts        Pure helpers: noise colors and buffers, drive curves, waveform
                         loudness, LFO division → bars, Hz and where it restarts
  ticker.ts              Worker-driven timer for the sequencer clock
  note.ts                One note of the synth voice, built for both engines (`playNote`)
  pitchEnv.ts, filterEnv.ts, fm.ts  Per-note helpers shared by the live and offline engines
  lfo.ts                 The LFO's targets and Depth ranges, a note's own LFO (Retrigger), Level
                         and FM amounts (see "Audio engine (live)")
  waves.ts               The eight waves: names, loudness balance, and each voice's source
                         (the pulse network, the harmonic shapes)
  velocity.ts            Velocity routing: what a step's velocity does besides loudness
  ratchet.ts             Ratchets: when a step's 2–4 quick hits start and end, and what they
                         play (the pad's note, or up or down the key's chord)
  feel.ts                Feel, Tight to Loose (item 87): how late, loud and in tune each hit and note
                         is, the same each time (pure; both engines and the MIDI file; see "Feel")
  accent.ts              The Synth's Accent (louder, its filter and pitch sweeps further) and
                         Slide (the next hit's pitch starting at this note), for both engines
                         (see "The Synth's rows")
  limiter.ts             The output limiter at −1 dBFS (an AudioWorklet live, the same code on
                         the export's mix), see "Audio engine (live)"
  master.ts              The master switch before it: a low cut, glue, air, +6 dB (an
                         AudioWorklet live, the same code on the export's files), see "The
                         master switch"
  crusher.ts             The bit crusher (an AudioWorklet built from a Blob URL), see
                         "Effect switches"
  pingPong.ts            The ping-pong delay network, see "Effect switches"
  tape.ts                The tape pedal: what its knobs mean, its nodes, its hiss and crackle
                         (see "The tape pedal")
  ambience.ts            The ambient sounds (item 82): a sound's loop faded in and out, their Level, Near–Far and Breathe,
                         for both engines, and the train's wheels on the beat; ambienceSounds.ts makes the loops (a chunk of its own,
                         with ambienceOutdoors.ts, item 118's four, and ambienceTools.ts, their filters;
                         see "Ambient sounds"); their settings in src/lib/machines/ambience.ts
  unison.ts              Unison: 2–4 voices, where each sits and starts in its cycle (see
                         "Audio engine (live)")
  guitar.ts              The shoegaze guitar (item 95): the wall, Drift's strummed chords, and the long note, the
                         Synth's three guitar waves (docs/guitar.md)
  drift.ts               The Drift machine's voice (a held note's swarm), its plates in the key, a
                         bar's chord's name and which notes a run of bars holds (a Strike cutting
                         it, a Lift an octave up: `barPitches()`), Wave ↔ particle's grain gate,
                         for both engines (see "The Drift machine")
  driftMotion.ts         Drift's Motion: where its shapes move the X/Y pad's dot, the points both
                         engines follow, the path the pad draws (see "The Drift machine")
  pump.ts                Pump (item 105): everything but the drums dips on each kick: each step's dip, and the one
                         source that moves every gain, for both engines (see "Pump")
  driftPulse.ts          Drift's Pulse: a gate or Duck on its level, each step's events for both
                         engines (see "The Drift machine")
  driftSpin.ts           Wave ↔ particle's Drops (item 39): runs of drops on the bars (Spin,
                         Bounce, Rise; every 1, 2 or 4 bars or each chord), each bar's envelopes
                         for both engines (see "The Drift machine")
  drums.ts               The Drums machine's voice (a slot's recorded hit, Tune, Decay) and a
                         bar's hits, a step's variations included (item 34), for both engines
                         (see "The Drums machine")
  drumFile.ts            Your own sound file made a drum: read, trimmed, as loud as the kit (item 118; a chunk of its own)
  crash.ts               The song's crash (item 104): Sizzle or Backwards, its Level and Tune, and
                         Backwards itself, for both engines (docs/patterns.md, "The song's crash")
  sweep.ts               The song's sweep (item 106): the Boom and the Wind, a bar at a time, for both engines
                         (docs/patterns.md, "The song's sweep")
  drummer.ts             The drummer (item 106): a bar as it's played, and its sound, for both engines and the MIDI
                         file; drummerKit.ts fetches its two kits (src/assets/drummer/), drummerTakes.ts
                         (GENERATED) says where each take is in them (docs/drums.md, "The drummer")
  solo.ts                Its two drum solos, four bars each, written by hand (item 113; "Drum solos")
  drumKit.ts, drumKitData.ts, drumKitData2.ts  The frozen kit (its data two chunks of
                         their own since item 79, GENERATED by scripts/render-drum-kit.mjs) and
                         the sounds as AudioBuffers
  bass.ts                The Bass machine's voice (one note at a time) and what its steps play
                         (Accent, Slide, Tie), for both engines (see "The Bass machine")
  bassMove.ts            Its three sounds that move, Churn, Growl and Wobble (item 105): what they're built of,
                         and how open they are at any moment of the song
  sample.ts              The recorded sound, the 'sample' wave: kept as base64 PCM, trimmed, and
                         played at a note's pitch (see "Sample a sound")
  take.ts                Record a take: the worklet that reads the output, the tail's end, the
                         take's time and fade (see "Play and REC, Record a take")
  reverb/generateIr.ts   Algorithmic impulse response for the ConvolverNode
  reverb/reverse.ts      REV, the reverb backwards: SWELL's lengths, the gap to the next hit,
                         every machine's hits through the pedals (pedalHitSteps), the reversed
                         impulse response (see "Effect switches")
  export/scheduleStepSequencer.ts  Separate offline engine used for audio export
  export/exportFiles.ts  The Export audio dialog's files: renders, loops, stems, one-shot; and
                         renderHit(), the hit behind the Envelope card. With the offline engine
                         and encodeWav.ts, a chunk fetched when first used (item 62)
  export/exportOptions.ts  The dialog's choices (EXPORT_BARS, DEFAULT_EXPORT_OPTIONS), which the
                         app starts with
  export/encodeWav.ts    AudioBuffer (or plain channels) → 32-bit float WAV; its header alone
                         (`wavHeaderFloat32()`, a take's)
src/stores/projectStore.ts  Pinia store: current projectId, name, data snapshot
src/lib/project/snapshot.ts  Settings ↔ project snapshot, and factory defaults (see "Saving")
src/lib/project/history.ts   Undo/redo history of snapshots (pure; see "Undo / redo")
src/lib/project/ownSoundState.ts  A pattern's own pedals and mix in the settings: on and off, a
                         slot switch swapping them, the song's kept aside (item 73)
src/lib/project/testState.ts  Settings for unit tests (not used by the app)
src/lib/presets/         Built-in sounds: library.ts (the sounds), presets.ts (applying one,
                         and matching the sound to one), random.ts (the dice's random sound);
                         see "Sounds and Patterns"
src/lib/patterns/        Built-in patterns: library.ts (the patterns), patterns.ts (applying
                         one from the key, and matching the pattern to one), random.ts (the
                         dice's random pattern); see "Sounds and Patterns"
src/lib/export/          Export helpers (pure, unit-tested): audio.ts (loop folding, tail
                         trimming, normalizing), midi.ts (MIDI file; in the export engine's chunk),
                         midiNotes.ts (note numbers, the app's own), zip.ts, unzip.ts (a backup's, item
                         81), names.ts
src/lib/guitar.ts        A chord's shape on a guitar, small where the usual one is hard, the capo, the hand's place in Play along (items 98, 111, 118; docs/guitar.md)
src/composables/useBarShown.ts  The bar at the piano's keys as falling notes come down, and the next (item 116)
src/lib/floatingWindow.ts  Where a window you drag may be: kept inside the browser's, its least size (pure; item 116)
src/lib/guitarSong.ts    Each bar's chord, and where the song is among them, for the guitar helper
src/lib/random.ts        Seeded random numbers (export stems; tests)
src/lib/about.ts         The About panel's feedback address, Ko-fi link and version (each part
                         shows once set)
src/lib/analytics.ts     The counter: count() once a visit, a return's bucket (docs/conventions.md,
                         "Analytics")
src/lib/perf.ts          The ?perf readout's numbers (pure, unit-tested; see "The ?perf readout")
src/lib/machines/drums.ts  The Drums machine: its slots, kept sounds, rows, saving, Keep as drum
src/lib/machines/drummer.ts  The drummer: its kits, styles and knobs, its saving, which slots it plays; each pattern's drum solo
src/lib/machines/sweep.ts  The song's sweep: which one, its Level and Length, its saving
src/lib/machines/drumPresets.ts  The Drums machine's kits and patterns, and their dice
src/lib/machines/madeHits.ts  A song's own drum hits, made of the Synth: how each is made, saved and read
                         back, and rendered once a visit (item 90; docs/drums.md, "A song's own hits")
src/lib/machines/drumColours.ts  Each drum sound's colour on the pads' scale
src/lib/machines/mix.ts  FX and Solo per machine: which machines are heard, which play dry
src/lib/machines/ownSound.ts  A pattern's own pedals and mix: the types, a saved one read,
                         `pedalsKey()` (item 73)
src/lib/machines/drift.ts  The Drift machine: its settings (reactive), saving, a plate toggled
src/lib/machines/driftPresets.ts  The Drift machine's sounds and progressions, and their dice
src/lib/driftView.ts     What the Drift machine's swarm screen draws (its fades from edge to edge,
                         item 111), the Chord keyboard and Pulse's screen, and whether the rail names
                         its bars or draws their plates (pure)
src/lib/machines/bass.ts  The Bass machine: its settings as refs, factory values, its lane
src/lib/bassView.ts      What the Bass machine's screen draws (pure)
src/lib/bassTiles.ts     Bass's five tiles, and what each sets; Move's speeds in words (item 105)
src/lib/machines/rhythm.ts  The Rhythm machine (the synth lane): its settings as refs, their
                         factory values, the voice note.ts plays (see "Audio engine (live)")
src/lib/cables.ts        The backs' plates, sockets, keys and cables, and what each does, worked
                         out from the front's switches (pure; docs/cables.md)
src/lib/cord.ts          A cord's path, its shadow's and its damped spring (pure)
src/lib/noise/accents.ts  The Noise card's Accents: noise on the pattern's loudest hits (pure)
src/lib/noise/masks.ts   The Noise card's Backbeat and Offbeats, and whether a mask is heard (pure)
src/lib/patterns/velocityShapes.ts  Loudness's velocity shapes (Humanize until item 87; Pattern Tools,
                         the phone; pure)
src/lib/patterns/move.ts  Pattern Tools' shift and reverse: which lists move, and where (pure)
src/lib/patterns/slots.ts  Patterns A–F and the chain: what a slot holds (Drift's Pulse too),
                         the lane ↔ a slot, loading saved slots and chains, the chain's next
                         cell and repeat, its bars and text (item 53), and a snapshot compared
                         without the slot showing, each pattern's colour (`slotColour()`,
                         item 70) (pure; see "Patterns A–F", "Longer songs")
src/lib/patterns/songParts.ts  What the page needs of a song at once: a part (`SongPart`), the saved
                         places and their names, the drums' kinds, the key a pattern evolves in
                         (item 90; pure; in the main chunk, so it may not import song.ts)
src/lib/patterns/songKit.ts  Fetches what makes a song, songMaker.ts, a chunk of its own (item 90):
                         song.ts, arrange.ts, changes.ts, partSounds.ts, songAmbience.ts
src/lib/patterns/song.ts  The Song dice: a roll (a form, a chord and an energy per slot, the
                         chain laid out as a whole song, `songLayout()`), the other slots made
                         from the main one, Drift's bars A–F and each slot's Pulse
                         (pure; see "The Song dice")
src/lib/patterns/arrange.ts  How a rolled song uses all six patterns, whatever each is for: a chorus, a
                         higher key, a bridge, a break, an ending... and their letters in the
                         order they're heard (item 90; pure)
src/lib/patterns/changes.ts  Songs that keep changing (item 82): the small changes on some of a
                         pattern's bars, the beat's, a layer's and the melody's ending (pure; see
                         "Songs that keep changing")
src/lib/patterns/songAmbience.ts  The ambient sounds under some of Roll a song's songs, and where in
                         them (item 82; pure)
src/lib/patterns/partSounds.ts  Roll a song's intro, breakdown and build with pedals and a mix
                         of their own, or not, rolled (item 73)
src/lib/patterns/parts.ts  Parts that differ (item 63): the Synth's variations, the Bass's lines,
                         the Drums' grooves, and Evolve, Copy pressed twice (pure; see "The Song
                         dice", "Patterns A–F"); in the songs' chunk since item 102
src/lib/patterns/partKinds.ts  What the page needs of them at once: the parts' names and kinds, and how
                         loud a line is, split from parts.ts (item 102: the page's own file had come to
                         within a kilobyte of Vite's limit)
src/lib/styles/          Roll a song's styles (item 64; see "Styles"): styles.ts (the names, the
                         saved values' checks, `loadRecipes()`), recipes.ts (each flavour's
                         recipe and trim, the flavour a die uses; a chunk of its own), roll.ts
                         (a recipe and what rolls in it: sounds, patterns, kits, chords), openings.ts
                         (the first visit's beats, item 87; in the recipes' chunk), rolled.ts (what
                         was rolled, in words: item 92, see "The transport's display") (pure)
src/lib/tapTempo.ts      The TAP cap: four taps set the tempo (pure)
src/lib/tempoKeys.ts     The Simple view's and phone mode's tempo and swing: hold to repeat, the
                         number dragged, swing's 5 % steps, the dial's tempos (pure; item 72)
src/lib/lfoMoves.ts      Where the LFO is in its swing, for simple/LfoTiles.vue's pictures (pure)
src/lib/drumPicture.ts   A drum hit's picture as one shape: Drums' Sound cards and the Simple view's
                         drum keys (pure; item 97)
src/lib/viewClock.ts     The views' clock: everything that moves with the sound draws on it, 30
                         times a second, and not while out of sight (item 54; see "The views'
                         clock")
src/lib/delaySync.ts     Tempo-synced delay: divisions, synced time, followDelaySync (see
                         "Delay time")
src/lib/lfoVisual.ts     What the LFO visualizer shows (pure; see "LFO visualizer")
src/lib/lfoPlot.ts       What the LFO card's screen draws: the wave across the bar (pure)
src/lib/shapeViews.ts    What the Envelope, Pitch, Filter, FM and Unison cards' screens draw, and
                         what a drag on one sets (pure; see "The shape cards")
src/lib/padColour.ts     The pads' colours, which the spectrogram uses too (see "Pad and
                         spectrogram colours")
src/lib/melody/theory.ts  Keys and scales; moving a pattern to another key or scale (pure)
src/lib/melody/keyPlace.ts  Where the song's key is on two octaves of piano, which octaves those are, how far
                         a key clicked takes the song and which are out of reach (pure; item 102)
src/lib/melody/roll.ts   What the Melody Maker's screen draws: the pattern (each note as long as it
                         sounds), what Generate would change, the note that's playing (pure)
src/lib/melody/arp.ts    The arpeggio on the pads: where Rate puts notes, the cycle fitted to
                         the bar (pure; see "Melody Maker")
src/lib/menuAim.ts       File → Open's list kept open for a mouse heading to it (pure; see "Saving")
src/lib/pageFloor.ts     Where the page's foot is: the window's, or the instruments' keys' in a small one (item 112)
src/lib/press.ts         A click with no press before it is a press; one Tab stop a row, the arrows in it
                         (docs/accessibility.md)
src/lib/say.ts           What just happened, for a screen reader (say) or for everyone (tell)
                         (docs/accessibility.md)
src/lib/tour.ts          The quick tour's five steps: their words, what each lights in each view, and
                         where the words go beside it (pure; the help lists them too)
src/lib/knobDetents.ts   Knob notches: the drag's travel with a hold at each, and the Tempo and
                         Swing notches (pure; see "Knobs" under Conventions)
src/lib/midiLearn.ts     MIDI learn's bookkeeping (pure): the learnable knobs (MIDI_KNOBS) and
                         which controller knob drives which
src/lib/storage/         IndexedDB via `idb` (db.ts, projects.ts), JSON import/export,
                         namespace.ts (storage names, one set per site folder), share.ts (share
                         links, see "Share links": a chunk of its own since item 78, with
                         shareDiff.ts and shareBaseD.json, the frozen new project a `d` link is
                         read against; shareCode.ts, where a code sits in a link), backup.ts (File →
                         Back up every song: a zip of every save, and Open a song file
                         bringing one back, item 81: see "Saving / projects"; a chunk of its
                         own), saveList.ts (the Open lists' stars and search, item 78; which records are
                         saves, and a first Save's name, item 84), albums.ts (the three albums' names, and
                         a backup's found here), draft.ts (the safety copy of what isn't saved: item 84),
                         inflate.ts (unpacking a link's code or a .zip's file, up to a limit: item 86)
src/lib/schema/projectSchema.ts  Project file check (hand-written, no library) + v1→v2
                         migration (CURRENT_VERSION = 2); a newer version's told apart (item 84)
src/composables/useLayer.ts      What opens over the page takes the keyboard: Tab, Escape, and the focus back
                         (docs/accessibility.md)
src/composables/useTheme.ts      The theme each view shows, its pick in localStorage (src/lib/themes.ts)
src/composables/useMidiInput.ts  Web MIDI note input (see "MIDI")
src/composables/useMidiLearn.ts  MIDI learn mode and the controller's links (see "MIDI learn")
src/composables/usePwa.ts  Installing the app, offline use and updates, the page's side
src/composables/usePhoneMode.ts  When phone mode is on (a phone held sideways), the upright hint
src/composables/usePlayView.ts  Simple | Full, remembered; when the Play view shows (see "The Play view")
src/composables/useProjectSync.ts  Keeps the settings and the project store in step (see "Saving")
src/composables/useSafetyCopy.ts  When the safety copy is kept, and when it goes (item 84)
src/composables/useUndoHistory.ts  When to record an undo step, and applying undo/redo
src/composables/useLfoVisual.ts  The LFO visualizer's clock (on the views' clock)
src/composables/useDriftMotion.ts  Where Drift's Motion has the X/Y pad's dot, on each tick
src/composables/useFirstGenerate.ts  Whether Generate has been pressed in this browser (the hint)
src/composables/useGuitar.ts     The guitar helper's settings: on, Lefty, the capo (item 98)
src/composables/useTour.ts       Whether the quick tour is on, and who is still owed it (item 57)
src/composables/useHoldRepeat.ts  − / + keys that run while held; the tempo's number dragged (item 72)
src/composables/usePlayhead.ts  The Melody Maker screen's playhead: where the bar is, on each tick
src/composables/useSampleRecorder.ts  Recording from the microphone (see "Sample a sound")
src/composables/useTakeRecorder.ts  Record a take: arming, the bar it starts on, Stop's tail, the WAV
src/composables/useSongBrush.ts  A song built with a brush: what a tap and a hold on a cell do, for the
                         Simple view's Song sheet and the phone's (items 62, 112)
src/composables/useNotices.ts    Which message shows, one at a time (docs/conventions.md, "Messages")
src/composables/useMediaQuery.ts  A media query as a ref (the Full view's boxes and backs from 1200 px)
src/composables/useCords.ts  Moves the cords, their plugs and their lights, a frame at a time
                         (item 83; docs/cables.md)
src/composables/useAudioRest.ts  The audio's rest: the AudioContext suspended after a minute of
                         silence (item 54; see "The audio's rest")
src/assets/styles/       _bootstrap-custom.scss (the Bootstrap parts in use, then main.scss),
                         and all global SCSS (themes are in _themes.scss, the buttons' look in
                         _hardware.scss: see "Buttons" under Conventions; the app's letters in
                         _type.scss, item 85; Sunrise's own parts and its paper screens in
                         _sunrise.scss, Flat's own in _flat.scss: see "Themes and colours"; _notices.scss: "Messages"). _sequencer.scss and
                         _keyboard.scss, never built, went in item 48
src/assets/fonts/        The app's letters, Recursive in two cuts: recursive-mono.woff2, the dark
                         themes' (32 kB, item 85), and recursive-casual.woff2, Sunrise's (65 kB). A
                         browser fetches the one it shows; their licence is
                         public/fonts/Recursive-OFL.txt (docs/conventions.md, "The type")
public/images/           Background textures referenced from SCSS via ../images/
                         (black-thread.png; circleWave.gif and retroSpeaker.gif, used only by the
                         unbuilt _sequencer.scss, went in item 48)
public/manifest.json, public/icons/  The web app manifest and its icons, and the browser tab's, drawn by
                         scripts/render-icons.mjs from src/lib/logo.ts (item 93; docs/deploy.md)
scripts/render-icons.mjs  Draws public/icons/ from the logo (item 93; run by hand)
public/preview.jpg       A link's preview picture (index.html's og:image; see "Deploy"), made by
                         scripts/render-preview.mjs
scripts/render-drum-kit.mjs  Renders the Drums kit (run by hand; see "The Drums machine")
scripts/drum-recipes.js  The recipes of the kit's sounds since PR 135, played in Chromium by it
scripts/measure-performance.mjs  How hard the page works, at full speed and with the CPU slowed 4×
                         (item 54; see "Measuring how hard the page works")
scripts/audition-quantum/  The quantum sounds' audition page (item 36): sources, the app's renders, candidates
scripts/audition-duck-grains/  Item 39's audition page (Duck, Fine, Drops): the app's renders, the page
scripts/audition-drift-sounds/  Item 41's audition page (Drift's sounds): the candidates, the app's renders, the page
scripts/audition-parts/  Item 63's audition page (parts that differ, Evolve): the variations made with
                         parts.ts, the app's renders, the page
scripts/audition-styles/  Item 64's audition page (the styles' flavours): songs rolled in the app,
                         cut and rendered by it, the page; levels.py and trim.py, how the
                         flavours' trims were measured and checked
scripts/audition-chop/   Item 65's audition page (Chop): the app's renders through the picks, the page
scripts/audition-snare-master/  Item 68's audition page (the Crack, Snap, the master switch): songs
                         rolled in the app, rendered by it through the picks, the page
scripts/audition-changes/  Item 82's audition page (songs that keep changing, ambient sounds): songs
                         rolled in the app, changed, rendered by it, the page (run.sh: the steps)
scripts/audition-new-94/  Item 94's listening page (Slipstream and Undertow, three of each: README.md, the
                         steps) and distance.py, the ambient sounds' loudness at each place of Near–Far
scripts/audition-own-sound/  Item 73's audition page (rolled songs' intros, breakdowns and
                         builds, none, light and bold) and its mockups' photos (run.sh: the steps)
scripts/audition-bass-105/  Item 105's listening page (a bass that moves, Pump), its mockups, and how loud the
                         basses are against their songs (README.md, the steps)
scripts/audition-notes-224/, mockups-224/  The review page after PR 224: its sounds (guitars, cymbals,
                         Downtempo, Drum circle, what the genres lack) and its pictures (README.md, the steps)
scripts/mockups-229/, mockups-232/, mockups-238/  The pictures on the review pages after PRs 229, 232 and 238 (README.md, the steps)
.github/workflows/deploy-studio2.yml  Builds `main` and uploads it to /studio2/ (see Deploy)
.github/workflows/checks.yml  Type check, unit tests and browser tests (every PR, every deploy)
src/**/*.test.ts         Unit tests (Vitest; vitest.config.js)
e2e/app.spec.ts          Browser tests (Playwright; playwright.config.ts)
```
