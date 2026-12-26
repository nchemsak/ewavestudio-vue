#!/bin/bash
# build.sh COPY: a copy of the app (a folder that isn't there yet) with this audition's six kinds and the
# `?flavor=` switch in it, built into COPY/dist. The app itself isn't touched.
set -e
HERE=$(cd "$(dirname "$0")" && pwd); ROOT=$(cd "$HERE/../.." && pwd); C=$1
if [ ! -d "$C" ]; then
	mkdir -p "$C"
	(cd "$ROOT" && tar cf - --exclude=node_modules --exclude=dist --exclude=.git --exclude=scripts .) | tar xf - -C "$C"
	ln -s "$ROOT/node_modules" "$C/node_modules"
	python3 - "$C" <<'PY'
import sys
def edit(p, a, b):
    s = open(p).read(); assert s.count(a) == 1, (p, a, s.count(a)); open(p, 'w').write(s.replace(a, b))
d = sys.argv[1] + '/src/lib/styles/'
edit(d + 'recipes.ts', "export * from './roll';", "import { WITCH, WITCH_DB, WITCH_DRIFT } from './witch';\nexport * from './roll';")
edit(d + 'recipes.ts', "export const RECIPES: Readonly<Record<string, FlavorRecipe>> = {", "export const RECIPES: Readonly<Record<string, FlavorRecipe>> = {\n\t...WITCH,")
edit(d + 'recipes.ts', "export const LEVEL_DB: Readonly<Record<string, number>> = {", "export const LEVEL_DB: Readonly<Record<string, number>> = {\n\t...WITCH_DB,")
edit(d + 'recipes.ts', "export const DRIFT_LEVEL: Readonly<Record<string, number>> = {", "export const DRIFT_LEVEL: Readonly<Record<string, number>> = {\n\t...WITCH_DRIFT,")
edit(d + 'recipes.ts', "\treturn style ? flavor(pickOne(style.flavors, r), r) : null;",
    "\tconst f = new URLSearchParams(globalThis.location?.search ?? '').get('flavor'), got = style ? pickOne(style.flavors, r) : null;\n\treturn got ? flavor(style!.flavors.find((x) => x.id === f) ?? got, r) : null;")
edit(d + 'styles.ts', "\t\t{ id: 'trap-drag', name: 'Drag' },", "".join(f"\t\t{{ id: 'witch-{i}', name: '{n}' }},\n" for i, n in
    (('velvet', 'Velvet'), ('seance', 'Séance'), ('swoon', 'Swoon'), ('cocoon', 'Cocoon'), ('slowrave', 'Slow rave'), ('murmur', 'Murmur'))) + "\t\t{ id: 'trap-drag', name: 'Drag' },")
PY
fi
cp "$HERE/witch.ts" "$C/src/lib/styles/witch.ts"
cd "$C" && node node_modules/vite/bin/vite.js build 2>&1 | grep -E "error|Error|built in" 
