# Saving, projects, undo and share links

How the settings are saved (projectState, snapshots, the project store), storage names, the first
Save's name, Save a copy…, File → Open, albums, the safety copy, share links, the first visit, the
project file's format, what a newer version's saves need, adding a parameter, and undo/redo. Moved here from CLAUDE.md word for word (PR 164, the plan's item 47; only a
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
- The starting tempo (a fresh page, File → New) is **90 BPM since item 99** (the maintainer's note 4 after PR 220;
  120, most DAWs' default, from PR 40 on). A saved project has a tempo of its own, and a share link is read against
  `shareBaseD.json`, whose project is at 120 for good, so nothing made before moved (a unit test in
  `share.test.ts` says so): `DEFAULT_TEMPO` in `src/lib/delaySync.ts`, which
  the `tempo` ref, `resetToFactoryDefaults()` and the default delay time use. It was 80 until
  PR 40; browser tests whose timings were worked out at 80 set it first (`setTempo(page, 80)`).
- Storage names come from `src/lib/storage/namespace.ts` and include the site folder, because
  browsers share storage across a whole website: `/studio2/` uses the IndexedDB database
  `ewave-studio2-db` (and since item 84 `ewave-studio2-draft`, the safety copies) and
  `localStorage` keys `ewave-studio2:*`. Version 1 on `/studio/` uses
  `ewave-db`, `ewave:*`, `seqOpen` and `ui-theme`, so the two never see each other's projects
  or settings. Always go through `STORAGE_NS` / `storageKey()`; never hard-code a name.
- `useProjectSync.ts` copies the settings into `projectStore.data` (a new snapshot object each
  time), but not on every change: a deep watch on `projectState` (it only reads the refs)
  notices a change, and the snapshot is built and compared as JSON once the settings have been
  still for 100 ms (`SYNC_MS`). A burst of 30 knob steps used to turn the snapshot into JSON
  about 150 times; now it's about 3 (a browser test counts). `projectStore.flushPending()`
  copies a pending change at once: `store.save()` calls it, and `ProjectControls` before
  Download this song and the unsaved-changes check, so a change made just before them is included.
  Read `projectStore.data` for anything the user asked for only after `flushPending()`.
  `buildSnapshot()` must read only `projectState`, or its changes would go unnoticed. A
  project put into the store (opened, imported, new) is applied back to the settings; the
  store's own copies of the settings are not. What
  `applySnapshot()` corrects while loading (for example an older project's delay time) is
  stored straight back, before `ProjectControls` notes the project as saved, so the export
  and undo history match the settings and the dot stays "saved". Edits are written to IndexedDB
  (`projects` store) only on an explicit Save in `ProjectControls` (the Save menu item or
  Ctrl/Cmd+S); creating a project also writes an initial record. A status dot shows unsaved
  changes; the Simple view's and the phone's ☰, which has Save behind it, wears one too (item 84:
  `store.unsaved`, docs/play-view.md and docs/phone.md).
- **A first Save asks for a name** (item 84). Save on a project nobody has saved yet, or that has no
  name, asks "Name your project:" with one filled in ("My song 1", or the first number that's free:
  `freshName()`), so OK is enough; Cancel saves nothing (`nameToSave()` in `ProjectControls.vue`).
  A browser that shows no questions (one inside another app, or one told to show no more of them)
  answers Cancel by itself, at once (`BY_ITSELF_MS`): Save then takes the name it proposed.
  Until item 84 a first visit's project, which is called "Untitled", was saved under that with no
  question: the key said Saved, but the lists and Back up left out anything called "Untitled", so
  after the next New the song was nowhere to be found.
  - **The songs it hid are back.** Which records are saves is one rule for the lists, the backup and
    the reminder, `isSaved()` in `src/lib/storage/saveList.ts` (unit-tested): one somebody named, or
    one called "Untitled" whose date is later than the day it was made. A new project's record,
    which the app writes by itself, has the two the same (`saveProject(…, fresh)`), and a Save always
    makes the date the later one. One with no name at all was never saved (Save asked for a name
    then, too), whatever its dates: until item 74 the app wrote each File → New twice.
  - The store's `hasSave` says that the open project is a save, `stored` that it has a record at all;
    `lastProjectId` is only set to one that's stored, so a project the browser couldn't write
    never takes the place of the one the next visit should open.
- **The top bar and the File menu** (item 110, the maintainer's notes 13, 14, 15 and 17 after PR 229; menu A
  of three mockups, `scripts/mockups-229/`; the `FILE MENU` and `NAME` sections of `ProjectControls.vue`).
  - **The top bar only says** (item 115, the maintainer's note 3 after PR 232: "I only want the yellow dot/green dot … I don't want a
    'Saved' message next to it … that you can click to save … I don't want it to be an editable field"; look A of three): **a dot**
    (`.pc-dot`), green when the song is saved and yellow when it isn't, right after Undo and Redo, so **it's always in the same
    place**, then **the song's name** in plain words from its left edge (`.pc-song`, about 50 letters at 1280 px). Neither is pressed.
    Save and Rename… are in the File menu, and under 720 px Undo and Redo too (item 120: docs/conventions.md, "Layout"). The dot's name for a screen reader, and its tooltip, is "Saved" or "Not saved". Item 110 had the
    name in the middle, a click making it a box, and the dot after it with a word that saved: the dot moved with the name's
    length, and the word was Claude's, against the note. Don't put a word beside it again.
  - A song with no name is "Unnamed song" in italics (`songName`: one called "Untitled" nobody saved is such a one), which also mended a
    fault: after New the box was simply blank.
  - **What counts as saved** is `unsaved`: a song nobody has saved isn't, so a first visit's beat can be saved as it is (until item 110
    it read Saved, and Save was grey). The question before work is lost, the ☰'s dot and
    `beforeunload` still go by changes alone (`dirty`): a song nothing was done to is no loss.
  - **File → Rename…** (item 115, under Save a copy…; the ☰ menus' name box does the same, `rename()`): asks "Rename this song:" with its
    name in the box. A saved song's new name is **its name at once**, in the lists too (`renameProject()` writes the
    record's name alone, its date as it was), whatever else isn't saved yet, so the dot stays as it is; until then a rename was a change waiting
    for Save. A song nobody has saved takes it as the name its first Save uses, without asking.
  - **The File menu**: New song, Open a song ▸; Save (with its keys, Ctrl S or ⌘ S), Save a copy…, Rename…; Share a link,
    Export audio or MIDI…; and **Song files ▸**, a second list for the rarer ones: **Download this song** ("Save to a
    file" until now, which left what file and where unsaid), Open a song file… and Back up every song. Then Phone view and
    Install app… where they apply. Nothing was taken out. The words say song, not project, everywhere
    they're seen; the code and the saved files keep "project".
  - **Its look** is Roll a song's list, a size larger (38 px rows, 14 px capitals, on a screen in the theme's
    ink, a ring in the accent), and **the page goes dark behind it** (`.pc-dim`, as a pad's ⋮ does); a click on
    the dark only closes it. Under 768 px the Song files rows open under their own row.
  - Browser tests: "item 110: …" and "item 115: …" (the top bar, Rename…), and PR 125's and item 85's for the lists.
- **File → Save a copy…** (PR 60; "Save as…" until item 110; Ctrl/Cmd+Shift+S; `SAVE AS` section of `ProjectControls.vue`,
  `saveAs()` in the project store): asks for a name (suggesting "Name copy"), saves the
  settings as they are now, unsaved changes included, as a new project, and makes it the open
  one; the project open before stays as it was last saved. Renaming (Rename…, the row under it) stays a
  rename: a typo fixed shouldn't leave copies. The plan's "maybe ask, on Save after a rename,
  rename or save as new" wasn't built: a question on every such Save would interrupt, and
  Save a copy… is there. A name another saved project has asks "already exists. Replace it?" and
  saves over that one (its id); the project's own name is a plain Save. It's the same work
  under a new name, so the undo history carries on (the store's `continuedId` /
  `isContinued`, which `useUndoHistory` and the bar queue check; opening or creating a
  project clears it), and a key waiting for the bar still comes. File → New with Shift held
  (an older, hidden way to copy) still makes an unnamed copy.
- **File → Open a song's list** (PR 125; `src/lib/menuAim.ts`, unit-tested; Song files' is the same since item 110, and a mouse on
  its way to one list may cross the other's row): it opens beside its row
  on a mouse hover and closes when the mouse leaves, except while the mouse is heading for it:
  inside the triangle between where it left the row and the list's left edge, for up to
  600 ms (a "menu aim", as Amazon's menus do). Until then a mouse moved down and right from
  Open crossed Save a copy… on the way and closed the list. A move anywhere else closes it at
  once. A browser test moves diagonally (open all the way) and straight down (closed).
  On a computer the list stops at the window's bottom, with its own scroll bar (item 74, note
  3: a long list ran past it, and the page's scroll bar came and went, shifting the app; its
  height is set as it opens, `--open-max`, and its width, `--open-w`). The phone's list has its own, 70% of the screen.
  Its dates are the ☰ menus' short ones since item 110 ("Today 14:02", "Nov 24"; the whole one in the tooltip), as
  long ones cut the names.
- **Stars, the Starred filter and a search box** (item 78, the maintainer's note 6 after PR 196:
  rolled songs are quick to make, so saves pile up; the note's other idea, albums, came with item
  84, below). Every Open list (File → Open, the Simple view's and the phone's ☰ menus) has a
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
  doesn't change (a star isn't a change), Save a copy… makes a save without one (over another save
  of that name, that one's stays), a share link and File → Download this song don't carry it, and
  **Back up every song** does (its files' `meta.starred`, which File → Open a song file brings back).
  Undo after a delete puts it back with the record. Counted: `project/star`,
  `project/starred_filter`, `project/find`. Browser tests: "item 78: a ☆ on each save in File →
  Open…", "…the Simple view's ☰ menu stars, filters and finds its saves…", and phone mode's "item
  78: the ☰ menu's saves have their ☆…".
- **Albums** (item 84, the maintainer's note 1 after PR 206: "Be able to assign songs to 3 different
  project albums that can be named. This will also help with save file management"; the designer's
  sketch on that review's page). Three labels: a save is in one of them or in none. Over every Open
  list, **All** and a key for each album with its cover (its picture: below) and its name
  (`AlbumBar.vue`; how many saves are in each, until item 119: "just leave the icon image and the name inside those 3 buttons", the maintainer's note 2 after PR 238. The
  heading under them still says it, and a screen reader hears it on the key). A key shows that album alone, with its name under the keys, to
  change: Enter or a click elsewhere keeps it, Escape doesn't, an empty one is "Album 1" again (40
  characters at most). Stars, ★ Starred and the search box work inside it.
  - **The list opens where it was left** (item 115, the maintainer's note 5 after PR 232): on the album, or All, last shown, in every view
    and on the next visit too (`album-shown` in this browser's storage, `albumShown()`; it always opened on All before). The search and
    ★ Starred still start empty. So the lit album's key does nothing when pressed (it went back to All): All has its own. A backup brought back shows All, where what came in is.
  - **All has a heading too** (item 115, note 4: "I'd like it to be consistent across the ALL list and the 3 album list of songs"): the
    albums' three covers fanned out, "All songs" and how many, as tall as an album's in each view, so the search box and the first song are at one
    height in all four lists.
  - **An album takes ten songs** (item 115, note 6: "in order to force a user to only save 10 per album"; `ALBUM_MAX`, `isFull()`).
    Its heading says "3 of 10 songs", or "10 of 10 songs: full"; a full one's key among a save's choices is grey and says Full, and
    pressed only says so. `setAlbum()` counts again as it writes, for two tabs. **Nothing is ever taken out or refused**: a new save is in no
    album, so Save is never in the way; an album with more than ten from before keeps them all and takes another once it has fewer.
    From a backup, an album gets its ten newest and the rest come under All, and the message says so.
  - **A save's cover**, the square its row starts with (dashed while it's in none), opens the choices
    in the row's place (`AlbumPick.vue`): No album, or one of the three. Escape leaves it as it was,
    the keyboard back on the cover. A save moved out of the album showing stays in its place until the
    list opens again, as one starred does.
  - **An album's picture can be changed** (item 100, the maintainer's note 9 after PR 220: "make it so the album
    image can be changed for any of the saved albums"). The album shown has its cover beside its name, with a small
    ✎: a press opens the fourteen there (Sunset, Sea, Hills, Beach, Moon, Planet, City by day, City at night, Night
    drive, Fire, Cassette, Swirl, Jellyfish, Blossom: the first three were all there was, the eleven the maintainer
    picked of sixteen), one press picks and closes, Escape leaves it. Two albums may have the same one. The picture is
    this browser's, as the name is, but in a setting of its own (`album-covers`): an open page of an older version
    writes the names alone, and would have dropped the pictures. The ids (`COVERS` in `albums.ts`) are saved: never
    rename one, and one this version doesn't know shows the album's first.
  - **Kept with the save**, as its ☆ is: `meta.album` on its record, 1 to 3, only when it's in one
    (`setAlbum()` in `projects.ts`). A Save keeps it, its date doesn't change, Save a copy… makes a save in
    none, and a share link or Download this song says nothing of it. The three names are this browser's
    (`localStorage` `albums`; `src/lib/storage/albums.ts`, unit-tested).
  - **In a backup** each save's file has its album and that album's name. Open a song file finds the album
    by its name (capitals aside, and the name here keeps its own), as another browser may have other
    albums; else one that nobody has used or named takes the name, its own number first
    (`albumFor()`). A picture that was changed goes along (`meta.albumCover`), into an album that has no songs here and
    whose own picture nobody changed. With none free, the save comes in without one and the list says so. A single
    file of a backup brings its ☆ and album too (`restoreMarks()`).
  - The Simple view's keys are a finger's size (44 px), each name under its cover; a phone's are the
    covers alone with their numbers, the album's name on one line. It's a chunk of its own
    (`src/components/albums/`, with the fourteen covers), fetched as the File or ☰ menu opens.
  - An order, playing an album through and exporting one as a set wait for v3 (docs/plan.md).
  - Counted: `project/album` (a save put in one), `project/album_filter` (one shown),
    `project/album_name`, `project/album_picture`. Browser tests: "item 84: three albums over the list…", "…the Simple view's
    menu has the albums…", and phone mode's "item 84: the phone's ☰…"; for the pictures, "item 100: any album's
    picture…", "…in the Simple view's menu…", and phone mode's "item 100: …in the ☰ menu…".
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
- **Asking before work is lost** (item 74): with changes not saved, File → New, Open (of
  another project, or of the open one, "Go back to “Name” as it was last saved") and Open a song file
  ask first ("“Name” has changes that aren't saved. Open “Other” anyway?"; `keepWork()` in
  `ProjectControls.vue`), as a share link pasted into an open page does. Open a song file asks once a
  file is chosen, by its name, and only when it opens one project (item 81; it asked before the
  picker): a backup, or several files, replaces nothing. A new project that
  nothing has been done to asks nothing. The browser tests' `chooseFromFileMenu` says yes to
  these unless a test listens for the question itself.
- **Undo a delete** (item 74): a delete (the 🗑 in Open's list, or the phone menu's) shows
  "Deleted “Name”" with **Undo** at the bottom for 8 seconds (`UNDO_DELETE_MS`); Undo puts the
  project's record back as it was (`getProjectRecord()` before the delete, `restoreProject()`
  after, in `src/lib/storage/projects.ts`) and opens it again if it was the open one.
- **Clear all saves…** has no Undo, so since item 84 it downloads a backup first and then asks: "A
  backup with your 12 saves was just downloaded. Delete them all from this browser? There is no
  undo." (if no backup could be made, it says that instead). It's the Full view's alone, at the foot
  of File → Open's list: in the ☰ menus it sat a finger's width under the last save's 🗑.
- **File → Back up every song** (item 74): one zip of
  every save (`isSaved()`), one `.json` each, as File → Download this song makes it (so each one opens
  back on its own; with its ☆ since item 78, its dates since item 81 and its album since item 84,
  which Open a song file brings back), named after the project (two of one name get " (2)"); the zip is
  "Ephemeral Wave Studio songs YYYY-MM-DD.zip" (`src/lib/storage/backup.ts`, unit-tested, and
  `zipFiles()` from the export's zip). Nothing saved: it says so. Counted: `project/backup`.
- **Bringing a backup back** (item 81, the maintainer's note 5 after PR 200: "what will happen to
  my saves if I clear cache or browser history? … what if I want to use a different browser?"; a
  backup could be made, but only opened one file at a time). **File → Open a song file…** (and the ☰
  menus'; "Import file" until item 86, "Open a file…" until 110) takes one project's `.json`, which opens as it always has, a new save of its own; or a
  backup's **.zip**, or **several files** at once, whose saves go into the list
  (`restoreSaves()` in `backup.ts`; `bringBack()` in `ProjectControls.vue`). Several files, since
  Safari unpacks a .zip as it downloads it.
  - **A save already here is left alone**: the same project (its id), whatever the file has, or one
    of the same name with the same settings (a backup's file imported alone before: another id).
    "The same settings" is the unsaved dot's own comparison (`comparableProject()`). To have a
    backup's version of a save beside the one here, unpack the .zip and import that file alone.
    A project here that nobody saved (not listed) or that can't be opened (damaged) doesn't stand in
    the way: the file's comes in beside it. Of two copies of one project in the files, the newest.
  - **It comes back as it was**: id, name, ☆, album and dates, so the list is in its old order. A backup
    made before item 81 has no dates of its saves: they get its own day, in its order (newest
    first).
  - **The open project stays open**, unsaved changes and all, so nothing is asked. The list opens
    (File → Open; the ☰ menu's is there already) with a line on top: "3 saves added. 1 was here
    already. “Song 05” is here in another version, which was left alone." (`restoreMessage()`),
    a file that couldn't be read by its name, and how many a newer version of the app made. It goes
    when the list closes. Nothing usable at all: an alert, as a file that can't be imported always had.
  - All of it is one IndexedDB transaction: with no room left, none of it.
  - `src/lib/export/unzip.ts` reads the .zip: the app's own, and one packed again by Finder or
    Windows (its files deflated, in a folder, with macOS' `__MACOSX` files, which are skipped). It
    checks each file's CRC. No library: the reader is 1 kB. `backup.ts` with it is a chunk of its
    own (4 kB), fetched as the File or ☰ menu opens, as the share link's packing is.
  - Counted: `project/restore`. Browser test: "item 81: Open a song file brings a whole backup back…".
- **"Saved in this browser only"** (item 81, note 5): a plain line at the foot of every Open list,
  in sight as the list scrolls, with **Back up** beside it (Back up every song, which the ☰
  menus had at their list's end). Once there are saves, not on an empty list. The About panel's
  Privacy page says it in full: clearing the browser's data deletes them, another browser has its
  own, a backup is a copy.
  - **Safari's says "Only in this browser, which may delete them after a week away"** (item 84), and
    so does every browser's on an iPhone or iPad (`KEPT_HERE`; `navigator.vendor` is Apple's there).
    WebKit deletes what a site's scripts have stored, IndexedDB and `localStorage` included, after
    seven days of the browser's use without a tap or click on the site
    ([WebKit, March 2020](https://webkit.org/?p=10218)). An app opened from the Home Screen
    is exempt ([WebKit](https://webkit.org/blog/11338/cname-cloaking-and-web-privacy/)) and has the
    usual line; it keeps saves of its own, apart from Safari's
    ([bug 237350](https://bugs.webkit.org/show_bug.cgi?id=237350)).
- **One reminder** (item 81): a save that makes ten of them (`REMIND_FROM`) or more, with no backup
  ever made in this browser, shows "Your 10 saves are in this browser only: clearing its data
  deletes them." with **Back up** and **No thanks**: at the foot of the Full view's window, after every
  other message (docs/conventions.md, "Messages"), and
  in the ☰ menus in the line's place (nothing covered). It waits for an answer (hidden while a
  menu is open or another message is up, gone if deletes leave fewer than ten; after a reload the
  next save asks). Back up, a backup
  brought back, or No thanks, and it never comes again (`localStorage` `backup-reminder`: `made`
  or `no`). A browser that can't keep a No isn't asked. Counted: `project/backup_reminder`.
  Browser tests: "item 81: one reminder to back up…", "…the Simple view's ☰ menu says where its
  saves are…", and phone mode's "item 81: the ☰ menu says where its saves are…".
- The song's name is at most as wide as the room between Undo/Redo and the keys at the right (at 820 px it
  ran over Redo), and its box's text is 16 px on a touch screen, where iOS zooms the page in when a
  box with smaller text takes focus and stays zoomed (item 74, note 12; the Export dialog's note
  list too).
- **Share links** (PR 84; `src/lib/storage/share.ts`, unit-tested): File → **Share a link**
  packs the project as it is now (unsaved changes included) into the link's fragment,
  `/studio2/#p=<code>`, which is never sent to the server, so it works on static hosting. The
  code is the project file's shape (`{ version, meta: { name }, data }`, without the project id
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
  doesn't open the link again over the work since. `ShareNotice.vue` says "**Name**, shared with
  you" ("A song, shared with you" without a name; "Shared pattern: Name. Press Play" until item 85,
  though it's a whole song), with a Play key (browsers don't play audio before a tap; it's that tap),
  until playing starts or ✕ (docs/conventions.md, "Messages": one at a time, clear of the Simple view's
  bottom bar, where it covered the tempo and the patterns until item 85). On a phone held upright, where a friend's link usually opens,
  the page that says to turn it has "Play “Name”" (docs/phone.md). A link pasted into an open page (`hashchange`) asks first when there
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
- **The safety copy** (item 84). Work that isn't saved lived only in the open tab: closed by
  accident, or dropped by the browser (a phone or tablet does it to make room), it took the song
  with it. Now `src/composables/useSafetyCopy.ts` keeps a copy while there's work to lose (what New
  and Open ask about), about half a second after a change (`KEEP_MS`) and at once as the page is hidden or
  left, in a small database of its own (`src/lib/storage/draft.ts`, unit-tested). **The next start
  opens it as it was, still not saved** (`projectStore.openDraft()`, `leftOpen`): the dot shows, and a
  note says "My song 1 is as you left it, not saved yet" with **Save** and ✕ (`ShareNotice.vue`),
  until it's saved, dismissed, playing starts, or 12 s have passed. The copy goes once the work is saved
  or given up (New, Open or Import, which ask first).
  - **One copy a tab**, under an id the tab keeps (`sessionStorage`: a reload has it, and so has a tab
    the browser dropped), so two tabs never write over each other's. A start opens its own tab's
    copy, else the newest whose tab is closed: an open tab holds a Web Lock on its id. A tab
    duplicated starts with the other's id: it opens the same work, then keeps a copy of its own. A
    browser without Web Locks (Safari before 15.4) may open the work of a tab that's still open,
    beside it; nothing is lost.
  - **It isn't a save.** No list or backup has it, it never touches one, and a copy older than its
    project's save is dropped. A share link opened leaves it for a later start.
  - **It takes what has settled** (`useProjectSync`'s 100 ms), never what's halfway through a burst of
    changes: handed to the store early, that would be an undo step of its own. Only as the page is
    left does it take the change made just now too.
  - **The last change counts too.** Left to itself, a database's write waits for the page once more, so
    one begun as the page was left was lost each time (0 of 14 reloads kept the last change); the
    write now ends itself (`commit()`: 14 of 14). Safari's engine drops even that, so the copy is
    made before the browser's question on leaving as well, and an iPad, which asks no question, can
    lose about the last half second. A copy takes 0.5 ms (2.4 on a device six times slower).
  - A copy that stops the app as it opens would stop every start after it, so each start notes its
    try, and after three (`MAX_TRIES`) the app asks first. The first copy after a start clears the
    tries: 2 s in (`FIRST_MS`), when the app is surely up, or as the page is left, so reloading in a
    hurry isn't taken for a start that failed.
  - It says nothing when it can't be kept (a browser that's full): the work is still in the tab, and
    Save has the words. Counted: `project/unsaved_back`.
  - **What's changed while a new project is still being stored stays** (a fault its tests found):
    `useProjectSync` applied a new project's settings once more after its record had been written,
    which took back a pad or knob touched meanwhile. It hardly showed until the start had a copy to
    look for first.
  - Browser tests: "item 84: work that isn't saved comes back after a reload…", "…a change made just
    before a reload is kept too…", "…each tab keeps its own copy…", "…what's changed while a new
    project is still being stored stays". And in Safari's engine, as an iPad needs it most:
    `scripts/webkit-check.mjs` reloads a song nobody saved, soon after a change. It's back about a
    second later there; opening a saved one takes 0.7 s, as before.
- **A save that fails** (item 84) says why in plain words and offers the song as a file: "This browser
  couldn't save your song. Its storage may be full, or set to keep nothing for this site. Your music
  is still here. Download it as a file?" (`saveFailed()`; it said "See console for details"). The name typed is kept, for the file and
  for the next Save, which tries again; the dot stays; and after a Save a copy… the open project is the
  one it was (`saveAs()` writes first). A new project opens even where its record can't be written; until
  then the app was left half open, its Save grey.
  - **A storage that never answers** is such a failure too: Safari's engine leaves every page of the site
    waiting, until the browser is closed, once a very first visit was left in its first second, as the
    databases were being made (seen in WebKitGTK; the browser's fault, and version 2 had it all along:
    Save said "Saving…" for ever). `getDb()` waits 5 s (`ANSWER_MS`; 1 s once it has been silent), then
    the start says that the saves can't be read just now and opens a new project, the lists and Back up
    say so, and Save says "its storage isn't answering. Closing the browser and opening it again should
    help", with the file. Browser test: "item 84: a browser whose storage never answers…".
- **A newer version's saves are left alone** (item 84, for v3, which will share this browser's
  storage with copies of this version still open in a tab). What a later version raises is the
  project's `version` (`CURRENT_VERSION`, 2) or the database's (`DB_VER`, 1). This version then:
  - doesn't write over a record with a higher `version` (`saveProject()`: Save says "A newer version of
    the app keeps your saves now, so this one leaves them alone" and offers the file), and doesn't
    open one, nor a file, a share link or a safety copy (`NewerVersionError` in
    `projectSchema.ts`): "“Name” was made with a newer version of the app, so this one can't open it.
    Close the app and open it again to get the newest version.";
  - lets go of the database when another page wants to raise its version (`blocking` in `db.ts`), so
    that one doesn't wait for this tab to close. From then on its list says the same words, and it
    still plays and exports;
  - keeps what a record's `meta` has that it doesn't know (`saveProject()` spreads it). **It doesn't keep
    what `data` has that it doesn't know**, as a Save writes the settings it has. So a version that
    adds a setting which an older copy's Save mustn't drop raises `CURRENT_VERSION` with it.
  - Browser test: "item 84: a newer version's saves are left alone…"; unit tests in
    `projectSchema.test.ts`, `backup.test.ts`, `draft.test.ts` and `share.test.ts`.
- **A damaged file or link opens as far as it can, or is refused** (item 86; a badly damaged one could
  hold the page up). `applySnapshot()` takes a number only within what the app can play: its
  knob's range or wider (`hold()`, `within()`; a pattern's own pedals the same, `PEDAL_LIMITS` in
  `ownSound.ts`), and a word only if it knows it (`word()`). A list is fitted to its steps. Anything
  else leaves the setting as it is, so nothing a version of the app saved changes as it opens. A link's
  code, and a file in a .zip, are unpacked only so far (`inflateRaw()`, `UNPACK_MAX`, about ten times
  the largest project; a whole .zip `ZIP_MAX`): past that they're refused, in the words a damaged one
  gets. **A new setting needs its limits here too.** `snapshot.test.ts`'s "a damaged project",
  `share.test.ts`, `backup.test.ts`.
  - **A fault found on the way: FM on Free came back on a ratio.** Free is saved as `null`, which was
    read as "not saved": a project saved on Free opened, and undid, on the ratio there was (a fresh
    page's Lock). Now it's Free again.
- **A browser that keeps nothing for a site** (item 86; its settings can block a site's storage, and then
  the very mention of it is an error, which left the page empty). The app opens and plays: what it
  remembers goes through `remembered()` and `remember()` (`namespace.ts`), never `localStorage` itself.
  A notice says "Saving is off: this browser won’t let the app keep anything. Download this song, in the
  menu, keeps it." (`SAVING_OFF_MESSAGE`, `tell()`), and Save offers the file. Browser test: "item 86:
  where the browser keeps nothing, the app opens and plays…".
- A saved project that fails the project check (damaged, or unreadable by this version) is
  never opened: `loadProject()` throws a `BrokenProjectError` (with the project's name). At
  startup, `useProjectSync.ts` then starts a new project and says so in an alert; from
  File → Open, `ProjectControls` says so and keeps the current project. The broken record is
  left in IndexedDB untouched (it still shows in the Open list).
- While there are changes not saved, `ProjectControls` asks before the page is closed or
  reloaded (`beforeunload`). A project made with File → New counts as unsaved until it's saved.
- **The first visit plays something** (PR 87): the very first visit in a browser (no share
  link, no `lastProjectId`, and no `visited` flag, which every visit sets) opens a beat
  instead of empty pads (`startFirstVisit()` in `DrumSequencer.vue`, which `useProjectSync.ts` calls before
  the first project is made). Since item 87 it's **one of two opening beats, at random, with all four
  instruments playing** (`src/lib/styles/openings.ts`; the musician of the review after PR 206: the starter
  beat was the Synth alone, so a newcomer never heard what the app is): **Lazy** (84 BPM, a dusty kick and a
  late snare, a round bass, a falling tune, Feel at 80 %) and **Drive** (100 BPM, a steady night-time beat,
  the bass running, an arpeggio, strings), kept by ear of three (Groove, a club beat, was "Leave out"). Each
  has a small fill on the 4th bar of 4, and is a recipe with one choice of everything
  (`rollStyledSong()`), so it's the same each time; the steppers read Rolled. The recipes are a chunk of
  their own (about 23 kB): where they haven't come in 4 s (`OPENING_WAIT_MS`), or can't, a built-in sound
  and a built-in pattern as before item 87, their names in the steppers. The counter's `visit/first`. A
  reload reopens it as any project. File → New stays empty (the maintainer's call). The browser
  tests set `visited` before every page loads, so they start from empty pads; two tests open a
  context of their own for the first visit, one with the recipes' file out of reach.
  - A second later **the quick tour** lights Play (item 57: docs/conventions.md, "The quick tour"). Someone
    who came by a friend's link first is still owed it, so the first time they open the app plainly, with
    no project to reopen, is a first visit too: a beat, then the tour (until item 57, empty pads).
- `localStorage` keys (all prefixed): `lastProjectId` (reopened on load), `visited` (the app
  has been opened in this browser: no starter beat), `reset-ui-next` (no longer set since item
  74, and removed at start: see "New and a deleted open project start from factory defaults"
  above), `seqOpen`, `ui-theme`,
  `midi-map` (MIDI learn's links, see "MIDI learn"), `mm-generated` (Generate has been
  pressed: no more hint, see "Melody Maker"), `scope-mode` (the rail's scope: `wave` or `xy`),
  `last-visit` (the day of the last visit, a day number, for the counter's returns; never sent:
  see "Analytics"), `backup-reminder` (the reminder to back up is settled: `made` or `no`, item
  81), `albums` (the three albums' names, item 84), `album-covers` (their pictures, item 100), `guitar` (the guitar helper: on, Lefty, the capo, item 98), `tour` (the quick tour: `due` from the very first
  visit, `seen` once it has shown; none in a browser from before item 57). In `sessionStorage`: `tab` (the tab's id, for its
  safety copy, item 84).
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
- **What item 106 saves**, each only once it isn't as every project starts: `drums.drummer` (who plays, the kit, the style, the knobs, its three
  drums' Tune, Decay and Level), `patterns.chainSweep` and `patterns.sweep`. A project from before has the machine and no sweep.
- **What item 90 saves**, each only in a song that has it: `drums.made` (how a Homemade song's four hits are
  made, not a recording: docs/drums.md, "A song's own hits") and, in `patterns.songParts`, what a pattern is
  in its song: `role` (a chorus, a bridge...), `key` (semitones up), `how` (a break's or an ending's way),
  `offset` and `flip` (Phase, Marbles), and the energies `bridge`, `break` and `ending`. An app from before
  takes an energy it doesn't know as no place, and plays the patterns, which hold their notes, as they are.
- **Each pattern's drum solo** (item 113) is saved only once one has one: `patterns.solos`, `'open'`, `'round'` or null a slot.
- **The ambient sounds** (item 82) are saved only once there's something to say: `patterns.ambience`,
  a list of names a slot (null for none), with one on in any pattern; `ambience: { level, even, distance, breathe }` with one
  on, or once a knob is turned (Level is 30 % since item 85; `distance`, Near–Far, and `breathe`, −1 to 1, only away
  from the middle, item 94). Missing: none on, 30 %, both in the middle. So a share link without them is as long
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
  counts), so it always goes back past the latest change. **A project's start is noted as it
  opens**, so what's done in its first moments is a step too (item 84). Until then its first 400 ms
  were its starting point: a song rolled at once after File → New, or as the page came up (longer on
  a slow tablet), left Undo grey.
- A long string (a recording: the microphone's sample, Drums' kept sounds, your own files among them) is stored once, in a
  pool, and each entry holds a short reference to it (`history.ts`, PR 119; `POOLED_LENGTH`), so
  100 undo steps don't hold 100 copies of every recording.
- Opening, importing or creating a project (a new `projectId`) starts a fresh history; File →
  New and Open can't be undone. File → Save a copy… doesn't: it's the same work under a new name.
- While an undo/redo is applied, or a project opens (two ticks), changes that follow by themselves (a panel
  reacting to its props, or the synced delay time following the tempo) are folded into that
  entry, so they don't count as a new change that throws away the redo side. A browser test
  covers this.
- Undo changes the project like any edit, so the unsaved dot shows; it doesn't stop playback.
