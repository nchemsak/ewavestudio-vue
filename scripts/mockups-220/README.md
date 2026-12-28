# Mockups for the notes after PR 220

The maintainer's twelve notes after PR 220: pictures of what each could look like, made by adding CSS and drawn parts
to the built app in a browser, never in the app's code. `npm run build` first, then `OUT=FOLDER bash run.sh SCRIPT`.

- `mm.cjs` with `mm.js`: the Melody Maker three ways, in the Full view and the Simple view (longer keys; the melody on
  top of a two-octave piano; notes falling onto the keys).
- `rest.cjs`, one job or all: `pop` (a pad's settings, three looks), `mid` (the Full view centred), `play` (the Simple
  view's Play key), `sheet` (Build the song without its ▶ keys), `narrow` (the Melody Maker at 390 and 820 px), `kinds`
  (Roll a song's list, open at a style's kinds).
- `covers.cjs`: sixteen album pictures beside today's three. `node covers.cjs OUT.html` writes a sheet of them.
- `cables.js`: the moving cables of the notes page, six ways (today's light, electrons, sand, a glow, a bulge, none).
