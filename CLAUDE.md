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
  A–D with a chain and the Song dice, a mixer in the rail (Level, Pedals, FX, Solo), the
  pedals (delay, overdrive, reverb, lo-fi), and a limiter on the output.
- Each machine has six sound presets and six pattern presets, with a dice for a random one.
  Projects are kept in IndexedDB, with JSON files and share links, and undo/redo.
- Audio export: loops, stems, a MIDI file and a one-shot. Record a take records what's
  heard.
- Web MIDI notes and MIDI learn. It installs as an app (a PWA) that works offline. A phone
  held sideways gets phone mode.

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
| docs/checks.md | Commands | tests, the Checks, the build, dependencies |
| docs/deploy.md | Deploy (automatic, to /studio2/); Install as an app (PWA); Testing a PR | the workflows, the service worker, the manifest |
| docs/engine.md | Audio engine (live), in `src/audio/liveEngine.ts` | `src/audio/`, a note, the LFO, the limiter, the export engine |
| docs/synth.md | The shape cards; The pads (PR 127, the plan's item 9); The Synth's rows (Accent, Slide, Noise); Pad settings (the ⋮ popover); The Noise card's pad buttons; Sample a sound; LFO visualizer; Pad and spectrogram colours | the Synth's cards, pads and rows |
| docs/effects.md | Effect switches; The tape pedal (named lo-fi since PR 99); Delay time | a pedal |
| docs/rail.md | The views (the big screen, spread around); The machine rail; The rail's mixer; Play and REC, Record a take | the rail, its views, the mixer, Play, REC |
| docs/bass.md | The Bass machine | Bass |
| docs/drums.md | The Drums machine; Drum variations | Drums, the kit |
| docs/drift.md | The Drift machine | Drift |
| docs/patterns.md | Patterns A–D; The Song dice; Sounds and Patterns; Presets (the Sounds box); Tap tempo and Move; Changes at the bar | slots, the chain, presets, dice, Move |
| docs/melody-maker.md | Melody Maker | the Melody Maker |
| docs/midi-and-keys.md | MIDI; MIDI learn; Keyboard shortcuts | MIDI, shortcuts |
| docs/phone.md | Phone mode | phone mode |
| docs/projects.md | Saving / projects; Undo / redo | saving, a saved setting, share links, undo |
| docs/export.md | Export audio | Export audio |
| docs/conventions.md | Code; Themes and colours; Buttons; Bootstrap and assets; Knobs; Layout; Analytics; Dead code | the look, a layout, a button, a knob |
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
- The build adds the Google Analytics tag (`build-plugins/googleAnalytics.js`), so `npm run
  dev` sends nothing. The browser tests stub it out.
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
index.html               Entry HTML (the build adds the Google Analytics tag)
build-plugins/           Vite plugins, builds only: googleAnalytics.js; serviceWorker.js writes
                         dist/sw.js from serviceWorkerSource.js (docs/deploy.md)
src/main.ts, App.vue     createApp + Pinia + the global SCSS; the frame: <DrumSequencer/>,
                         <PwaNotice/>, the phone's "Turn your phone" hint
src/components/
  DrumSequencer.vue      ~5300 lines: nearly all app state, `projectState`, what a MIDI note
                         plays, the panel's LAYOUT, each part in `// X START` / `// X END`
                         sections. It must never read `lfoView`'s or `playView`'s fields in its
                         template (they change every frame)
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
  DriftPads.vue, DriftSound.vue, DriftXYPad.vue, DriftPhonePads.vue, DriftModPage.vue
                         Drift (docs/drift.md)
  MachineRail.vue, monitorViews.ts, LevelMeter.vue, TransportKeys.vue  The rail, its scope
                         and spectrogram, meters, Play and REC (docs/rail.md)
  MelodyMaker.vue, MelodyModeSwitch.vue, RollPlayhead.vue, NoteBadge.vue
                         The Melody Maker (docs/melody-maker.md)
  PatternTools.vue, PresetButtons.vue  Pattern Tools; the preset boxes (docs/patterns.md)
  ProjectControls.vue    The top bar: logo, File menu, name, Save, Undo/Redo; the phone's ☰
                         menu (docs/projects.md, docs/phone.md)
  ShareNotice.vue, ExportDialog.vue  A share link's notice; Export audio (docs/export.md)
  SettingsMenu.vue, ThemeToggle.vue, MidiToolbar.vue  The gear: themes, MIDI
                         (docs/midi-and-keys.md)
  PhoneLayout.vue        Phone mode (docs/phone.md)
src/audio/               The sound, for both engines (docs/engine.md unless named)
  liveEngine.ts          The live engine (`useLiveEngine`)
  export/                scheduleStepSequencer.ts (the export engine), exportFiles.ts (the
                         dialog's files, renderHit), encodeWav.ts
  note.ts, ticker.ts, synthHelpers.ts, waves.ts, pitchEnv.ts, filterEnv.ts, fm.ts,
  unison.ts, velocity.ts, ratchet.ts, lfo.ts, limiter.ts  The Synth's voice and the engines' parts
  accent.ts              The Synth's Accent and Slide (docs/synth.md, "The Synth's rows")
  sample.ts              The recorded sound (docs/synth.md, "Sample a sound")
  crusher.ts, pingPong.ts, tape.ts, reverb/  The pedals' parts (docs/effects.md)
  bass.ts                Bass (docs/bass.md)
  drums.ts, drumKit.ts, drumKitData.ts  Drums; the kit's data is GENERATED by
                         scripts/render-drum-kit.mjs (docs/drums.md)
  drift.ts, driftMotion.ts, driftPulse.ts, driftSpin.ts  Drift (docs/drift.md)
  take.ts                Record a take (docs/rail.md)
src/lib/                 Pure logic, unit-tested
  machines/              Each machine's settings, saving, presets and colours: rhythm.ts (the
                         Synth's settings, RHYTHM_DEFAULTS), bass, drums, drift, *Presets.ts,
                         drumColours.ts, mix.ts (FX and Solo)
  project/               snapshot.ts (settings ↔ snapshot, factory defaults), history.ts
                         (undo), testState.ts (unit tests only)
  presets/, patterns/    The Synth's sounds and patterns and their dice; patterns/slots.ts
                         (A–D, the chain), song.ts (the Song dice), move.ts, velocityShapes.ts
  melody/                theory.ts, roll.ts, arp.ts (docs/melody-maker.md)
  export/                audio.ts, midi.ts, zip.ts, names.ts (docs/export.md)
  storage/               IndexedDB (idb), JSON files, namespace.ts (storage names), share.ts
  schema/projectSchema.ts  The project file's check and the v1 → v2 migration
  noise/, lfoVisual.ts, lfoPlot.ts, shapeViews.ts, padColour.ts, bassView.ts, driftView.ts,
  tapTempo.ts, delaySync.ts, knobDetents.ts, midiLearn.ts, menuAim.ts, random.ts, meter.ts
src/stores/projectStore.ts  Pinia store: the open project's id, name and snapshot
src/composables/         useProjectSync, useUndoHistory, useMidiInput, useMidiLearn, usePwa,
                         usePhoneMode, useTheme, useTakeRecorder, useSampleRecorder,
                         useLfoVisual, usePlayhead, useDriftMotion, useFirstGenerate,
                         useMediaQuery
src/assets/styles/       Global SCSS: _bootstrap-custom.scss, _themes.scss, _hardware.scss
                         (the buttons), _drumSequencer.scss... (docs/conventions.md)
public/                  manifest.json, icons/, images/
scripts/                 render-drum-kit.mjs, drum-recipes.js, the audition pages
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
  - Three dark themes, Synthwave (the default), Dark and Analog, set by a `theme-*` class on
    `<html>` (`useTheme.ts`).
  - Colours come from CSS variables set per theme (`_themes.scss`), not from fixed values.
  - In a scoped `<style>`, write `.theme-analog .x`.
- **One accent, one job**:
  - The theme's accent is for what makes something: Generate, Save and the Random wave tile.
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
- **Analytics**: `trackEvent(name, params)` calls `window.gtag`, which is missing under
  `npm run dev`. There are copies of the helper in DrumSequencer and ProjectControls.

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
there's time); item 46 was PR 163, item 47 PR 164.

Next, in this order:

48. **Small fixes**: the Sample strip's picture no longer jumps while Length turns (the
    maintainer's 8: no readout while turning; the picture shows the cut, the knob's title and
    screen-reader text keep the value); the Generate hint's glow costs about 8 % CPU at rest
    (1 % without it); the logo (a 441 kB PNG shown 44 px tall) a small file; unused files gone
    (`public/images/circleWave.gif` and `retroSpeaker.gif`, 1.8 MB uploaded on every deploy;
    `_sequencer.scss`, `_keyboard.scss`); link previews (`og:` tags and an image); an iPhone's
    silent switch not muting the app (`navigator.audioSession.type = 'playback'`, Safari 17+);
    a resting picture on the rail's scope and spectrogram (empty strips at a first visit look
    broken). The maintainer's 7 (the presets' caption moving with Bass's shorter name) goes with
    item 50, which moves the presets.
49. **Patterns and dice use the rows** (the maintainer's 9): the Synth's six patterns and its
    dice get Accent (the downbeats or the idea's strongest hits), the odd Slide into a higher
    note, and noise steps (backbeat or offbeats): a pattern says where noise goes, the sound (the
    Noise card) whether, so a pattern doesn't turn the Noise card on. The Drums' dice and some of
    its patterns get a ×2 or ×3 hat roll before a beat, a snare roll at a bar's end, Ghost
    snares, and now and then a crash on bar 1 of 4. Not Chance in the dice (a random pattern
    with random hits on top doesn't loop as heard). Bass's already use Accent, Slide and Tie.
    Claude can't hear: after the deploy the maintainer listens to ten rolls of each.
50. **The dice stand out, and the presets go where they act** (the maintainer's 5, and the
    maintainer's idea after PR 162, which Claude agreed with; mockups first, two or three layouts
    at 1600, 1280, 1024, 820 and 390): **one look for every dice** (an ivory die with pips, ringed
    in the accent, tumbling when rolled; PR 93's rule: the accent is for what makes something),
    and nothing that isn't a dice looks like one; **only dice roll** (the other "Random" buttons
    renamed or folded in: Step Fills', Humanize's, the Pitch card's; "Random" means seven things
    today); **Roll a song**, a bigger dice near Play: every machine's sound and pattern, then the
    Song dice's song from them, in one press (a newcomer's one-click track). **The presets move
    out of the transport card**: a machine's Sound presets into the Sound section's header and
    its Pattern presets into the Step Sequencer's header, each the app's stepper (◂ name ▸, the
    name opening the list, as Scale's and the phone's; not a dropdown) with its dice beside it,
    where twelve buttons sat; the transport keeps what's global (Tempo, Swing, Volume; the room
    the boxes leave is for the mockups to fill, perhaps Roll a song or a display of the bar and
    the chain's cell). The phone already works this way. It ends the maintainer's 7, and replaces
    "Decided after PR 73" (docs/plan.md).
51. **The Play view: the Simple view on the desktop, and the tablet layout** (mockups first,
    then two or three PRs; the month's main piece). An iPad gets the desktop layout with tabs:
    held sideways (1180 × 820) the page is 1,449 px tall, so the first screen ends at the Sound
    tabs, with 26 px mini knobs where a finger wants 44. Built from phone mode's parts:
    landscape first (the pads on the left, the machine's page on the right, Play and the big dice
    always in view), stacked when upright; the default on tablets, **Simple | Full** in the
    desktop's top bar (remembered), phone mode its small sibling. With design tokens from its
    first line (a type scale with nothing under 10 px: 114 of the desktop's 255 pieces of text
    are under it today, 26 sizes at once; spacing, three radii, three elevations, colours in OKLCH
    with `color-mix()`); the Full view comes onto them in v3. For every beginner: a pad tapped
    while stopped plays its sound, icons over words, Undo always in view. The advanced controls
    stay in the Full view only (Wave ↔ particle and its Drops, REV's swells, Pulse's 1/32, PHONE,
    the XY scope, Keep as drum, MIDI learn, Strike and Lift, drum Chance and Every, Pattern
    Tools). Mockups at 1180 × 820, 1133 × 744, 820 × 1180, 1366 × 1024 and 1600.
52. **Drift's Sound section** (the maintainer's 6; mockups first, two or three layouts, the same
    size as today): rebuilt from the Synth's cards' parts: **Chord** (Octave and Voicing, a small
    screen of the voiced notes), **Swarm** (its screen, with Voices, Drift, Wave and Wave ↔
    particle as a fourth knob), **Fades** (an envelope in bars to drag, as the Envelope card's:
    Attack, Release), **Movement** (the X/Y pad with Motion, and Pulse with a screen of its gate
    or duck over a bar, as the LFO card draws its wave); Drops' keys only while Drops is picked.
    Today: two knob sizes, Chord squeezed beside In bars, Pulse a row at the bottom with a lone
    mini knob, rows of dimmed keys.
53. **Longer songs** (the maintainer's 4): the chain grows to **16 cells, each ×1, ×2, ×4 or ×8**
    (up to 128 bars, about four minutes at 120 BPM; eight cells are 16 seconds); the Song dice
    builds a whole form with it (intro, verse, chorus, breakdown, drop, outro); Export audio's
    Chain renders the whole song, stems and MIDI too, but on tablets and phones the mix alone
    (four minutes of stems is about 100 MB a stem while rendering). A project's 8 cells load as
    the first 8, ×1. Not a timeline or arranger (DAW territory). After the Play view, so its song
    strip is designed once. Eight slots (A–H) stay a Maybe.
54. **Performance on tablets and phones**: with the CPU slowed 4×, playing everything keeps the
    page 99 % busy at 37 fps (41 % at full speed). Draw the views at 30 fps, stop drawing what's
    out of sight, cheaper glows, suspend the audio after a minute of silence; measured before and
    after (Chrome's CPU throttling, `Performance.getMetrics`).
55. **A friendly theme, if time**: brighter, rounder, larger type (Recursive, a variable font
    with a Casual axis, keeps the monospace labels): the kids question's cheapest test.
56. **The launch kit**: an About panel (what the app is, help), **Send feedback** (a short form,
    or an email address shown as text) and a **Support** link (Ko-fi takes no fee on tips) beside
    it; a privacy note; a **cookieless counter** (GoatCounter or similar) in Google Analytics'
    place; the events v3 needs (device type, a return visit within a week and a month, Play or
    Full view, which machines and dice get used, exports, share links opened, installs, MIDI); a
    cross-browser checklist (Chrome, Edge, Firefox, Safari on a Mac, iPad and iPhone, Android).
    Maybe a first free pack of one-shots made with the app. Last of the big items, so it
    describes the finished app.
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
