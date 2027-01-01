#!/bin/bash
# rebuild.sh COPY KITS: the patched copy built again with this folder's drummer.ts and sweeps.ts, and the kits beside it
H=$(cd "$(dirname "$0")" && pwd); cp "$H"/{drummer,sweeps}.ts "$1/src/audio/"; (cd "$1" && node node_modules/vite/bin/vite.js build 2>&1 | grep -E "rror|built in"); python3 "$H/pack.py" "$2" "$1/dist/aud"
