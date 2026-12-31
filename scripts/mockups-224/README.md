# Mockups for the notes after PR 224

The pictures on the review page "Ephemeral Wave: your notes after PR 224". Each script opens the built app
(`npm run build`, then `vite preview` on port 4173), changes what's on the screen and photographs it. None of
this is in the app.

- `lib.cjs`: opens a page and rolls a song (Playwright from `npm root -g`).
- `fish.cjs`: five fish for Bass (`boom`, `phones`, `player`, `speaker`, `plaque`); `fishsheet.cjs` puts them on one sheet.
- `simple.cjs`, with `mod.js` and `drums.js`: the Simple view's Mod page and drum pads, looks A, B, C and today's
  (`OUT=FOLDER node simple.cjs mod drums`; `LIT=0` for the pads all off).
- `full.cjs`, with `pedals.js`: `pedals`, `gear`, `bass`, `crash` and `album` (`SONGS=FOLDER` of rolled songs' JSON for the album).
- `flat.cjs`, with `flat.js`: the flat theme, `ink` and `paper`.
- `page.html`: the review page itself (its pictures and clips aren't kept here).
