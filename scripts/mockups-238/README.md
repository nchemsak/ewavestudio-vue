# Mockups for the maintainer's 7 notes after PR 238

What the review page "Ephemeral Wave: your notes after PR 238" shows. None of it is in the app. Each picture is the app itself
with its code changed: `mock.patch`, on top of commit 4aadfd0.

- `mock.patch`: every mockup, switched on by `?m=` (several with commas): `flip` with `a1`, `b1` or `c1` the tab at the side
  (on the page A to C; `top` puts it beside the boxes), `cord` the cable that stays as the parts turn, `f1` to `f3` the
  lo-fi pedal's telephone (on the page B, A, C), `plain` the albums' keys and Export audio without their extra words. And,
  always on, a first fix for falling notes' wrong bar (`src/composables/useBarShown.ts`).
- The pictures: `finals.cjs` (the tabs, front and back), `telephones.cjs`, `small.cjs` (the telephones in the Simple view),
  `menus.cjs` (the albums and Export audio); `pictures.py SHOTS PAGE` makes the page's from them.
- `falling.cjs`: the same two rolled songs before and after the fix, and each moment the notes drawn change. It reads the build
  without the patch on port 4199 and the patched copy on 4181.
- `body.html`, `extra.css`: the page; `make-page.py OUT.html` puts them together in the look of `../mockups-233/again-page.html`
  and `../mockups-234/body.html`. Its `img/` isn't kept here.

To make them again: a copy of the repo at 4aadfd0 with `git apply mock.patch`, `npx vite --port 4181` in it, then here

```bash
NODE_PATH=$(npm root -g) OUT=/some/folder node finals.cjs
```
