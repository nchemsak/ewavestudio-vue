# Sounds for the maintainer's notes 4 and 7 after PR 233

What the review page "Ephemeral Wave: your notes after PR 233" plays (`../mockups-233/`). None of it is in the app.

- `sounds.py OUT [NAME...]`: nine ambient sounds to choose from, each a loop at -23 LUFS made of noise and tones: `cafe`,
  `city`, `train` (at 91 BPM, its song's tempo), `wolves`, `coyotes`, `campfire`, `stream`, `birds`, `storm`. What was picked
  would be written again in `src/audio/ambienceSounds.ts`, as the five there are made.
- `songs.cjs OUT LIST.json k/n`: songs rolled, or opened from a project file and changed, and exported as WAVs. Drift's
  Reverse once a bar came from a copy of the app with `WALLS.reverse.strum` at `'x...............'`.
- `mix.py SOUNDS SONGS OUT`: each sound by itself and under a song, 16 dB under it, as MP3s.
