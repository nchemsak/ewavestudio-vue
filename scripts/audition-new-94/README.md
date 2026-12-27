# Item 94's audition: Slipstream and Undertow

Three candidates of each, for the Experimental style (the maintainer's note 11 after PR 214): a fast, smooth
arpeggio over long strings with slow, spread-out kicks; and its opposite, a fast, chaotic beat over slow bass and
strings. `cands.ts` has the recipes, and `build.sh` puts them, and a `?flavor=` switch, into
a copy of the app.

1. `build.sh COPY` copies the app to COPY and builds it there (again after a change to `cands.ts`); serve it with
   `vite preview --port 4191` from COPY.
2. `node ../audition-songs-90/roll.cjs OUT 4191 LIST.json` rolls the songs of a list (`{ id, style: 'idm',
   flavor: 'slip-glide', seed }`), each from its seed.
3. Levels: `../audition-kinds-87/levels.py`, `render-all.sh`, `measure-all.sh` and `solve.py` (the trims in `CANDS_DB`
   and `CANDS_DRIFT`), then roll again.
4. `../audition-kinds-87/render-all.sh WORK/w3` renders the page's songs through the app's Export, and
   `make_page.py WORK OUT` makes the page from `page.html`.

The maintainer's picks: all six. They're in the app as two names of three versions each (`idm-slipstream`, `-silk`, `-jet`;
`idm-undertow`, `-machine`, `-tide` in `src/lib/styles/recipes.ts`), the same as here.

`ambient-loops.ts` and `distance.py` are something else of item 94's: how loud each ambient sound is at each place of
Near-Far (`AT_DB` in `src/audio/ambience.ts`).
