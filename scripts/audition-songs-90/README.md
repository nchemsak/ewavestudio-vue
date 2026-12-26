# Item 90's audition: songs that use every pattern

What the maintainer picked by ear: all eleven (seven ways a song uses its patterns, four Experimental kinds).
They're in the app since PR 214; the address switches these scripts use (`?flavor=`, `?shape=`,
`window.__shapes`) were the audition's only, and are in the commit before it (8fe067c), which is the build
to run them on.

1. Build that commit and, for "today", `origin/main` with the same `?flavor=` line in `recipes.ts`.
2. `roll.sh OUT DIST PORT LIST`: rolls each song of a list (`ways.json` in both builds, `kinds.json`,
   `homemade.json`) from a seed, so both builds start from the same song.
3. `../audition-kinds-87/render-all.sh DIR` renders the songs `DIR/clips.json` lists through the app's Export.
4. `make_page.py WORK_DIR OUT_DIR` makes the page from `page.html`.
