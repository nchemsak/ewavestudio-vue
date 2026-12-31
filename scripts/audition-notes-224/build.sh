#!/bin/bash
# build.sh COPY: a copy of the app with these candidates and the `?flavor=` switch in it, built. The app isn't touched.
set -e
HERE=$(cd "$(dirname "$0")" && pwd); ROOT=$(cd "$HERE/../.." && pwd); C=$1
if [ ! -d "$C" ]; then
	mkdir -p "$C"; (cd "$ROOT" && tar cf - --exclude=node_modules --exclude=dist --exclude=.git --exclude=scripts .) | tar xf - -C "$C"
	ln -s "$ROOT/node_modules" "$C/node_modules"; python3 "$HERE/patch.py" "$C"
fi
cp "$HERE/cands.ts" "$C/src/lib/styles/"
cd "$C" && node node_modules/vite/bin/vite.js build 2>&1 | grep -E "error|Error|built in"
