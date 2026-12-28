# Item 101's audition: songs by ear

The listening page's parts (28 December 2026): new kinds of song in two versions each, newer sounds in kinds already
there, and four new fills for Chop. Nothing here is in the app: `build.sh` makes a copy and changes that.

- `cands.ts`: the 20 recipes (ten new kinds), their feel, levels and Drift's Level. `variants.ts`: kinds already there
  with a guitar for the tune (Trip hop's Howl, Sunset's Sing and Clear).
- `patch.py COPY`: what the copy needs for them (a `?flavor=` switch, made hits tuned to the song's key, Near–Far and
  Breathe set by a recipe). `fills.patch`: Chop's Echo out, Freeze, Triplets and Half speed.
- `build.sh COPY`, then `list.py OUT.json kinds|all seeds`, `roll.sh COPY OUT LIST.json` (rolls the songs in the app) and
  `render.sh COPY DIR [m]` (renders `DIR/clips.json` through the app's own Export; `m`: measures them too).
- Levels: `../audition-kinds-87/levels.py`, `render.sh … m`, `../audition-kinds-87/solve.py`.
- The swaps: `swaps.py ROLLED OUT`, `render.sh COPY OUT m`, `solve_swaps.py OUT`, `swaps.py` again (each version's
  chords as loud as today's). The fills: `fills.py ROLLED OUT`.
- The page: `make_page.py WORK OUT` (WORK's `s`, `v` and `f`: the songs, the swaps, the fills), from `page.html`.
