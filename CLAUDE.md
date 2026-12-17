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
- **Shared by all four**: tempo and swing, the key and scale (the Melody Maker), four patterns
  A–D with a chain (16 cells, each ×1–×8: a song) and the Song dice, a mixer in the rail (Level, Pedals, FX, Solo), the
  pedals (delay, overdrive, reverb, lo-fi) and Chop (a fifth, in the rail: the mix cut in
  time), and a limiter on the output.
- Each machine has six sound presets and six pattern presets, with a dice for a random one.
  Projects are kept in IndexedDB, with JSON files and share links, and undo/redo.
- Audio export: loops, stems, a MIDI file and a one-shot. Record a take records what's
  heard.
- Web MIDI notes and MIDI learn. It installs as an app (a PWA) that works offline. A phone
  held sideways gets phone mode; a tablet the Play view (Simple | Full on a computer).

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
| docs/engine.md | Audio engine (live), in `src/audio/liveEngine.ts`; The master switch | `src/audio/`, a note, the LFO, the limiter, the export engine |
| docs/synth.md | The shape cards; The pads (PR 127, the plan's item 9); The Synth's rows (Accent, Slide, Noise); Pad settings (the ⋮ popover); The Noise card's pad buttons; Sample a sound; LFO visualizer; Pad and spectrogram colours | the Synth's cards, pads and rows |
| docs/effects.md | Effect switches; The tape pedal (named lo-fi since PR 99); Delay time; Chop | a pedal, Chop |
| docs/rail.md | The views (the big screen, spread around); The machine rail; The rail's mixer; Play and REC, Record a take | the rail, its views, the mixer, Play, REC |
| docs/bass.md | The Bass machine | Bass |
| docs/drums.md | The Drums machine; Drum variations; Snap | Drums, the kit |
| docs/drift.md | The Drift machine | Drift |
| docs/patterns.md | Patterns A–D; Longer songs; The Song dice; The pattern die; Roll a song; Styles; The transport's display; Sounds and Patterns; Presets (the Sounds box); Tap tempo and Move; Changes at the bar | slots, the chain, presets, dice, Roll a song, styles, Move |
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
  DrumSequencer.vue      ~5300 lines: nearly all app state, `projectState`, what a MIDI note
                         plays, the panel's LAYOUT, each part in `// X START` / `// X END`
                         sections. It must never read `lfoView`'s or `playView`'s fields in its
                         template (they change 30 times a second)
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
  MachineRail.vue, monitorViews.ts, LevelMeter.vue, TransportKeys.vue  The rail, its scope
                         and spectrogram, meters, Play, REC and Roll a song (docs/rail.md);
                         StylePicker.vue, Roll a song's style (docs/patterns.md, "Styles");
                         ChopRow.vue, Chop's row under the machines (docs/effects.md, "Chop")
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
                         (docs/play-view.md); MachinePicture.vue, its machines' pictures
src/audio/               The sound, for both engines (docs/engine.md unless named)
  liveEngine.ts          The live engine (`useLiveEngine`)
  export/                scheduleStepSequencer.ts (the export engine), exportFiles.ts (the
                         dialog's files, renderHit), encodeWav.ts
  note.ts, ticker.ts, synthHelpers.ts, waves.ts, pitchEnv.ts, filterEnv.ts, fm.ts,
  unison.ts, velocity.ts, ratchet.ts, lfo.ts, limiter.ts  The Synth's voice and the engines' parts
  master.ts              The master switch, before the limiter (docs/engine.md)
  accent.ts              The Synth's Accent and Slide (docs/synth.md, "The Synth's rows")
  sample.ts              The recorded sound (docs/synth.md, "Sample a sound")
  crusher.ts, pingPong.ts, tape.ts, reverb/  The pedals' parts (docs/effects.md)
  chop.ts                Chop: the chopper and a bar's plan (docs/effects.md, "Chop")
  bass.ts                Bass (docs/bass.md)
  drums.ts, drumKit.ts, drumKitData.ts  Drums; the kit's data is GENERATED by
                         scripts/render-drum-kit.mjs (docs/drums.md)
  drift.ts, driftMotion.ts, driftPulse.ts, driftSpin.ts  Drift (docs/drift.md)
  take.ts                Record a take (docs/rail.md)
src/lib/                 Pure logic, unit-tested
  machines/              Each machine's settings, saving, presets and colours: rhythm.ts (the
                         Synth's settings, RHYTHM_DEFAULTS), bass, drums, drift, *Presets.ts,
                         drumColours.ts, mix.ts (FX and Solo), chop.ts (Chop's settings)
  project/               snapshot.ts (settings ↔ snapshot, factory defaults), history.ts
                         (undo), testState.ts (unit tests only)
  presets/, patterns/    The Synth's sounds and patterns and their dice; patterns/slots.ts
                         (A–D, the chain), song.ts (the Song dice), parts.ts (its parts that
                         differ, Copy's Evolve), songClock.ts (the
                         display's clock), move.ts, velocityShapes.ts
  melody/                theory.ts, roll.ts, arp.ts (docs/melody-maker.md)
  styles/                Roll a song's styles: styles.ts (names, loadRecipes), recipes.ts (a
                         chunk of its own), roll.ts (docs/patterns.md, "Styles")
  export/                audio.ts, midi.ts, zip.ts, names.ts (docs/export.md)
  storage/               IndexedDB (idb), JSON files, namespace.ts (storage names), share.ts,
                         backup.ts (File → Back up all projects: docs/projects.md)
  schema/projectSchema.ts  The project file's check and the v1 → v2 migration
  noise/, lfoVisual.ts, lfoPlot.ts, shapeViews.ts, padColour.ts, bassView.ts, driftView.ts,
  tapTempo.ts, delaySync.ts, knobDetents.ts, midiLearn.ts, menuAim.ts, random.ts, meter.ts,
  analytics.ts           The counter: count(), once a visit (docs/conventions.md, "Analytics")
  themes.ts              The themes each view offers and opens in (docs/conventions.md,
                         "A theme per view")
  viewClock.ts           The views' clock: what moves with the sound draws 30 times a second,
                         not out of sight, nothing at rest (docs/rail.md, "The views' clock")
src/stores/projectStore.ts  Pinia store: the open project's id, name and snapshot
src/composables/         useProjectSync, useUndoHistory, useMidiInput, useMidiLearn, usePwa,
                         usePhoneMode, usePlayView, useTheme, useTakeRecorder,
                         useSampleRecorder, useLfoVisual, usePlayhead, useDriftMotion,
                         useFirstGenerate, useMediaQuery, useAudioRest (the audio suspended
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
- **Layout**: one piece of hardware that fills its frame: a CSS grid (`.ds-grid`, the `LAYOUT`
  sections of `DrumSequencer.vue`).
  - Cards that change shape with their width use container queries.
  - Switching machines moves nothing: the Step Sequencer card is at least 321 px tall
    (`--steps-h`) and from 1200 px Sound at least 763 px (`--sound-h`). Raise them if a
    machine grows.
  - Check a layout change at 1600, 1280, 1024, 820 and 390 px against the build before it:
    columns end on one line, as on a piece of hardware.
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
crackling) waits for that readout's numbers (the Maybe "Smooth playback").

Next, in this order:

70. **Patterns E and F, a colour each** (7): six slots, each in a colour of its own on its key,
    its chain cells and the display. Saved as six (an older project's E and F empty); the chain,
    Copy and Evolve, the dice, Roll a song's forms and MIDI take them; the transport card, the
    rail and the Simple view keep their size (mockups at the five widths and tablet sizes).
    Before the Full view's round, so its mockups have six to place. **E is the intro slot**
    (item 69's audition, the maintainer's "Intros: A + B + C", "Intro slot: wait"): rolled songs
    in every form may open with an intro there (the main stripped to two or three instruments,
    the drums alone, or instruments coming in one by one), some and not all; the pattern die
    rolls it as the intro.
75. **Every on the Synth's and Bass's pads, and Chop in the song** (notes 4 and 6): mockups
    first. (4) **Every**, the Drums' five (every bar, bar 1 or 2 of every 2, bar 1 or 4 of every
    4), in a pad's ⋮ menu, marked on the pad as Drums marks it; both engines, the MIDI file,
    saving (an older project: every bar). On Bass's pads too (the maintainer's yes: a bass note
    only on the 4th bar, a turn before the loop repeats). (6) **Chop in the song**: A, Chop
    marks on the chain's cells, Chop playing only in the cells marked (a cell, not a pattern, as
    a pattern can repeat with Chop and without); B, a Fill "at each change", on the last bar
    before the chain moves to another pattern and on the song's last. Saved, both engines, the
    stems still adding up.
76. **Roll a song, round 3** (notes 21, 23, 25 and 7): an audition page first, picked by ear, as
    item 64's. Still eleven styles, three new: Ambient; **Synthwave & synth-pop** (the two 80s
    styles as one); **Club** (House, Techno and Trance as one: Deep, Acid, Driving, Hypnotic,
    Industrial, Uplifting, Progressive); Drum and bass; **Glitch** (IDM with new flavours: it
    has one left, Warm, so every IDM roll sounds alike, note 21; Hyperpop joins it); Trap & witch
    house, as it is; Lo-fi hip-hop & trip hop; **Horror** (new: Haunted, Slasher, Dream);
    **Beach** (new: Ska, Reggae, Dub); **Boss battle** (Video game renamed, its saved id `game`
    kept: Boss, Chip boss, Final boss; Adventure retires or comes back by ear); **Underwater
    level** (new: Lagoon, Coral, Deep sea, written fresh, never any game's tune). A saved
    project's old style ids lead to the new ones. More rhythms, riffs and sounds in every
    flavour, and what's new used: E as the intro, Every, Chop in the song, Drift's Strike, Snap.
    After 70 and 75, so it can use them; before the visual rounds, as Roll a song is what a
    beginner tries first. Moods later.
71. **The Full view, round 2** (2, 3, 5, 8, 9, 18): mockups first, two or three ways each, at
    the five widths. (2) **Play easy to find** (bigger, a place or a glow of its own, within "one
    accent, one job"). (5) **The instruments as the top-level places they are** (a heading, the
    one picked named over the pads and Sound, tabs, or the rail's strips bigger). (3) The
    transport's display balanced: its headings (BAR, TIME, the key) on one line, the gap closed.
    (18) **The Step Sequencer's header steady**: what two or more instruments share keeps one
    place, as Reset does; an instrument's own controls have a place of their own. (8) **The
    pedals' footswitches say they turn a pedal on and off** (a word on the pedal, as a real one's
    ON / BYPASS, or a hint while all are off; no redesign), the Simple view's FX page too.
    (9) **Simple | Full one-way easy**: from the Full view, Simple stays in sight (on a computer
    it's the only way to find it); in the Simple view, Full goes into its ☰ menu or the gear, so
    a child on a tablet can't leave it by a stray tap (the maintainer, after PR 183), and back
    to Simple is always one tap. Not the File menu (it's the project's). Mocked. From the notes
    after PR 188: (note 5) a Synth or Bass pad's ⋮ only on hover on a computer, as Drums' (on a
    touch screen, on lit pads); (note 14) the Sound, Effects and Compose tabs under 1200 px
    looking like the hardware switches, the picked one lit; (note 15) the top section at 1024 px
    (an empty band over Volume, Tempo and Swing while the rail is squeezed); (note 24) on a
    narrow Full view, pads 1–8 with their Accent, Slide and Noise rows, then 9–16 with theirs;
    (note 22) every mockup also photographed as colour blindness sees it.
72. **The Simple view, round 2** (6a–6g): mockups first, in Sunrise and a dark theme, at tablet
    sizes. (6a) The ☰ menu: bigger icons, a size cap as the view has, its × where the ☰ was.
    (6b, 6c) Sunrise's contrast: Drift's lit plates, the graphs on Drift's Sound and Mod pages,
    the Synth's Sound page's labels, none fading into the paper. (6b) **Drift's Sound page
    redesigned** for the Simple view: fewer controls on show, the space used. (6d, 6g) **The
    pages' backgrounds**: FX and Key not bare white, and the instrument's colour (Synth blue, Bass
    yellow, Drums salmon, Drift mint) behind its pages, so it's clear whose they are. (6e) What
    the LFO moves shown moving (its target named, the target's control drawn). (6f, note 10)
    **Shorter drum pads** in Sunrise's look (sideways on an iPad each is about 20 × 130 px:
    eight at a time, or shorter rows). From the notes after PR 188: (note 8) the level strip
    over Sound, wider for "Drums" than "Synth", gone on a tablet (the cards on the left have the
    same LED and slider; the phone keeps it); (note 17) **faster tempo and swing**: hold to
    repeat, speeding up, drag on the number, tap it for common tempos, swing in 5 % steps (phone
    mode has the same buttons, so it gets them too); (note 19) **pads 1, 5, 9 and 13 stand out**
    (the first column is the beat: a darker column, a bolder number, or a beat number per row);
    (note 7) Drift's page without Strike and Oct ↑ (the Full view keeps them); (note 22) photos
    as colour blindness sees them.
62. **The phone catches up, and songs in the Play view** (the maintainer's "review the mobile
    version", and 6h): phone mode has no patterns, chain, Song dice, Roll a song or Chop, and
    the Simple view's Song box can't build a chain, nor go back to it once a pattern is picked
    (only the Full view's Chain key can). Audit what else the desktop gained since item 42;
    mockups at the four phone sizes and a tablet's; one PR, as both are `PhoneLayout.vue`.
    Moved here after PR 179 (the maintainer: "skip The phone catches up for now and come back
    to it later", just before 57). The faster tempo and swing come from item 72 (note 17).
73. **Pedals and the mix per pattern, if time; else v3** (12, 13b): a pattern can have pedals
    (on or off, and their settings) and a mix (Level, Pedals, FX) of its own, opt-in (the song's
    otherwise), switched at the bar in both engines with the tails carrying on, saved per slot,
    and used by Roll a song's intros and breakdowns. The first part of the Maybe "sound moves per
    pattern"; never the instruments' sounds (turned down: docs/plan.md, item 45). The phone and
    the Simple view edit the pattern showing.
57. **A quick tour, if time**: five steps (Play, roll a song, a pad, a sound, export), lighting
    one control at a time, built on the Generate hint. The ten lessons come in v3 (they need the
    final layout, and a kids edition would rewrite them).
58. **Notes for coming back**: how to run, deploy and check the FTP certificate; Node 24 in the
    Checks and the deploy (Node 22's support ends in April 2027; the app's dependencies stay as
    they are, so it isn't item 26); security alerts on. The stopping point.

Then the launch (the maintainer's posts), and the break; v3 from about November 2027, chosen by
the break's data (docs/plan.md, "After the December plan: v3").

Put off after PR 161 (the maintainer's call; ask before starting one; in full in docs/plan.md,
"Put off"): **44**, load a sound from a file (the Sample strip or a Drums slot); **45**, Import
patterns from another project; **26**, the major-version upgrades (Vite 8, Pinia 4, Vitest 5,
Playwright), last, or sooner if Vite 7 stops getting fixes or `npm audit` needs a new major.

## Testing a PR

Pushing a branch or opening a PR changes nothing on the website; the Checks' result shows on
the PR page. **Merging a PR into `main` deploys it to `/studio2/`**, usually within a minute
(see "Deploy"), so the maintainer usually tests by merging, then opening
https://www.ephemeralwave.com/studio2/ and clicking Reload when "A new version of the app is
ready" shows; something wrong is fixed in a new PR. To try a branch on their own computer
(Git Bash; they use `git checkout`, not `git switch`, and each site and port has its own saved
projects): docs/deploy.md, "Testing a PR".
