// Item 101's newer sounds in kinds there already: the same kind with one of the Synth's guitars playing its tune
// (a long note at a time, as Fuzz's), for the listening page alone. (Drift's own swaps are made in the rolled songs:
// swaps.py.) Everything else is the kind's own: its beat, bass, chords, weather, levels.
const LONG_NOTE = { attack: [2, 4], decay: [1200, 1600], cutoff: [10000, 12000], res: [0.5, 0.7], filterEnv: undefined, lfo: undefined, unison: undefined, pitchEnv: undefined, noise: undefined, fm: undefined };
const V: Record<string, { from: string; synth: object; synthPattern: object }> = {
	'lofi-triphop-howl': { from: 'lofi-triphop', synth: { ...LONG_NOTE, waves: ['gtr-howl'], drive: undefined }, synthPattern: { gain: 0.75, rhythms: ['x...............', 'x.......x.......', '......x.....x...', 'x.........x.....'], notes: 'line', span: [2, 9], vel: [0.65, 0.8], slides: [1, 1], slide: undefined, turn: undefined } },
	'synthwave-sunset-sing': { from: 'synthwave-sunset', synth: { ...LONG_NOTE, waves: ['gtr-sing'] }, synthPattern: { gain: 0.75, octave: 1, rhythms: ['x.......x...x...', 'x.....x.....x...', 'x...x.......x...', 'x.......x.....x.'], notes: 'line', span: [0, 9], vel: [0.65, 0.85], slides: [1, 2], slide: undefined, turn: undefined } },
	'synthwave-sunset-clear': { from: 'synthwave-sunset', synth: { ...LONG_NOTE, waves: ['gtr-clear'] }, synthPattern: { gain: 0.8, octave: 1, rhythms: ['x.......x...x...', 'x.....x.....x...', 'x...x.......x...', 'x.......x.....x.'], notes: 'line', span: [0, 9], vel: [0.65, 0.85], slides: [1, 2], slide: undefined, turn: undefined } },
};
export const VARIANT_DB: Record<string, number> = {};
export const VARIANT_DRIFT: Record<string, number> = {};
export function putVariants(T: Record<string, Record<string, any>>) {
	for (const [id, v] of Object.entries(V)) {
		const f = T.RECIPES![v.from]!, first = v.from.split('-')[0]!;
		const rows = T.STYLE_ROWS![v.from] ?? T.STYLE_ROWS![first];
		T.RECIPES![id] = { ...f, recipe: { ...f.recipe, synth: { ...f.recipe.synth, ...v.synth }, synthPattern: { ...f.recipe.synthPattern, ...v.synthPattern } } };
		if (rows) T.STYLE_ROWS![id] = { ...rows, synth: undefined, synthPattern: undefined };
		if (T.MORE![v.from]) T.MORE![id] = { ...T.MORE![v.from], waves: undefined, rhythms: undefined, turn: undefined };
		for (const t of ['AMBIENT', 'LEVEL_DB', 'DRIFT_LEVEL', 'FEEL']) if (T[t]![v.from] != null) T[t]![id] = T[t]![v.from];
	}
}
