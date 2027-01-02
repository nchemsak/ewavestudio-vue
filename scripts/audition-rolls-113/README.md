# Item 113's listening page: Roll a song, caught up

The page's parts (2 January 2027; private to the maintainer). Passages of songs a copy of the app rolled and exported, each as it is
today and with a newer sound: the recorded drummer, Pump, a sweep, a bass that moves, Drift's rarer sounds, and the two drum solos picked
after PR 234 (`../mockups-234/`) in the other kinds with the recorded drummer. Needs Python with numpy and scipy, and ffmpeg.

1. `../audition-bass-105/build.sh COPY` (a copy that rolls the kind `?flavor=` names), `patch.py COPY` (the solos, `solo.ts`) and build it again.
2. `../audition-songs-101/list.py LIST.json kinds 1,2,3`, `roll.sh COPY ROLLED LIST.json` (`roll.cjs`: item 90's, for today's File menu), `presets.sh ROLLED/presets.json`.
3. `versions.py ROLLED OUT`, `render.sh COPY OUT` (77 clips, about eight minutes), `solve.py OUT LEVELS.json set`: what Level each new
   sound needs beside today's. Then `AGAIN=regex versions.py ROLLED OUT2 LEVELS.json` and `render.sh COPY OUT2` for those alone.
4. `mix.py OUT` (the solos: the band goes and comes back), `cut.py PAGE OUT OUT2` (the clips), `make_page.py OLD PAGE/index.html` (from item 106's page).

What was measured (LUFS, one song each, so a guide and not a rule): the drummer 12 dB over Gaze's own quiet drums, 1.5 to 3 dB over Noir's
and Chase's, at his usual Level; today's bass 15 dB under the rest of the song in Boss and 12 under in Final boss, 0.7 in Hyperpop.
`solve.py` has the rules the levels follow.
