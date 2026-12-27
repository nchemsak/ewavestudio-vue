#!/bin/bash
# OUT=FOLDER bash run.sh mfull.cjs|msimple.cjs|micons.cjs: a server on the built app, the photos into FOLDER, then the server stopped
D=$(cd "$(dirname "$0")" && pwd); cd "$D/../.."; (exec node node_modules/vite/bin/vite.js preview --port 4173 --strictPort >/dev/null 2>&1) & V=$!; sleep 1.5
NODE_PATH=$(npm root -g) timeout 100 node "$D/$1" "${@:2}"; kill $V
