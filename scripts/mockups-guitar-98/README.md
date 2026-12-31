# Mockups for item 98, the guitar helper

Three looks that play along with two songs the app made: A big letters with a songbook's chord box, B a neck with the
fingers sliding to where they go next, C the whole song as a sheet of chords. Never in the app's code; the chords'
shapes, the capo and the solo notes are the app's own (`src/lib/guitar.ts`). **Picked: B** (docs/guitar.md, "The guitar
helper").

- `looks.js`, `looks.css`: the looks, drawn from a song's chords and where it is. `page.html`: the page to pick from.
- `data.test.ts`: a song's chords, from projects saved in the app (rolled with `scripts/audition-songs-90/roll.cjs`; their
  sound rendered with `scripts/audition-kinds-87/render.cjs`).
- `settings.cjs OUT.png`: the settings panel with the switch, and the guitar key in the top bar, drawn onto the built app.
- `make.sh`: the page put together (`WORK=` the songs, `OUT=` the page).
