# Mockups for the maintainer's 6 notes after PR 239

What the review page "Ephemeral Wave: your notes after PR 239" shows. None of it is in the app. Each picture is the app itself
with its code changed: `mock.patch`, on top of commit 8049597.

- `mock.patch`: every mockup, switched on in the address: `?fx=a`, `b` or `c` the Simple view's FX page; `?ph=a` or `b` the phone's
  Full view (Play in its foot, where Phone view goes); `?room=1` a picture behind the synth (it wants `public/room.jpg`), and
  `?room=clear` or `clearback` the synth alone on nothing, for the page's demo (`clearback`: smaller).
- `room.py`: the rooms, built and drawn in code with Blender, so nothing in them is anyone else's.
  `python room.py OUT.png WIDTH SAMPLES LAYER`, the layers `all` (the cozy studio), `tree` (the tree outside it, alone), `mask`
  (where its window shows the evening), `dungeon`, `beach` and `wood` (the table from above, not used).
  Blender is a Python package: `uv venv -p 3.13 bl && uv pip install -p bl/bin/python bpy==5.3.1 numpy`.
- `f2.cjs`, `ph.cjs`, `lay.cjs`: the pictures of the FX page, the phone and the synth alone (`w.cjs` opens the app for them);
  `pictures.py SHOTS ROOMS IMG` makes the page's from them.
- `body.html`, `extra.css`: the page; `make-page.py IMG OUT.html` puts them together in the look of `../mockups-233/again-page.html`
  and `../mockups-234/body.html`. Its `img/` isn't kept here.

To make them again: a copy of the repo at 8049597 with `git apply mock.patch`, `npx vite --port 4181` in it, then here

```bash
NODE_PATH=$(npm root -g) PORT=4181 OUT=/some/folder node f2.cjs
```
