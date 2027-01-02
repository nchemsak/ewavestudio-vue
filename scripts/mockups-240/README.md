# Mockups for the four knobs: Volume, Tempo, Swing and Feel

What the review page "Ephemeral Wave: the four knobs" shows (the maintainer, with the picks after PR 239: "I don't like the spacing and
arrangement of the 4 knobs for volume, tempo, swing, and fee. I also don't like their labels"). None of it is in the app. Each picture is
the app itself with its code changed: `mock.patch`, on top of item 120's first commit (c166639, in PR 240).

- `mock.patch`: the three looks, switched on in the address: `?kn=a` (a screen over the knobs), `b` (the names beside them), `c` (Tempo
  first). All of it is one style sheet, `src/kn.css`, and a `data-k` on each knob.
- `kn.cjs`: the pictures at 1440, 820 and 390 px, and what runs into what (`w.cjs` opens the app for it).
- `body.html`, `extra.css`: the page; `make-page.py IMG OUT.html` puts them together in the look of `../mockups-233/again-page.html`
  and `../mockups-234/body.html`. Its `img/` isn't kept here.

To make them again: a copy of the repo at that commit with `git apply mock.patch`, `npx vite --port 4181` in it, then here

```bash
NODE_PATH=$(npm root -g) PORT=4181 OUT=/some/folder node kn.cjs now,a,b,c 1440x900,820x1100,390x844 2
```
