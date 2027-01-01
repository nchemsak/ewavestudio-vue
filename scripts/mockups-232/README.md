# Mockups for the maintainer's 8 notes after PR 232

What the review page "Ephemeral Wave: your notes after PR 232" shows. None of it was in the app then (item
115 built what was picked): each picture is the built app, photographed after `redraw.js` has redrawn a part of it.

- `page.html`: the review page, its pictures in `img/` beside it (made by `pictures.py`, not kept here).
- `shots.cjs NAME...`: the pictures: `bar` (the song's name and its dot), `open` (Open a song: All's heading, a full
  album), `drums` (the Sound section without the sounds under it), `bass` (Sub under Wobble), `chop` (Cut's list).
- `redraw.js`: what each one redraws. `saves.js`: saved songs for the Open list. `lib.cjs`: opens the app, rolls a song.

To make them again: `npm run build`, `npm run preview`, then in this folder

```bash
NODE_PATH=$(npm root -g) OUT=/some/folder node shots.cjs
python3 pictures.py /some/folder /some/page
```
