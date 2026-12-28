#!/bin/bash
# render.sh COPY DIR [m]: DIR/clips.json through the copy's own Export (served on 4192), four at a time; `m`: measured too
export NODE_PATH=${NODE_PATH:-$(npm root -g)}; K=$(cd "$(dirname "$0")/.." && pwd)/audition-kinds-87
(cd "$1" && exec node node_modules/vite/bin/vite.js preview --port 4192 --strictPort) >/dev/null 2>&1 & V=$!; trap "kill $V" EXIT; sleep 1.5
P=(); for k in 0 1 2 3; do PART=$k/4 PORT=4192 node "$K/render.cjs" "$2" > "$2/log$k" 2>&1 & P+=($!); done; for p in "${P[@]}"; do wait $p; done
[ "$3" = m ] && bash "$K/measure-all.sh" "$2"; echo finished
