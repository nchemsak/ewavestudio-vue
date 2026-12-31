// The candidates for the notes after PR 224, for the review page alone: build.sh puts this file into a copy of the
// app. The maintainer: "Create a new LOFI pattern that is more like Noir and Trip Hop … downtempo or chill music to
// help study" (note 11); "Is there a "tribal" type of ROLL A SONG? … lots of syncopated rhythms and percussion type
// sounds" (note 13). Written fresh in each genre's way: no real track's tune or beat.
import type { FlavorRecipe } from './recipes';
import type { DrumSlotRecipe } from './roll';
import type { KitId } from '../../audio/drums';

const slot = (sounds: readonly KitId[], tune: [number, number], decay: [number, number], level: [number, number]): DrumSlotRecipe => ({ sounds, tune, decay, level });
const TWO_BAR = { speeds: [[2, 4, 2, 2], [2, 4, 2], [2, 4], [2, 2]], bars: [32, 48] as [number, number] };

export const CANDS: Record<string, FlavorRecipe> = {
	// Drums 1: hand drums round a fire: the low one in threes against the four, two others answering, a thumb piano
	'idm-circle': { description: 'Drum circle: hand drums talking to one another in threes against the four, a rattle, a thumb piano, one low note under it all.',
		recipe: {
			tempo: [102, 110], swing: [0, 0.06], scale: 'pentMinor', scales: ['dorian'], keeps: ['beat'], forms: ['repeat', 'two', 'call', 'rondo'], layout: TWO_BAR,
			synth: { waves: ['sine', 'triangle'], attack: [1, 1], decay: [170, 320], cutoff: [2600, 5000], res: [0.5, 1],
				pitchEnv: { chance: 1, semis: [2, 5], ms: [12, 22] }, fm: { chance: 1, ratios: [3, 5], index: [0.4, 1] },
				delay: { chance: 0.6, divisions: ['1/8.'], mix: [0.1, 0.18], pingPong: 1 }, reverb: { chance: 1, mix: [0.18, 0.26], decay: [1.4, 2.2], tone: [0.3, 0.5] } },
			synthPattern: { rhythms: ['x..x..x.x..x.x..', '..x.x..x..x.x.x.', 'x.x..x.x..x..x.x'], notes: 'arp', arps: [[0, 4, 2, 7], [4, 2, 0, 2, 7], [7, 4, 2, 0, 2]], vel: [0.45, 0.7], pulse: ['x..x..x...x..x..'] },
			bass: { gain: 0.75, waves: ['saw'], sub: [0.9, 1], cutoff: [90, 170], res: [0.1, 0.25], env: [0.3, 1], decay: [500, 1000], accent: [0.2, 0.4], slide: [60, 120],
				rhythms: ['x-----x-....x---', 'x--..x--..x--...', 'x-------..x-f---'], vel: [0.75, 0.9] },
			drums: { kit: [slot(['round', 'sub'], [-3, 1], [0.6, 0.9], [0.9, 1]), slot(['conga'], [-1, 3], [0.5, 0.8], [0.6, 0.75]), slot(['tom'], [-3, 2], [0.5, 0.8], [0.6, 0.75]), slot(['shaker'], [-2, 2], [0.3, 0.6], [0.35, 0.48])],
				grooves: [
					{ k: 'x..x..x.x..x..x.', s: 'l.hg.lh.lgh.l.hx', p: '....x..l....x.lh', h: 'h.lhh.lhh.lhh.lh' },
					{ k: 'x.....x..x..x...', s: '.lh.lx.lh.lx.lh2', p: '..x....x..l.x..e', h: 'x.l.h.l.x.l.h.l.' },
					{ k: 'x..x....x..x.x..', s: 'hglxgl.hglxgl.hl', p: '......x.x.....lx', h: 'hlhlhlhlhlhlhlhl' }] },
			drift: { chance: 0.6, sounds: ['tide'], cutoff: [300, 700], progression: 'hold', level: 0.2 },
			intro: { chance: 1, kinds: ['beat'] },
		} },
	// Drums 2: the same hands on a dance floor: four on the floor, congas rolling, toms calling
	'idm-circle-night': { description: 'Drum circle, on a dance floor: four on the floor under rolling congas and calling toms, a wooden riff, the bass between the kicks.',
		recipe: {
			tempo: [120, 124], swing: [0.04, 0.1], scale: 'phrygian', scales: ['pentMinor'], keeps: ['beat', 'bass'], forms: ['repeat', 'two', 'build'], layout: TWO_BAR,
			synth: { waves: ['triangle', 'hollow'], attack: [1, 1], decay: [90, 170], cutoff: [1800, 3600], res: [0.8, 1.8],
				pitchEnv: { chance: 1, semis: [5, 9], ms: [14, 26] },
				delay: { chance: 1, divisions: ['1/8.', '1/4.'], mix: [0.16, 0.24], pingPong: 1 }, reverb: { chance: 1, mix: [0.14, 0.22], decay: [1.2, 2] } },
			synthPattern: { rhythms: ['..x..x....x..x..', '...x..x....x..x.', 'x..x..x.........'], notes: 'riff', degrees: [0, 0, 2, 1, 4], vel: [0.6, 0.8] },
			bass: { gain: 0.8, waves: ['saw'], sub: [0.8, 1], cutoff: [140, 260], res: [0.1, 0.3], env: [0.6, 1.4], decay: [180, 320], accent: [0.3, 0.5], slide: [40, 80],
				rhythms: ['..x...x..xx...x.', '..xx..x...xx..x.', '...x..x....x..xf'], vel: [0.75, 0.9] },
			drums: { kit: [slot(['kick'], [-1, 1], [0.5, 0.8], [0.9, 1]), slot(['conga'], [0, 4], [0.45, 0.7], [0.55, 0.7]), slot(['tom'], [-4, 0], [0.5, 0.8], [0.6, 0.75]), slot(['shaker'], [-1, 2], [0.2, 0.4], [0.38, 0.5])],
				grooves: [
					{ k: 'x...x...x...x...', s: '.lh..lhx.lh..lxh', p: '......x..l....xx', h: 'lhxhlhxhlhxhlhxh' },
					{ k: 'x...x...x...x...', s: 'l.hl.hl.x.hl.hx2', p: '...x..x....x..ee', h: 'l.x.l.x.l.x.l.xl' },
					{ k: 'x...x...x...x.u.', s: '..hlxl..hlx..lhl', p: 'x.....l.x...l.x.', h: 'hlxlhlxlhlxlhlxl' }] },
			drift: { chance: 0.7, sounds: ['haze', 'tide'], cutoff: [400, 900], progression: 'hold', level: 0.2 },
			intro: { chance: 1, kinds: ['beat'] },
			chop: { chance: 0.5, cut: ['off'], fill: ['stop', 'echo'], every: ['change'], depth: [0.9, 1] },
		} },
	// Drums 3: slow and huge: log drums in a valley, a voice-like drone that breathes, bells of wood
	'idm-circle-ritual': { description: 'Drum circle, slow: huge drums in a valley, a droning voice that opens and closes, sticks answering from far off.',
		recipe: {
			tempo: [78, 88], swing: [0, 0], scale: 'phrygian', scales: ['pentMinor'], keeps: ['beat'], forms: ['two', 'repeat', 'swell'], layout: TWO_BAR,
			synth: { waves: ['sawtooth', 'hollow'], attack: [40, 90], decay: [1200, 1500], cutoff: [320, 620], res: [3, 5], unison: { chance: 1, voices: [2], detune: [5, 10], spread: [40, 70] },
				lfo: { chance: 1, target: 'filter', depth: [260, 480], divisions: ['1/8T', '1/8', '1/4T'] },
				reverb: { chance: 1, mix: [0.28, 0.36], decay: [2.6, 3], tone: [0.25, 0.4] } },
			synthPattern: { octave: -1, rhythms: ['x.......x.......', 'x.........x.....', 'x.......x..x....'], notes: 'root', degrees: [0, 1, 4], vel: [0.7, 0.85], slides: [0, 1] },
			bass: { gain: 0.6, waves: ['saw'], sub: [1, 1], cutoff: [70, 110], res: [0, 0.1], env: [0, 0.4], decay: [1500, 2000], accent: [0.1, 0.2], slide: [140, 240], rhythms: ['x---------------', 'x-------x-------'], vel: [0.7, 0.8] },
			drums: { kit: [slot(['sub', 'round'], [-5, -2], [0.9, 1], [0.9, 1]), slot(['tom'], [-4, 0], [0.8, 1], [0.7, 0.85]), slot(['tom'], [-10, -7], [0.9, 1], [0.75, 0.9]), slot(['wood', 'rim'], [-3, 2], [0.3, 0.6], [0.3, 0.42])],
				grooves: [
					{ k: 'x.....x...x.....', s: '...h..h.l..h..hx', p: 'x.......x.....l.', h: '..l..h....l..h.2' },
					{ k: 'x..x......x.....', s: '......h.h...x.h3', p: 'x.....l.x.......', h: '.h..l....h..l.l.' },
					{ k: 'x.......x..x....', s: 'l.h..l.h..x.l.hx', p: 'x...l...x.....x.', h: '....h..l....h..l' }] },
			drift: { chance: 1, sounds: ['tide'], cutoff: [260, 600], progression: 'hold', level: 0.24 },
			intro: { chance: 1, kinds: ['beat', 'tune'] },
			ambient: { chance: 0.6, sounds: [['wind'], ['crickets']], distance: [0.3, 0.7] },
		} },

	// Downtempo 1: a dusty break and a bass that sings, warm keys, echoes
	'lofi-downtempo': { description: 'Downtempo: a dusty, unhurried break, a round bass line that sings, electric keys echoing, warm chords behind.',
		recipe: {
			tempo: [86, 94], swing: [0.08, 0.16], scale: 'dorian', scales: ['naturalMinor'], keeps: ['bass'], forms: ['two', 'four', 'minorloop', 'aaba'],
			synth: { waves: ['sine', 'triangle'], attack: [2, 5], decay: [500, 900], cutoff: [1500, 3000], res: [0.5, 0.9],
				fm: { chance: 1, ratios: [1, 2], index: [0.6, 1.4] }, lfo: { chance: 0.7, target: 'amp', depth: [12, 22], divisions: ['1/4', '1/8.'] },
				delay: { chance: 1, divisions: ['1/8.', '1/4.'], mix: [0.2, 0.3], pingPong: 0.7 }, reverb: { chance: 1, mix: [0.2, 0.3], decay: [2, 2.8], tone: [0.35, 0.55] },
				tape: { chance: 0.7, age: [0.15, 0.3], wobble: [0.12, 0.25], vinyl: 0.4 } },
			synthPattern: { rhythms: ['x..x....x.......', '..x..x......x...', 'x.....x..x......', '....x..x..x.....'], notes: 'line', span: [0, 8], vel: [0.5, 0.7], slides: [0, 1] },
			bass: { waves: ['saw'], sub: [0.7, 0.9], cutoff: [170, 300], res: [0.05, 0.2], env: [0.5, 1.2], decay: [320, 600], accent: [0.2, 0.35], slide: [60, 120],
				rhythms: ['x--.x.f-..x-..s-', 'x-..x-..f-..t.s-', 'x---..x-t-..f-..'], vel: [0.75, 0.9] },
			drums: { kit: [slot(['round', 'kick'], [-3, 0], [0.5, 0.8], [0.8, 0.95]), slot(['snare', 'rim'], [-3, 0], [0.45, 0.7], [0.6, 0.75]), slot(['shaker', 'conga'], [-2, 2], [0.3, 0.5], [0.28, 0.4]), slot(['closed'], [-2, 1], [0.12, 0.28], [0.3, 0.42])],
				grooves: [
					{ k: 'x......l..x.....', s: '....x..g.g..x..g', p: '..l...l...l...l.', h: 'h.l.h.lhh.l.h.l.' },
					{ k: 'x..l......x..l..', s: '....x..g....x.g.', p: '......l.......l.', h: 'hlh.hlh.hlh.hl2.' },
					{ k: 'x.......l.x.....', s: '....x....g..x..e', p: 'l..l..l..l..l..l', h: '..h...h...h...h.' }] },
			drift: { chance: 1, sounds: ['haze', 'strings'], cutoff: [700, 1500], progression: 'random' },
			intro: { chance: 0.7, kinds: ['tune'] },
			ambient: { chance: 0.4, sounds: [['rain']], distance: [0.5, 0.8] },
		} },
	// Downtempo 2: for a desk lamp at night: almost nothing: a heartbeat, a rim, slow keys going round, rain outside
	'lofi-downtempo-desk': { description: 'Downtempo, for a desk lamp at night: a soft kick and a rim, slow keys going round and round, low warm chords, rain behind the window.',
		recipe: {
			tempo: [72, 80], swing: [0.05, 0.12], scale: 'naturalMinor', scales: ['dorian', 'major'], keeps: ['tune'], forms: ['four', 'canon', 'two', 'minorloop'], soft: true,
			synth: { waves: ['triangle', 'sine', 'glass'], attack: [3, 8], decay: [700, 1200], cutoff: [1100, 2200], res: [0.5, 0.7],
				delay: { chance: 0.7, divisions: ['1/4', '1/8.'], mix: [0.14, 0.22], pingPong: 1 }, reverb: { chance: 1, mix: [0.28, 0.38], decay: [2.4, 3], tone: [0.3, 0.5] },
				tape: { chance: 1, age: [0.12, 0.24], wobble: [0.1, 0.2] } },
			synthPattern: { rhythms: ['x...x...x...x...', 'x..x..x...x...x.', 'x.x...x...x.x...'], notes: 'arp', arps: [[0, 4, 8, 4], [0, 4, 9, 7], [2, 4, 7, 9], [0, 2, 4, 8]], vel: [0.45, 0.6], pulse: ['x.......x.......'] },
			bass: { waves: ['saw'], sub: [0.9, 1], cutoff: [100, 170], res: [0, 0.1], env: [0.2, 0.7], decay: [900, 1500], accent: [0.1, 0.25], slide: [100, 180], rhythms: ['x-------..x-----', 'x---------f-----', 'x-------x---t-s-'], vel: [0.65, 0.8] },
			drums: { gain: 0.85, kit: [slot(['sub', 'round'], [-3, 0], [0.5, 0.8], [0.7, 0.85]), slot(['rim'], [-4, -1], [0.3, 0.6], [0.4, 0.52]), slot(['shaker'], [-3, 0], [0.2, 0.4], [0.18, 0.28]), slot(['closed'], [-3, 0], [0.1, 0.2], [0.2, 0.3])],
				grooves: [
					{ k: 'x.........l.....', s: '....x.......x...', p: '..l...l...l...l.', h: 'l...l...l...l...' },
					{ k: 'x......l..x.....', s: '....x.......x..g', p: 'l.l.l.l.l.l.l.l.', h: '' },
					{ k: 'x.......x.......', s: '....x.......x...', p: '......l.......l.', h: '..l...l...l...l.' }] },
			drift: { chance: 1, sounds: ['haze', 'strings'], cutoff: [500, 1100], progression: 'random', more: { attack: 1, release: 2 } },
			intro: { chance: 0.8, kinds: ['tune'] },
			ambient: { chance: 1, sounds: [['rain']], distance: [0.5, 0.8] },
		} },
};
export const CANDS_DB: Record<string, number> = { 'idm-circle': -3, 'idm-circle-ritual': -1.5, 'lofi-downtempo-desk': -2 };
export const CANDS_DRIFT: Record<string, number> = { 'lofi-downtempo': 0.3, 'lofi-downtempo-desk': 0.29 };
export const CANDS_FEEL: Record<string, number> = { 'idm-circle': 0.5, 'idm-circle-night': 0.25, 'idm-circle-ritual': 0.3, 'lofi-downtempo': 0.7, 'lofi-downtempo-desk': 0.6 };
