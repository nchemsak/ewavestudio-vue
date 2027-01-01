# The drummer's two kits

Two files of takes, one after another (`src/audio/drummerTakes.ts` says where each is), made by
`scripts/audition-drummer-106/app_kit.py`. Docs: docs/drums.md, "The drummer".

- `recorded.mp3`: from [Virtuosity Drums](https://github.com/sfzinstruments/virtuosity_drums), played by
  Austin McMahon at Virtuosity Musical Instruments, Boston, mixed down by us. CC0 1.0, the public domain:
  free for any use, no credit asked for (the About panel gives it all the same).
- `made.mp3`: worked out in code from numbers measured on the recorded ones (`codekit.py`). Ours.

Each is fetched the first time a drummer plays on it, and kept by the service worker from then on.
