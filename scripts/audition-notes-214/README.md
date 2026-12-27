# The notes after PR 214: trial drawings and sounds

What the review page showed, kept until the maintainer has picked. Nothing here is in the app.

- `drums.js`: four Drums pictures (A whole kit, B close up, C sticker, D just the drums).
- `logos.js`: three marks (`sun`, `ecl` the ring, `die`), drawn in `--m1`, `--m2`, `--m3` and `--mb`, with each theme's colours.
- `chop-fills.patch`: five fills for Chop (Rewind, Climb, Half speed, Gap, Triplets), for a copy of the app;
  `patch -p1 < chop-fills.patch` there. The songs they were tried on: `songs.json`
  (`../audition-songs-90/roll.cjs`), rendered with `../audition-kinds-87/render.cjs`.
- `guitar.py`: the shoegaze guitar (Wall, Swell, Ring), each string through its own distortion, over the stems of a
  rolled Gaze song. `amb.py`: Near, Far and Breathe on the ambient sounds' stem.
