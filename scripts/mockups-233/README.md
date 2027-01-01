# Mockups for the maintainer's 9 notes after PR 233

What the review page "Ephemeral Wave: your notes after PR 233" shows. None of it is in the app: each picture is
the built app, photographed after `sound.js` or `redraw.js` has redrawn a part of it.

- `body.html`, `extra.css`: the review page, in the look of `../mockups-232/page.html`; `make-page.py` puts them
  together as `page.html`. Its pictures are in `img/` beside it (made by `pictures.py`) and its sounds in `snd/`
  (made by `../audition-ambience-233/`); neither is kept here.
- `shots.cjs NAME...`: the pictures: `sound` (the Synth's Sound part, three layouts), and from `more.cjs` `tools`
  (Pattern Tools), `guitar` (the guitar helper in a window), `gear` (the settings, the page dimmed), `drummer`, `file`
  (your own file in a drum's list), `pedals` (lo-fi and pump taller) and `amb` (eight ambient keys).
- `again.html`, `again-foot.html`, together `again-page.html`: the follow-up page, "Ephemeral Wave: three things, drawn again": Pattern Tools
  once more (`tools2`), the noise keys' new place (`noise`) and the two pedals' names and picture.
- `sound.js`, `redraw.js`: what each one redraws. `lib.cjs`: opens the app, rolls a song.

To make them again: `npm run build`, `npm run preview`, then in this folder

```bash
NODE_PATH=$(npm root -g) OUT=/some/folder node shots.cjs
```
```bash
python3 pictures.py /some/folder /some/page
```
