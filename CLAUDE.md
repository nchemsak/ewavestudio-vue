# Ephemeral Wave Studio

Browser-based 16-step percussion synthesizer and step sequencer. This repo is **version 2**,
served from https://www.ephemeralwave.com/studio2/. The original version stays at
https://www.ephemeralwave.com/studio/ and is never updated or overwritten, so the two can
be compared; never deploy this code to `/studio/`. Everything runs client-side with the Web
Audio API; there is no backend.

What it has, in short (in full: docs/architecture.md, "What the app is"):
- **Four machines**, each a row in the machine rail; the one picked is shown on the pads and in
  the Sound section. **Synth** (called Rhythm in the code and in saved projects): one 16-step
  lane, per step pitch, velocity, wave, repeats, and Accent, Slide and Noise rows; amp, pitch
  and filter envelopes, noise, FM, unison, an LFO, and a sound recorded from the microphone.
  **Bass**: one note at a time, a saw, a square or one of three that move (Churn, Growl, Wobble), per step Accent, Slide and Tie. **Drums**: four slots × 16
  steps of recorded hits or your own sound files, each step with repeats, chance, every and ghost, or a drummer who plays them, adds to them and has solos. **Drift**: held
  chords, from six plates spelling the key's chord, a chord a bar. A distorted shoegaze **guitar**: three of
  Drift's sounds (strummed chords) and one of the Synth's waves (Sing, one long note).
- **Shared by all four**: tempo, swing and Feel (Tight to Loose), the key and scale (the Melody
  Maker), six patterns A–F with a chain (16 cells, each ×1–×8: a song) and the Song dice, a mixer in
  the rail (Level, Pedals, FX, Solo), the pedals (delay, overdrive, reverb, lo-fi, and Pump: all but the
  drums dips on the kick) and Chop (in the rail: the mix cut in time), ambient sounds (rain, coyotes, a train…, on or off in each pattern), and a
  limiter on the output.
- Each machine has six sound presets and six pattern presets, with a dice for a random one.
  Projects are kept in IndexedDB, in three albums, with a safety copy of what isn't saved, JSON
  files, backups, share links, and undo/redo.
- Audio export: loops, stems, a MIDI file and a one-shot. Record a take records what's
  heard.
- Web MIDI notes and MIDI learn. A first visit opens on a beat, and a quick tour lights five things to try, then four more.
  Off until it's turned on in the settings: a guitar helper, the song's chords over a guitar's neck.
  It installs as an app (a PWA) that works offline. A phone
  held sideways gets phone mode; a tablet the Play view (a Simple view key on a computer). The
  computer's Full view is in pieces: the pads and Play, and four boxes (Compose, Sound, Pedals, Song)
  that open one part at a time; the Flip tab turns the four round to their backs.

Design intent: a percussion synthesizer in the spirit of the Moog DFAM and Behringer Edge
(sounds shaped by short envelopes on pitch, filter and level, played by a step sequencer), but
not a copy of either. The maintainer wants it to stand on its own without drifting far from
that idea; weigh new features against it.

History: the app began as an Angular app (about 2015) and was rewritten in Vue 3 + Vite in 2025.

## These notes, and docs/

This file is what every session needs: the rules, the commands, the Checks, the deploy, a map
of the code, the conventions and the plan. **Each feature's notes are in `docs/`**: what it
does, how, why it is that way, what was tried and turned down, and which tests cover it.
They moved there word for word in PR 164; nothing was dropped.
- **Before changing a feature, read its file** (the table below; the map under "Architecture"
  names the file for each part of the code). Before changing a test, the Checks, the build or
  a dependency, read docs/checks.md.
- **Update the notes in the same PR**: what changed, and why. A new feature gets a section in
  the file it belongs to (or a new file), and its name in the table below. `src/docs.test.ts`
  checks that the table and the files' `## ` sections match.
- The notes refer to each other by name, as in `see "The tape pedal"`: a section, which the
  table places, or a bold label inside one ("The output limiter", "No linter yet"), which
  `grep -rn 'The output limiter' docs/` finds.
- **Before proposing ideas, read docs/plan.md**: what's put off, a Maybe, turned down or
  dropped, and why. Don't offer a turned-down idea again as new.

| File | Its sections | Read it before changing |
|---|---|---|
| docs/architecture.md | What the app is; Architecture | (the full file map) |
| docs/checks.md | Commands; Cross-browser checklist | tests, the Checks, the build, dependencies, a browser |
| docs/accessibility.md | Every kind of press; Where the keyboard is; What happened, in words; Zoom and high contrast | a new key, sheet, list or message; how a press, the keyboard or a screen reader works |
| docs/deploy.md | Deploy (automatic, to /studio2/); Install as an app (PWA); When the app can't start; Testing a PR | the workflows, the service worker, the manifest, `rescue.html` |
| docs/engine.md | Audio engine (live), in `src/audio/liveEngine.ts`; Feel; The master switch; Smooth playback | `src/audio/`, a note, the LFO, the limiter, the export engine, what the sound costs |
| docs/synth.md | The shape cards; The pads (PR 127, the plan's item 9); The Synth's rows (Accent, Slide, Noise); Pad settings (the ⋮ popover); The Noise card's pad buttons; Sample a sound; LFO visualizer; Pad and spectrogram colours | the Synth's cards, pads and rows |
| docs/effects.md | Effect switches; The tape pedal (named lo-fi since PR 99); Delay time; Pump; Chop; Ambient sounds; A pattern's own pedals and mix | a pedal, Pump, Chop, the ambient sounds, a pattern's own pedals and mix |
| docs/rail.md | The views (the big screen, spread around); The machine rail; The rail's mixer; Play and REC, Record a take | the rail, its views, the mixer, Play, REC |
| docs/cables.md | The Full view in pieces; The backs and their cables | what sits where in the Full view, the boxes, the instruments' keys, the backs, a cable |
| docs/bass.md | The Bass machine | Bass |
| docs/drums.md | The Drums machine; Drum variations; Snap; The drummer | Drums, the kit, the drummer |
| docs/drift.md | The Drift machine | Drift |
| docs/guitar.md | The wall (Drift's guitars); The long note (the Synth's guitars); The guitar helper | the shoegaze guitar: Drift's Strum, Reverse, Shimmer, the Synth's Sing (Howl, Clear in old songs); the guitar helper |
| docs/patterns.md | Patterns A–F; Longer songs; The Song dice; The pattern die; Roll a song; Styles; The transport's display; Sounds and Patterns; Presets (the Sounds box); Tap tempo and Move; Changes at the bar | slots, the chain, presets, dice, Roll a song, styles, Move |
| docs/melody-maker.md | Melody Maker | the Melody Maker |
| docs/midi-and-keys.md | MIDI; MIDI learn; Keyboard shortcuts | MIDI, shortcuts |
| docs/phone.md | Phone mode | phone mode |
| docs/play-view.md | The Play view; The Play view's pages; Design tokens | the Play view, Simple and Full, its pages, the tokens |
| docs/projects.md | Saving / projects; Undo / redo | saving, a saved setting, share links, undo |
| docs/export.md | Export audio | Export audio |
| docs/conventions.md | Code; Themes and colours; The logo; Buttons; Bootstrap and assets; Messages; Knobs; Layout; Analytics; The About panel; The quick tour; Dead code | the look, the logo, a layout, a button, a message, a knob, the counter, About, the tour |
| docs/plan.md | After the December plan: v3; Put off; Maybe; Turned down, decided, not now and dropped; On hold | proposing or starting an idea |
| docs/history.md | How the plan came about; Done | (why something is so; what each PR did) |

## Working on this repo
- **Every change goes live only at `/studio2/`, through the deploy workflow.** `/studio/` is the
  frozen original: never upload to it, never point `base`, the workflow or any FTP account at
  it, and never suggest overwriting it.
- Sound can't be verified automatically (Claude can't hear audio), so every PR description must
  include a short **manual test checklist** of what to listen for and what to click
  (for example: "turn on synth pads 1, 5, 9 and 13 and press Play; turn Reverb mix up:
  the tail gets longer, with no clicks").
- Don't break existing saved projects: snapshot changes must stay backward compatible.
- Before pushing, run `npm run typecheck`, `npm test` and `npm run test:e2e`, and confirm
  they pass.
- Once the work is pushed, open the pull request yourself, without asking first (the
  maintainer's standing request, after PR 49): into `main`, with a summary of what changes,
  the manual test checklist and the checks' results. Then watch it (fix failing checks,
  answer review comments) unless the maintainer says not to. Merging stays the maintainer's.
- When fixing a bug, add a test that fails without the fix where practical. The browser tests
  can count scheduled notes and audio connections; see the helpers in `e2e/app.spec.ts`.
- Keep the notes in `docs/` true (see "These notes, and docs/" above).
- Names that are saved are never renamed: a saved project's fields and values, the MIDI
  learn ids (`midi-id`, `MIDI_KNOBS`), the drum kit's ids (`'kit:metal'`...), the storage
  names. Add a new one beside an old one instead.

## Commands

Tested with Node 22.19 on Windows (Git Bash). Vite 7 needs Node 20.19+ or 22.12+.

```bash
npm install        # or `npm ci` for an exact install from package-lock.json
npm run dev        # dev server → open http://localhost:5173/studio2/
npm run build      # production build into dist/
npm run preview    # serve dist/ locally → http://localhost:4173/studio2/
npm run typecheck  # vue-tsc type check (the build itself doesn't type-check)
npm test           # unit tests (Vitest): src/**/*.test.ts
npm run test:e2e   # build, then browser tests (Playwright): e2e/
npm run test:e2e -- --shard=2/4   # build, then a quarter of them, as one of the Checks' parts
```

The Checks (`.github/workflows/checks.yml`) run on every PR and before a deploy (unless they
passed on that very code: see "Deploy"). Five jobs run side by side: **Type check and unit
tests**, and **Browser tests (1 of 4)** to **(4 of 4)**. Then **checks**, the run's one result,
passes only if all five did. A run takes about 8 minutes. In detail: docs/checks.md.
- **Type check:** `tsconfig.json` is lenient on purpose (`strict` and `noImplicitAny` off),
  and it must stay at zero errors.
- **Unit tests** (Vitest, in Node) cover the pure logic. `src/lib/project/testState.ts` builds
  the settings they use (`makeState`, `changeEverything`).
- **Browser tests** (Playwright, Chromium) are in `e2e/app.spec.ts`. They build, serve with
  `vite preview`, then drive the app. An init script records every scheduled note and
  measures the output (`__peakOver`, `__swingOver`); see the file's helpers.
  - The Checks split them into four parts by count, in the file's order, one test at a time
    each (`--shard`, `fullyParallel`, `workers: 1`). So **a test must never rely on one before
    it**.
  - Before the first local run: `npx playwright install chromium`.
- **`@playwright/test` stays at 1.63.** Claude's cloud sessions have only the browser it looks
  for and can't download another. It moves with the major upgrades (item 26).
- **WebKit** (Safari, and every browser on an iPhone or iPad) isn't in the Checks: a stray quote
  in a template blanked the app on iOS while every Chromium test passed (PR 186). A cloud session
  can install WebKitGTK: `node scripts/webkit-check.mjs` opens a build in it (docs/checks.md,
  "WebKit in a cloud session"); run it after a change to a template or to what runs at start.
- **No linter yet.** ESLint waits for `minimatch` 11 (docs/checks.md).
- **Adding or upgrading Vitest** crashes npm 10; read docs/checks.md first.
- **A clean build prints no warnings.** Vite's chunk-size limit is 800 kB on purpose.
  Bootstrap's own Sass warnings are silenced; ours still show.

## Deploy

Every push to `main` (merging a PR) runs `.github/workflows/deploy-studio2.yml`, which uploads
the build to `/public_html/studio2/` (on the server; `/public_html/` is the WordPress site and
`/public_html/studio/` version 1). In full: docs/deploy.md.
- Its first job, `tested`, checks whether the commit is a PR's merge with the same git tree as
  the PR's last commit, and whether the Checks passed on that commit. If both are true, it
  skips the Checks and uploads in about a minute. Otherwise the Checks run first and must
  pass. "Run workflow" has a box to run them anyway.
- It runs `npm ci` and `npm run build`, checks the build is for `/studio2/`, and makes the
  folder an exact copy of `dist/` with `lftp`, over FTP with TLS. New assets go up before
  `index.html`; files that start with a dot are never deleted.
- Secrets: `FTP_HOST` (the name on the server's TLS certificate, `dfw-s05.nixihost.com`, not
  `ftp.ephemeralwave.com`), `FTP_USER` (an FTP account that can only see
  `public_html/studio2`) and `FTP_PASSWORD`. If the deploy stops with "certificate common name
  doesn't match", the host has moved the account: docs/deploy.md says how to find the new
  name.
- `vite.config.js` sets `base: '/studio2/'`, which also decides where saved projects are
  stored: changing it gives the app a fresh, empty set.
- The build adds the counter's script (GoatCounter, cookieless: `build-plugins/goatCounter.js`)
  once its site code is set, so `npm run dev` counts nothing. The browser tests stub it out.
- After a deploy, an open copy of the app shows "A new version of the app is ready"; Reload
  takes it.

## Architecture

The settings are refs in `src/components/DrumSequencer.vue`, which groups the saved ones as
`projectState` (docs/projects.md).
- **Two engines play them**:
  - **Live**: `useLiveEngine(settings)` in `src/audio/liveEngine.ts`, a 25 ms scheduler in a
    Worker, about 100 ms ahead.
  - **Export**: `src/audio/export/scheduleStepSequencer.ts`, an OfflineAudioContext.
  - A Synth note comes from one function for both, `playNote()` in `src/audio/note.ts`. Each
    machine's voice is likewise shared, in `src/audio/<machine>.ts`.
  - **Each engine builds its own effects graph, so a change to the pedals or the gain staging
    must be made in both**, or exports will sound different. In the export, the stems must
    still add up to the mix.
- **The pattern lanes** (the Synth's, Bass's, Drums' rows) are the pattern slot showing, as
  it's being edited. A slot switch copies the lane into its slot and the next slot into the
  lane (docs/patterns.md).

```
index.html               Entry HTML (http → https; the build adds the counter's script)
build-plugins/           Vite plugins, builds only: goatCounter.js; serviceWorker.js writes
                         dist/sw.js from serviceWorkerSource.js (docs/deploy.md). And flatTheme.js, the Flat
                         theme's rules (PostCSS, in `npm run dev` too: docs/conventions.md)
src/main.ts, App.vue     createApp + Pinia + the global SCSS; the frame: <DrumSequencer/>,
                         <PwaNotice/>, and <PhoneHint/>, a phone held upright (its name, Play, "turn
                         it sideways": docs/phone.md)
src/components/
  DrumSequencer.vue      ~7300 lines: nearly all app state, `projectState`, what a MIDI note
                         plays, the panel's LAYOUT, each part in `// X START` / `// X END`
                         sections. It must never read `lfoView`'s or `playView`'s fields in its
                         template (they change 30 times a second)
  AppLogo.vue            The logo in the theme's colours; its drawing is src/lib/logo.ts, its icons' script
                         scripts/render-icons.mjs (docs/conventions.md, "The logo")
  PartBoxes.vue, TopCord.vue, InstrumentKeys.vue, CableBacks.vue, CordShape.vue  The Full view
                         from 1200 px: its four boxes and their cord, the top bar's, the instruments' keys
                         beside the pads (under 720 px along the window's foot), the backs of all four and their cables (docs/cables.md)
  PedalPatterns.vue      The Pedals part's header: the patterns A–F, SONG | JUST B; the Simple view's "Pedals for" (docs/effects.md)
  modules/*.vue          The cards and pedals: Envelope, Filter, PitchEnv, Noise, FM, Unison,
                         LFOGroup, Delay, Drive, Reverb, Tape, Pump (the pedals a chunk, pedals.ts); PedalSwitch.vue (docs/synth.md,
                         docs/effects.md, docs/engine.md)
  ShapePad.vue           A card's screen you drag, and the shape cards' styles (docs/synth.md)
  cardViews.ts, spectrumView.ts, hitView.ts  The spectrum behind Filter, the hit behind
                         Envelope (docs/rail.md, "The views")
  SynthStepGrid.vue, StepStrips.vue, NoiseSteps.vue, PadSettingsPopover.vue, LfoBendMark.vue  The pads,
                         the rows under them, Noise's list, a pad's ⋮ pop-up (docs/synth.md)
  LoopSong.vue           Loop | Song beside Play, in all three views: what Play plays (docs/patterns.md)
  WaveButton, WaveIcon, RandomWaveTile, SampleTile, VelSwitch, PillSwitch, LfoModKnob, Knob,
  KnobGroup, PtSelect, InfoPopover, SectionWrap (.vue)  Panel parts
  GuitarStrip.vue        Sing among the wave tiles, Howl and Clear in a song that has them (docs/guitar.md)
  GuitarHelper.vue, GuitarNeck.vue, GuitarIcon.vue  The guitar helper, off until it's turned on: the chord
                         now and the next over a guitar's neck, a small window to drag in the Full and Simple views
                         (src/lib/floatingWindow.ts), a chunk of its own (docs/guitar.md)
  BassPads.vue, BassSound.vue, BassMove.vue   Bass (docs/bass.md)
  DrumPads.vue, DrumSound.vue, DrumMarks.vue  Drums (docs/drums.md); PlayedBy.vue, DrummerCard.vue,
                         DrummerKitSwitch.vue, drummerNow.ts, the drummer's
  DriftPads.vue, DriftSound.vue, DriftSoundPage.vue, driftTips.ts, DriftXYPad.vue,
  DriftPhonePads.vue, DriftModPage.vue  Drift (docs/drift.md)
  MachineRail.vue, monitorViews.ts, LevelMeter.vue, TransportKeys.vue  The rail (from 1200 px the
                         Full view's Song part), its scope and spectrogram, meters, Play, REC and
                         Roll a song (docs/rail.md);
                         StylePicker.vue, Roll a song's style (docs/patterns.md, "Styles");
                         ChopRow.vue, Chop's row under the machines (docs/effects.md, "Chop");
                         SongKeys.vue, SongSoundWindow.vue, CrashWindow.vue, SweepWindow.vue, the song's crash and
                         sweep, beside SONG (docs/patterns.md);
                         AmbienceRow.vue and the Simple view's AmbienceBox.vue, ambienceIcons.ts (docs/effects.md,
                         "Ambient sounds")
  MelodyMaker.vue, MelodyModeSwitch.vue, RollPlayhead.vue, NoteBadge.vue, FallingNotes.vue
                         The Melody Maker (docs/melody-maker.md); FallingNotes is its screen's other
                         view, a chunk of its own
  PatternTools.vue, PresetStepper.vue, SongDisplay.vue  Pattern Tools; the headers' preset
                         steppers; the transport's display (docs/patterns.md)
  DiceFace.vue           The die every dice shows (docs/conventions.md, "The die");
                         diceRolls.ts, Roll a song's count, which its dice tumble with
  ProjectControls.vue    The top bar: logo, File menu, Undo/Redo, the saved dot and the song's name; the phone's ☰
                         menu (docs/projects.md, docs/phone.md)
  albums/                The three albums over the Open lists, a chunk of its own (docs/projects.md)
  ShareNotice.vue, ExportDialog.vue  A share link's notice, work left unsaved, back again, and Play
                         with nothing to play; Export audio (docs/export.md)
  SettingsMenu.vue, ThemeToggle.vue, MidiToolbar.vue  The gear: themes, MIDI, Extras
                         (docs/midi-and-keys.md)
  AboutPanel.vue         The About panel: the "?" key, the ☰ menu's About & help; its
                         feedback address and Ko-fi link in src/lib/about.ts (docs/conventions.md)
  QuickTour.vue          The quick tour, once on a first visit and from About's Show me; its steps in
                         src/lib/tour.ts, whose selectors point at nine controls in each view
                         (docs/conventions.md, "The quick tour")
  PerfReadout.vue        The hidden ?perf readout, with src/lib/perf.ts (docs/checks.md)
  PhoneLayout.vue        Phone mode (docs/phone.md; PhoneSongSheet.vue, its Song sheet), and with `play` the Play view
                         (docs/play-view.md); MachinePicture.vue, its machines' pictures;
                         TempoDial.vue, the tempo's dial; SwingFeel.vue, Swing and Feel;
                         Stairs.vue, its levels; simple/, the Play view's own parts, a chunk of their
                         own: Bass's waves, the drum keys, how much goes into the pedals, what the
                         LFO can move, the pads with noise
src/audio/               The sound, for both engines (docs/engine.md unless named)
  liveEngine.ts          The live engine (`useLiveEngine`)
  export/                scheduleStepSequencer.ts (the export engine), exportFiles.ts (the
                         dialog's files, renderHit), encodeWav.ts: fetched when first used
                         (item 62); exportOptions.ts, the dialog's choices
  note.ts, ticker.ts, synthHelpers.ts, waves.ts, pitchEnv.ts, filterEnv.ts, fm.ts,
  unison.ts, velocity.ts, ratchet.ts, lfo.ts, limiter.ts  The Synth's voice and the engines' parts
  master.ts              The master switch, before the limiter (docs/engine.md)
  idlePath.ts            A pedal joins the graph only while used (docs/engine.md, "Smooth
                         playback"); a new effect needs one too
  accent.ts              The Synth's Accent and Slide (docs/synth.md, "The Synth's rows")
  feel.ts                Feel, Tight to Loose, the same each time (docs/engine.md, "Feel")
  sample.ts              The recorded sound (docs/synth.md, "Sample a sound")
  crusher.ts, pingPong.ts, tape.ts, reverb/  The pedals' parts (docs/effects.md)
  chop.ts                Chop: the chopper and a bar's plan (docs/effects.md, "Chop")
  ambience.ts, ambienceSounds.ts, ambienceOutdoors.ts, ambienceTools.ts  Rain, coyotes...: the loops,
                         made in code, the train in time (docs/effects.md, "Ambient sounds")
  bass.ts, bassMove.ts   Bass, and its three sounds that move (docs/bass.md)
  pump.ts                Pump, everything but the drums dipping on the kick (docs/effects.md)
  crash.ts, sweep.ts     The song's crash and its sweep into a part (docs/patterns.md, "Patterns A–F")
  drums.ts, drumFile.ts (your own file), drumKit.ts, drumKitData.ts, drumKitData2.ts  Drums; the kit's data (two
                         files) is GENERATED by scripts/render-drum-kit.mjs (docs/drums.md)
  drummer.ts, solo.ts, drummerKit.ts, drummerTakes.ts  The drummer, its two solos, its two kits (src/assets/drummer/,
                         1.6 MB each, fetched on first use) and where their takes are (GENERATED; docs/drums.md)
  drift.ts, driftMotion.ts, driftPulse.ts, driftSpin.ts  Drift (docs/drift.md)
  guitar.ts              The guitar: Drift's strummed wall, the Synth's long note (docs/guitar.md)
  take.ts                Record a take (docs/rail.md)
src/lib/                 Pure logic, unit-tested
  machines/              Each machine's settings, saving, presets and colours: rhythm.ts (the
                         Synth's settings, RHYTHM_DEFAULTS), bass, drums, drift, *Presets.ts,
                         madeHits.ts (a song's own drum hits, made of the Synth), drummer.ts, sweep.ts, drumColours.ts, mix.ts (FX and Solo), chop.ts (Chop's settings),
                         ambience.ts (the ambient sounds')
  project/               snapshot.ts (settings ↔ snapshot, factory defaults), history.ts
                         (undo), testState.ts (unit tests only)
  presets/, patterns/    The Synth's sounds and patterns and their dice; patterns/slots.ts
                         (A–F, the chain), song.ts (the Song dice), arrange.ts (how a song uses all
                         six patterns), parts.ts (its parts that
                         differ, Copy's Evolve; partKinds.ts, their names), changes.ts (what changes as a pattern
                         repeats): these a chunk of their own (songKit.ts fetches songMaker.ts), what the
                         page needs at once in songParts.ts; songClock.ts (the
                         display's clock), move.ts, velocityShapes.ts, tools.ts (Pattern
                         Tools' keys, and what its screen shows they'll do)
  melody/                theory.ts, roll.ts, arp.ts; keyPlace.ts, where the key is on two octaves of piano, and the
                         song moved to another (docs/melody-maker.md)
  styles/                Roll a song's styles: styles.ts (names, loadRecipes), recipes.ts (a
                         chunk of its own), roll.ts, openings.ts, the first visit's beats
                         (docs/patterns.md, "Styles"); rolled.ts, what was rolled in words (under KEY in
                         the display: docs/patterns.md, "What was rolled")
  export/                audio.ts, midi.ts, zip.ts, unzip.ts, names.ts (docs/export.md)
  storage/               IndexedDB (idb), JSON files, namespace.ts (storage names), share.ts
                         (a chunk of its own, with shareDiff.ts and shareBaseD.json, the frozen
                         new project a link is read against: NEVER change it), shareCode.ts,
                         backup.ts (File → Back up every song, and bringing one back), saveList.ts
                         (the Open lists' stars and search, which records are saves), albums.ts,
                         draft.ts (the safety copy of what isn't saved), inflate.ts: docs/projects.md
  schema/projectSchema.ts  The project file's check and the v1 → v2 migration
  cables.ts, cord.ts, cordLight.ts  The backs' sockets, keys and cables, worked out from the front's switches; a
                         cord's curve and spring; its light as a note passes (docs/cables.md)
  noise/, lfoVisual.ts, lfoPlot.ts, shapeViews.ts, drumPicture.ts, padColour.ts, bassView.ts, bassTiles.ts, driftView.ts,
  guitar.ts, guitarSong.ts  The guitar helper's shapes, capo and Play along; each bar's chord (docs/guitar.md)
  tapTempo.ts, tempoKeys.ts, lfoMoves.ts, delaySync.ts, knobDetents.ts, midiLearn.ts, menuAim.ts,
  random.ts, meter.ts, tour.ts,
  pageFloor.ts, press.ts, say.ts  Where the page's foot is, for what opens over it; a plain click as a press, and a row as one Tab stop; what's spoken or told
                         (docs/accessibility.md)
  analytics.ts           The counter: count(), once a visit (docs/conventions.md, "Analytics")
  themes.ts              The themes each view offers and opens in (docs/conventions.md,
                         "A theme per view")
  viewClock.ts           The views' clock: what moves with the sound draws 30 times a second,
                         not out of sight, nothing at rest (docs/rail.md, "The views' clock")
src/stores/projectStore.ts  Pinia store: the open project's id, name and snapshot
src/composables/         useProjectSync, useSafetyCopy, useUndoHistory, useMidiInput, useMidiLearn, usePwa,
                         useLayer (what opens takes the keyboard: docs/accessibility.md),
                         useNotices (the messages, one at a time: docs/conventions.md, "Messages"), useBarShown (falling notes' bar),
                         useSongBrush (a song built a cell at a time), useDrumPictures, usePhoneMode, usePlayView, useTheme, useMelodyView, useTakeRecorder,
                         useSampleRecorder, useLfoVisual, usePlayhead, useDriftMotion,
                         useFirstGenerate, useGuitar, useTour, useMediaQuery, useCords (the cables' cords, moved a frame
                         at a time), useHoldRepeat (− / + held, the
                         tempo dragged), useAudioRest (the audio suspended
                         after a minute of silence: docs/engine.md, "The audio's rest")
src/assets/styles/       Global SCSS: _bootstrap-custom.scss, _themes.scss, _type.scss (the
                         letters), _hardware.scss (the buttons), _sunrise.scss (the light theme's
                         own parts), _flat.scss (Flat's), _notices.scss (the messages' place), _drumSequencer.scss... (docs/conventions.md)
src/assets/fonts/        Recursive in two cuts: recursive-mono.woff2 (the dark themes'),
                         recursive-casual.woff2 (Sunrise's); docs/conventions.md, "The type"
public/                  manifest.json, icons/, images/, preview.jpg (a link's preview picture),
                         fonts/Recursive-OFL.txt (the font's licence), rescue.html (the saved songs as
                         files, for a day the app can't start: docs/deploy.md)
scripts/                 render-drum-kit.mjs, drum-recipes.js, render-icons.mjs, render-preview.mjs,
                         measure-performance.mjs and webkit-check.mjs (docs/checks.md), the
                         audition pages
.github/workflows/       checks.yml, deploy-studio2.yml
src/**/*.test.ts, e2e/app.spec.ts  Unit tests (vitest.config.js), browser tests
                         (playwright.config.ts)
docs/                    Each feature's notes (the table above)
```

## Conventions

In full, with their reasons: docs/conventions.md.
- Vue 3 `<script setup>` SFCs, a mix of `lang="ts"` and plain JS. Composition API with
  `ref`/`reactive`/`computed`. Pinia is only used for the project store.
- Indentation is mostly tabs in `DrumSequencer.vue` and 4 spaces elsewhere. Match the
  surrounding file.
- Large files are split into sections with `// X START` / `// X END` banner comments. Keep them.
- **The look**: keep the current look and feel unless a change is requested.
  - Five themes, set by a `theme-*` class on `<html>` (`useTheme.ts`): four dark ones,
    Analog (the first, item 89), Synthwave, Dark and Flat, and Sunrise, a light one (item 55: rounder, larger
    type in Recursive's Casual letters, paper screens, each machine in its colour;
    `_sunrise.scss`).
  - **Flat** (item 103: solid colours, nothing raised or glowing) is written by the build: a twin of every rule with
    a shadow, a gradient or a round corner (`build-plugins/flatTheme.js`); the rest is in `_flat.scss`. A new card needs
    nothing for it, but a shadow or gradient kept in a variable needs its flat value there.
  - Each view offers its own (`src/lib/themes.ts`, item 66): the Full view the four dark ones,
    phone mode all five, both opening in Analog; the Simple view all five, opening in Sunrise. Each view
    keeps its pick.
  - The logo is `AppLogo.vue`, in the theme's colours (`--logo-1` to `--logo-3`). A changed icon
    gets a new file name (docs/deploy.md).
  - Colours come from CSS variables set per theme (`_themes.scss`), not from fixed values; a browser test
    names any violet left in Analog.
  - Letters are the app's own, `var(--pt-font)` (Recursive, `_type.scss`), never a system font's
    name, and **no word is under 10 px in any view** (docs/conventions.md, "The type").
  - In a scoped `<style>`, write `.theme-analog .x`.
- **One accent, one job**:
  - The theme's accent is for what makes something: Generate, Save, the Random wave tile and
    every dice's ring (one die, `DiceFace.vue`; only dice roll: docs/conventions.md, "The die").
  - What's lit or chosen is in the LEDs' colour (`--hw-led`, mint).
  - Amber is the LFO's.
- **Buttons are hardware** (`_hardware.scss`). There are three kinds: a push button (a cap
  that sinks), a switch (a row of caps, the chosen one down with its LED lit) and a toggle (a
  cap with an LED).
  - **A cap never changes the layout.** Its edge is a `box-shadow` and a press is a
    `transform`.
  - A component gives its cap a size and nothing else.
- **Mockups and auditions first.** A redesign starts with mockups for the maintainer to pick
  from; a sound starts with an audition page (see "Planned work").
- **Works for everyone** (docs/accessibility.md): what acts as a finger goes down takes a plain click
  too (`isPlainClick()`), what opens over the page calls `useLayer()`, a focus ring is
  `var(--pt-ring)`, each key has a name of its own, and what a press changes elsewhere is said
  (`say()`).
- **Messages** (docs/conventions.md, "Messages"): one place, one at a time. A new one takes an id in
  `useNotices.ts`, `useNotice()` and the class `notice`, never a corner of its own.
- **Bootstrap**: only the parts in `_bootstrap-custom.scss` are built. Any other Bootstrap
  class does nothing until its part is added there.
- **SCSS**: use the `sass:` modules (`color.mix()`, `map.get()`), not the global functions.
- **Paths**: reference files in `public/` relative to the page, or through
  `import.meta.env.BASE_URL`. Never start a path with `/`, or it breaks under the `/studio2/`
  base.
- **Storage names** go through `STORAGE_NS` / `storageKey()` (`src/lib/storage/namespace.ts`).
  Never hard-code one: `/studio/` and `/studio2/` share the website's storage.
- **Knobs**:
  - Give every `<Knob>` a `label` (or an `aria-label`), and a `value-text` when its number
    isn't the real value.
  - A new knob on the panel gets a `midi-id` and an entry in `MIDI_KNOBS`
    (`src/lib/midiLearn.ts`).
  - Options: `taper="log"`, `bipolar`, `size="mini"`, `detents` (notches); see
    docs/conventions.md, "Knobs".
- **Layout**: a CSS grid (`.ds-grid`, the `LAYOUT` sections of `DrumSequencer.vue`), in pieces with
  gaps between them (item 83, docs/cables.md). From 1200 px the pads' piece, four boxes, and the one
  part that's open; narrower, the rail beside the transport and Compose, Sound and Pedals as tabs; under 720 px one
  column, the rail a fourth tab (Song), the instruments and Play along the window's foot (`.ds-foot`, item 112; `pageFloor()`).
  - Cards that change shape with their width use container queries.
  - Switching machines, or opening another part, moves nothing: the Step Sequencer card is at least 321 px
    tall (`--steps-h`; 326 px from 1200 px) and from 1200 px every part and its back 379 px (`--part-h`).
    Raise them if a machine grows.
  - Check a layout change at 1600, 1280, 1024, 820 and 390 px against the build before it:
    columns end on one line, as on a piece of hardware.
  - A new switch in the Full view needs no socket on a back; docs/cables.md says how to give it one.
  - Phone changes are checked at 568 × 320, 683 × 331, 731 × 331 and 844 × 390, where nothing
    may scroll.
- **Analytics**: `count('kind/what')` (`src/lib/analytics.ts`) counts something used, once a
  visit, with GoatCounter (cookieless). Paths say nothing of the project; the list is in
  docs/conventions.md, "Analytics".

## If you add a parameter

Add its ref to `projectState` in `DrumSequencer.vue` (and the `ProjectState` type), to
`buildSnapshot`, `applySnapshot` and the factory defaults in `snapshot.ts`. A sound setting
also goes in `resetSoundToFactoryDefaults`; see "Presets (the Sounds box)". The default must
match the ref's starting value; a browser test compares File → New with a fresh page. Add it
to `changeEverything()` in `testState.ts` too; the round-trip test names any setting it
doesn't cover.

If it affects sound, also add it to `liveEngine.ts`, `exportState` and
`scheduleStepSequencer.ts`. A setting of the note also goes to `VoiceSettings` and
`playNote()` in `note.ts`, and to `RhythmSettings`, `createRhythm()`, `RHYTHM_DEFAULTS` (its
factory value) and `rhythmVoice()` in `src/lib/machines/rhythm.ts`. Anything that makes noise
or takes time must still let the stems add up: see "The tape pedal".

Treat a missing field in an older snapshot as "use the default", so existing saved projects
still load. In full: docs/projects.md.

## Planned work

The maintainer's to-do list, agreed in earlier sessions. Rules:
- Do one item at a time, as one PR.
- Start the next item only when the maintainer says so. They usually start a new chat for
  each item, and "do the next item" means the first one under "Next, in this order".
- The PR that finishes an item takes it off this list and adds its row to the Done table
  (docs/history.md, "Done").
- Everything later than this list is in docs/plan.md: what comes after it (v3), and what's
  put off, a Maybe, turned down, not now, dropped or on hold. Ask the maintainer before
  starting any of those.

Redesigns are visual: every control keeps working as it does, and each card keeps its size.
They are for the desktop first; the phone can keep what suits it. Each starts with a few
mockups for the maintainer to pick from (built in the app behind a URL switch, photographed
onto one page, the code kept on the branch without a PR), as the LFO card's, the Melody
Maker's, the plain cards', Generate's and the Random tile's did. What they settled: a ribbon switch, a small screen that shows what the controls
do, sockets, steppers that open a list for a choice of words, switches for numbers, captions
only where a control doesn't explain itself, not too many buttons on show, and the action
button where the eye ends up (Generate, PR 82).

Claude can't hear, so each sound item starts with an **audition page**: two or three
candidates per sound, rendered on the branch for the maintainer to pick by ear, as mockups are
for the look. Each phone item starts with mockups at 568 × 320, 683 × 331 (a Pixel XL held
sideways with the navigation buttons), 731 × 331 (the same with gesture navigation) and
844 × 390. The physics words of the "quantum" brainstorm name features, never existing
controls (docs/history.md).

**The December plan** (the maintainer's brainstorm after PR 161, agreed in PR 163's chat; the
maintainer: "yes to most"). Claude's review page ("Ephemeral Wave December plan": the
maintainer's nine points, the Simple view and Lessons answered one by one, measured on the built
app, 7 December 2026). **The goal**: v2 finished and polished in December 2026 (the end of January 2027 since
PR 224), then a break until about October 2027, then v3. **Launch v2 free on the web before the
break** (a soft launch: a few posts, the maintainer's), so the break's visits, return visits,
devices and feature use decide v3 with evidence: there are no users yet. Agreed with it:
beginner-friendly for everyone in the Play view (kids included), with a kids edition for the
stores decided in v3 from the data, not v2 branded as a kids app; a cookieless counter instead
of Google Analytics at launch (no consent banner); a small Support link (Ko-fi) beside Send
feedback, not a big donate button; songs as 16 chain cells with repeats, no timeline; a five-step
tour in December if there's time, the ten lessons in v3; **no feature removed now** (no one has
used them yet; the Play view shows the essentials and the break's use decides what v3 drops); no
refactoring before the break (splitting `DrumSequencer.vue` waits for v3). If one of these turns
out to be a no, it changes its item. Items 46–58, one PR each, in this order (55 and 57 only if
there's time); item 46 was PR 163, item 47 PR 164, item 48 PR 165, item 49 PR 166, item 50 PR 167,
item 51 PRs 168 and 169, item 52 PR 170 (PR 171, more Song dice forms, an interjection before item 53),
item 53 PR 172, item 54 PR 173, item 55 PR 174 (Sunrise), item 56 PR 175 (the launch kit), item 57
PR 211 (the tour).

**The maintainer's lists after PRs 175, 182, 188, 196 and 200** became items 59 to 83 (PRs 176 to 206),
all done: what each list asked for, in the maintainer's words and numbers ("note N"), Claude's
pushback and what was picked are in docs/history.md, "How the plan came about".

**The rounds after PRs 206, 211 and 214** (the maintainer's notes, and after 206 five reviewers they asked for) became items 84 to
94 and 57 (PRs 207 to 217), all done: each account is in docs/history.md, "How the plan came about", each note's answer in
docs/plan.md ("Decided in the review after PR …"), which also has **what "done" means for v2**: until it's met only faults
get in, and new ideas go to v3. The ten lessons come in v3 (a kids edition would rewrite them).

**The rounds after PRs 217, 220 and 224** (the maintainer's notes, 27, 28 and 31 December 2026, each answered on a review page of
Claude's) became items 95 to 106 (PRs 218 to 229), all done, and item 107 below (108 went to v3); **the new stop date is the end of
January 2027**, so the break starts in February. Each account, with the maintainer's picks in their own words, is in
docs/history.md, "How the plan came about"; each note's answer in docs/plan.md.

**After PR 229, the maintainer's nineteen notes** (Claude's review page "Ephemeral Wave: your notes after PR 229", private to the
maintainer, 1 January 2027; the maintainer: "Quest: Quest. Secret levels: Both. File menu: A. Analog cable: Amber. Synthwave
cable: Violet. Dark cable: Blue. Guitar helper: Along the bottom. Pattern Tools: A. Drift: A. Phone Mod page: B. Phone song
sheet: Yes. Start item 109."; note by note, with what each pick means: docs/plan.md, "Decided in the review after PR 229"; the
mockups, drawn in the app itself: `scripts/mockups-229/`). Item 109 was PR 230 (faults and cables: a tied bass note no louder than
the pads played; New empties the spectrogram; no sand in the cables, slightly lighter on a note instead, and the front's in each
theme's colour; the kind out of the style's list but on a phone; SONG | JUST B, and MASTER their size; both rows of pads named on
a narrow screen: docs/bass.md, docs/rail.md, docs/cables.md, docs/patterns.md, docs/effects.md, docs/synth.md). Item 110 was PR 231
(the File menu and the top bar: docs/projects.md). Item 111 was PR 232 (Pattern Tools, Drift's picture from edge to edge, and the
guitar helper, a strip along the Full view's foot with Play along: docs/patterns.md, docs/drift.md, docs/guitar.md).

**After PR 232, eight notes** (Claude's review page "Ephemeral Wave: your notes after PR 232", 1 January 2027; the maintainer: "Cut
list: Trance only. Dot: A. Rename: In the File menu. Drums: Bigger drums. Sub: B. Start item 115."; note by note: docs/plan.md, "Decided in
the review after PR 232"; `scripts/mockups-232/`) were one item, 115, PR 233. Two were Claude's misreadings: when a note can be read two
ways, ask.

**After PR 233, nine notes** (Claude's review page "Ephemeral Wave: your notes after PR 233", 1 January 2027; the picks and each note: docs/plan.md,
"Decided in the review after PR 233"; `scripts/mockups-233/`, `scripts/audition-ambience-233/`) became items 116 to 118. Item 116 was PR 234 (the guitar helper's window, Reverse once a bar, the drummer's words, the settings' dim, falling
notes' next pattern, lo-fi and pump: docs/guitar.md, docs/drums.md, docs/melody-maker.md, docs/effects.md). Item 117 was PR 235 (the Synth's Sound,
Pattern Tools, the Noise row's key, the top bar's cord, the lo-fi pedal's telephone: docs/synth.md, docs/patterns.md, docs/cables.md, docs/effects.md). Item 118 was PR 236
(four ambient sounds, thunder out of the keys, your own file in a Drums slot, easier guitar chords: docs/effects.md, docs/drums.md, docs/guitar.md).

**After PR 234, six notes** (Claude's review page "Ephemeral Wave: your notes after PR 234", 1 January 2027; the picks and each note: docs/plan.md, "Decided in
the review after PR 234"; `scripts/mockups-234/`) joined the items below; the maintainer: "Plan: Your order." Item 112 was PR 237 (the small screens: the phone's Sound and Pattern, its Mod page
and Song sheet, the Full view in a small window, a tablet's transport: docs/phone.md, docs/conventions.md, "Layout"). Item 113 was PR 238 (Roll a song, caught up:
the drummer, Pump, sweeps, Churn and Strum in more kinds, picked by ear, and drum solos: docs/drums.md, docs/patterns.md, "Styles").

**After PR 238, seven notes** (Claude's review page "Ephemeral Wave: your notes after PR 238", 2 January 2027; the picks and each note: docs/plan.md, "Decided in
the review after PR 238"; `scripts/mockups-238/`), and two with the picks, were one item, 119, PR 239 (the Flip tab, the cable that stays, a flat telephone, the guitar
helper's window in the Simple view, drum and bass's bass lines: docs/cables.md, docs/effects.md, docs/guitar.md, docs/patterns.md).

**After PR 239, six notes** (Claude's review page "Ephemeral Wave: your notes after PR 239", 2 January 2027; the picks and each note: docs/plan.md, "Decided in
the review after PR 239"; `scripts/mockups-239/`), and three with the picks, became items 120 to 122. Item 120 was PR 240 (the Simple view's FX page; the Full view on a
phone: Play at its foot, its top bar, its lists: docs/play-view.md, docs/conventions.md, "Layout").

Next, in this order (the last week of January is for faults only: what isn't in by then goes to v3):

122. **The four knobs, Volume, Tempo, Swing and Feel** (with the picks after PR 239: "I don't like the spacing and arrangement … I also don't
     like their labels"): building the look they pick (Claude's review page "Ephemeral Wave: the four knobs"; `scripts/mockups-240/`).
114. **Help and the Quest** (note 8): help you can search, each answer with a Show me; eight levels in the Simple view that build a
     real song by hand, earning each dice; the two secret levels, Underwater level and Boss battle, last. Nothing locked
     outside the Quest.
121. **The Room** (note 6 after PR 239): a cozy studio behind the synth, out of focus, in a computer's Full view; its window shows the ambient
     sounds playing (rain, wind, birds, the train). Off until it's picked in the gear; a setting under it makes the synth smaller. v3 if January runs short.
107. **Chopped voices** (note 14 after PR 224): a listening page first, made in the app itself; there's nothing to
     hear yet, and it's the hardest to make sound good.
58. **Notes for coming back**: how to run, deploy and check the FTP certificate, tried once from the
    beginning; Node 24 in the Checks and the deploy (Node 22's support ends in April 2027; the app's
    dependencies stay as they are, so it isn't item 26); security alerts on; a list in the page of what
    it may load, the counter's script from the app's own site; building and uploading as two jobs; the
    maintainer's own checklist for ten months away. The stopping point.

Then the launch (the maintainer's posts), and the break; v3 from about November 2027, chosen by
the break's data (docs/plan.md, "After the December plan: v3").

Put off after PR 161 (the maintainer's call; ask before starting one; in full in docs/plan.md,
"Put off"): **44**, load a sound from a file into the Sample strip (the Drums slots' half was
item 118); **45**, Import patterns from another project; **26**, the
major-version upgrades (Vite 8, Pinia 4, Vitest 5, Playwright), last, or sooner if Vite 7 stops getting fixes or `npm audit` needs a new major.

## Testing a PR

Pushing a branch or opening a PR changes nothing on the website; the Checks' result shows on
the PR page. **Merging a PR into `main` deploys it to `/studio2/`**, usually within a minute
(see "Deploy"), so the maintainer usually tests by merging, then opening
https://www.ephemeralwave.com/studio2/ and clicking Reload when "A new version of the app is
ready" shows; something wrong is fixed in a new PR. To try a branch on their own computer
(Git Bash; they use `git checkout`, not `git switch`, and each site and port has its own saved
projects): docs/deploy.md, "Testing a PR".
