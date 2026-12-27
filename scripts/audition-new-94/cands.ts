// Item 94's candidates: Slipstream and its opposite, Undertow, three of each, for the listening page
// alone: build.sh puts this file into a copy of the app. The maintainer (note 11 after PR 214): "Arp Storm
// sounds good. Can you also do a mode like that with a fast moving, smooth sounding arpeggio with a smooth
// drawn out string bed and spread out, slow 4x4 kick drums. I also like the opposite, a chaotic/fast beat
// with a slow moving/drawn out bass and strings."
// Slipstream: a note on every pad, each with a soft start and long enough to run into the next (Arp storm's
// are short and square), an even kick at 74 to 88 a minute, no snare; Drift's strings all through, four bars
// a chord where it's fast. Undertow: the beat is all rolls, ghosts and hits that come and go (Chance, Every),
// so no two bars are alike; under it one bass note a bar or two, long chords, and a slow voice.
import type { FlavorRecipe } from './recipes';
import type { DrumSlotRecipe } from './roll';
import type { KitId } from '../../audio/drums';

const slot = (sounds: readonly KitId[], tune: [number, number], decay: [number, number], level: [number, number]): DrumSlotRecipe => ({ sounds, tune, decay, level });
const LONG = { speeds: [[4, 4, 4, 4], [4, 4, 4], [4, 4]], bars: [44, 64] as [number, number] };
const TWO_BAR = { speeds: [[2, 4, 2, 2], [2, 4, 2], [2, 4], [2, 2]], bars: [32, 48] as [number, number] };
const DEEP = { waves: ['saw'] as const, sub: [0.9, 1] as const, cutoff: [80, 150] as const, res: [0, 0.1] as const, env: [0, 0.4] as const, decay: [1800, 2000] as const, accent: [0.1, 0.3] as const, slide: [140, 240] as const };

export const CANDS: Record<string, FlavorRecipe> = {
	// Slipstream, 1: as written on the review page. Arp storm's speed with its edges off: round waves, in
	// long waves up and down two octaves, a deep kick on beats 1 and 3
	'slip-glide': { description: 'Slipstream 1: a fast, silky arpeggio in long waves over wide strings, a deep kick every half bar.',
		recipe: {
			tempo: [148, 164], swing: [0, 0], scale: 'major', scales: ['lydian', 'dorian', 'naturalMinor'], keeps: ['bass', 'beat', 'tune'], forms: ['four', 'canon', 'climax', 'two'], layout: LONG, soft: true,
			synth: { waves: ['triangle', 'sine', 'hollow'], attack: [5, 10], decay: [240, 420], cutoff: [1500, 3000], res: [0.5, 0.8],
				unison: { chance: 1, voices: [2], detune: [5, 9], spread: [80, 100] },
				lfo: { chance: 1, target: 'filter', depth: [300, 900], divisions: ['4/1', '2/1'] },
				delay: { chance: 0.7, divisions: ['1/8.', '1/4'], mix: [0.12, 0.2], pingPong: 1 },
				reverb: { chance: 1, mix: [0.26, 0.36], decay: [2.2, 3], tone: [0.35, 0.55] } },
			synthPattern: { gain: 1, rhythms: ['xxxxxxxxxxxxxxxx'], notes: 'arp', vel: [0.45, 0.6], slides: [2, 4],
				pulse: ['x.......x.......', 'x...x...x...x...', 'x.....x.....x...'],
				arps: [[0, 2, 4, 7, 9, 11, 14, 11, 9, 7, 4, 2, 4, 7, 4, 2], [0, 4, 7, 9, 11, 14, 11, 9, 7, 4, 2, 4, 7, 9, 7, 4], [4, 7, 9, 11, 9, 7, 4, 2, 0, 2, 4, 7, 9, 7, 4, 2], [7, 9, 11, 14, 16, 14, 11, 9, 7, 4, 2, 0, 2, 4, 7, 4]] },
			bass: { ...DEEP, gain: 0.55, rhythms: ['x---------------', 'x-----------f---', 'x-------l-------'], vel: [0.65, 0.75] },
			drums: { gain: 0.8, kit: [slot(['sub', 'round'], [-4, -1], [0.6, 0.9], [0.85, 0.95]), slot(['rim'], [-3, 0], [0.3, 0.5], [0.3, 0.42]),
				slot(['conga'], [-6, -3], [0.4, 0.7], [0.25, 0.36]), slot(['shaker'], [-3, 0], [0.2, 0.4], [0.2, 0.3])],
				grooves: [{ k: 'x.......x.......', s: '', p: '', h: '....l.......l...' }, { k: 'x.......x.......', s: '............l...', p: '', h: '..l...l...l...l.' }, { k: 'x.......x.......', s: '', p: '......l.......e.', h: 'l...l...l...l...' }] },
			drift: { chance: 1, sounds: ['strings', 'haze'], cutoff: [1300, 2800], progression: 'random' },
			intro: { chance: 0.7, kinds: ['tune'] },
			chop: { chance: 0.35, cut: ['off'], fill: ['climb'], every: ['change'], depth: [0.7, 0.9] },
		} },
	// 2: a real four to the floor, slow (74 to 88 BPM), and twice as many notes: every pad two quick ones that
	// lead into the next. The closest and warmest, on young tape; the strings breathe with the kick
	'slip-silk': { description: 'Slipstream 2: a slow four to the floor under a rush of soft notes, two to a pad, the strings breathing with the kick.',
		recipe: {
			tempo: [74, 88], swing: [0, 0], scale: 'dorian', scales: ['naturalMinor', 'major', 'mixolydian'], keeps: ['bass', 'beat'], forms: ['four', 'canon', 'minorloop', 'climax', 'doowop'], layout: TWO_BAR, soft: true,
			synth: { waves: ['hollow', 'triangle', 'organ'], attack: [6, 12], decay: [180, 320], cutoff: [1100, 2200], res: [0.5, 0.9],
				unison: { chance: 0.7, voices: [2], detune: [6, 11], spread: [60, 100] },
				lfo: { chance: 1, target: 'filter', depth: [250, 700], divisions: ['2/1', '4/1'] },
				delay: { chance: 0.8, divisions: ['1/8.', '1/8'], mix: [0.14, 0.22], pingPong: 1 },
				reverb: { chance: 1, mix: [0.24, 0.34], decay: [2, 2.8], tone: [0.3, 0.5] },
				tape: { chance: 0.4, age: [0.14, 0.22], wobble: [0.2, 0.35] } },
			synthPattern: { gain: 1, rhythms: ['rrrrrrrrrrrrrrrr', 'rrrrrrxrrrrrrrxr', 'rrxrrrxrrrxrrrxr'], notes: 'arp', climb: 'wave', vel: [0.45, 0.6],
				pulse: ['x...x...x...x...', 'x..x..x..x..x...', 'x.....x...x.....'],
				arps: [[0, 2, 4, 7, 4, 7, 9, 11, 9, 7, 9, 7, 4, 2, 4, 2], [0, 4, 2, 7, 4, 9, 7, 11, 9, 14, 11, 9, 7, 4, 2, 4], [7, 4, 9, 7, 11, 9, 7, 4, 2, 4, 0, 2, 4, 7, 4, 2]] },
			bass: { ...DEEP, gain: 0.55, rhythms: ['x---------------', 'x-------x-------', 'x---------f-----'], vel: [0.65, 0.75] },
			drums: { gain: 0.75, kit: [slot(['round', 'sub'], [-3, 0], [0.5, 0.8], [0.8, 0.95]), slot(['clap', 'rim'], [-5, -2], [0.4, 0.7], [0.3, 0.42]),
				slot(['conga'], [-5, -2], [0.4, 0.7], [0.25, 0.38]), slot(['shaker'], [-2, 1], [0.2, 0.4], [0.2, 0.3])],
				grooves: [{ k: 'x...x...x...x...', s: '', p: '', h: '..l...l...l...l.' }, { k: 'x...x...x...x...', s: '....l.......l...', p: '', h: '' }, { k: 'x...x...x...x...', s: '', p: '..........l..l..', h: 'l.h.l.h.l.h.l.h.' }] },
			drift: { chance: 1, sounds: ['strings', 'haze'], cutoff: [1100, 2400], progression: 'random', pulse: { mode: 'duck', depth: [0.35, 0.5] } },
			intro: { chance: 0.7, kinds: ['tune', 'building'] },
			chop: { chance: 0.35, cut: ['off'], fill: ['climb'], every: ['change'], depth: [0.7, 0.9] },
		} },
	// 3: the big one. Three detuned voices, the filter opening over eight or sixteen bars, the
	// strings bright and swelling; the kick every half bar, with a clap far off
	'slip-jet': { description: 'Slipstream 3: a wide, humming arpeggio that opens up over sixteen bars, big bright strings, a heavy kick every half bar.',
		recipe: {
			tempo: [150, 170], swing: [0, 0], scale: 'naturalMinor', scales: ['dorian', 'major'], keeps: ['bass', 'beat', 'tune'], forms: ['climax', 'four', 'minorloop', 'canon', 'build'], layout: LONG,
			synth: { waves: ['sawtooth', 'triangle', 'sawtooth'], attack: [4, 8], decay: [220, 380], cutoff: [1300, 2300], res: [0.5, 1],
				unison: { chance: 1, voices: [3], detune: [8, 14], spread: [80, 100] },
				lfo: { chance: 1, target: 'filter', depth: [500, 1000], divisions: ['8/1', '16/1', '4/1'] },
				delay: { chance: 1, divisions: ['1/8.'], mix: [0.14, 0.22], pingPong: 1 },
				reverb: { chance: 1, mix: [0.25, 0.35], decay: [2.2, 3], tone: [0.35, 0.5] } },
			synthPattern: { gain: 1, rhythms: ['xxxxxxxxxxxxxxxx', 'xxxxxxx.xxxxxxx.'], notes: 'arp', vel: [0.7, 0.88], slides: [1, 3],
				pulse: ['x..x..x..x..x...', 'x...x...x...x...', 'x.....x.....x...'],
				arps: [[0, 4, 7, 9, 7, 4, 7, 11, 9, 7, 9, 14, 11, 9, 7, 4], [0, 7, 4, 7, 9, 7, 11, 7, 14, 7, 11, 7, 9, 7, 4, 7], [0, 2, 4, 7, 9, 7, 9, 11, 14, 11, 9, 7, 9, 7, 4, 2]] },
			bass: { ...DEEP, gain: 0.42, rhythms: ['x---------------', 'x-------x-------', 'x-----------~o--'], vel: [0.7, 0.8] },
			drums: { gain: 0.6, kit: [slot(['sub', 'round'], [-3, 0], [0.7, 1], [0.9, 1]), slot(['clap'], [-4, -1], [0.7, 1], [0.35, 0.5]),
				slot(['tom'], [-8, -5], [0.6, 0.9], [0.3, 0.42]), slot(['shaker', 'closed'], [-4, -1], [0.1, 0.3], [0.2, 0.3])],
				grooves: [{ k: 'x.......x.......', s: '............l...', p: '', h: 'l.l.l.l.l.l.l.l.' }, { k: 'x.......x.......', s: '....l.......l...', p: '..............e.', h: '..l...l...l...l.' }, { k: 'x.......x.......', s: '', p: '............l.l.', h: '....l.......l...' }] },
			drift: { chance: 1, sounds: ['strings'], cutoff: [1500, 2800], progression: 'random', motion: { shape: 'swell', rates: [4], depth: [0.4, 0.55] } },
			intro: { chance: 0.7, kinds: ['tune', 'building'] },
			chop: { chance: 0.4, cut: ['off'], fill: ['climb'], every: ['change'], depth: [0.8, 1] },
		} },

	// Undertow, 1: a drum and bass break that can't sit still
	'under-break': { description: 'Undertow 1: a frantic chopped break over long, slow strings and one deep note at a time.',
		recipe: {
			tempo: [162, 174], swing: [0, 0], scale: 'naturalMinor', scales: ['dorian', 'major'], keeps: ['bass', 'beat'], forms: ['four', 'climax', 'minorloop', 'canon', 'two'], layout: LONG, soft: true,
			synth: { waves: ['hollow', 'sine', 'triangle'], attack: [40, 90], decay: [900, 1200], cutoff: [1200, 2600], res: [0.5, 0.8],
				unison: { chance: 0.7, voices: [2], detune: [6, 11], spread: [70, 100] },
				lfo: { chance: 0.7, target: 'pitch', depth: [4, 8], divisions: ['1/2', '1/4'] },
				delay: { chance: 0.7, divisions: ['1/4', '1/4.'], mix: [0.15, 0.25], pingPong: 1 },
				reverb: { chance: 1, mix: [0.32, 0.42], decay: [2.5, 3], tone: [0.3, 0.5], reverse: 0.4 } },
			synthPattern: { gain: 1, rhythms: ['x.......x.......', 'x...........x...', 'x.....x.........', 'x...............'], notes: 'line', span: [2, 9], vel: [0.55, 0.7], slides: [1, 1] },
			bass: { ...DEEP, gain: 0.6, rhythms: ['x---------------', 'x-----------~l--', 'x---------~f----'], vel: [0.7, 0.8] },
			drums: { gain: 0.7, kit: [slot(['round', 'kick'], [0, 3], [0.3, 0.6], [0.8, 0.95]), slot(['snare', 'crack'], [1, 4], [0.3, 0.6], [0.65, 0.8]),
				slot(['conga', 'tom', 'wood'], [-2, 5], [0.3, 0.6], [0.35, 0.5]), slot(['closed', 'shaker'], [0, 3], [0.08, 0.25], [0.28, 0.4])],
				grooves: [
					{ k: 'x.?...x...x..?..', s: '....x..g2g..x.!2', p: '..l..?....l..?l.', h: 'h2h.h!h2h.h3h.!h' },
					{ k: 'x.x...?..x..x...', s: '....x.g..g2.x.?g', p: '.l...l.?...l..23', h: 'hlh2hlh!hlh2h!h3' },
					{ k: 'x..x..u...x?....', s: '....xg.2.g.gx.3.', p: '..?..l..l..?.l..', h: 'h.h2h!h.h3h.h2h!' },
					{ k: 'x.?.x...?.x..x..', s: '...g..x..g2g...x', p: 'l..?.l.l..?.l..2', h: 'h!h2h.h3h.h!h2h.' }] },
			drift: { chance: 1, sounds: ['strings', 'tide'], cutoff: [1000, 2200], more: { attack: 2, release: 2.5 }, progression: 'random' },
			intro: { chance: 0.7, kinds: ['tune'] },
			chop: { chance: 0.35, cut: ['off'], fill: ['stop'], every: ['change'], depth: [0.9, 1] },
		} },
	// 2: a machine gone wrong: short dry clicks and pops in rolls, no snare on 2 and 4, the kick wherever it lands
	'under-machine': { description: 'Undertow 2: small dry clicks and pops tumbling over one another, never the same twice, over a slow, wandering haze.',
		recipe: {
			tempo: [146, 160], swing: [0, 0], scale: 'dorian', scales: ['lydian', 'pentMinor', 'naturalMinor'], keeps: ['bass', 'beat'], forms: ['canon', 'four', 'two', 'climax'], layout: LONG, soft: true,
			synth: { waves: ['sine', 'triangle', 'hollow'], attack: [30, 80], decay: [900, 1200], cutoff: [1400, 3000], res: [0.5, 0.8],
				lfo: { chance: 1, target: 'pitch', depth: [6, 12], divisions: ['1/1', '1/2'] },
				delay: { chance: 1, divisions: ['1/4', '1/8.'], mix: [0.2, 0.3], pingPong: 1 },
				reverb: { chance: 1, mix: [0.32, 0.42], decay: [2.5, 3], tone: [0.35, 0.55], reverse: 0.6 } },
			synthPattern: { gain: 1, rhythms: ['x.......x.......', 'x...............', '........x.......', 'x.........x.....'], notes: 'line', span: [2, 11], vel: [0.5, 0.65] },
			bass: { ...DEEP, gain: 0.6, rhythms: ['x-------------~l', 'x---------------', 'x-------~f------'], vel: [0.7, 0.8] },
			drums: { gain: 0.8, kit: [slot(['round', 'subclick'], [0, 4], [0.15, 0.35], [0.75, 0.9]), slot(['rim', 'clap'], [2, 6], [0.08, 0.25], [0.5, 0.65]),
				slot(['wood', 'conga'], [3, 9], [0.08, 0.25], [0.4, 0.55]), slot(['closed'], [2, 6], [0.05, 0.12], [0.3, 0.42])],
				grooves: [
					{ k: 'x....!..x..?.x..', s: '..3...x..!..3..g', p: 'x.!3.x.!..3.x.!.', h: 'l3l!l2l3l!l2l3l!' },
					{ k: 'x..x...?.x....!.', s: '.....3..x...!3..', p: '.x3.!.x..3.x.!3.', h: '2l!l3l2l!l3l2l!l' },
					{ k: 'x.....x..!.x....', s: '...x.!3....x..3.', p: '3.!x.3.x!.3.x..3', h: 'l2!l2l3!l2l!l3l2' },
					{ k: 'x...?..x..x...?.', s: '....3.!..x.3...x', p: '!.x3..!x.3..!x.3', h: '3l!2l.3l!2l.3l!2' }] },
			drift: { chance: 1, sounds: ['haze', 'strings'], cutoff: [900, 2000], more: { attack: 2, release: 2.5 }, progression: 'random', motion: { shape: 'wander', rates: [8], depth: [0.3, 0.45] } },
			intro: { chance: 0.7, kinds: ['tune'] },
		} },
	// 3: hands on skins: toms and congas rolling round and round, the darkest and roundest, a big low root under
	// the strings
	'under-tide': { description: 'Undertow 3: hand drums and toms rolling over each other like surf, over big, slow strings and a very deep bass.',
		recipe: {
			tempo: [132, 146], swing: [0, 0.05], scale: 'naturalMinor', scales: ['dorian', 'phrygian', 'major'], keeps: ['bass', 'beat'], forms: ['minorloop', 'four', 'andalusian', 'climax', 'two'], layout: LONG, soft: true,
			synth: { waves: ['organ', 'hollow', 'triangle'], attack: [40, 100], decay: [900, 1200], cutoff: [900, 1900], res: [0.5, 0.8],
				unison: { chance: 1, voices: [2], detune: [7, 12], spread: [70, 100] },
				lfo: { chance: 0.8, target: 'pitch', depth: [4, 9], divisions: ['1/4', '1/2'] },
				reverb: { chance: 1, mix: [0.34, 0.44], decay: [2.6, 3], tone: [0.25, 0.45], reverse: 0.4 } },
			synthPattern: { gain: 1, rhythms: ['x.......x.......', 'x...........x...', 'x...............', 'x.......x...x...'], notes: 'line', span: [0, 7], vel: [0.55, 0.7], slides: [1, 1] },
			bass: { ...DEEP, gain: 0.6, rhythms: ['x---------------', 'x-----------~f--', 'x-------l-------'], vel: [0.7, 0.8] },
			drums: { gain: 0.8, kit: [slot(['sub', 'round'], [-2, 1], [0.4, 0.7], [0.8, 0.95]), slot(['tom'], [-4, 2], [0.3, 0.6], [0.5, 0.65]),
				slot(['conga'], [-3, 4], [0.25, 0.5], [0.45, 0.6]), slot(['shaker', 'wood'], [-1, 4], [0.1, 0.3], [0.28, 0.4])],
				grooves: [
					{ k: 'x.....x..x...!..', s: '..x..l.!..x.l.2h', p: 'x.l2h.l!x.l3h.l.', h: 'l2l.l2l.l2l.l3l!' },
					{ k: 'x..x....x.....?.', s: '....h.l2..x..!l3', p: 'l!x.l2h.l.x3l!h2', h: '.l.l3l.l.l.l3l.l' },
					{ k: 'x....x....x..x..', s: 'l.3...x.l.!..x.2', p: '.x.l3.hl.x!l3.hl', h: 'l.l.l.l2l.l.l.l3' },
					{ k: 'x.!...x...!.x...', s: '...x.2.l...x.3.l', p: 'h3.lx.!2h3.lx.!.', h: 'l.2l.l2.l.2l.l3.' }] },
			drift: { chance: 1, sounds: ['tide', 'strings'], cutoff: [900, 1900], more: { attack: 2.5, release: 3, voicing: 'lowroot' }, progression: 'random' },
			intro: { chance: 0.7, kinds: ['tune'] },
			ambient: { chance: 0.4, sounds: [['waves']] },
		} },
};
// From ../audition-kinds-87/solve.py; the strings a little nearer than its 3 dB under the loudest, being half the idea
export const CANDS_DB: Record<string, number> = { 'under-machine': -1, 'under-tide': -2 };
export const CANDS_DRIFT: Record<string, number> = { 'slip-glide': 0.26, 'slip-silk': 0.38, 'slip-jet': 0.27, 'under-break': 0.34, 'under-machine': 0.3, 'under-tide': 0.5 };
