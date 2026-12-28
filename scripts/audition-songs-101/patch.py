# patch.py COPY: the edits build.sh makes in a copy of the app
import sys
R = sys.argv[1] + '/src/'
def edit(p, *pairs):
    s = open(R + p).read()
    for a, b in pairs:
        assert s.count(a) == 1, (p, a, s.count(a)); s = s.replace(a, b)
    open(R + p, 'w').write(s)
def table(name): return (f"export const {name}: Readonly<Record<string, number>> = {{", f"export const {name}: Readonly<Record<string, number>> = {{\n\t...CANDS_{'DB' if name == 'LEVEL_DB' else 'DRIFT'},")
edit('lib/styles/recipes.ts',
    ("export * from './roll';", "import { CANDS, CANDS_DB, CANDS_DRIFT, CANDS_FEEL } from './cands';\nimport { putVariants, VARIANT_DB, VARIANT_DRIFT } from './variants';\nexport * from './roll';"),
    ("export const RECIPES: Readonly<Record<string, FlavorRecipe>> = {", "export const RECIPES: Readonly<Record<string, FlavorRecipe>> = {\n\t...CANDS,"),
    table('LEVEL_DB'), table('DRIFT_LEVEL'),
    ("export const STYLE_ROWS: Readonly<Record<string, StyleRows>> = {", "export const STYLE_ROWS: Readonly<Record<string, StyleRows>> = {\n\t...Object.fromEntries(Object.keys(CANDS).map((id) => [id, {}])),"),
    ("const FEEL: Readonly<Record<string, number>> = {", "const FEEL: Readonly<Record<string, number>> = {\n\t...Object.fromEntries(Object.keys(CANDS).map((id) => [id, 0])), ...CANDS_FEEL,"),
    ("\treturn style ? flavor(pickKind(style.flavors, r), r) : null;",
     "\tconst f = new URLSearchParams(globalThis.location?.search ?? '').get('flavor'), got = style ? pickKind(style.flavors, r) : null;\n\treturn got ? flavor(style!.flavors.find((x) => x.id === f) ?? got, r) : null;"))
s = open(R + 'lib/styles/recipes.ts').read()
open(R + 'lib/styles/recipes.ts', 'w').write(s + "\n(putVariants as any)({ RECIPES, LEVEL_DB, DRIFT_LEVEL, STYLE_ROWS, MORE, AMBIENT, FEEL });\nObject.assign(LEVEL_DB as any, VARIANT_DB); Object.assign(DRIFT_LEVEL as any, VARIANT_DRIFT);\n")
edit('lib/styles/roll.ts',
    ("pitchEnv?: { chance: number; semis: Range; ms: Range };", "pitchEnv?: { chance: number; semis: Range; ms: Range; mode?: 'up' | 'down' };"),
    ("decayMs: ms, mode: 'up' };", "decayMs: ms, mode: rc.pitchEnv.mode ?? 'up' };"),
    ("export type HitRecipe = { name: string; sound: SynthRecipe & { waves: readonly Wave[] }; hz: Range };\nexport function styleMadeHits(rc: readonly HitRecipe[], r: Rng): MadeHit[] {",
     "// (`step`: the note of the scale it's on, in tune with the song, item 101)\nexport type HitRecipe = { name: string; sound: SynthRecipe & { waves: readonly Wave[] }; hz: Range; step?: number };\nexport function styleMadeHits(rc: readonly HitRecipe[], r: Rng, key?: { rootHz: number; scale: KeyScale }): MadeHit[] {\n\tconst inKey = (h: HitRecipe) => {\n\t\tlet hz = key!.rootHz * 2 ** (degreeSemis(h.step!, key!.scale) / 12);\n\t\twhile (hz >= h.hz[1]) hz /= 2;\n\t\twhile (hz < h.hz[0]) hz *= 2;\n\t\treturn Math.round(hz * 10) / 10;\n\t};"),
    ("name: h.name, hz: logBetween(r, h.hz),", "name: h.name, hz: key && h.step != null ? inKey(h) : logBetween(r, h.hz),"))
edit('components/DrumSequencer.vue',
    ("R().styleMadeHits(rc.handmade, Math.random)", "R().styleMadeHits(rc.handmade, Math.random, { rootHz: 440 * 2 ** ((driftRootMidi(melodyUi.keyRoot) - 69) / 12), scale: melodyUi.keyScale as KeyScale })"),
    ("if (under) ambience.even = true; // (a new song's: item 87)",
     "if (under) { ambience.even = true; const at = (x?: readonly [number, number]) => (x ? Math.round((x[0] + Math.random() * (x[1] - x[0])) * 20) / 20 : 0); ambience.distance = at(rc?.ambient?.distance); ambience.breathe = at(rc?.ambient?.breathe); }"))
edit('lib/patterns/songAmbience.ts', ("through?: number };", "through?: number;\n\t/** Near–Far and Breathe (item 101; else both in the middle) */\n\tdistance?: readonly [number, number]; breathe?: readonly [number, number] };"))
# The names (`more` after each style's last)
import re
p = R + 'lib/styles/styles.ts'; s = open(p).read()
ADD = {
    'ambient': [('ambient-cinematic', 'Cinematic'), ('ambient-cinematic-keys', 'Cinematic')],
    'club': [('club-' + x, n) for x, n in (('dubstep', 'Dubstep'), ('dubstep-heavy', 'Dubstep'), ('garage', 'UK garage'), ('garage-night', 'UK garage'), ('disco', 'Disco house'), ('disco-strings', 'Disco house'), ('electro', 'Electro'), ('electro-dark', 'Electro'))],
    'idm': [('idm-' + x, n) for x, n in (('kitchen', 'Kitchen'), ('kitchen-glass', 'Kitchen'), ('machine', 'Machine room'), ('machine-belt', 'Machine room'), ('toybox', 'Toy box'), ('toybox-sleepy', 'Toy box'))],
    'horror': [('horror-chase', 'Chase'), ('horror-chase-hide', 'Chase')],
    'underwater': [('underwater-reef', 'Coral reef'), ('underwater-reef-dolphins', 'Coral reef')],
    'lofi': [('lofi-triphop-howl', 'Trip hop')], 'synthwave': [('synthwave-sunset-sing', 'Sunset'), ('synthwave-sunset-clear', 'Sunset')],
}
for style, kinds in ADD.items():
    m = re.search(r"id: '" + style + r"',.*?flavors: \[", s, re.S); assert m, style
    s = s[:m.end()] + ' ' + ' '.join(f"{{ id: '{i}', name: '{n}' }}," for i, n in kinds) + s[m.end():]
open(p, 'w').write(s)
