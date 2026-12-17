# Item 69's audition, the steps in order (each script says more). DIR is a working folder outside
# the repo; the app built and served first: npm run build && npx vite preview --port 4190
# 1. The base songs: one roll per flavour, seeded
#      node roll.cjs DIR/base 69 ambient-float ambient-pulse ... (all 28 flavours)
# 2. Each flavour's stems measured (its pattern A, 8 bars): a clips.json in DIR/stems listing
#    { id: <flavour>, proj: ../base/proj/<flavour>.json, play: 'pattern', bars: 8, stems: true }, then
#      for id in <flavours>; do ONLY="^$id\$" node render.cjs DIR/stems && python3 measure.py DIR/stems/wav/$id.zip DIR/stems/levels.json; done
# 3. The candidates, the survey of the recipes, the names, Drift's balance
#      npx tsx cands.ts DIR/base DIR/out && npx tsx survey.ts DIR && npx tsx names.ts DIR && python3 balance.py DIR
# 4. Every clip rendered by the app (the solo clips are in DIR/out's clips.json too)
#      node render.cjs DIR/out && node render.cjs DIR/bal
# 5. The mockups: a build with the MOCK69 code (MachineRail.vue, PatternTools.vue; at commit 564a93a,
#    removed when the die was built, PR 188) served on 4191,
#    photographed into DIR/mock: node shots.cjs; node shots-compose.cjs
# 6. The page: python3 make_page.py DIR PAGE_DIR (index.html, audio/, img/)
echo "Read the steps in this file; they're run one at a time."
