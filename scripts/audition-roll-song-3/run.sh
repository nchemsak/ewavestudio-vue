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
echo "Read the steps in this file; they're run one at a time."
