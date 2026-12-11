# Commands and the Checks, in detail

The commands, the Checks (type check, unit tests, browser tests and how they're split), the
build's warnings and the dependencies' snags. Moved here from CLAUDE.md word for word (PR 164,
the plan's item 47; only a note's pointer to text now in another file was changed). Read it
before changing a test, the Checks, the build's configuration or a dependency, and update it in
the same PR. CLAUDE.md ("These notes, and docs/") lists the other files.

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

Checks (GitHub runs the same ones on every PR and before every deploy, see
`.github/workflows/checks.yml`; the plan's item 46): four jobs side by side, **Type check and
unit tests** and **Browser tests (1 of 3)**, **(2 of 3)**, **(3 of 3)**, then **checks**, the
run's one result, which passes only if all four did. About 5 minutes; the browser tests one
after another took 12.3 of the 13.2 minutes (PR 161), and they ran in one job until then.
- **Type check:** `tsconfig.json` is deliberately lenient (`strict` and `noImplicitAny` off),
  because the code was written without a type checker. It must stay at zero errors.
- **Unit tests** (Vitest, in Node): pure logic such as loading and upgrading saved projects,
  WAV encoding, storage names, the playback clock, synth helpers, the LFO visualizer's
  arithmetic, the Melody Maker's screen (note lengths, the playing note), the cards' screens (`shapeViews.ts`), MIDI input (with a fake MIDI system), MIDI learn (and that every learnable knob
  is in the app), the undo history, project snapshots (save → load round trip, older
  projects, factory defaults), presets (exact values, knob ranges, pattern untouched),
  patterns (from the key, sound untouched, the dice's rolls), the pattern slots A–D (Drift's Pulse
  in each), the Song dice (its forms, chords by steps of the scale, energies, Drift's bars and
  Pulse), pad colours,
  ratchet timing, the bit crusher, knob notches, the Melody Maker's theory (moving a pattern to another key or
  scale) and arpeggio layout (Rate, fitting the bar), and the export helpers (loop folding, MIDI and zip files read
  back, names).
  `src/lib/project/testState.ts` builds the settings those tests use (`makeState`,
  `changeEverything`). `vitest.config.js` reuses `vite.config.js` and sets `BASE_URL`
  to the real base, so code sees `/studio2/` as in the app.
- **Browser tests** (Playwright, Chromium), `e2e/app.spec.ts`: build, serve with
  `vite preview`, then drive the app. An init script keeps a handle on the app's AudioContext
  (`__ctx`), records every scheduled note and the per-note LFO taps, measures the output
  level (`__peakOver(ms)`, and `__swingOver(ms)`, which ignores a steady offset), tracks keydown
  listeners on `window` (`__keydown`), and can pause
  `requestAnimationFrame` the way hidden tabs do. The MIDI tests install a fake MIDI keyboard
  or controller. Service workers are blocked (`playwright.config.ts`), so every test loads
  the build itself, except the PWA tests, which turn them on; the update test stages a deploy
  by editing `dist/sw.js` and `dist/index.html` (the preview server reads files on every
  request) and puts them back afterwards.
  **The Checks split them in three** (item 46): Playwright's `--shard`, with `fullyParallel` in
  `playwright.config.ts` so the one file can be split (`workers` stays 1, so each part still
  runs one test at a time, in the file's order). Each part is a third of the tests **by count**,
  in a row (68, 68 and 67 of 203: 4.2, 3.6 and 4.5 minutes), so a test must never rely on one
  before it (each starts from a fresh page anyway). If a part grows past about 8 minutes, raise
  the count (`part: [1, 2, 3]` and `/3` in `checks.yml`).
  The counter's script is stubbed out (a stand-in records what's counted). Before the first local run: `npx playwright install chromium`.
  `@playwright/test` stays at 1.63 for now (PR 125 updated the rest within their majors): 1.65
  wants Chromium 159, and Claude's cloud sessions have only 1.63's browser (Chromium 153) and
  can't download another, so they couldn't run the browser tests. The Checks install whatever
  the lockfile's version wants. Move it with the major upgrades (the plan's item 26).
- **Measuring how hard the page works** (item 54; not one of the Checks):
  `scripts/measure-performance.mjs`, against a build served at :4173 (`npm run build`, `npm run
  preview`, then `node scripts/measure-performance.mjs` in another terminal; about 5 minutes).
  On a computer (1600 × 1000), a tablet's Play view (1180 × 820, touch) and a phone held
  sideways (844 × 390, touch), at full speed and with the CPU slowed 4× (Chrome's CPU
  throttling, as a tablet's or phone's), 10 s each at rest, playing a rolled song (all four
  machines) and stopped: the main thread's busy share (`Performance.getMetrics`'
  `TaskDuration`, with its script, style and layout parts), the frames drawn a second and the
  longest. With `--threads`, also every thread that draws while playing (main, compositor,
  raster, the display compositor), from a trace: headless Chrome draws in software, so that's
  where a glow's cost shows (on a tablet, its GPU). `node scripts/measure-performance.mjs 4174
  phone --throttle=4` measures one device at one speed. Numbers move a few points from run to
  run, so compare two builds measured together: serve the other on another port (`npx vite
  preview --port 4174 --outDir <its dist>`). Item 54's before and after are in its Done row
  (docs/history.md).
- **No linter yet.** Current ESLint and typescript-eslint releases depend on `minimatch` 10,
  which has a moderate advisory (GHSA-g3hv-75wg-m249) that only `minimatch` 11 fixes. Adding
  them now would make `npm install` report 14 vulnerabilities. Add ESLint once they move to
  `minimatch` 11.

npm 10 (bundled with Node 22) crashes with "Cannot read properties of null (reading
'edgesOut')" when *adding* Vitest 4.1, because of Vitest's optional peer dependencies.
Installing from the lockfile (`npm ci`, or `npm install` with nothing new) works. To add or
upgrade Vitest, run that one install with npm 11 (`npx npm@11 install -D vitest@...`), then
confirm `npm ci` still works with npm 10.

Vite's chunk-size warning starts at 800 kB (`build.chunkSizeWarningLimit` in `vite.config.js`):
the app is one page that needs all of its code, and the main chunk passed Vite's 500 kB with the
Drums machine (520 kB, 176 kB gzipped; 641 kB with item 38); the Drums kit's data is a chunk of
its own (726 kB since item 29: sounds as base64 strings, not code). The limit was 640 kB until
item 38, which the kit passed with item 29, so the build warned.

Sass deprecation warnings from Bootstrap's own SCSS are silenced in `vite.config.js`
(`quietDeps`, plus `import` for our `@import` of Bootstrap, which Bootstrap 5.3 needs). Warnings
from our other SCSS still show, so a clean build prints none. In our SCSS, use the `sass:`
modules (`@use "sass:color"` and `color.mix()`, `map.get()`), not the global functions
(`mix()`, `map-get()`), which Dart Sass deprecates.
