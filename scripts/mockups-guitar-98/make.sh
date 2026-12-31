#!/bin/bash
# OUT=FOLDER WORK=FOLDER bash make.sh: the pick page from WORK/data.json (data.test.ts), WORK/c/wav/*.wav (the app's own
# exports) and WORK/settings.png (settings.cjs)
D=$(cd "$(dirname "$0")" && pwd); mkdir -p "$OUT/audio" "$OUT/fonts"; cp "$D/looks.js" "$D/looks.css" "$OUT/"; cp "$D"/../../src/assets/fonts/*.woff2 "$OUT/fonts/"; [ -f "$WORK/settings.png" ] && cp "$WORK/settings.png" "$OUT/"
python3 -c "import sys;p=open('$D/page.html').read();open('$OUT/index.html','w').write(p.replace('/*DATA*/',open('$WORK/data.json').read()))"
for f in "$WORK"/c/wav/*.wav; do o="$OUT/audio/$(basename "${f%.wav}").mp3"; [ -f "$o" ] || ffmpeg -loglevel error -y -i "$f" -af loudnorm=I=-18:TP=-1.5 -ar 44100 -c:a libmp3lame -q:a 5 "$o" & done; wait; du -sh "$OUT"
