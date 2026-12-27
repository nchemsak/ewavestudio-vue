# Item 95's audition: the shoegaze guitar

Three versions of a heavily distorted guitar (the maintainer's note 5 after PR 214), each in two halves: **Wall**,
strummed chords, a sound of Drift's; **Ring**, one note that hangs and feeds back, a wave of the Synth's; and a heavy
shoegaze kind for Roll a song that plays both (`fuzz1` to `fuzz3`, working names, in the Daydream style).
`guitar.ts` is the guitar in Web Audio's own nodes (its notes say how), `cands.ts` the three kinds, and `build.sh`
puts them, and a `?flavor=` switch, into a copy of the app. Only the copy's export engine plays them.

1. `build.sh COPY` copies the app to COPY and builds it there; serve it with `vite preview --port 4192` from COPY.
2. `list.py`, then `../audition-songs-90/roll.cjs OUT 4192 LIST.json` rolls songs, each from its seed.
3. `mk.py DIR ID=PROJECT.json[:CELLS[:BODY[:WAVE]]]...` makes `DIR/clips.json`: a song's cells (`0x2,1x4`), and the same
   song with another Wall (`wall1` to `wall3`, or `strings` for today's) or Ring (`ring1` to `ring3`).
4. `../audition-kinds-87/render-all.sh DIR` renders them with their stems through the app's Export; `an.py` measures;
   `../audition-kinds-87/levels.py`, `measure-all.sh` and `solve.py` gave the trims in `cands.ts`.
5. `enc.py WAV_DIR OUT_DIR` makes the page's clips.

On the page, Guitar 1 is `wall1` with `ring1`, Guitar 2 `wall2` with `ring3`, Guitar 3 `wall3` with `ring2`. The songs:
seed 3074 (`fuzz1@2`, `fuzz2@2`, `fuzz3@2`).

**All three were kept** (item 95): in the app `wall1` to `wall3` are Drift's Strum, Reverse and Shimmer, `ring1` to
`ring3` the Synth's Sing, Clear and Howl, and `fuzz1` to `fuzz3` the three versions of Fuzz. The app's guitar is
`src/audio/guitar.ts` (docs/guitar.md); the one here is as it was heard.
