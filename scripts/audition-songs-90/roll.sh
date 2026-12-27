#!/bin/bash
# roll.sh OUT DIST PORT LIST
export NODE_PATH=$(npm root -g); A=$(cd "$(dirname "$0")" && pwd); cd "$A/../.."
node node_modules/vite/bin/vite.js preview --outDir "$2" --port $3 --strictPort >/dev/null 2>&1 & S=$!; trap "kill $S" EXIT; sleep 1.5
mkdir -p $1; [ -f $1/fresh.json ] || { echo '[{"id":"zz","style":"idm","flavor":"idm-warm","seed":1}]' > $1/z.json; node "$A/roll.cjs" $1 $3 $1/z.json; }
P=(); for k in 0 1 2 3; do node "$A/roll.cjs" $1 $3 $4 $k/4 & P+=($!); done; for p in "${P[@]}"; do wait $p; done
