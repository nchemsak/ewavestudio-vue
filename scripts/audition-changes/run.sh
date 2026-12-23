# Item 82's audition ("songs that keep changing"), the steps in order (each script says more). DIR is
# a working folder outside the repo; the app built and served first (with the audition's two bar
# choices in src/audio/drums.ts, '1-3/4' and '3-4/4'): npm run build && npx vite preview --port 4190
# make.cjs works with src/lib/patterns/changes.ts as of commit 924e0df (it wrote down each change it
# made, for the page; the app's own doesn't).
# NODE_PATH is where playwright is (npm root -g in a cloud session).
# 1. The songs, seeded, as rolled today (eighteen; the page uses nine):
#    node roll.cjs DIR/now 82 any@1 any@2 any@3 any@4 any@5 any@6 lofi-lofi@1 lofi-chill@1 synthwave-night@1
#      synthwave-sunset@1 beach-reggae@1 game-boss@1 underwater-lagoon@1 horror-haunted@1 game-final@1
#      trap-trap@1 dnb-liquid@1 ambient-float@1
# 2. Every version of six of them, three whole songs, and five from their start for the ambient sounds
#    (STATS=1 also counts the bars that repeat, over all eighteen):
#    WHOLE=any@5,lofi-lofi@1,synthwave-night@1
#    AMB=lofi-lofi@1,beach-reggae@1,synthwave-night@1,ambient-float@1,horror-haunted@1
#    node make.cjs DIR any@1 any@5 synthwave-night@1 lofi-lofi@1 beach-reggae@1 game-boss@1
# 3. Every clip rendered by the app: node render.cjs DIR (ONLY=regexp splits it, run side by side)
# 4. The ambient sounds under their songs: python3 ambience.py DIR
# 5. The page: python3 make_page.py DIR PAGE_DIR (index.html, audio/)
# 6. Where the ambient sounds go (mockups drawn onto the built app, served on port 4173; no app code):
#    node place-full.cjs OUT && node place-simple.cjs OUT, their photos cropped by hand into place-page.html
echo "Read the steps in this file; they're run one at a time."
