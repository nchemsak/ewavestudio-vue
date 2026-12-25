# Rolls N songs of each kind, four browsers side by side: bash roll-all.sh DIR SEED N [IDS...] (the app
# built; served here on port 4190). Each song: DIR/proj/<kind>@<n>.json
set -e
D=$1; SEED=$2; N=$3; shift 3
HERE=$(cd "$(dirname "$0")" && pwd); cd "$HERE/../.."; . "$HERE/ids.sh"
IDS=${*:-$FIRST $MORE}
export NODE_PATH=${NODE_PATH:-$(npm root -g)}
node node_modules/vite/bin/vite.js preview ${DIST:+--outDir "$DIST"} --port ${PORT:-4190} --strictPort >/dev/null 2>&1 & S=$!
trap "kill $S" EXIT
sleep 2
mkdir -p "$D"
LIST=(); for id in $IDS; do for n in $(seq "$N"); do LIST+=("$id@$n"); done; done
[ -f "$D/fresh.json" ] || node "$HERE/roll.cjs" "$D" "$SEED"
PIDS=()
for k in 0 1 2 3; do
  PART=(); for i in "${!LIST[@]}"; do [ $((i % 4)) = $k ] && PART+=("${LIST[$i]}"); done
  [ ${#PART[@]} = 0 ] || { node "$HERE/roll.cjs" "$D" "$SEED" "${PART[@]}" & PIDS+=($!); }
done
for p in "${PIDS[@]}"; do wait $p; done
