# Mockups for the notes after PR 217

The maintainer's seven notes after PR 217: pictures of what each could look like, made by adding CSS and drawn parts
to the built app in a browser, never in the app's code. `npm run build` first, then `OUT=FOLDER bash run.sh SCRIPT`.

- `mfull.cjs` with `inpage.js` and `full.css`: the Full view's four parts with one top line and one order, Chop's and
  Ambience's taller rows, and Pattern Tools three ways (picture keys, a live screen, a wheel).
- `msimple.cjs` with `simple.js`: the Simple view's Pads page with its knobs in one place, the Drums' keys two ways, the
  FX page with each instrument's Pedals amount, and the Mod pages.
- `micons.cjs` with `icons.cjs`: three pictures each for Drums and Bass, on the keys of both views.
- `drummer.cjs`: today's drummer, which the maintainer kept, with natural sleeves and cymbal stands, three ways (a
  T-shirt, a baseball shirt, a tank top). `node drummer.cjs OUT.html` writes a sheet of them beside today's.
