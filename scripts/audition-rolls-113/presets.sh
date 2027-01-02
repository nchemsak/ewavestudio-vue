#!/bin/bash
# presets.sh OUT.json: Drift's sounds as the app has them, for versions.py
R=$(cd "$(dirname "$0")/../.." && pwd); T=$(mktemp -d); cd "$R"
node_modules/.bin/esbuild src/lib/machines/driftPresets.ts --bundle --format=esm --log-level=error --outfile="$T/p.mjs"
node -e "import('$T/p.mjs').then((m) => require('fs').writeFileSync('$1', JSON.stringify(Object.fromEntries(m.DRIFT_SOUNDS.map((s) => [s.id, s.sound])))))"
