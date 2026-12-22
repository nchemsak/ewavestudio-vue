# Item 79's audition, the steps in order (each script says more). DIR is a working folder outside
# the repo; the app built and served first (with the audition code: src/audio/audition79.ts and
# the `// AUDITION 79` blocks): npm run build && npx vite preview --port 4190
# The audition code is gone since the picks were built (PR 199): to run these again, check out
# commit 7913d3c, where the switch (`__audition79`) is.
# NODE_PATH is where playwright is (npm root -g in a cloud session).
# 1. The cymbals: node render_sizzles.mjs DIR/cym (the China copied from the kit, two Sizzles)
# 2. The drop's songs, the same seeds as rolled today, with the drop and with the gap (Trap,
#    Final boss and Neuro in Build & drop, Trap's having no build today):
#    IDS="techno-driving trance-uplifting dnb-neuro@2 trap-trap@3 game-final@1"
#    BUILD=trap-trap,game-final,dnb-neuro DROP= node roll.cjs DIR/now 79 $IDS
#    BUILD=trap-trap,game-final,dnb-neuro DROP=on node roll.cjs DIR/drop 79 $IDS
#    BUILD=trap-trap,game-final,dnb-neuro DROP=gap node roll.cjs DIR/gap 79 $IDS
#    and the other songs: node roll.cjs DIR/songs 79 synthwave-outrun house-deep pop-synthpop dnb-liquid
# 3. The clip list (each clip's project and switch): python3 clips.py DIR
# 4. Every clip rendered by the app: node render.cjs DIR (ONLY=regexp splits it, run side by side)
# 5. Loudness: python3 loud.py DIR '^snap'; the drop's low end per beat: python3 lowend.py <ids>
#    (run in DIR)
# 6. The page: python3 make_page.py DIR PAGE_DIR (index.html, audio/)
echo "Read the steps in this file; they're run one at a time."
