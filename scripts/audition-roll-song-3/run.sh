# Item 76's audition, the steps in order (each script says more). DIR is a working folder outside
# the repo; the app built and served first: npm run build && npx vite preview --port 4190
# 1. The songs, seeded: node roll.cjs DIR/songs 76 <ids> (the new flavours @1 @2; the pairs'
#    songs with what they need, as pop-synthpop@f:fill house-deep@c:chop synthwave-sunset@t:turn
#    game-final@s:strike dnb-liquid@n:snap; ten existing flavours @m), and the fills as before:
#    QUERY=fill76=every node roll.cjs DIR/before 76 pop-synthpop@f:fill lofi-chill@f:fill
# 2. The "without" halves: python3 variants.py DIR
# 3. The clip list (every project in DIR/songs/proj and DIR/before/proj: the pairs' 8 bars of
#    pattern A, the rest the chain), then each song cut to its clip: python3 cut.py DIR
# 4. Every clip rendered by the app: node render.cjs DIR (ONLY=regexp splits it, run side by side)
# 5. The page: python3 make_page.py DIR PAGE_DIR (index.html, audio/)
# After the picks, the levels (LEVEL_DB, DRIFT_LEVEL), in a fresh LV_DIR: roll the kept flavours'
# songs (node roll.cjs LV_DIR/songs SEED <flavour>@1 @2 @3 ..., and a few existing ones @1 @2);
# each project with its chain off as LV_DIR/base/<id>.json and LV_DIR/clips.json listing them
# { id, proj: 'base/<id>.json', play: 'pattern', bars: 8, stems: true }; node render.cjs LV_DIR;
# each zip measured: python3 ../audition-roll-song/measure.py LV_DIR/wav/<id>.zip LV_DIR/levels.json;
# then python3 levels.py LV_DIR <the new ids>. Trims first, the same seeds rolled again with them
# in, then Drift's Level.
echo "Read the steps in this file; they're run one at a time."
