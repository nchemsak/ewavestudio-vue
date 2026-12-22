# Item 73's audition and mockups, the steps in order (each script says more). The app's switches
# they use (?roll73, ?mock73, ?simple73, ?phone73, &demo73) are in commit 326cd32, not after it:
# check it out to run them again. DIR is a working
# folder outside the repo; the app built and served first: npm run build && npx vite preview --port 4190
# 1. The songs, seeded, rolled three ways (the same songs; only their parts' own pedals and mix differ):
#    IDS="synthwave-outrun@1:intro beach-dub@1:intro lofi-lofi@1:intro underwater-lagoon@1:intro
#         house-deep@1:breakdown synthwave-night@1:breakdown dnb-neuro@1:build trance-uplifting@1:build"
#    node roll.cjs DIR/none 73 $IDS
#    QUERY=roll73=light node roll.cjs DIR/light 73 $IDS
#    QUERY=roll73=bold node roll.cjs DIR/bold 73 $IDS
# 2. Each song cut to its moment: python3 clips.py DIR
# 3. Every clip rendered by the app: node render.cjs DIR (ONLY=^none, ^light, ^bold, side by side)
# 4. The mockups, built into dist73/ (kept out of git: .git/info/exclude) and photographed:
#    npx vite build --outDir dist73 && npx vite preview --outDir dist73 --port 4191, then
#    ?mock73=a|b|c&demo73=1 (the Full view), ?view=simple&simple73=a|b&demo73=1 (the Simple view's
#    FX page), ?phone73=a|b&demo73=1 (phone mode's FX page), each photographed at deviceScaleFactor 2
# 5. The page: python3 make_page.py DIR SHOTS PAGE_DIR (index.html, audio/, shots/)
echo "Read the steps in this file; they're run one at a time."
