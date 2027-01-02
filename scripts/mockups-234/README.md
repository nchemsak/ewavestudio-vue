# Mockups for the maintainer's 6 notes after PR 234

What the review page "Ephemeral Wave: your notes after PR 234" shows. None of it is in the app. Unlike the rounds before,
each picture is the app itself with its code changed: `mock.patch`, on top of commit 114f04d.

- `mock.patch`: every mockup, switched on by `?m=` (several with commas): `c1` to `c5` the cord from the top bar
  (`src/components/TopCord.vue`; on the page A to E), `p1` and `p2` the small window's order, `t1` to `t3` the tablet's top
  left, `f1` to `f3` the lo-fi pedal's telephone, `g1` the guitar's small shapes, `gn` the fret numbers. And the three
  drum solos, `src/audio/solo.ts`, played in the bars `window.__solo = { way, from }` names.
- The pictures: `cords.cjs`, `finals.cjs` (the cords on the whole page, and in the themes), `phone.cjs`, `tablet.cjs`, `tel.cjs`, `telp.cjs`
  (the phone's pedal), `guitar2.cjs`; `pictures.py SHOTS PAGE` makes the page's from them.
- `chords.ts`: how many rolled songs have no full barre, as they are, with a capo and with small shapes.
- `eight.ts SONG.json OUT.json`: what the drummer plays over eight bars, the page's dots.
- `solo/`: `roll.cjs` (a Downtempo song), `render.cjs` (its stems, with each solo), `mix.py` (the stems into a clip, the
  other instruments fading for B and C), `clips.json`, `song11.json` (the song in the clips).
- `body.html`, `extra.css`: the page; `make-page.py EIGHT.json OUT.html` puts them together in the look of
  `../mockups-233/again-page.html`. Its `img/` and `snd/` aren't kept here.

To make them again: a copy of the repo at 114f04d with `git apply mock.patch`, `npx vite --port 4181` in it, then here

```bash
NODE_PATH=$(npm root -g) OUT=/some/folder node finals.cjs
```
