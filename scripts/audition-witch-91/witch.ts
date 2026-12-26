// Item 91's candidates: softer witch house. Six recipes beside the Witch house there is (`trap-witch`,
// untouched), for the listening page alone: build.sh puts this file into a copy of the app. The
// maintainer: "some additional witch house patterns and a variation to the current one … additional /
// expanded sound and/or mood variations or melody variations. Keep most harsh sounds like bells and
// metallic out". So: no glass wave, no FM, no overdrive or crush, no crash, china or open hat; the hats are
// a shaker, never metal; the tape is a young one (its hiss doesn't get quieter with a quiet song, and stood out
// at the 0.4 of today's); no drop, so no crash on a cell either.
import type { FlavorRecipe } from './recipes';
import type { DrumSlotRecipe } from './roll';
import type { KitId } from '../../audio/drums';

const slot = (sounds: readonly KitId[], tune: [number, number], decay: [number, number], level: [number, number]): DrumSlotRecipe => ({ sounds, tune, decay, level });
const TWO_BAR = { speeds: [[2, 4, 2, 2], [2, 4, 2], [2, 4], [2, 2]], bars: [32, 48] as [number, number] };
const SUB = { waves: ['saw'] as const, sub: [0.9, 1] as const, cutoff: [80, 140] as const, res: [0, 0.1] as const, env: [0, 0.4] as const, decay: [1500, 2000] as const, accent: [0.15, 0.3] as const, slide: [120, 220] as const };

export const WITCH: Record<string, FlavorRecipe> = {
	// The variation: today's tempo, key, chords, tape, sub and half-time beat; what changes is the Synth
	// (round waves, a slower start, the backwards reverb always) and the tune: a short hook an octave
	// up, written out and sung on each chord, where today's is two or three long low notes. No cymbal.
	'witch-velvet': { description: 'Velvet: Witch house with its edges off: the same slow beat and worn tape, a soft voice singing one short tune over it, no cymbals.',
		recipe: {
			tempo: [64, 78], swing: [0, 0], scale: 'naturalMinor', keeps: ['tune'], forms: ['two', 'minorloop', 'andalusian', 'four'],
			synth: { waves: ['hollow', 'triangle', 'organ'], attack: [18, 45], decay: [600, 1100], cutoff: [800, 1700], res: [0.5, 0.9],
				unison: { chance: 0.8, voices: [2], detune: [7, 13], spread: [40, 80] },
				lfo: { chance: 1, target: 'pitch', depth: [6, 14], divisions: ['1/2', '1/1'] },
				tape: { chance: 1, age: [0.18, 0.28], wobble: [0.35, 0.55], vinyl: 0.5 },
				reverb: { chance: 1, mix: [0.32, 0.45], decay: [2.5, 3], tone: [0.2, 0.4], reverse: 0.7 },
				delay: { chance: 0.6, divisions: ['1/4', '1/4.'], mix: [0.15, 0.25] } },
			synthPattern: { gain: 1, rhythms: ['x...x.x...x.x...', 'x..x..x.....x.x.', 'x.....x.x...x.x.', 'x...x...x.x.x...', 'x.x...x...x.x...'], notes: 'arp', vel: [0.5, 0.7], slides: [1, 2], turn: 0.3,
				arps: [[4, 2, 1, 0, 2], [0, 2, 4, 3, 2], [4, 5, 4, 2, 0], [2, 1, 0, -1, 0], [7, 6, 4, 2, 4], [0, 4, 3, 2, 1], [4, 4, 5, 4, 2], [2, 4, 6, 5, 4]] },
			bass: { ...SUB, gain: 0.5, rhythms: ['x-------x-------', 'x---------~l----', 'x-----x-----x---', 'x-----------~f--'] },
			drums: { gain: 0.5, kit: [slot(['sub', 'round'], [-5, -2], [0.7, 1], [0.8, 0.95]), slot(['clap'], [-6, -3], [0.6, 0.9], [0.6, 0.75]),
				slot(['tom'], [-8, -5], [0.6, 0.9], [0.35, 0.5]), slot(['shaker'], [-4, -1], [0.2, 0.4], [0.25, 0.38])],
				grooves: [{ k: 'x.......x.x.....', s: '........x.......', p: '..............l.', h: 'h...l...h...l...' }, { k: 'x.........x.....', s: '........x.......', p: '......l.........', h: 'h.l.h.l.h.l.h.l2' },
					{ k: 'x..x......x.....', s: '........x.......', p: '', h: 'l.h.l.h.l.h.l.h.' }] },
			drift: { chance: 1, sounds: ['haze', 'tide'], cutoff: [500, 1300], more: { octave: -1 }, progression: 'random' },
			chop: { chance: 0.2, cut: ['off'], fill: ['stop'], every: ['change'], depth: [0.9, 1] },
			ambient: { chance: 0.4, sounds: [['wind'], ['rain']] },
		} },
	// Candles, a small organ, a heartbeat. Hardly a beat; the tune is a chant in long phrases, some in
	// Phrygian or the harmonic minor
	'witch-seance': { description: 'Séance: a small church organ chanting in the dark over a heartbeat, a low drum far off, wind.',
		recipe: {
			tempo: [58, 68], swing: [0, 0], scale: 'naturalMinor', scales: ['harmonicMinor', 'phrygian'], keeps: ['beat'], forms: ['minorloop', 'andalusian', 'two', 'cadence'], layout: TWO_BAR, soft: true,
			synth: { waves: ['organ', 'organ', 'hollow'], attack: [25, 60], decay: [900, 1500], cutoff: [900, 1900], res: [0.5, 0.8],
				lfo: { chance: 1, target: 'pitch', depth: [4, 9], divisions: ['1/4', '1/2'] },
				tape: { chance: 0.8, age: [0.18, 0.28], wobble: [0.3, 0.5] },
				reverb: { chance: 1, mix: [0.38, 0.48], decay: [2.7, 3], tone: [0.2, 0.4], reverse: 0.4 } },
			synthPattern: { gain: 0.6, rhythms: ['x...x...x...x.x.', 'x...x.x.x...x...', 'x.....x.x...x.x.', 'x...x...x.x.x...'], notes: 'arp', vel: [0.55, 0.75],
				arps: [[0, 1, 2, 1, 0], [0, 1, 0, -1, 0], [4, 3, 2, 1, 0], [0, 0, 1, 2, 1], [2, 3, 2, 1, 0], [4, 5, 4, 3, 4], [0, 2, 1, 0, -1]] },
			bass: { ...SUB, gain: 0.38, rhythms: ['x---------------', 'x-------l-------', 'x-------x-------'], vel: [0.6, 0.75] },
			drums: { gain: 0.5, kit: [slot(['round', 'sub'], [-7, -4], [0.4, 0.7], [0.8, 0.95]), slot(['clap'], [-8, -5], [0.8, 1], [0.3, 0.42]),
				slot(['tom'], [-10, -6], [0.8, 1], [0.4, 0.55]), slot(['shaker'], [-6, -3], [0.4, 0.7], [0.15, 0.25])],
				grooves: [{ k: 'x.h.............', s: '', p: '........l.......', h: '' }, { k: 'x.h.....x.h.....', s: '', p: '............u.u.', h: '........l.......' }, { k: 'x.h.............', s: '............l...', p: '......l.........', h: 'l.......l.......' }] },
			drift: { chance: 1, sounds: ['tide', 'haze'], cutoff: [500, 1200], more: { octave: -1 }, progression: 'random' },
			intro: { chance: 0.6, kinds: ['tune'] },
			ambient: { chance: 0.7, sounds: [['wind']] },
		} },
	// A slowed-down love song: the lead sighs, sliding from note to note, wide and close; the chords
	// breathe with the kick; one clap in a big room
	'witch-swoon': { description: 'Swoon: a love song slowed right down: a wide, sighing voice that slides from note to note, chords that breathe with the kick.',
		recipe: {
			tempo: [60, 72], swing: [0, 0], scale: 'dorian', scales: ['naturalMinor', 'mixolydian'], forms: ['four', 'canon', 'climax', 'two', 'doowop'], layout: TWO_BAR, soft: true,
			synth: { waves: ['triangle', 'hollow', 'sine'], attack: [20, 55], decay: [700, 1300], cutoff: [1200, 2600], res: [0.5, 0.8],
				unison: { chance: 1, voices: [2, 3], detune: [8, 14], spread: [70, 100] },
				lfo: { chance: 1, target: 'pitch', depth: [5, 11], divisions: ['1/4', '1/2'] },
				reverb: { chance: 1, mix: [0.35, 0.45], decay: [2.5, 3], tone: [0.3, 0.5], reverse: 0.6 },
				delay: { chance: 0.7, divisions: ['1/4', '1/8.'], mix: [0.15, 0.25], pingPong: 0.6 },
				tape: { chance: 0.7, age: [0.18, 0.28], wobble: [0.3, 0.5] } },
			synthPattern: { gain: 1, rhythms: ['x..xx...x..xx...', 'x.xx....x..xx...', 'x..xx.....x.xx..', '..x.xx....x.xx..', 'xx....x.xx....x.'], notes: 'arp', vel: [0.5, 0.7], slides: [3, 4],
				arps: [[7, 8, 7, 4, 5, 4], [4, 5, 4, 2, 3, 2], [2, 4, 3, 1, 2, 0], [7, 6, 4, 6, 5, 2], [4, 7, 6, 4, 5, 4], [9, 8, 7, 6, 5, 4], [0, 2, 4, 4, 3, 2], [4, 3, 2, 6, 5, 4]] },
			bass: { ...SUB, gain: 0.38, rhythms: ['x-------..x-----', 'x-----x-~f------', 'x---------~o~x--', 'x-------x---f---'], turn: 0.3 },
			drums: { gain: 0.5, kit: [slot(['sub', 'round'], [-4, -1], [0.7, 1], [0.8, 0.95]), slot(['clap', 'snare'], [-6, -3], [0.7, 1], [0.5, 0.65]),
				slot(['conga'], [-6, -2], [0.4, 0.7], [0.3, 0.42]), slot(['shaker'], [-3, 0], [0.2, 0.4], [0.22, 0.34])],
				grooves: [{ k: 'x.........x.....', s: '........x.......', p: '...l..l......l..', h: '..l...l...l...l.' }, { k: 'x.....x...x.....', s: '........x.......', p: '', h: 'l.l.l.l.l.l.l.l.' }, { k: 'x..x......x.....', s: '........x.......', p: '.....l.......l..', h: '....l.......l...' }] },
			drift: { chance: 1, sounds: ['strings', 'haze'], cutoff: [900, 2000], progression: 'random', pulse: { mode: 'duck', depth: [0.6, 0.8] } },
			intro: { chance: 0.6, kinds: ['tune'] },
			ambient: { chance: 0.4, sounds: [['rain'], ['waves']] },
		} },
	// The warm one: small round plucks echoing from side to side under water, a hopeful key, hand drums
	'witch-cocoon': { description: 'Cocoon: warm and half asleep: small round notes echoing from side to side as if under water, soft hand drums, a deep slow bass.',
		recipe: {
			tempo: [66, 80], swing: [0.05, 0.12], scale: 'major', scales: ['lydian', 'pentMajor', 'dorian'], forms: ['four', 'canon', 'aaba', 'doowop', 'climax'], soft: true,
			synth: { waves: ['sine', 'triangle'], attack: [4, 12], decay: [280, 600], cutoff: [1000, 2400], res: [0.5, 0.9],
				pitchEnv: { chance: 0.6, semis: [1, 2], ms: [30, 70] },
				lfo: { chance: 0.8, target: 'pitch', depth: [8, 16], divisions: ['1/2', '1/1'] },
				delay: { chance: 1, divisions: ['1/8.', '1/4'], mix: [0.25, 0.35], pingPong: 1 },
				reverb: { chance: 1, mix: [0.28, 0.4], decay: [2.2, 3], tone: [0.25, 0.45], reverse: 0.4 },
				tape: { chance: 1, age: [0.18, 0.28], wobble: [0.45, 0.7] } },
			synthPattern: { gain: 1, rhythms: ['x..x..x.x..x..x.', 'x.x...x..x.x..x.', '..x..x..x..x.xx.', 'x..x.x..x...x.x.'], notes: 'arp', vel: [0.5, 0.75], slides: [1, 1],
				arps: [[0, 4, 7, 9, 7, 4], [7, 4, 9, 8, 4, 2], [0, 2, 4, 7, 4, 2], [9, 7, 4, 7, 2, 4], [4, 7, 8, 9, 7, 4], [0, 7, 4, 9, 4, 7], [2, 4, 9, 7, 4, 0]] },
			bass: { ...SUB, gain: 0.5, rhythms: ['x-------..x-----', 'x-----..f---....', 'x-------x-----..'], vel: [0.65, 0.8], turn: 0.3 },
			drums: { gain: 0.68, kit: [slot(['round', 'sub'], [-3, 0], [0.5, 0.8], [0.8, 0.95]), slot(['clap'], [-5, -2], [0.4, 0.7], [0.4, 0.55]),
				slot(['conga', 'wood'], [-7, -3], [0.4, 0.7], [0.35, 0.5]), slot(['shaker'], [-2, 1], [0.2, 0.4], [0.25, 0.36])],
				grooves: [{ k: 'x.........x.....', s: '........x.......', p: '...l..h....l..l.', h: 'l.l.l.l.l.l.l.l.' }, { k: 'x.....x.........', s: '........x.......', p: '..l..l....l..h..', h: '..l...l...l...l.' }, { k: 'x..........x....', s: '........h.......', p: 'l...l.h...l..l..', h: 'h...l...h...l...' }] },
			drift: { chance: 0.9, sounds: ['haze', 'strings'], cutoff: [800, 1800], progression: 'random' },
			intro: { chance: 0.5, kinds: ['tune'] },
			ambient: { chance: 0.5, sounds: [['rain'], ['waves']] },
		} },
	// A club tune played at half its speed: the running arpeggio of a trance record, low and blurred, over
	// a half-time beat; the only one that keeps moving all the time
	'witch-slowrave': { description: 'Slow rave: a club anthem played at half speed: its running arpeggio low and blurred, big soft chords, a heavy half-time beat.',
		recipe: {
			tempo: [68, 80], swing: [0, 0], scale: 'naturalMinor', scales: ['dorian'], forms: ['four', 'minorloop', 'canon', 'climax'], layout: TWO_BAR,
			synth: { waves: ['sawtooth', 'triangle', 'hollow'], attack: [6, 16], decay: [260, 480], cutoff: [900, 1700], res: [0.5, 1],
				unison: { chance: 1, voices: [3], detune: [10, 16], spread: [70, 100] },
				lfo: { chance: 1, target: 'filter', depth: [250, 600], divisions: ['4/1', '2/1'] },
				reverb: { chance: 1, mix: [0.3, 0.4], decay: [2.4, 3], tone: [0.2, 0.4], reverse: 0.3 },
				delay: { chance: 0.7, divisions: ['1/8.'], mix: [0.15, 0.25], pingPong: 1 },
				tape: { chance: 0.8, age: [0.18, 0.28], wobble: [0.3, 0.5] } },
			synthPattern: { gain: 1, rhythms: ['x.xxx.xxx.xxx.xx', 'xx.xx.xx.xx.xx.x', 'x.x.x.x.x.x.x.x.', 'x.xx.xx.x.xx.xx.'], notes: 'arp', octave: -1, vel: [0.6, 0.8], accents: 'beats',
				arps: [[0, 4, 7, 9], [0, 2, 4, 7, 4, 2], [7, 4, 2, 0, 2, 4], [0, 7, 4, 9, 7, 4], [0, 4, 7, 4, 9, 7, 11, 9]] },
			bass: { ...SUB, gain: 0.48, decay: [1000, 1600], rhythms: ['x-----x-..x-----', 'x---..x---..x---', 'x-------x-x-----', '..x-..x-..x-..x-'] },
			drums: { gain: 0.46, kit: [slot(['sub', 'round'], [-3, 0], [0.7, 1], [0.85, 1]), slot(['clap'], [-4, -1], [0.7, 1], [0.6, 0.75]),
				slot(['tom'], [-8, -4], [0.6, 0.9], [0.4, 0.55]), slot(['shaker'], [-6, -3], [0.1, 0.25], [0.22, 0.32])],
				grooves: [{ k: 'x.......x.x.....', s: '........x.......', p: '............l.l.', h: '..h...h...h...h.' }, { k: 'x..x......x.....', s: '........x.......', p: '', h: 'l.h.l.h.l.h.l.h.' }, { k: 'x.....x...x.....', s: '........x.......', p: '..............ee', h: 'h.l.h.l.h.l.h.l.' }] },
			drift: { chance: 1, sounds: ['strings', 'tide'], cutoff: [700, 1600], progression: 'random', pulse: { mode: 'duck', depth: [0.4, 0.6] } },
			intro: { chance: 0.7, kinds: ['tune', 'building'] },
			chop: { chance: 0.3, cut: ['off'], fill: ['brake'], every: ['change'], depth: [0.8, 1] },
			ambient: { chance: 0.2, sounds: [['rain']] },
		} },
	// A cut-up voice: short breaths that stutter and fall, the chords opening and closing in time, rolls
	// on a shaker, an 808 that slides about underneath
	'witch-murmur': { description: 'Murmur: a voice cut into breaths that stutter and fall away, a sliding bass that plays the tune with it, soft rolling shakers.',
		recipe: {
			tempo: [62, 74], swing: [0, 0.06], scale: 'naturalMinor', scales: ['pentMinor', 'dorian'], keeps: ['bass'], forms: ['two', 'call', 'minorloop', 'four'],
			synth: { waves: ['hollow', 'triangle', 'organ'], attack: [8, 20], decay: [260, 520], cutoff: [1400, 3000], res: [0.7, 1.2],
				pitchEnv: { chance: 1, semis: [1, 3], ms: [50, 110] },
				unison: { chance: 0.7, voices: [2], detune: [8, 14], spread: [50, 90] },
				reverb: { chance: 1, mix: [0.32, 0.45], decay: [2.3, 3], tone: [0.2, 0.4], reverse: 0.6 },
				delay: { chance: 0.8, divisions: ['1/8.', '1/4'], mix: [0.18, 0.28], pingPong: 0.7 },
				tape: { chance: 1, age: [0.18, 0.28], wobble: [0.3, 0.5], vinyl: 0.4 } },
			synthPattern: { gain: 1, rhythms: ['x.r...x..R..x...', 'x..r..x.....r.x.', '..x.r...x..x.R..', 'x.x...r...x..r..', 'r..x....x.r..x..'], notes: 'arp', vel: [0.5, 0.75], climb: 0.7, slides: [1, 1],
				arps: [[0, 0, 2, 1, 0], [4, 2, 0, 2, -1], [0, 2, 0, 4, 2], [2, 0, 0, -1, 0], [4, 4, 2, 4, 0], [0, 3, 2, 0, -1], [7, 4, 2, 4, 0]] },
			bass: { ...SUB, gain: 0.42, slide: [140, 260], rhythms: ['x-----~t-~x-----', 'x---~f-----~x---', 'x-------l-~x-~t-', 'x-----..x-~b-~x-'] },
			drums: { gain: 0.46, kit: [slot(['sub', 'round'], [-5, -2], [0.7, 1], [0.8, 0.95]), slot(['clap'], [-5, -2], [0.6, 0.9], [0.55, 0.7]),
				slot(['conga'], [-8, -4], [0.4, 0.7], [0.3, 0.42]), slot(['shaker'], [-2, 1], [0.12, 0.28], [0.3, 0.42])],
				grooves: [{ k: 'x.........x.....', s: '........x.......', p: '......l......l..', h: 'h.l.h.l3h.l.h.l2' }, { k: 'x.....x.....x...', s: '........x.......', p: '...l......l.....', h: 'l.l.h3l.l.l.h.l4' }, { k: 'x..x........x...', s: '........x.......', p: '', h: 'h...h.l2h...h.l3' }] },
			drift: { chance: 1, sounds: ['tide', 'haze'], cutoff: [600, 1500], progression: 'random', motion: { shape: 'wander', rates: [4, 8], depth: [0.3, 0.45] } },
			chop: { chance: 0.25, cut: ['off'], fill: ['roll'], every: ['change'], depth: [0.7, 0.9] },
			ambient: { chance: 0.4, sounds: [['rain'], ['wind']] },
		} },
};
// (each part's `gain` above holds the balance: the tune beside the bass and the beat, not under them)
export const WITCH_DB: Record<string, number> = {};
export const WITCH_DRIFT: Record<string, number> = { 'witch-velvet': 0.2, 'witch-seance': 0.19, 'witch-swoon': 0.22, 'witch-cocoon': 0.2, 'witch-slowrave': 0.22, 'witch-murmur': 0.2 };
