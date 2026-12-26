# Item 90's audition: songs that use every pattern

The draft on this branch: `src/lib/patterns/arrange.ts` (what a song's six patterns are for), `song.ts`'s new
parts, and four new Experimental kinds (Homemade, Cascade, Marbles, Phase). It isn't the finished item: the
address switches `?flavor=` and `?shape=` and `rollHandmade()` are for the audition only, and three unit tests
that list the kinds by name wait for the picks.

1. Build this branch and, for "today", `origin/main` with the same `?flavor=` line in `recipes.ts`.
2. `roll.sh OUT DIST PORT LIST`: rolls each song of a list (`ways.json` in both builds, `kinds.json`,
   `homemade.json`) from a seed, so both builds start from the same song.
3. `../audition-kinds-87/render-all.sh DIR` renders the songs `DIR/clips.json` lists through the app's Export.
4. `make_page.py WORK_DIR OUT_DIR` makes the page from `page.html`.
