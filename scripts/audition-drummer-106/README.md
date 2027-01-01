# Item 106's listening page: a real drummer, and sweeps

The page's parts (1 January 2027; private to the maintainer). Every clip was rolled and exported by a copy of the app. What was picked is in
the app since PR 229: `src/audio/drummer.ts`, `drummerKit.ts`, `sweep.ts` (docs/drums.md, "The drummer"). Needs Python with numpy and scipy, ffmpeg, and about 700 MB for the recordings.

**The two drummers** play the same thing (`drummer.ts`): the song's own kick, snare and hat rows, each hit a take as hard as the
hit, with soft snares between, a kick moved or doubled, a turn in the fourth bar and a fill in the eighth, all worked out from the
bar's number, so a song plays the same each time. The pattern's third row plays as it does in the app.
- **Recorded**: [Virtuosity Drums](https://github.com/sfzinstruments/virtuosity_drums), CC0 1.0 (public domain: free for any use, no
  credit asked), played by Austin McMahon at Virtuosity Musical Instruments in Boston, six microphones. `realkit.py` mixes its takes
  (close microphones, and the room apart). 75 takes are about 0.9 MB as mono MP3s at 64 kb/s.
- **Made**: `codekit.py` makes each hit from partials and 26 bands of noise, whose numbers (91 kB, 26 kB zipped) it measured from the
  recorded ones; the room is made too. `check.py` compares the two.

**The sweeps** (`sweeps.ts`): Wind (`rush`), Climb, Thin, Boom (`land`), Wind and boom.

How:
1. Fetch the recordings (only the folders `realkit.py` names), then `realkit.py SAMPLES KITS`, `codekit.py KITS`, `check.py KITS`.
2. `../audition-bass-105/build.sh COPY`, `patch.py COPY` (once), `rebuild.sh COPY KITS` (after each change to `drummer.ts` or `sweeps.ts`).
3. Roll the songs with `../audition-songs-101/roll.sh`, then `versions.py ROLLED OUT [LEVELS.json]` and `render.sh COPY OUT` (about six minutes).
4. `solve.py OUT LEVELS.json set` makes each drummer as loud as the drums it plays instead of (K-weighted), and each sweep's loudest
   moment 5 to 8 dB under the drop; then `versions.py` and `render.sh` again. `show.cjs COPY OUT` writes out what the drummer plays.
5. `cut.py OUT PAGE` the clips; `mockups/` the pictures (`ctl.cjs`, over the running copy); `make_page.py` the page.

**After the picks**, for the app itself: `app_kit.py AUD REPO` writes its two kits (`src/assets/drummer/*.mp3`) and `src/audio/drummerTakes.ts`
from `pack.py`'s takes; `app_versions.py ROLLED OUT` writes the same songs for the app's own drummer and sweeps, which `render.cjs` and
`solve.py` then measure.
