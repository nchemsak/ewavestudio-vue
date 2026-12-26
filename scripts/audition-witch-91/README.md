# Item 91's audition: softer witch house

Six kinds beside the Witch house there is, which stays as it is (the maintainer, picking item 90's). Nothing here
is in the app: `witch.ts` has the recipes, and `build.sh` puts them, and a `?flavor=` switch, into a copy of it.

1. `build.sh COPY` copies the app to COPY and builds it there (again after a change to `witch.ts`); serve it with
   `vite preview --port 4191` from COPY.
2. `node ../audition-songs-90/roll.cjs OUT 4191 LIST.json` rolls the songs of a list (`{ id, style: 'trap',
   flavor: 'witch-velvet', seed }`), each from its seed.
3. Levels: `../audition-kinds-87/levels.py`, `render-all.sh`, `measure-all.sh` and `solve.py` (the trims in `WITCH_DB`
   and `WITCH_DRIFT`), then roll again.
4. `../audition-kinds-87/render-all.sh WORK/page` renders the page's songs through the app's Export, and
   `make_page.py WORK OUT` makes the page from `page.html`.

The maintainer's picks: Swoon and Slow rave. They're in the app (`trap-swoon` and `trap-slowrave` in
`src/lib/styles/recipes.ts`), the same as here; the other four were left out.
