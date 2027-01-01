# Mockups for the maintainer's 19 notes after PR 229

What the review page "Ephemeral Wave: your notes after PR 229" shows. None of it is in the app: each
picture is the built app, photographed after a script has redrawn a part of it.

- `page.html`: the review page, its pictures in `img/` beside it (made by `pictures.py`, not kept here).
- `full.cjs NAME...`: the Full view's and the Simple view's pictures: the top bar and File menu
  (`file.js`), the cables, the guitar helper (`guitar.js`), Pattern Tools (`tools.js`), Drift's screen
  (`drift.js`), the Quest and the help (`quest.js`).
- `phone.cjs NAME...`: phone mode's (`phone.js`): Sound and Pattern on one row, the LFO and Noise page, the
  Song sheet, the rows' labels.
- `lib.cjs`: opens the app, rolls a song in a style.

To make them again: `npm run build`, `npm run preview`, then in this folder

```bash
NODE_PATH=$(npm root -g) OUT=/some/folder node full.cjs
NODE_PATH=$(npm root -g) OUT=/some/folder node phone.cjs
python3 pictures.py /some/folder /some/page
```
