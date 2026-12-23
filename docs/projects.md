# Saving, projects, undo and share links

How the settings are saved (projectState, snapshots, the project store), storage names, Save
as…, File → Open, share links, the first visit, the project file's format, adding a parameter,
and undo/redo. Moved here from CLAUDE.md word for word (PR 164, the plan's item 47; only a
note's pointer to text now in another file was changed). Read it before changing saving,
loading, a saved setting, share links or undo, and update it in the same PR. CLAUDE.md ("These
notes, and docs/") lists the other files.

## Saving / projects
- The settings stay refs in `DrumSequencer.vue`. It groups every saved one into `projectState`
  (type `ProjectState`), shaped like a snapshot:
  `{ meta, ui, transport, synth, fx, instruments[], patterns, melody, selectedWaveform }`
  (`patterns`, the slots A–D since PR 109, A–F since item 70: see "Patterns A–F"; since item
  73 its `own`, each pattern's own pedals and mix, only when one has them, while `fx` and the
  mix fields are always the song's: docs/effects.md, "A pattern's own pedals and mix").
- `src/lib/project/snapshot.ts`: `buildSnapshot(state)` turns the settings into a plain object,
  `applySnapshot(state, s)` restores them (a missing or wrongly typed field keeps its current
  value), and `resetToFactoryDefaults(state)` is File → New (its synth and effects part is
  `resetSoundToFactoryDefaults(state)`, which presets use too). They only touch refs, so
  `snapshot.test.ts` tests them in Node. `resetUiToFactoryDefaults()` in `DrumSequencer.vue`
  wraps the last one with what isn't saved (stop playback, menus, Melody Maker).
- `src/composables/useProjectSync.ts` connects them to the project store (below).
- The starting tempo (a fresh page, File → New) is 120 BPM, most DAWs' default, so an export
  drops into a new DAW project at its tempo: `DEFAULT_TEMPO` in `src/lib/delaySync.ts`, which
  the `tempo` ref, `resetToFactoryDefaults()` and the default delay time use. It was 80 until
  PR 40; browser tests whose timings were worked out at 80 set it first (`setTempo(page, 80)`).
- Storage names come from `src/lib/storage/namespace.ts` and include the site folder, because
  browsers share storage across a whole website: `/studio2/` uses the IndexedDB database
  `ewave-studio2-db` and `localStorage` keys `ewave-studio2:*`. Version 1 on `/studio/` uses
  `ewave-db`, `ewave:*`, `seqOpen` and `ui-theme`, so the two never see each other's projects
  or settings. Always go through `STORAGE_NS` / `storageKey()`; never hard-code a name.
- `useProjectSync.ts` copies the settings into `projectStore.data` (a new snapshot object each
  time), but not on every change: a deep watch on `projectState` (it only reads the refs)
  notices a change, and the snapshot is built and compared as JSON once the settings have been
  still for 100 ms (`SYNC_MS`). A burst of 30 knob steps used to turn the snapshot into JSON
  about 150 times; now it's about 3 (a browser test counts). `projectStore.flushPending()`
  copies a pending change at once: `store.save()` calls it, and `ProjectControls` before
  Export file and the unsaved-changes check, so a change made just before them is included.
  Read `projectStore.data` for anything the user asked for only after `flushPending()`.
  `buildSnapshot()` must read only `projectState`, or its changes would go unnoticed. A
  project put into the store (opened, imported, new) is applied back to the settings; the
  store's own copies of the settings are not. What
  `applySnapshot()` corrects while loading (for example an older project's delay time) is
  stored straight back, before `ProjectControls` notes the project as saved, so the export
  and undo history match the settings and the dot stays "saved". Edits are written to IndexedDB
  (`projects` store) only on an explicit Save in `ProjectControls` (the Save menu item or
  Ctrl/Cmd+S); creating a project also writes an initial record. A status dot shows unsaved
  changes.
- **File → Save as…** (PR 60; Ctrl/Cmd+Shift+S; `SAVE AS` section of `ProjectControls.vue`,
  `saveAs()` in the project store): asks for a name (suggesting "Name copy"), saves the
  settings as they are now, unsaved changes included, as a new project, and makes it the open
  one; the project open before stays as it was last saved. Renaming (the name box) stays a
  rename: a typo fixed shouldn't leave copies. The plan's "maybe ask, on Save after a rename,
  rename or save as new" wasn't built: a question on every such Save would interrupt, and
  Save as… is there. A name another saved project has asks "already exists. Replace it?" and
  saves over that one (its id); the project's own name is a plain Save. It's the same work
  under a new name, so the undo history carries on (the store's `continuedId` /
  `isContinued`, which `useUndoHistory` and the bar queue check; opening or creating a
  project clears it), and a key waiting for the bar still comes. File → New with Shift held
  (an older, hidden way to copy) still makes an unnamed copy.
- **File → Open's list** (PR 125; `src/lib/menuAim.ts`, unit-tested): it opens beside its row
  on a mouse hover and closes when the mouse leaves, except while the mouse is heading for it:
  inside the triangle between where it left the row and the list's left edge, for up to
  600 ms (a "menu aim", as Amazon's menus do). Until then a mouse moved down and right from
  Open crossed Save as… on the way and closed the list. A move anywhere else closes it at
  once. A browser test moves diagonally (open all the way) and straight down (closed).
  On a computer the list stops at the window's bottom, with its own scroll bar (item 74, note
  3: a long list ran past it, and the page's scroll bar came and went, shifting the app; its
  height is set as it opens, `--open-max`). The phone's list has its own, 70% of the screen.
- **Stars, the Starred filter and a search box** (item 78, the maintainer's note 6 after PR 196:
  rolled songs are quick to make, so saves pile up; albums, the note's other idea, a Maybe:
  docs/plan.md). Every Open list (File → Open, the Simple view's and the phone's ☰ menus) has a
  **☆** on each save, before its name; a tap stars it (★, in the LEDs' colour, as what's lit
  is) or takes the star off. Starred saves come first, each part newest first
  (`orderSaves()`, `src/lib/storage/saveList.ts`, unit-tested). A row starred stays where it is
  until the list opens again, so nothing jumps from under the pointer. **★ Starred** shows the
  starred saves alone, once one is (and while it's on, so it can be turned off when the last
  star goes); a **search box** ("Find a save") from 10 saves (`SEARCH_FROM`) finds the names
  holding every word typed, in any order, case and accents aside ("drive 2" finds "Night drive
  2", "cafe" "Café"); Enter opens the first found. Both start empty each time the list opens. On
  a computer they sit at the list's top as it scrolls, and the list stays open while the search
  box is typed in, the mouse elsewhere (it closes on a click outside or Escape); the Simple
  view's are a finger's size (44 px), the phone's beside "Open". **The star is kept with the
  save**, on its IndexedDB record (`meta.starred`, only when on; `setStarred()` in
  `projects.ts`), not in the song: a Save keeps it (`saveProject()` reads the record's), its date
  doesn't change (a star isn't a change), Save as… makes a save without one (over another save
  of that name, that one's stays), a share link and File → Export file don't carry it, and
  **Back up all projects** does (its files' `meta.starred`, which File → Import file brings back).
  Undo after a delete puts it back with the record. Counted: `project/star`,
  `project/starred_filter`, `project/find`. Browser tests: "item 78: a ☆ on each save in File →
  Open…", "…the Simple view's ☰ menu stars, filters and finds its saves…", and phone mode's "item
  78: the ☰ menu's saves have their ☆…".
- **New and a deleted open project start from factory defaults** (item 74, note 26: a delete
  wiped the next project opened). File → New, deleting the open project and Clear all call
  `projectStore.newProject(name, data, { reset: true })`, which builds the new project from the
  factory settings at once (`useProjectSync.ts` gives the store `setResetHook()`: it resets the
  settings and returns their snapshot). Until then they set a `localStorage` flag,
  `reset-ui-next`, that a watcher on the project id read; but a delete set it after the new
  project's id had changed, so the flag waited, across reloads too, and the next project opened
  (Open, or the next visit) was reset to factory and saved, empty, over itself. The flag is no
  longer set, and one an older version left is removed at start, unread; a browser test plants
  one and opens a saved project through it. Shift+New (a copy) keeps the settings, as before.
- **Asking before work is lost** (item 74): with unsaved changes (the dot), File → New, Open (of
  another project, or of the open one, "Go back to “Name” as it was last saved") and Import file
  ask first ("“Name” has changes that aren't saved. Open “Other” anyway?"; `keepWork()` in
  `ProjectControls.vue`), as a share link pasted into an open page does. Import file asks once a
  file is chosen, by its name, and only when it opens one project (item 81; it asked before the
  picker): a backup, or several files, replaces nothing. A new project that
  nothing has been done to asks nothing. The browser tests' `chooseFromFileMenu` says yes to
  these unless a test listens for the question itself.
- **Undo a delete** (item 74): a delete (the 🗑 in Open's list, or the phone menu's) shows
  "Deleted “Name”" with **Undo** at the bottom for 8 seconds (`UNDO_DELETE_MS`); Undo puts the
  project's record back as it was (`getProjectRecord()` before the delete, `restoreProject()`
  after, in `src/lib/storage/projects.ts`) and opens it again if it was the open one. Clear all
  has no Undo: it asks first, and Back up is there.
- **File → Back up all projects** (item 74; the phone menu's, above Clear all saves): one zip of
  every named project, one `.json` each, as File → Export file makes it (so each one imports
  back on its own; with its ☆ since item 78 and its dates since item 81, which Import file brings
  back), named after the project (two of one name get " (2)"); the zip is
  "Ephemeral Wave projects YYYY-MM-DD.zip" (`src/lib/storage/backup.ts`, unit-tested, and
  `zipFiles()` from the export's zip). Nothing saved: it says so. Counted: `project/backup`.
- **Bringing a backup back** (item 81, the maintainer's note 5 after PR 200: "what will happen to
  my saves if I clear cache or browser history? … what if I want to use a different browser?"; a
  backup could be made, but only opened one file at a time). **File → Import file** (and the ☰
  menus') takes one project's `.json`, which opens as it always has, a new save of its own; or a
  backup's **.zip**, or **several files** at once, whose saves go into the list
  (`restoreSaves()` in `backup.ts`; `bringBack()` in `ProjectControls.vue`). Several files, since
  Safari unpacks a .zip as it downloads it.
  - **A save already here is left alone**: the same project (its id), whatever the file has, or one
    of the same name with the same settings (a backup's file imported alone before: another id).
    "The same settings" is the unsaved dot's own comparison (`comparableProject()`). To have a
    backup's version of a save beside the one here, unpack the .zip and import that file alone.
    A project here that has no name (not listed) or can't be opened (damaged) doesn't stand in the
    way: the file's comes in beside it. Of two copies of one project in the files, the newest.
  - **It comes back as it was**: id, name, ☆ and dates, so the list is in its old order. A backup
    made before item 81 has no dates of its saves: they get its own day, in its order (newest
    first).
  - **The open project stays open**, unsaved changes and all, so nothing is asked. The list opens
    (File → Open; the ☰ menu's is there already) with a line on top: "3 saves added. 1 was here
    already. “Song 05” is here in another version, which was left alone." (`restoreMessage()`),
    a file that couldn't be read by its name. It goes when the list closes. Nothing usable at all:
    an alert, as a file that can't be imported always had.
  - All of it is one IndexedDB transaction: with no room left, none of it.
  - `src/lib/export/unzip.ts` reads the .zip: the app's own, and one packed again by Finder or
    Windows (its files deflated, in a folder, with macOS' `__MACOSX` files, which are skipped). It
    checks each file's CRC. No library: the reader is 1 kB. `backup.ts` with it is a chunk of its
    own (4 kB), fetched as the File or ☰ menu opens, as the share link's packing is.
  - Counted: `project/restore`. Browser test: "item 81: Import file brings a whole backup back…".
- **"Saved in this browser only"** (item 81, note 5): a plain line at the foot of every Open list,
  in sight as the list scrolls, with **Back up** beside it (Back up all projects, which the ☰
  menus had at their list's end). Once there are saves, not on an empty list. The About panel's
  Privacy page says it in full: clearing the browser's data deletes them, another browser has its
  own, a backup is a copy.
- **One reminder** (item 81): a save that makes ten of them (`REMIND_FROM`) or more, with no backup
  ever made in this browser, shows "Your 10 saves are in this browser only: clearing its data
  deletes them." with **Back up** and **No thanks**: at the bottom of the Full view's window, and
  in the ☰ menus in the line's place (nothing covered). It waits for an answer (hidden while the
  File menu or the update notice is up, gone if deletes leave fewer than ten; after a reload the
  next save asks). Back up, a backup
  brought back, or No thanks, and it never comes again (`localStorage` `backup-reminder`: `made`
  or `no`). A browser that can't keep a No isn't asked. Counted: `project/backup_reminder`.
  Browser tests: "item 81: one reminder to back up…", "…the Simple view's ☰ menu says where its
  saves are…", and phone mode's "item 81: the ☰ menu says where its saves are…".
- The project name box is at most as wide as the room between Undo/Redo and Save (at 820 px it
  ran over Redo), and its text is 16 px on a touch screen, where iOS zooms the page in when a
  box with smaller text takes focus and stays zoomed (item 74, note 12; the Export dialog's note
  list too).
- **Share links** (PR 84; `src/lib/storage/share.ts`, unit-tested): File → **Share link…**
  packs the project as it is now (unsaved changes included) into the link's fragment,
  `/studio2/#p=<code>`, which is never sent to the server, so it works on static hosting. The
  code is the export file's shape (`{ version, meta: { name }, data }`, without the project id
  and `ui`, so the theme and open panels stay the recipient's, and without the recorded
  sound, `synth.sample`), as JSON, deflated
  (`CompressionStream('deflate-raw')`) and in base64url. Its first letter says how: `d` since
  item 78 (below), `z` from PR 84 to item 78, the whole project (still opened: a unit test and the
  browser test open one), or `j`, plain JSON, where a browser has no CompressionStream. A touch
  device gets its share sheet (`navigator.share`); a computer gets the link copied ("Link
  copied" at the bottom), or a box to copy it from if the clipboard is refused.
  Opening one (`SHARE LINK` section of `useProjectSync.ts`): at startup, instead of the last
  project, the link's project opens as an **unsaved copy** (`projectStore.openShared()`: a new
  id, `fromLink`, nothing written to IndexedDB until Save, so it never replaces a saved project
  and isn't in File → Open; `lastProjectId` isn't set to it until it's saved, so a reload
  brings back the project from before), checked by `validateAndMigrate()` as an import is. The
  fragment is taken out of the address bar once read (`history.replaceState`), so a reload
  doesn't open the link again over the work since. `ShareNotice.vue` says "Shared pattern:
  Name. Press Play" (browsers don't play audio before a tap; its Play is that tap) until
  playing starts or ✕. A link pasted into an open page (`hashchange`) asks first when there
  are unsaved changes (`projectStore.hasUnsavedChanges()`, ProjectControls' dot). A damaged or
  cut-short link says so and the last project opens. A browser test covers it. Not built yet:
  a "pattern only" link that keeps the recipient's sound. JSON stays the file format.
  **Shorter links, `d`** (item 78, the maintainer's note 8 after PR 196: a texted link was very
  long, and some phones cut it short): the link carries only what differs from a new project.
  A rolled song's link went from about 3,560 characters to 2,500 (measured on 24 songs, the
  longest 2,900; 28 % shorter, the review's ~2,400 and 27 % before item 73's songs grew), a
  new project's from 2,040 to about 80, four pads and a tempo from 2,100 to about 220.
  - **The new project is a frozen copy**, `src/lib/storage/shareBaseD.json` (7.7 kB: what a
    computer's and a phone's new project share, as this version makes it, the link's way: no
    `ui`, no recordings), never today's factory settings, which a later version can change: a
    link keeps opening as it was made. **Never change it**: a unit test checks its SHA-256 and
    opens a `d` link made with item 78. A later version whose new project differs keeps it (its
    links are a little longer) or brings a base of its own under a new letter, keeping this one.
  - **The changes** (`src/lib/storage/shareDiff.ts`, unit-tested with 5,000 random values): an
    object holds only its keys that differ (`'-'` lists those gone); a list of objects (the
    lanes, the pattern slots, a slot's tracks) only the items that differ, by place, with `'l'`
    its length if that changed; anything else, a list of numbers, words or on/off included, is
    the value whole (by place came out longer once deflated: a rolled song changes most of a
    row); `{ '=': value }` where a change could mean two things. Then each list of on/off is
    written as `!` and 1s and 0s (a string that starts with `!` gets another). Measured on the
    24 songs: changes alone 2,710, on/off as digits 2,550, lists of objects by place too 2,500
    (and four pads 540, then 190).
  - A link asking for a list longer than 4,096 is refused, and a key `__proto__` is ignored (a
    link is anyone's).
  - **Its own chunk**: `share.ts`, `shareDiff.ts` and the base (4 and 6 kB) are fetched when the
    File menu or the ☰ menu opens (a phone's share sheet wants a recent tap, so it's ready before
    one) and when a link is opened; `shareCode.ts` (where a code sits in a link) stays in the
    main chunk, which every start uses. The main chunk was 800.2 kB with item 78, over the
    limit, 796.5 kB after (docs/checks.md).
  Counted (see "Analytics"): `share/made` and `share/opened`, never what the link carries.
- A saved project that fails the project check (damaged, or unreadable by this version) is
  never opened: `loadProject()` throws a `BrokenProjectError` (with the project's name). At
  startup, `useProjectSync.ts` then starts a new project and says so in an alert; from
  File → Open, `ProjectControls` says so and keeps the current project. The broken record is
  left in IndexedDB untouched (it still shows in the Open list).
- While the dot shows unsaved changes, `ProjectControls` asks before the page is closed or
  reloaded (`beforeunload`). A project made with File → New counts as unsaved until it's saved.
- **The first visit plays something** (PR 87): the very first visit in a browser (no share
  link, no `lastProjectId`, and no `visited` flag, which every visit sets) opens a starter beat
  instead of empty pads: a built-in sound and a built-in pattern, picked at random
  (`startFirstVisit()` in `DrumSequencer.vue`, which `useProjectSync.ts` calls before the first
  project is made), their buttons lit as if clicked; the counter's `visit/first`. A
  reload reopens it as any project. File → New stays empty (the maintainer's call). The browser
  tests set `visited` before every page loads, so they start from empty pads; one test opens a
  context of its own for the first visit.
- `localStorage` keys (all prefixed): `lastProjectId` (reopened on load), `visited` (the app
  has been opened in this browser: no starter beat), `reset-ui-next` (no longer set since item
  74, and removed at start: see "New and a deleted open project start from factory defaults"
  above), `seqOpen`, `ui-theme`,
  `midi-map` (MIDI learn's links, see "MIDI learn"), `mm-generated` (Generate has been
  pressed: no more hint, see "Melody Maker"), `scope-mode` (the rail's scope: `wave` or `xy`),
  `last-visit` (the day of the last visit, a day number, for the counter's returns; never sent:
  see "Analytics"), `backup-reminder` (the reminder to back up is settled: `made` or `no`, item
  81).
- `instruments[]` holds only the synth lane (`synth-voice`) since PR 120, which removed the
  hidden kick, snare, hihat and custom sample lanes. An older project's lanes of those names
  aren't loaded: if it has no `drums` group, their steps, velocities and mutes go into the Drums
  rows (kick → Kick, snare → Snare, hihat → Hat; `drumsFromOldLanes()` in `snapshot.ts`); a
  custom lane's sample was never saved, so it's dropped. The list stays a list so saved projects
  stay compatible.
- Melody Maker settings (key, scale, range, what Generate makes (`mode`: `random` or `arp`;
  older projects keep the current one), arp pattern, rate, octaves, tones and Skip) live in
  `melodyUi`. `MelodyMaker.vue` reports each change with an event, and follows `melodyUi`
  through its `initial-*` props when a project loads. Since PR 68 that includes Skip
  (`arpSkip`), which was the ⋯ menu's and wasn't saved.
- The JSON import/export format is `{ version, projectId, meta, data }`, validated by
  `validateAndMigrate()`, which also checks every project loaded from IndexedDB. It only
  checks the types of `data.meta.name`, `data.selectedWaveform` and each lane's fields
  (`LANE_FIELDS`, including the synth lane's `ratchets`, a list of numbers, `repeatNotes`, a
  list of strings, and `accents` and `slides`, lists of booleans, item 42); other sections are free-form, and unknown fields are kept, so a new
  parameter needs no change there. A file that fails the check is refused as a whole
  ("Import failed"), and the console says which field was wrong.
- If you add a parameter: add its ref to `projectState` in `DrumSequencer.vue` (and the
  `ProjectState` type), to `buildSnapshot`, `applySnapshot` and the factory defaults in
  `snapshot.ts` (a sound setting in `resetSoundToFactoryDefaults`, see "Presets (the Sounds box)"; the default
  must match the ref's starting value; a browser test compares File → New with a fresh page),
  and to `changeEverything()` in `testState.ts` (the round-trip test names any setting it
  doesn't cover). If it affects sound, also to
  `liveEngine.ts`, `exportState` and `scheduleStepSequencer.ts` (a setting of the note: to
  `VoiceSettings` and `playNote()` in `note.ts`, and to `RhythmSettings`, `createRhythm()`,
  `RHYTHM_DEFAULTS` (its factory value) and `rhythmVoice()` in `src/lib/machines/rhythm.ts`;
  anything that makes noise or
  takes time must still let the stems add up: see "The tape pedal"). Treat a missing field in an
  older snapshot as "use the default", so existing saved projects still load. A song's setting
  that a sound preset mustn't touch goes in a group of its own, not in `fx`, which a Synth sound
  preset sets whole: `chop` (item 65) and `master` (item 68), each off when a whole project saved
  before it opens (it has `instruments`) and left as it is by a part of one.
- **The ambient sounds** (item 82) are saved only once there's something to say: `patterns.ambience`,
  a list of names a slot (null for none), with one on in any pattern; `ambience: { level }` with one
  on, or once Level is off its 50 %. Missing: none on, 50 %. So a share link without them is as long
  as before.

## Undo / redo
- `src/composables/useUndoHistory.ts` (called once from `DrumSequencer.vue`) keeps a history of
  snapshots (`src/lib/project/history.ts`, up to 100 steps, in memory only, not saved). Each
  entry is the whole snapshot except `ui`, so the theme and which panels are open are never
  undone. A new saved parameter is covered automatically.
- It watches `projectStore.data` (replaced by `useProjectSync.ts` after each change, once the
  settings have been still for 100 ms) and records a step once the settings have stayed the
  same for 400 ms (`SETTLE_MS`) and no pointer is held
  down, so a knob drag or a burst of arrow keys is one step. Undo first records anything still
  pending (it compares the settings themselves, so a change too recent to be in the store
  counts), so it always goes back past the latest change. The page's (or a newly opened
  project's) first 400 ms are its starting point.
- A long string (a recording: the microphone's sample, Drums' kept sounds) is stored once, in a
  pool, and each entry holds a short reference to it (`history.ts`, PR 119; `POOLED_LENGTH`), so
  100 undo steps don't hold 100 copies of every recording.
- Opening, importing or creating a project (a new `projectId`) starts a fresh history; File →
  New and Open can't be undone. File → Save as… doesn't: it's the same work under a new name.
- While an undo/redo is applied (two ticks), changes that follow by themselves (a panel
  reacting to its props, or the synced delay time following the tempo) are folded into that
  entry, so they don't count as a new change that throws away the redo side. A browser test
  covers this.
- Undo changes the project like any edit, so the unsaved dot shows; it doesn't stop playback.
