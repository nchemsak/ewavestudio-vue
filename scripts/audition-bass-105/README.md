# Item 105's listening page: a bass that moves, and Pump

Private to the maintainer; its answers are in docs/plan.md ("Decided on item 105's listening page"). Every clip was rolled and
exported by the app itself. Needs Python with numpy and scipy, and ffmpeg.

**The page** (1 January 2027), made on the branch before the picks, when Move was four sounds (Talk, a vowel, has left the app)
and Pump three shapes set by `mixer.pump` and `mixer.pumpShape` (a pedal now, `fx.pump`, always Steady), so `versions.py`'s
projects play differently in today's app:

1. `build.sh COPY`: a copy of the app with a `?flavor=` switch. Roll songs with item 101's `roll.sh`, render with its `render.sh`
   (`scripts/audition-songs-101/`).
2. `versions.py` the versions of each song; `solve.py` the bass's level in each; `cut.py` the clips; `measure.py`, `dips.py` and
   `spec.py` what they're like in numbers and pictures.
3. `mockups/`: the two looks for each place, photographed over the running app.

`solve.py` put each bass 2 to 4.5 dB over the rest of its song (`WANT`), and the maintainer heard it: "too loud compared to the
rest of the music". So:

**How loud the basses are now** (docs/bass.md, "Three sounds that move"). After a change to `src/audio/bassMove.ts` or a kind's
bass, measure again:

```bash
bash scripts/audition-bass-105/build.sh $W/app
bash scripts/audition-songs-101/roll.sh $W/app $W/r $W/list.json   # three songs of each kind
python3 scripts/audition-bass-105/balance_songs.py $W/r $W/v       # each with its bass moving, and plain
bash scripts/audition-songs-101/render.sh $W/app $W/v              # 36 clips, about two minutes
python3 scripts/audition-bass-105/balance.py $W/v                  # the whole bass against the rest of the song
python3 scripts/audition-bass-105/balance.py $W/v 180              # what a phone or a laptop plays of it
```

What it gave with the PR, the mean of three songs of each kind, in dB over the rest of the song:

| Kind | Whole: plain | moving | Over 180 Hz: plain | moving | The page's clip |
|---|---|---|---|---|---|
| Liquid (Churn) | -0.5 | -0.7 | -6.7 | -2.7 | -0.7 |
| Minimal (Churn) | -5.0 | -5.3 | -17.5 | -4.1 | 6.2 |
| UK garage (Churn) | -0.5 | -0.3 | -12.3 | -2.1 | 0.4 |
| Jungle (Wobble) | 0.1 | -0.7 | -12.1 | -2.1 | 1.4 |
| Dubstep (Growl) | -2.1 | -4.9 | -14.3 | -0.8 | 7.1 |
| Dubstep, loud (Growl) | -1.9 | -4.7 | -10.0 | -2.0 | 10.7 |
