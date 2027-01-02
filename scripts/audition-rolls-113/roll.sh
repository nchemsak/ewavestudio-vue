#!/bin/bash
# roll.sh COPY OUT LIST.json: the songs of a list, rolled in the copy (served here on 4191), four at a time
export NODE_PATH=${NODE_PATH:-$(npm root -g)}; R=$(cd "$(dirname "$0")/.." && pwd)/audition-rolls-113/roll.cjs; cd "$1"
node node_modules/vite/bin/vite.js preview --port 4191 --strictPort >/dev/null 2>&1 & S=$!; trap "kill $S" EXIT; sleep 1.5
mkdir -p "$2"; [ -f "$2/fresh.json" ] || { echo '[{"id":"zz","style":"idm","flavor":"idm-cascade","seed":1}]' > "$2/z.json"; node "$R" "$2" 4191 "$2/z.json" >/dev/null; rm "$2/proj/zz.json" "$2/z.json"; }
P=(); for k in 0 1 2 3; do node "$R" "$2" 4191 "$3" $k/4 & P+=($!); done; for p in "${P[@]}"; do wait $p; done
