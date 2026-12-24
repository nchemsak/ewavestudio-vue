# Export audio

The Export audio dialog: bars, loops and tails, the chain, stems, the MIDI file, the one-shot,
normalizing and the files' names. Moved here from CLAUDE.md word for word (PR 164, the plan's
item 47; only a note's pointer to text now in another file was changed). Read it before changing
Export audio, and update it in the same PR. CLAUDE.md ("These notes, and docs/") lists the other
files.

## Export audio
- File → **Export audio…** opens `ExportDialog.vue`; `buildExportFiles()` in
  `src/audio/export/exportFiles.ts` makes the files and `runExport()` in `DrumSequencer.vue`
  downloads them (since item 62 the dialog and the export engine are chunks of their own,
  fetched the first time they're used, the choices in `exportOptions.ts`: docs/checks.md): one file as itself, several as one `.zip` (`src/lib/export/zip.ts`, stored,
  not compressed: WAV audio hardly compresses, and it needs no library). The dialog starts from
  the last export's choices (in memory, not saved), also after opening another project; File →
  New puts back the defaults (1 bar, Loop, the mix only, Normalize on), as it does everything
  else (`resetUiToFactoryDefaults()`). The one-shot's note starts on the key's root each time.
- **Play** (PR 111, only while the chain has a filled cell): **Pattern A** (the slot showing,
  as before) or **Song** (Chain until item 85; still the chain in the code and in these notes): the
  chain once through, a bar per filled cell (empty cells skipped), so Bars gives way to "3, a bar per
  cell" and the cells' letters ("A B A"). It opens on Song while Song is on in the app, else on Pattern. `exportChain` in `DrumSequencer.vue` gives each
  cell's pattern (the slot showing from the lane; a slot never used is an empty bar) with its
  own waves and noise (PR 131) and the key's chord, as the engine's `barPatterns` (bar b plays
  `barPatterns[b % length]`, `patternForBar()` in `scheduleStepSequencer.ts`) and the MIDI file's
  (`patternToMidi()`'s `barPatterns`). Loop folds the chain's tail onto its first bar, so the
  chain repeats seamlessly; With tail rings out after its last. Stems add up as before. REV's
  Next hit uses each bar's own pattern (a swell at a bar's end comes round to that pattern's
  first hit, not the next cell's). The one-shot and the hit behind the Envelope card never play
  the chain. Names say so: `Project_120bpm_Amin_song-3bars_mix.wav` (`barsLabel()`'s `chain`;
  "chain-3bars" until item 85, when the word on screen became Song).
  The LFO's note counts the chain's bars (no "Use N bars" button with Song). A browser test
  exports a chain A B A (the hits in their bars, in the WAV and the MIDI file), Pattern's bars,
  and no Play row without a filled cell.
- **The whole song** (item 53, see "Longer songs"): each cell plays its ×N bars, so a chain of
  16 cells ×8 is 128 bars. `exportChain` expands the cells into bars (`chainBarSlots()`): each
  bar's pattern, Drift's Pulse and Duck hits, and the slot it plays (`barSlots`, for Drift
  following the patterns: `driftExport(barRows, barPulses, barSlots)`); the dialog shows the
  chain as "A×4 B C×2" (`chainText()`) and, from 90 s, its length as m:ss. Stems and the MIDI
  file as before; the chain's Chop marks (item 75, see "Chop") choose the bars Chop plays in,
  and At change's fills (`chopSongBars()`, the export's `chopSong`). **On a tablet** (`usePlayView().tablet`, its Full view; the Play view's
  export is the mix alone anyway) **Song is the mix alone** (`songMixOnly`): one WAV, normalized,
  with a note saying why: four minutes of stems is about 100 MB a stem while rendering, more
  memory than a tablet has to spare. Pattern there keeps its files. Browser tests: A×2 B (6 s,
  the hits and the MIDI notes in their bars); Drift's A–D in the MIDI file; a tablet's Song the
  mix alone, its Pattern with stems.
- **Bars** 1, 2, 4 or 8 (the pattern played that many times, `bars` in the engine's state).
  **Loop** (the default): exactly N bars, to the sample (`barFrames()`), with whatever rings
  past the end (reverb, echoes, a long decay) added onto the start (`foldLoop()`, wrapping as
  often as needed), so it repeats in a DAW as it loops in the app; only its very first play
  from silence has a faint tail of a bar that never played. **With tail**: a clean start, and
  the sound rings out after the bars until it fades below −80 dBFS (`trimTail()`, 5 s at most).
- **Files**: the **mix**; **effects stems** (dry, delay, reverb, noise, and the tape pedal's own noise; the engine renders one
  `part` at a time, each through its own gate to the master, so they add up to the mix: a
  browser test sums them sample for sample. The ambient sounds (item 82) are a stem of their own,
  `_ambience.wav`, with either kind of stems. A stem that's silent, its effect off, is left out;
  dry is always there. With the tail, every file ends where the last of them fades, so they
  line up); a **MIDI file** (`src/lib/export/midi.ts`: type 0, 480 ticks a quarter, tempo and
  4/4, each step's nearest note and velocity (an accented step at 127, item 42), swing and ratchets timed as the audio, a note
  lasting until the next hit less a tick; fine tuning in cents is lost; a Synth or Bass step
  with Every only in its bars, item 75, as the audio); a **one-shot**: one
  full-velocity hit of the sound on the main wave at a chosen note, effects included, trimmed
  where it fades (6 s at most), for a sampler or drum rack. Its note defaults to the key's root
  in the pads' octave (A3 unless the key or Octave changed), picked from the pads' range.
- The mix and stems are rendered with the same seed (`seededRandom()`, `src/lib/random.ts`),
  which the engine uses for its noise buffers and the pitch envelope's random mode
  (`state.random`), so every stem has the same noise and sweeps as the mix (unseeded, the
  stems missed the mix by more than 1). The reverb's impulse response has its own fixed seed.
- **Normalize** (on by default): the mix and stems get one gain, so the loudest sample of any
  of them is −1 dBFS and the stems still add up; the one-shot is normalized on its own.
- **Names** (`src/lib/export/names.ts`): `Project_120bpm_Amin_4bars_mix.wav` (the key only
  when the Melody Maker has a scale; `4bars-tail` with the tail), `..._dry.wav` and so on,
  `Project_120bpm_Amin_4bars.mid`, `Project_120bpm_Amin_4bars.zip`, `Project_oneshot_A3.wav`.
  The note names are the app's (A3 = 220 Hz, which Ableton and Logic call A2).
- **The LFO and loops** (PR 66): a loop repeats smoothly only if it holds whole LFO cycles.
  While the LFO moves something without RETRIG, `DrumSequencer` passes `lfoBars`
  (`lfoAlignBars()` of its division) to the dialog: a loop shorter than that, or not a
  multiple of it, gets a note ("The LFO's cycle takes 4 bars, so a 1-bar loop won't repeat
  smoothly.") and a **Use 4 bars** button; and on opening, a remembered loop length that
  doesn't fit is raised to the shortest one that does (none fits a dotted 1/8's 3 bars: the
  note suggests With tail or RETRIG).
- Files are 32-bit float WAV at the AudioContext's sample rate, as before.
- Counted (see "Analytics"): `export/opened` (the dialog), then each kind of file made:
  `export/mix`, `export/stems`, `export/midi`, `export/one_shot`, and `export/song` for the
  whole chain.
- Browser tests drive the dialog with `exportAudio(page, choices)`; `exportWav(page)` asks for
  what the old Export WAV item made (1 bar with its tail, the mix only, not normalized), so the
  sound tests keep measuring real levels.
