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
npm run test:e2e -- --shard=2/4   # build, then a quarter of them, as one of the Checks' parts
```

Checks (GitHub runs the same ones on every PR and before every deploy, see
`.github/workflows/checks.yml`; the plan's item 46): five jobs side by side, **Type check and
unit tests** and **Browser tests (1 of 4)** to **(4 of 4)**, then **checks**, the run's one
result, which passes only if all five did. About 8 minutes; the browser tests one after another
took 12.3 of the 13.2 minutes (PR 161), and they ran in one job until then.
- **Type check:** `tsconfig.json` is deliberately lenient (`strict` and `noImplicitAny` off),
  because the code was written without a type checker. It must stay at zero errors.
- **Unit tests** (Vitest, in Node): pure logic such as loading and upgrading saved projects,
  WAV encoding, storage names, the playback clock, synth helpers, the LFO visualizer's
  arithmetic, the Melody Maker's screen (note lengths, the playing note), the cards' screens (`shapeViews.ts`), MIDI input (with a fake MIDI system), MIDI learn (and that every learnable knob
  is in the app), the undo history, project snapshots (save → load round trip, older
  projects, factory defaults), presets (exact values, knob ranges, pattern untouched),
  patterns (from the key, sound untouched, the dice's rolls), the pattern slots A–D (Drift's Pulse
  in each), the Song dice (its forms, chords by steps of the scale, energies, how a song uses its six
  patterns, Drift's bars and Pulse), a song's own drum hits, pad colours,
  ratchet timing, the bit crusher, knob notches, the Melody Maker's theory (moving a pattern to another key or
  scale) and arpeggio layout (Rate, fitting the bar), and the export helpers (loop folding, MIDI and zip files read
  back, names).
  `src/lib/project/testState.ts` builds the settings those tests use (`makeState`,
  `changeEverything`). `vitest.config.js` reuses `vite.config.js` and sets `BASE_URL`
  to the real base, so code sees `/studio2/` as in the app. Vitest reads a stylesheet as empty unless
  `css.include` names it there: `_themes.scss` is, as `cables.test.ts` reads its colours.
  A test has 5 seconds, and GitHub's machine takes nearly twice as long as a cloud session: one that looks at everything
  gathers what's wrong and calls `expect()` once a setting, not once a value (`chop.test.ts`, PR 223: 5.8 s, now 0.2).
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
  **The Checks split them in four** (item 46 in three; a fourth with item 84): Playwright's
  `--shard`, with `fullyParallel` in `playwright.config.ts` so the one file can be split (`workers`
  stays 1, so each part still runs one test at a time, in the file's order). Each part is a quarter
  of the tests **by count**, in a row, so a test must never rely on one before it (each starts from
  a fresh page anyway). If a part grows past about 8 minutes, raise the count (`part: [1, 2, 3, 4]`
  and `/4` in `checks.yml`): at PR 206 the thirds took 7.8, 6.7 and 9.5 minutes, for 315 tests. Long new
  tests can go where the shortest part is instead: the quick tour's eight (item 57, about 110 s) are after the
  Play view's, not at the file's end, which had made the last quarter near 9 minutes.
  **A dialog nobody answers is dismissed** by Playwright, but for the browser's question on leaving
  the page, which is accepted. So a test that saves a project nobody has named answers Save's
  question first (`takeTheName(page)`, item 84), or nothing is saved.
  **No test meets the quick tour** (item 57) unless it means to: the init script says the browser has been
  here before. `newcomer(browser, view, size)` opens one that hasn't.
  **A page opened again in a test** (`goto`, `reload`) **has its unsaved work back** (item 84's safety
  copy): the pads and pedals are as they were left, so a click on a lit pad turns it off.
  **A rolled song comes a moment after the press** (item 90): what makes one is a chunk of its own, fetched
  once the page is open, and Roll a song and the Song dice wait for it. So a test waits for the song to
  show before it reads it, or before it gives `Math.random` back: five didn't, and one failed on GitHub,
  where the page is fast and the file wasn't there yet.
  **A request or an error fails the test it happens in** (its `afterEach`). One that a test causes on
  purpose, a file it blocks, is allowed with `meantToFail(/its name/)` (item 86).
  **Letters are a little wider on GitHub's machine.** There, and on some people's computers, each letter's
  width is rounded up to a whole pixel (the Melody Maker's name: 132 px, 127 in a cloud session). A row
  with 3 px to spare broke there and nowhere else (item 99). To see it, start Chromium with
  `--font-render-hinting=medium`; and say in the CSS what gives way when a row is full.
  **A test alone runs faster than several side by side.** Two of item 84's failed on GitHub, one
  test at a time, and passed here with three parts at once, which had slowed the page down: one
  listened for 0.9 s to a pattern whose first note came later, the other found that Undo missed a
  project's first 0.4 s. Before a push, run what's new or changed with nothing beside it
  (`npx playwright test -g "…" --repeat-each=8`).
  **GitHub's browser isn't quite a cloud session's** (item 85). The Checks run Chromium 153, as
  Playwright downloads it, its letters smoothed in colour; a cloud session's opens a newer one (158
  in December 2026), its letters smoothed in grey. A test that compared two pictures to the dot
  passed here every time and failed there: hiding the pads under a list changed how the list's own
  letters were smoothed. So leave letters out of such a picture, and run its test as
  GitHub does: a copy of `playwright.config.ts` whose `launchOptions` have `executablePath:
  '/opt/pw-browsers/headless_shell_as_downloaded/chrome-headless-shell'`, with `FONTCONFIG_FILE`
  naming a `fonts.conf` that leaves out `/etc/fonts/conf.d/12-unhinted-grayscale.conf`.
  The counter's script is stubbed out (a stand-in records what's counted). Before the first local run: `npx playwright install chromium`.
  `@playwright/test` stays at 1.63 for now (PR 125 updated the rest within their majors): 1.65
  wants Chromium 159, and Claude's cloud sessions have only the browser 1.63 looks for and
  can't download another, so they couldn't run the browser tests. The Checks install whatever
  the lockfile's version wants. Move it with the major upgrades (the plan's item 26).
- **Two things' places are read at once**, in one `evaluate()`, when a test compares them after a resize or
  a click: two `boundingBox()` calls are two moments. Playwright scrolls what a click missed to the middle and
  tries again, and the page scrolls smoothly (Bootstrap's `scroll-behavior`), so a window read 8 px apart from
  its own key in PR 233's Checks, with nothing wrong in the app.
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
- **The ?perf readout** (item 74, note 18; `src/lib/perf.ts`, unit-tested, and
  `PerfReadout.vue`): on a real device, where the script above can't go (the maintainer's older
  iPad, whose sound broke up now and then), open the app as `…/studio2/?perf`. A small box in
  the bottom-left corner shows, once a second: the sample rate and the audio's latencies
  (`baseLatency`, `outputLatency`); the longest gap between the scheduler's ticks (25 ms when all
  is well; past 100 ms, `SCHEDULE_AHEAD_S`, notes come late) and the margin (the least time a step
  was scheduled before its sound; under 0, late); the longest gap between the screen's frames
  (the page's own work: the views); and since the page opened, the steps scheduled late and the
  steps skipped. Since PR 201 also the sound itself: **sound lost**, how far the audio's clock has
  fallen behind the page's since Play (a browser that can't work out the sound in time plays a
  gap, and its clock stands still for it: 0–10 ms when all is well); the **audio gap**, the
  longest wait between two blocks this second (`audioProbe()`, a small worklet of its own: a few
  ms to about 25); how many times a second the views draw (30, or 15 on a screen that keeps
  coming late); and the browser's version. Numbers past those limits show red. A photo of it
  while a rolled song plays says whether the scheduler or the audio thread is short of time, and
  so which change to try: see "Smooth playback" (docs/engine.md), where the first photo led.
  Two more addresses try the app another way on the device: `?perf=32k` (the sound at 32,000
  samples a second: duller, a quarter less to work out) and `?perf=plain` (no worklets: no
  limiter, MASTER, Crush or takes). Without `?perf` nothing is measured. A browser test opens it.
- **WebKit in a cloud session** (PR 186; not one of the Checks): WebKit is the engine of Safari
  and of every browser on an iPhone or iPad, Chrome included, and it rejects things Chromium
  lets through. From PR 135 to PR 186 a stray quote in `DrumSequencer.vue`'s template
  (`v-model:mode="pitchMode"" />`) made an attribute named `"`. Vue sets attributes with
  `setAttribute()`, WebKit throws on a name that isn't an XML name, and the first render
  stopped: on iPhones and iPads the page showed only its background colour, while every browser
  test (Chromium) passed. Two guards since:
  - `src/templates.test.ts` (a unit test, in the Checks) parses every `.vue` file and fails on an
    attribute name WebKit won't take, with the file and line.
  - `scripts/webkit-check.mjs` opens a build in real WebKit: WebKitGTK's MiniBrowser over
    WebDriver, which a cloud session can install from Ubuntu's mirrors (`sudo apt-get install
    -y webkit2gtk-driver xvfb`; WebKitGTK 2.52 in December 2026).
    Against a build served at :4173 (`npm run build`, `npm run preview`, then `node
    scripts/webkit-check.mjs` in another terminal; about a minute), the Full view and the Simple
    view each open as a first visit, light the quick tour's five steps by Next (item 57), roll a song, play
    and stop, with no errors in the console; the Melody Maker's falling notes come down onto the keys that light
    (item 99), and the guitar helper turned on, its fingers on the neck as it follows the song (item 98); while
    the Full view plays, its backs are turned round too (item 83: all four with their cables, a pedal's
    key clicked, a cable seen getting lighter as a note goes through it, Drift unplugged and its label read, then the fronts again), and the drummer is put on (item 106: its drums an MP3, which each
    browser decodes its own way). Then a pad changed and a reload: the
    song nobody saved is there again (item 84's safety copy), and in the Full view once more after a Save.
    A line of the app's letters must be 11 px tall at 10 px, as in Chromium (item 85: docs/conventions.md,
    "The type"). A press counts once it goes down: WebKit sends no click for one on a lit pad, whose light, under
    the pointer, goes as it's let go; asked for the click, the check pressed it twice, off and on again (item 100).
    `--shots=<folder>` keeps a screenshot of each. Run it alone: two at once on one computer are too slow for its waits (and one stopped half way
    leaves its browser going for a while). Until item 117 even alone it missed a step about one run in four, on `main` too ("the backs didn't turn to
    their fronts"): the page's smooth scroll to a key could start between the press and its release, which landed on a pad. It scrolls at
    once now; still, if it misses something, run it again, and look into what fails twice. It has no touch screen, so phone mode isn't
    seen. Run it after a change to a template's markup or to what runs as the app starts, and
    for anything an iPhone or iPad does differently. Its output names the error, which a real
    device hides. On a device, Chrome's `chrome://inspect` (Start logging, then open the app in
    another tab) shows the console too.
  Run it with nothing beside it: on a busy machine it stops at a different step each time (item 116; the code before did too).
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
its own (726 kB since item 29: sounds as base64 strings, not code), and so are the styles'
recipes (40 kB, item 64: fetched once a style is picked; the main chunk was 783 kB with them,
744 kB without), and so is the tempo's dial (`TempoDial.vue`, 3 kB, item 72: fetched when first
opened). The main chunk reached 799 kB with item 72 (790 kB before it), so item 62 split off
**the export engine** (`exportFiles.ts` with `scheduleStepSequencer.ts` and `encodeWav.ts`,
16 kB: fetched by File → Export audio…, Keep as drum, and the Envelope card's hit, which on a
computer renders at start; its choices, which the app starts with, moved to `exportOptions.ts`)
and **the Export audio dialog** (`ExportDialog.vue`, 10 kB, mounted the first time it opens,
so its watch on `open` runs at once and sits after the computeds it reads; above them it fitted
no loop to the LFO, which "LFO rates are locked to the bar" caught):
the main chunk was 776 kB after the split, 780 kB with item 62. Item 78 passed it (800.2 kB) and
split off **the share link's packing** (`share.ts` with `shareDiff.ts`, 4 kB, and its frozen new
project, 6 kB: fetched when the File or ☰ menu opens and when a link is opened; `shareCode.ts`,
where a code sits in a link, stays): 796.5 kB. Item 79 passed it (801.5 kB) and split off **the
About panel** (`AboutPanel.vue`, 6 kB and its 5.5 kB of CSS: fetched the first time it opens):
795.6 kB. Item 80 passed it (800.2 kB) and split off **a pad's ⋮ pop-up**
(`PadSettingsPopover.vue`, 13 kB and its 7 kB of CSS: the Synth's and Bass's pop-ups are always
mounted, so it's fetched at start, beside the app, and opens on a tap) and **the hidden ?perf
readout** (`PerfReadout.vue`, 1.5 kB: only with `?perf`): 785.8 kB. Item 81 put **the backup**
(`backup.ts` with the .zip's reader, 4 kB) in a chunk fetched as the File or ☰ menu opens: 792.5 kB
(790.4 kB before it). Item 79 also made the kit **two chunks** (`drumKitData.ts`, 746 kB, and
`drumKitData2.ts`, 239 kB with the Sizzle; one file would have been 986 kB), fetched together.
Item 82 passed 800 kB (800.5 kB) and split off **Drift's Sound and Mod pages** of phone mode and the
Simple view (`DriftSoundPage.vue` and `DriftModPage.vue`, 9.6 kB and 5 kB of CSS: fetched as either
view shows, so they're there before Drift is opened; 32 photos of them, four sizes in four themes, the
same to the pixel as before) and **the MIDI file's writer** (`midi.ts`, into the export engine's chunk;
the note numbers the app starts with are `midiNotes.ts`): 788.5 kB.
Its part 2, the ambient sounds, made it 796 kB, their generators (`ambienceSounds.ts`, 4 kB: fetched
the first time a pattern has one) and the Simple view's strip (`AmbienceStrip.vue`, `AmbienceBox.vue` since item 120) apart from it.
Item 83 passed it (813 kB) and split off **Drift's Sound cards** (`DriftSound.vue`, 16 kB and 7 kB of
CSS: fetched as the Full view shows), **phone mode's pads for Drift** (`DriftPhonePads.vue`, 6 kB and
7.5 kB of CSS: fetched as phone mode or the Simple view shows) and **what the LFO moves**
(3 kB, the Simple view's Mod page; since item 97 in `components/simple/`'s chunk): 789.5 kB. **The Full view's backs**
(`CableBacks.vue` with `cables.ts`, 20 kB and 9 kB of CSS) were a chunk of their own from the start,
fetched as the Full view shows from 1200 px (docs/cables.md).
Item 84 reached 798.8 kB (its safety copy, names and questions about 9 kB) and split off **Drums'
Sound cards** (`DrumSound.vue`, 12 kB and 7 kB of CSS: fetched at start, beside the app, as Drift's
are): 787 kB. **The albums** (`components/albums/`, 4 kB and 5 kB of CSS, their three covers in it)
were a chunk of their own from the start, fetched as the File or ☰ menu opens.
Item 86 made it 795.7 kB (791.8 kB with item 85) without a split: what it added to the export is in the
export's own chunks, and the songs-as-files page (`public/rescue.html`, 8 kB) stands alone.
Item 87 passed it (about 807 kB) and split off **Bass's Sound cards** (`BassSound.vue`, 7 kB) and **Pattern
Tools** (`PatternTools.vue`, 4.5 kB), fetched at start beside the app, as Drift's and Drums' cards are:
795 kB. Its sixteen kinds of song are in the recipes' chunk (92 kB now, 23 gzipped).
Item 97's parts are in a chunk of their own from the start (`components/simple/`, 8 kB, fetched as the Simple
view shows), and with the classic LFO card removed it made 796.3 kB from 799.2.
Item 100 gave the albums their fourteen covers (5 kB, and 18 kB of CSS) and split off **the sand in the cables**
(`src/lib/sand.ts`, 3 kB, fetched as the Full view shows; `cordLight.ts` in its place since item 109): 794.5 kB.
Item 98's guitar helper is a chunk of its own (18 kB); its keys and settings brought the main chunk to 799.7 kB, so
**Drift's pads in the Full view** (`DriftPads.vue`, 6 kB and 8 kB of CSS) are one too, fetched at start as phone mode's
are: 794.5 kB.
Item 103's Flat theme is CSS (the app's stylesheet went from 373 to 436 kB, 69.6 to 76.4 kB gzipped, the rules
`build-plugins/flatTheme.js` writes): the main chunk is 790.2 kB.
Item 105 passed it (806.6 kB) and split off **the pedals** (`components/modules/pedals.ts`, the five of them, 21 kB and
33 kB of CSS): always mounted, so fetched at start, beside the app, in one request. 24 pictures of them, eight sizes in three
themes, are the same as before but for the scope's line (which moves). The main chunk is 787.6 kB.
Item 106 reached 799.9 kB and split off **Chop's row** (`ChopRow.vue`, fetched at start, its place kept until it's here) and **the MIDI settings**
(`MidiToolbar.vue`, in the gear's panel: fetched at start too, while the panel is closed); the drummer's card, its sound and the sweep's are chunks of their own, and its two kits
files of 1.6 MB, fetched on first use. The main chunk is 790.8 kB.
Item 110 (the File menu and the top bar) made it 794.2 kB, item 111 (Pattern Tools, Drift's picture, the guitar's strip) 793.7,
item 116 794.8, item 117 797.8 (the cord over the pads is a chunk of its own, `TopCord.vue`), item 118 795.2 (the ambient sounds' row is its own chunk, `AmbienceRow.vue`, fetched at
start, its place kept until it's here; a file's reader too, `drumFile.ts`, fetched with the first file), item 112 797.4 (the phone's Song sheet is a
chunk of its own, 4 kB, `PhoneSongSheet.vue`), item 113 799.5 (the solos are in the drummer's chunk, the recipes in theirs). Item 119 reached 799.98 and split off
**the drum pads** (`DrumPads.vue`, 6 kB and 8 kB of CSS: fetched at start, beside Drift's, so they're there before Drums is picked): 794.1 kB.
The next item that passes 800 kB splits something else off the same way
(`defineAsyncComponent`, or `import()`: a part opened by few, as the About panel). The
service worker precaches every file the build writes, so a split-off chunk still works
offline. The limit was 640 kB until
item 38, which the kit passed with item 29, so the build warned.

Sass deprecation warnings from Bootstrap's own SCSS are silenced in `vite.config.js`
(`quietDeps`, plus `import` for our `@import` of Bootstrap, which Bootstrap 5.3 needs). Warnings
from our other SCSS still show, so a clean build prints none. In our SCSS, use the `sass:`
modules (`@use "sass:color"` and `color.mix()`, `map.get()`), not the global functions
(`mix()`, `map-get()`), which Dart Sass deprecates.

## Cross-browser checklist

(Item 56.) The browser tests run in Chromium only. Claude's cloud sessions have no device, and
no other browser but WebKitGTK (see "WebKit in a cloud session": it shows whether the app
starts and plays in WebKit, not how it sounds or feels on a device), so this list is the
maintainer's, by hand, before the launch and after a change that touches sound, saving,
installing or the layout. About ten minutes a browser. Note
what failed (a screenshot, the browser's version) in a PR or an issue; a fix gets a browser test
where Chromium can show it.

Each browser, on https://www.ephemeralwave.com/studio2/ (a private window, so it starts as a
first visit):
1. **It opens on a starter beat** (the first visit), in the view the device should get: Full on
   a computer, Simple (the Play view) on a tablet, phone mode on a phone held sideways, and "Turn
   your phone" held upright. A second later **the quick tour** lights Play: do its five steps; each lights
   the next once it's done, and after the last it's gone, also after a reload.
2. **Play** sounds at once, in time, with no clicks; Stop stops. On an iPhone, with the silent
   switch on: still heard (item 48's Audio Session).
3. **Roll a song**: every machine plays something, the transport's display counts the bars.
4. **A pad** turned on and off; a Synth sound preset and a Drums kit; Generate.
5. **Undo and Redo** (the top bar's, and Ctrl/⌘ Z on a keyboard).
6. **Save**, reload: the project reopens. File → Share a link: the link opens in another tab (or
   another browser) as an unsaved copy.
7. **Export audio**: the mix, then stems; the files download and play.
8. **Record a take** (REC, then Play, then Stop): a WAV downloads. Greyed out where there's no
   AudioWorklet (expected nowhere listed here).
9. **The Sample strip's Record**: the browser asks for the microphone; the sound lands on the
   pads.
10. **Themes**: Analog, Sunrise and Synthwave look right (the gear, or the ☰ menu's foot).
11. **The cables** (the Full view, in a window at least 1200 px wide): Flip, at the open part's right edge, turns the four parts
    round; a plug dragged to another socket it fits, one dropped in a wrong socket (it swings back) and
    one on bare metal (it hangs loose, with a label), then clicked in again; Flip, back to the fronts.
12. **About** (the "?" key, the gear under 576 px, or the ☰ menu): it opens and closes; Copy
    copies the address; the Support link opens Ko-fi in a new tab.
13. **Install**, where the browser has it (below), and open the installed app; turn off the
    network and reopen it: it still opens and plays.
14. **MIDI**, where the browser has it and a controller is at hand: the gear's MIDI picks it;
    notes play the pads.

What each one differs in (from the code's own feature checks; correct it here if a browser
changes):

| Browser | Install | MIDI | Watch for |
|---|---|---|---|
| Chrome (Windows, Mac) | File → Install app…, or the address bar's button | yes | the reference: the browser tests' engine |
| Edge (Windows) | File → Install app…, or the address bar's button | yes | as Chrome |
| Firefox (Windows, Mac) | none (no install prompt) | asks for a site permission first | layout and fonts, the limiter's and pedals' sound, export speed |
| Safari on a Mac | Safari's File → Add to Dock (Safari 17+) | none | audio starting on the first tap, the rail's scope, downloads |
| Safari on an iPad | Share → Add to Home Screen | none | the Play view at both orientations, the silent switch, a keyboard attached |
| Safari on an iPhone | Share → Add to Home Screen | none | phone mode at 568 × 320 to 844 × 390 with nothing scrolling, the silent switch |
| Chrome on an iPhone or iPad | Share → Add to Home Screen | none | WebKit underneath, as Safari (Chrome on iOS doesn't use Chromium's engine), so as Safari's rows; a blank page is a WebKit error, which `chrome://inspect` shows (see "WebKit in a cloud session") |
| Chrome on Android | File → Install app…, or the browser's menu | yes (with a USB controller) | phone mode, the back gesture, audio after the screen locks |

Last run: not yet (the maintainer's, before the launch).
