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
  **Bass**: one note at a time, per step Accent, Slide and Tie. **Drums**: four slots × 16
  steps of recorded hits, each step with repeats, chance, every and ghost. **Drift**: held
  chords, from six plates spelling the key's chord, a chord a bar.
- **Shared by all four**: tempo and swing, the key and scale (the Melody Maker), six patterns
  A–F with a chain (16 cells, each ×1–×8: a song) and the Song dice, a mixer in the rail (Level, Pedals, FX, Solo), the
  pedals (delay, overdrive, reverb, lo-fi) and Chop (a fifth, in the rail: the mix cut in
  time), ambient sounds (rain, waves…, on or off in each pattern), and a limiter on the output.
- Each machine has six sound presets and six pattern presets, with a dice for a random one.
  Projects are kept in IndexedDB, with JSON files and share links, and undo/redo.
- Audio export: loops, stems, a MIDI file and a one-shot. Record a take records what's
  heard.
- Web MIDI notes and MIDI learn. It installs as an app (a PWA) that works offline. A phone
  held sideways gets phone mode; a tablet the Play view (a Simple view key on a computer). The
  computer's Full view is in pieces: the pads and Play, and four boxes (Song, Compose, Sound, Pedals)
  that open one part at a time, each with a back of its own where the cables are.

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
| docs/deploy.md | Deploy (automatic, to /studio2/); Install as an app (PWA); Testing a PR | the workflows, the service worker, the manifest |
| docs/engine.md | Audio engine (live), in `src/audio/liveEngine.ts`; The master switch; Smooth playback | `src/audio/`, a note, the LFO, the limiter, the export engine, what the sound costs |
| docs/synth.md | The shape cards; The pads (PR 127, the plan's item 9); The Synth's rows (Accent, Slide, Noise); Pad settings (the ⋮ popover); The Noise card's pad buttons; Sample a sound; LFO visualizer; Pad and spectrogram colours | the Synth's cards, pads and rows |
| docs/effects.md | Effect switches; The tape pedal (named lo-fi since PR 99); Delay time; Chop; Ambient sounds; A pattern's own pedals and mix | a pedal, Chop, the ambient sounds, a pattern's own pedals and mix |
| docs/rail.md | The views (the big screen, spread around); The machine rail; The rail's mixer; Play and REC, Record a take | the rail, its views, the mixer, Play, REC |
| docs/cables.md | The Full view in pieces; The backs and their cables | what sits where in the Full view, the boxes, the instruments' keys, the backs, a cable |
| docs/bass.md | The Bass machine | Bass |
| docs/drums.md | The Drums machine; Drum variations; Snap | Drums, the kit |
| docs/drift.md | The Drift machine | Drift |
| docs/patterns.md | Patterns A–F; Longer songs; The Song dice; The pattern die; Roll a song; Styles; The transport's display; Sounds and Patterns; Presets (the Sounds box); Tap tempo and Move; Changes at the bar | slots, the chain, presets, dice, Roll a song, styles, Move |
| docs/melody-maker.md | Melody Maker | the Melody Maker |
| docs/midi-and-keys.md | MIDI; MIDI learn; Keyboard shortcuts | MIDI, shortcuts |
| docs/phone.md | Phone mode | phone mode |
| docs/play-view.md | The Play view; The Play view's pages; Design tokens | the Play view, Simple and Full, its pages, the tokens |
| docs/projects.md | Saving / projects; Undo / redo | saving, a saved setting, share links, undo |
| docs/export.md | Export audio | Export audio |
| docs/conventions.md | Code; Themes and colours; Buttons; Bootstrap and assets; Knobs; Layout; Analytics; The About panel; Dead code | the look, a layout, a button, a knob, the counter, About |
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
npm run test:e2e -- --shard=2/3   # build, then one third of them, as one of the Checks' parts
```

The Checks (`.github/workflows/checks.yml`) run on every PR and before a deploy (unless they
passed on that very code: see "Deploy"). Four jobs run side by side: **Type check and unit
tests**, and **Browser tests (1 of 3)**, **(2 of 3)** and **(3 of 3)**. Then **checks**, the
run's one result, passes only if all four did. A run takes about 5 minutes. In detail:
docs/checks.md.
- **Type check:** `tsconfig.json` is lenient on purpose (`strict` and `noImplicitAny` off),
  and it must stay at zero errors.
- **Unit tests** (Vitest, in Node) cover the pure logic. `src/lib/project/testState.ts` builds
  the settings they use (`makeState`, `changeEverything`).
- **Browser tests** (Playwright, Chromium) are in `e2e/app.spec.ts`. They build, serve with
  `vite preview`, then drive the app. An init script records every scheduled note and
  measures the output (`__peakOver`, `__swingOver`); see the file's helpers.
  - The Checks split them into three parts by count, in the file's order, one test at a time
    each (`--shard`, `fullyParallel`, `workers: 1`). So **a test must never rely on one before
    it**.
  - Before the first local run: `npx playwright install chromium`.
- **`@playwright/test` stays at 1.63.** Claude's cloud sessions have only its browser (Chromium
  153) and can't download another. It moves with the major upgrades (item 26).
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
                         dist/sw.js from serviceWorkerSource.js (docs/deploy.md)
src/main.ts, App.vue     createApp + Pinia + the global SCSS; the frame: <DrumSequencer/>,
                         <PwaNotice/>, the phone's "Turn your phone" hint
src/components/
  DrumSequencer.vue      ~7300 lines: nearly all app state, `projectState`, what a MIDI note
                         plays, the panel's LAYOUT, each part in `// X START` / `// X END`
                         sections. It must never read `lfoView`'s or `playView`'s fields in its
                         template (they change 30 times a second)
  PartBoxes.vue, InstrumentKeys.vue, CableBacks.vue, CordShape.vue, CordLights.vue  The Full view
                         from 1200 px: its four boxes and their cord, the instruments' keys beside the
                         pads, the parts' backs and their cables (docs/cables.md)
  modules/*.vue          The cards and pedals: Envelope, Filter, PitchEnv, Noise, FM, Unison,
                         LFOGroup, Delay, Drive, Reverb, Tape; PedalSwitch.vue (docs/synth.md,
                         docs/effects.md, docs/engine.md)
  ShapePad.vue           A card's screen you drag, and the shape cards' styles (docs/synth.md)
  cardViews.ts, spectrumView.ts, hitView.ts  The spectrum behind Filter, the hit behind
                         Envelope (docs/rail.md, "The views")
  SynthStepGrid.vue, StepStrips.vue, PadSettingsPopover.vue, LfoBendMark.vue  The pads, the
                         rows under them, a pad's ⋮ pop-up (docs/synth.md)
  WaveButton, WaveIcon, RandomWaveTile, SampleTile, VelSwitch, PillSwitch, LfoModKnob, Knob,
  KnobGroup, PtSelect, InfoPopover, SectionWrap (.vue)  Panel parts
  BassPads.vue, BassSound.vue                 Bass (docs/bass.md)
  DrumPads.vue, DrumSound.vue, DrumMarks.vue  Drums (docs/drums.md)
  DriftPads.vue, DriftSound.vue, DriftSoundPage.vue, driftTips.ts, DriftXYPad.vue,
  DriftPhonePads.vue, DriftModPage.vue  Drift (docs/drift.md)
  MachineRail.vue, monitorViews.ts, LevelMeter.vue, TransportKeys.vue  The rail (from 1200 px the
                         Full view's Song part), its scope and spectrogram, meters, Play, REC and
                         Roll a song (docs/rail.md);
                         StylePicker.vue, Roll a song's style (docs/patterns.md, "Styles");
                         ChopRow.vue, Chop's row under the machines (docs/effects.md, "Chop");
                         AmbienceRow.vue and the Simple view's AmbienceStrip.vue (docs/effects.md,
                         "Ambient sounds")
  MelodyMaker.vue, MelodyModeSwitch.vue, RollPlayhead.vue, NoteBadge.vue
                         The Melody Maker (docs/melody-maker.md)
  PatternTools.vue, PresetStepper.vue, SongDisplay.vue  Pattern Tools; the headers' preset
                         steppers; the transport's display (docs/patterns.md)
  DiceFace.vue           The die every dice shows (docs/conventions.md, "The die");
                         diceRolls.ts, Roll a song's count, which its dice tumble with
  ProjectControls.vue    The top bar: logo, File menu, name, Save, Undo/Redo; the phone's ☰
                         menu (docs/projects.md, docs/phone.md)
  ShareNotice.vue, ExportDialog.vue  A share link's notice; Export audio (docs/export.md)
  SettingsMenu.vue, ThemeToggle.vue, MidiToolbar.vue  The gear: themes, MIDI
                         (docs/midi-and-keys.md)
  AboutPanel.vue         The About panel: the "?" key, the ☰ menu's About & help; its
                         feedback address and Ko-fi link in src/lib/about.ts (docs/conventions.md)
  PerfReadout.vue        The hidden ?perf readout, with src/lib/perf.ts (docs/checks.md)
  PhoneLayout.vue        Phone mode (docs/phone.md), and with `play` the Play view
                         (docs/play-view.md); MachinePicture.vue, its machines' pictures;
                         TempoDial.vue, the tempo's dial; LfoMoves.vue, what the LFO moves;
                         Stairs.vue, its levels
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
  sample.ts              The recorded sound (docs/synth.md, "Sample a sound")
  crusher.ts, pingPong.ts, tape.ts, reverb/  The pedals' parts (docs/effects.md)
  chop.ts                Chop: the chopper and a bar's plan (docs/effects.md, "Chop")
  ambience.ts, ambienceSounds.ts  Rain, waves...: the loops, made in code (docs/effects.md,
                         "Ambient sounds")
  bass.ts                Bass (docs/bass.md)
  drums.ts, drumKit.ts, drumKitData.ts, drumKitData2.ts  Drums; the kit's data (two
                         files) is GENERATED by scripts/render-drum-kit.mjs (docs/drums.md)
  drift.ts, driftMotion.ts, driftPulse.ts, driftSpin.ts  Drift (docs/drift.md)
  take.ts                Record a take (docs/rail.md)
src/lib/                 Pure logic, unit-tested
  machines/              Each machine's settings, saving, presets and colours: rhythm.ts (the
                         Synth's settings, RHYTHM_DEFAULTS), bass, drums, drift, *Presets.ts,
                         drumColours.ts, mix.ts (FX and Solo), chop.ts (Chop's settings),
                         ambience.ts (the ambient sounds')
  project/               snapshot.ts (settings ↔ snapshot, factory defaults), history.ts
                         (undo), testState.ts (unit tests only)
  presets/, patterns/    The Synth's sounds and patterns and their dice; patterns/slots.ts
                         (A–F, the chain), song.ts (the Song dice), parts.ts (its parts that
                         differ, Copy's Evolve), changes.ts (what changes as a pattern
                         repeats), songClock.ts (the
                         display's clock), move.ts, velocityShapes.ts
  melody/                theory.ts, roll.ts, arp.ts (docs/melody-maker.md)
  styles/                Roll a song's styles: styles.ts (names, loadRecipes), recipes.ts (a
                         chunk of its own), roll.ts (docs/patterns.md, "Styles")
  export/                audio.ts, midi.ts, zip.ts, unzip.ts, names.ts (docs/export.md)
  storage/               IndexedDB (idb), JSON files, namespace.ts (storage names), share.ts
                         (a chunk of its own, with shareDiff.ts and shareBaseD.json, the frozen
                         new project a link is read against: NEVER change it), shareCode.ts,
                         backup.ts (File → Back up all projects, and bringing one back), saveList.ts
                         (the Open lists' stars and search): docs/projects.md
  schema/projectSchema.ts  The project file's check and the v1 → v2 migration
  cables.ts, cord.ts     The backs' sockets and cables, worked out from the front's switches; a
                         cord's curve and spring (docs/cables.md)
  noise/, lfoVisual.ts, lfoPlot.ts, shapeViews.ts, padColour.ts, bassView.ts, driftView.ts,
  tapTempo.ts, tempoKeys.ts, lfoMoves.ts, delaySync.ts, knobDetents.ts, midiLearn.ts, menuAim.ts,
  random.ts, meter.ts,
  analytics.ts           The counter: count(), once a visit (docs/conventions.md, "Analytics")
  themes.ts              The themes each view offers and opens in (docs/conventions.md,
                         "A theme per view")
  viewClock.ts           The views' clock: what moves with the sound draws 30 times a second,
                         not out of sight, nothing at rest (docs/rail.md, "The views' clock")
src/stores/projectStore.ts  Pinia store: the open project's id, name and snapshot
src/composables/         useProjectSync, useUndoHistory, useMidiInput, useMidiLearn, usePwa,
                         usePhoneMode, usePlayView, useTheme, useTakeRecorder,
                         useSampleRecorder, useLfoVisual, usePlayhead, useDriftMotion,
                         useFirstGenerate, useMediaQuery, useCords (the cables' cords, moved a frame
                         at a time), useHoldRepeat (− / + held, the
                         tempo dragged), useAudioRest (the audio suspended
                         after a minute of silence: docs/engine.md, "The audio's rest")
src/assets/styles/       Global SCSS: _bootstrap-custom.scss, _themes.scss, _hardware.scss
                         (the buttons), _sunrise.scss (the light theme's own parts),
                         _drumSequencer.scss... (docs/conventions.md)
src/assets/fonts/        recursive-casual.woff2, Sunrise's type (docs/conventions.md)
public/                  manifest.json, icons/, images/, preview.jpg (a link's preview picture),
                         fonts/Recursive-OFL.txt (the font's licence)
scripts/                 render-drum-kit.mjs, drum-recipes.js, render-preview.mjs,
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
  - Four themes, set by a `theme-*` class on `<html>` (`useTheme.ts`): three dark ones,
    Synthwave (the default), Dark and Analog, and Sunrise, a light one (item 55: rounder, larger
    type in Recursive's Casual letters, paper screens, each machine in its colour;
    `_sunrise.scss`).
  - Each view offers its own (`src/lib/themes.ts`, item 66): the Full view the three dark ones,
    the Simple view all four, opening in Sunrise; phone mode all four. Each view keeps its pick.
  - Colours come from CSS variables set per theme (`_themes.scss`), not from fixed values.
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
  part that's open; narrower, the rail beside the transport and Sound, Effects and Compose as tabs.
  - Cards that change shape with their width use container queries.
  - Switching machines moves nothing: the Step Sequencer card is at least 321 px tall
    (`--steps-h`; 326 px from 1200 px) and from 1200 px Sound, and every part's back, at least 379 px
    (`--part-h`). Raise them if a machine grows.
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
app, 7 December 2026). **The goal**: v2 finished and polished in December 2026, then a break of
about ten months (January to October 2027), then v3. **Launch v2 free on the web before the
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
item 53 PR 172, item 54 PR 173, item 55 PR 174 (Sunrise), item 56 PR 175 (the launch kit).

**Before 57, the maintainer's list after PR 175** ("before we do 57, can you consider
implementing these possible improvements?"; split into items 59–65 in PR 176's chat, checked
against docs/plan.md). Item 59 was PR 176 (the small fixes: the preset list over the pads,
Roll a song's dice tumbling, the Sounds dice mixing waves, the Play view's Random tile and tabs,
Drift's Particle knob and plates following the bar, the display's clock). Item 66 came after,
in the same chat (the maintainer: Sunrise's pads, Sunrise off the Full view, Sunrise and Simple
on tablets), and went first: PR 177 (each view its own theme, the Simple view in Sunrise, its
pads framed keys). The order of 60–65 is Claude's proposal; the maintainer: "the order is fine".
Item 60 was PR 178 (the Simple view for children: a picture for each machine, the rows' brush,
a size cap on wide screens). Item 61 was PR 179 (the Melody Maker's screen fitted to its
notes, its octaves named). Item 63 was PR 180 (parts that differ: the Song dice's B, C and D
each a variation of A's Synth, a new bass line and groove; Copy pressed twice is Evolve). Item
64 was PR 181 (styles for Roll a song: a ▾ joined to its key, eleven styles of 28 flavours picked
by ear, each setting the tempo, swing and scale and steering every die; moods left for later).
Item 65 was PR 182 (Chop, a fifth pedal cutting the whole mix in time: a row of its own under
the rail's machines, Cut, Fill, Every and Depth, picked by ear and from mockups).

**Before 62, the maintainer's list after PR 182** (19 ideas, "before proceeding with the phone
catch-up… feel free to combine"; grouped into items 67–73 in PR 183's chat, checked against
docs/plan.md and the code). The maintainer's numbers are in brackets, as (6b). Claude's
pushback, written into the items: (9) Simple | Full is the only way to find the Simple view on a
computer, so the Full view keeps it in sight (the maintainer's worry, after PR 183: a child on a
tablet tapping Full by mistake, so leaving the Simple view takes its menu); (10) Drift following A–D in a rolled song
is on purpose (each pattern's Synth and Bass play its chord, and Drift plays it with them; four
or eight bars of its own would clash), so no change; (11) the app already has the output limiter
and Normalize, so a master switch is kept only if it wins by ear; (12, 13b) pedals and the mix
per pattern is the biggest change on the list and next to the turned-down "a sound per pattern",
so it's last, if time; (14) a pattern rolled again keeps the instruments' sounds, which are one
for the whole song. Item 67 was PR 184 (the small fixes: the Keys page, "instrument" on
screen, the LFO's target Filter on a new project, the style list on top of Pattern Tools). Item
68 was PR 185 (the Crack, a Snap switch on each Drums slot, MASTER on the Effects card; Shimmer
dropped by ear). Item 69 was PR 188 (Roll a song, round 2, picked by ear: each style's rows,
Drift under the others, Repetitive songs for house, techno and trance, the Song dice around the
pattern showing, a die on its key; intros in other forms wait for item 70).

**After PR 188, the maintainer's 26 notes** ("Please review, make recommendations, and push back
… bundled … worked into the current Planned work"; Claude's review page "Ephemeral Wave: your
notes after PR 188", each note checked on the code and the built app, 17 December 2026; their
numbers are written "note N"). The maintainer's answers: the order below ("The order is good");
Trap & witch house kept as it is ("one of the better ones"); House, Techno and Trance merged as
**Club**; moods later (still a Maybe); Undo after a delete and Back up all projects, as Claude
recommended; note 2's phone a Pixel; Every on Bass's pads too ("yes, add Every to Bass too").
Claude's pushback, agreed: Drift's Strike stays (note 7), no forced landscape on an iPad (note
9), IDM kept apart from the dance styles (note 23)
(docs/plan.md, "Decided in the review after PR 188"). Item 74 was PR 189 (the fixes: a delete
wiping the next project opened, asking before work is lost, Undo, Back up, a phone's screen
turning off while playing, the layout notes, https, the ?perf readout). Note 18 (an older iPad
crackling) waited for that readout's numbers (PR 201, "Smooth playback"). Item 70 was PR 190
(patterns E and F, look B of three mockups, "lit keys": six slots each in a colour of its own,
E the intro slot of a rolled song, Drift following six bars). Item 75 was PR 191 (Every on the
Synth's and Bass's pads, look 1 of three mockups: squares along the pad's foot; Chop in the
song, look B: a third row on each chain cell; At change as Chop Every's fifth step). Item 76 was
PR 192 (Roll a song, round 3, picked by ear: Club, Glitch, Horror, Beach, Boss battle and
Underwater level among eleven styles, 37 flavours; turns, Snap, Strike, intros and Chop as an
emphasis in some songs; D's fill on its last bar). Item 71 was PR 193 (the Full view, round 2,
from three mockups each: Play lit in the LEDs' green; the instrument named big in its colour with
its picture over the pads and Sound; the display as BAR · TIME · KEY; the header steady; ON / OFF
by each treadle; a Simple view key, and the Full view only in the Simple view's ☰ menu; the ⋮ on
hover; the tabs a ribbon; the display on top at 720–1199 px; a narrow view's rows under each
eight pads; and the maintainer's addition, the Simple view's FX page with the lo-fi deck under
the three pedals). Item 72 was PR 194 (the Simple view, round 2, from three mockups each: the ☰
menu a home screen of coloured icons; no level strip over Sound; the beats framed; Drums sideways
in two lines of eight; each page ringed in its machine's colour; Sunrise's Drift tinted; Drift's
Sound page side by side without Tone and Level; what the LFO moves shown moving; tempo held,
dragged and a dial, swing in 5 % steps, phone mode too; no Strike on Drift's Simple pads). Item
62 was PR 195 (the phone catches up; the maintainer: "the phone view does NOT have to have all the
various options that the full desktop version has … Don't overload with options, make it as
simple and as musical and as fun as possible"; picks 1B 2B 3 yes: Roll a song in phone mode's top
bar, A–F and a Song key on its Pads page, the Pattern stepper in Edit, nothing else of the song
on the phone; the Simple view's Song key and a Song sheet that builds with a brush; the export
engine and its dialog split off the main chunk first: docs/plan.md, "Decided in item 62"). Item
73 was PR 196 (a pattern's own pedals and mix, picked from mockups and by ear: JUST B on the
Effects card, the Simple view's key, the phone's SONG | JUST B; switched at the bar in both
engines, the tails ringing on; Roll a song's intros none, light or bold, its breakdowns and
builds none or light, the levels even: docs/plan.md, "Decided in item 73").

**After PR 196, the maintainer's ten notes** ("quick notes I make while playing with the app";
Claude's review page "Ephemeral Wave: your notes after PR 196", each checked on the built app,
22 December 2026; the maintainer: "yes" to the four items, their order, and the drop as Claude
read it; the rest as Claude recommended: docs/plan.md, "Decided in the review after PR 196").
Claude's pushback, agreed: albums wait for v3 (a Maybe), stars first; no short link from a
server; a word seed isn't a share link; Snap evened in Snap itself; Chop's gentler cut beside
Scatter, not instead of it; jumps at the bar line, not a timeline. Item 77 was PR 197 (the fixes:
Analog's page brown below the app, the Scale list's scroll bars, the Simple view's ☰ menu).
Item 78 was PR 198 (saves and sharing: a ☆ on each save, starred first, ★ Starred and a search
box; share links as their changes from a frozen new project, 28 % shorter, old links still open).
Item 79 was PR 199 (sounds, picked by ear: Chop's Skip and Spread beside Scatter; the Sizzle in
the kit; Snap evened, each hit as loud as without it; the song's crash, a cymbal mark on each
chain cell; the drop in Roll a song, slot F after a build, its bass note sliding down under the
Sizzle). Item 80 was PR 200 (picked from three mockups each: the Simple view's levels as Stairs;
jumps in the song, the Full view's display strip lifting the part under the mouse and the Song
sheet's ▶ on each cell; playing, at the next bar line; stopped, where Play starts; none on the
phone). Then, before item 57, **Smooth playback** was PR 201 (the maintainer's older iPad,
crackling: what's off leaves the graph, Pulse and Drift made cheaper, fewer frames on a slow
screen, ?perf showing the sound lost).

**After PR 200, the maintainer's six notes** (numbered 1, 2, 3, 5, 6, 7; "quick notes I make while
playing with the app"; Claude's review page "Ephemeral Wave: your notes after PR 200", each
checked on the built app, 22 December 2026; the maintainer: "yes" to items 81–83 in this order;
the rest as Claude recommended: docs/plan.md, "Decided in the review after PR 200"). The vocal
melody maker (note 2) is v3's, starting with clips to listen to; no short link from a server; no
fill or layer button. Claude advised that this be the last round before the launch, new notes
going to v3. Item 81 was PR 203 (saves you can't lose: Import file brings a whole backup back,
"Saved in this browser only" with Back up in every Open list, one reminder at ten saves). Item 82
was PRs 204 and 205 (songs that keep changing, picked by ear: two of Roll a song's songs in three
change as their patterns repeat, one in six is shorter, no pattern for 8 bars in one go; then the
ambient sounds, look A of two mockups: rain, waves, crickets, wind and thunder, a key each over the
pattern keys for the pattern showing, one Level, soft by default; the Simple view's on its FX page).
Item 83 was PR 206 (the Full view in pieces, after three rounds of mockups; the maintainer: "Let's do
H … incorporate a "full" cables back like G offers": the pads and Play in one piece, four boxes that
open one part at a time, a back for each part and all four at once, whose cables are the front's own
switches; nothing under 1200 px but the gaps, and none of it in the Simple view or on the phone:
docs/cables.md).

Next, in this order:

57. **A quick tour, if time** (it points at item 83's layout): five steps (Play, roll a
    song, a pad, a sound, export), lighting one control at a time, built on the Generate hint (which
    now shows only once Compose is opened). The
    ten lessons come in v3 (they need the final layout, and a kids edition would rewrite them).
58. **Notes for coming back**: how to run, deploy and check the FTP certificate; Node 24 in the
    Checks and the deploy (Node 22's support ends in April 2027; the app's dependencies stay as
    they are, so it isn't item 26); security alerts on. The stopping point.

Then the launch (the maintainer's posts), and the break; v3 from about November 2027, chosen by
the break's data (docs/plan.md, "After the December plan: v3").

Put off after PR 161 (the maintainer's call; ask before starting one; in full in docs/plan.md,
"Put off"): **44**, load a sound from a file (the Sample strip or a Drums slot; the first to bring
back); **45**, Import patterns from another project; **26**, the
major-version upgrades (Vite 8, Pinia 4, Vitest 5, Playwright), last, or sooner if Vite 7 stops getting fixes or `npm audit` needs a new major.

## Testing a PR

Pushing a branch or opening a PR changes nothing on the website; the Checks' result shows on
the PR page. **Merging a PR into `main` deploys it to `/studio2/`**, usually within a minute
(see "Deploy"), so the maintainer usually tests by merging, then opening
https://www.ephemeralwave.com/studio2/ and clicking Reload when "A new version of the app is
ready" shows; something wrong is fixed in a new PR. To try a branch on their own computer
(Git Bash; they use `git checkout`, not `git switch`, and each site and port has its own saved
projects): docs/deploy.md, "Testing a PR".
