# The notes after PR 214: trial drawings and sounds

What the review page showed, kept until the maintainer has picked. Nothing here is in the app.

- The Drums' picture and the logo picked are in the app since item 93 (`MachinePicture.vue`, `src/lib/logo.ts`);
  the three other pictures and two other logos are in git history (`drums.js`, `logos.js`, until PR 216).
- `chop-fills.patch`: five fills for Chop (Rewind, Climb, Half speed, Gap, Triplets), for a copy of the app;
  `patch -p1 < chop-fills.patch` there. The songs they were tried on: `songs.json`
  (`../audition-songs-90/roll.cjs`), rendered with `../audition-kinds-87/render.cjs`.
- `guitar.py`: the shoegaze guitar (Wall, Swell, Ring), each string through its own distortion, over the stems of a
  rolled Gaze song. `amb.py`: Near, Far and Breathe on the ambient sounds' stem.
