#!/bin/bash
# build.sh COPY: a copy of the app (as this branch has it, Move and Pump in it) with the `?flavor=` switch, built
set -e
HERE=$(cd "$(dirname "$0")" && pwd); ROOT=$(cd "$HERE/../.." && pwd); C=$1
mkdir -p "$C"; (cd "$ROOT" && tar cf - --exclude=node_modules --exclude=dist --exclude=.git --exclude=scripts .) | tar xf - -C "$C"
[ -e "$C/node_modules" ] || ln -s "$ROOT/node_modules" "$C/node_modules"
python3 - "$C" <<'PY'
import sys
p = sys.argv[1] + '/src/lib/styles/recipes.ts'; s = open(p).read()
a = "\treturn style ? flavor(pickKind(style.flavors, r), r) : null;"; assert s.count(a) == 1
s = s.replace(a, "\tconst f = new URLSearchParams(globalThis.location?.search ?? '').get('flavor'), got = style ? pickKind(style.flavors, r) : null;\n\treturn got ? flavor(style!.flavors.find((x) => x.id === f) ?? got, r) : null;")
open(p, 'w').write(s)
PY
cd "$C" && node node_modules/vite/bin/vite.js build 2>&1 | grep -E "error|Error|built in|index-.*js"
