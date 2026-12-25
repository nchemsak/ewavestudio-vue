# Renders DIR/clips.json in N browsers side by side (3): bash render-all.sh DIR [N] (the app built; served
# here on port 4190; ONLY=, QUERY= as render.cjs)
set -e
D=$1; N=${2:-3}
HERE=$(cd "$(dirname "$0")" && pwd); cd "$HERE/../.."
export NODE_PATH=${NODE_PATH:-$(npm root -g)}
node node_modules/vite/bin/vite.js preview ${DIST:+--outDir "$DIST"} --port ${PORT:-4190} --strictPort >/dev/null 2>&1 & S=$!
trap "kill $S" EXIT
sleep 2
PIDS=(); for k in $(seq 0 $((N - 1))); do PART=$k/$N node "$HERE/render.cjs" "$D" & PIDS+=($!); done
for p in "${PIDS[@]}"; do wait $p; done
