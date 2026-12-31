# patch.py COPY: what build.sh changes in a copy of the app: the candidates' recipes, their names, `?flavor=`
import re, sys
R = sys.argv[1] + '/src/lib/styles/'
def edit(p, *pairs):
    s = open(R + p).read()
    for a, b in pairs:
        assert s.count(a) == 1, (p, a, s.count(a)); s = s.replace(a, b)
    open(R + p, 'w').write(s)
edit('recipes.ts',
    ("export * from './roll';", "import { CANDS, CANDS_DB, CANDS_DRIFT, CANDS_FEEL } from './cands';\nexport * from './roll';"),
    ("export const RECIPES: Readonly<Record<string, FlavorRecipe>> = {", "export const RECIPES: Readonly<Record<string, FlavorRecipe>> = {\n\t...CANDS,"),
    ("export const LEVEL_DB: Readonly<Record<string, number>> = {", "export const LEVEL_DB: Readonly<Record<string, number>> = {\n\t...CANDS_DB,"),
    ("export const DRIFT_LEVEL: Readonly<Record<string, number>> = {", "export const DRIFT_LEVEL: Readonly<Record<string, number>> = {\n\t...CANDS_DRIFT,"),
    ("export const STYLE_ROWS: Readonly<Record<string, StyleRows>> = {", "export const STYLE_ROWS: Readonly<Record<string, StyleRows>> = {\n\t...Object.fromEntries(Object.keys(CANDS).map((id) => [id, {}])),"),
    ("const FEEL: Readonly<Record<string, number>> = {", "const FEEL: Readonly<Record<string, number>> = {\n\t...CANDS_FEEL,"),
    ("\treturn style ? flavor(pickKind(style.flavors, r), r) : null;",
     "\tconst f = new URLSearchParams(globalThis.location?.search ?? '').get('flavor'), got = style ? pickKind(style.flavors, r) : null;\n\treturn got ? flavor(style!.flavors.find((x) => x.id === f) ?? got, r) : null;"))
ADD = {'idm': [('idm-circle', 'Drum circle'), ('idm-circle-night', 'Drum circle'), ('idm-circle-ritual', 'Drum circle')], 'lofi': [('lofi-downtempo', 'Downtempo'), ('lofi-downtempo-desk', 'Downtempo')]}
p = R + 'styles.ts'; s = open(p).read()
for style, kinds in ADD.items():
    m = re.search(r"id: '" + style + r"',.*?flavors: \[", s, re.S); assert m, style
    s = s[:m.end()] + ' ' + ' '.join(f"{{ id: '{i}', name: '{n}' }}," for i, n in kinds) + s[m.end():]
open(p, 'w').write(s)
