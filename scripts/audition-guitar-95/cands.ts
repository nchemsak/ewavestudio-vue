// Item 95's candidates for the listening page alone (build.sh puts this file into a copy of the app): a
// heavy shoegaze kind for Roll a song, three ways, each with its own Wall (Drift) and Ring (the Synth):
// guitar.ts. The maintainer's note 5 after PR 214: a smooth, heavily distorted shoegaze guitar.
import type { FlavorRecipe } from './recipes';
import type { DrumSlotRecipe } from './roll';
import type { KitId } from '../../audio/drums';

const slot = (sounds: readonly KitId[], tune: [number, number], decay: [number, number], level: [number, number]): DrumSlotRecipe => ({ sounds, tune, decay, level });
const BACK = '....x.......x...';
const WASH = { chance: 1, mix: [0.42, 0.5] as [number, number], decay: [2.6, 3] as [number, number], tone: [0.3, 0.45] as [number, number] };
const RING = { attack: [2, 4] as [number, number], decay: [1200, 1600] as [number, number], cutoff: [4000, 6000] as [number, number], res: [0.5, 0.7] as [number, number] };

export const CANDS: Record<string, FlavorRecipe> = {
	// 1: the strummed wall with the arm, mid tempo, big plain drums, the voice over it slow and singing
	fuzz1: { description: 'Fuzz 1: a strummed wall of guitar that sags and comes back, big plain drums, one long singing note over it.',
		recipe: {
			tempo: [88, 102], swing: [0, 0], scale: 'major', scales: ['mixolydian', 'naturalMinor'], keeps: ['bass', 'beat', 'tune'], forms: ['four', 'rock', 'three', 'canon', 'climax'],
			synth: { waves: ['ring1' as any], ...RING, delay: { chance: 0.5, divisions: ['1/4'], mix: [0.1, 0.16], pingPong: 1 }, reverb: WASH, tape: { chance: 0.5, age: [0.12, 0.2], wobble: [0.15, 0.3] } },
			synthPattern: { gain: 0.8, octave: 1, rhythms: ['x.......x.......', 'x...........x...', 'x.....x.........', 'x.......x...x...'], notes: 'line', span: [0, 7], vel: [0.7, 0.85], slides: [1, 2] },
			bass: { gain: 1, waves: ['saw'], sub: [0.7, 1], cutoff: [400, 800], res: [0, 0.1], env: [0, 0.6], decay: [450, 700], accent: [0.2, 0.4], slide: [40, 80],
				rhythms: ['x.x.x.x.x.x.x.x.', 'x.x.x.x.x.x.f.f.', 'x.xxx.x.x.xxx.x.'], vel: [0.75, 0.88] },
			drums: { gain: 1, kit: [slot(['kick'], [-3, 0], [0.7, 1], [0.9, 1]), slot(['snare'], [-4, -1], [0.7, 1], [0.8, 0.95]), slot(['tom'], [-5, -1], [0.5, 0.8], [0.55, 0.7]), slot(['closed', 'shaker'], [-3, 0], [0.3, 0.5], [0.28, 0.4])],
				grooves: [{ k: 'x.....x.x.x.....', s: BACK, p: '..............ee', h: 'h.l.h.l.h.l.h.l.' }, { k: 'x.......x.x.....', s: BACK, p: '', h: 'h.h.h.h.h.h.h.h.' }, { k: 'x..x....x.x.....', s: BACK, p: '............eeee', h: 'x...x...x...x...' }] },
			drift: { chance: 1, sounds: ['wall1'], progression: 'random' },
			intro: { chance: 0.6, kinds: ['tune', 'building'] },
		} },
	// 2: slow and heavy, the wall breathing in backwards, the voice low
	fuzz2: { description: 'Fuzz 2: slow and heavy, each chord swelling out of nothing like a tape run backwards, one low note howling over it.',
		recipe: {
			tempo: [64, 76], swing: [0, 0], scale: 'naturalMinor', scales: ['dorian', 'major'], keeps: ['bass', 'beat'], forms: ['minorloop', 'four', 'two', 'climax'],
			synth: { waves: ['ring3' as any], ...RING, reverb: WASH, tape: { chance: 0.4, age: [0.15, 0.25], wobble: [0.1, 0.25] } },
			synthPattern: { gain: 0.8, rhythms: ['x...............', 'x.......x.......', 'x.........x.....'], notes: 'line', span: [2, 9], vel: [0.7, 0.85], slides: [1, 1] },
			bass: { gain: 1, waves: ['saw'], sub: [0.6, 0.9], cutoff: [220, 420], res: [0, 0.1], env: [0, 0.5], decay: [700, 1100], accent: [0.2, 0.4], slide: [60, 120],
				rhythms: ['x---x---x---x---', 'x-------x---f---', 'x---x---x---f---'], vel: [0.75, 0.88] },
			drums: { gain: 1, kit: [slot(['kick'], [-5, -2], [0.9, 1.2], [0.95, 1]), slot(['snare'], [-6, -3], [0.9, 1.2], [0.85, 1]), slot(['tom'], [-7, -3], [0.7, 1], [0.6, 0.75]), slot(['open', 'closed'], [-4, -1], [0.5, 0.8], [0.22, 0.32])],
				grooves: [{ k: 'x.....x...x.....', s: BACK, p: '', h: 'x...x...x...x...' }, { k: 'x..x......x.....', s: BACK, p: '.............eee', h: 'x...x...x...x...' }, { k: 'x.......x.x.....', s: BACK, p: '..........e.....', h: 'x.l.x.l.x.l.x.l.' }] },
			drift: { chance: 1, sounds: ['wall2'], progression: 'random' },
			intro: { chance: 0.6, kinds: ['tune', 'building'] },
		} },
	// 3: fast and bright, brushed sixteenths, a beat that never lets up
	fuzz3: { description: 'Fuzz 3: fast and bright, sixteenths brushed until they blur, a beat that never lets up, a clear note that blooms over the top.',
		recipe: {
			tempo: [116, 130], swing: [0, 0], scale: 'major', scales: ['mixolydian', 'lydian'], keeps: ['bass', 'beat', 'tune'], forms: ['four', 'canon', 'rock', 'aaba', 'climax'],
			synth: { waves: ['ring2' as any], ...RING, delay: { chance: 1, divisions: ['1/8.', '1/4'], mix: [0.12, 0.2], pingPong: 1 }, reverb: WASH },
			synthPattern: { gain: 0.9, octave: 1, rhythms: ['x.......x.......', 'x.....x.....x...', 'x...x.......x...', 'x...........x...'], notes: 'line', span: [0, 9], vel: [0.65, 0.8], slides: [0, 1] },
			bass: { gain: 1, waves: ['saw'], sub: [0.7, 1], cutoff: [450, 900], res: [0, 0.1], env: [0, 0.6], decay: [380, 600], accent: [0.2, 0.4], slide: [40, 80],
				rhythms: ['x.x.x.x.x.x.x.x.', 'x.x.x.x.x.x.f.f.', 'x.x.x.f.x.x.x.f.'], vel: [0.75, 0.88] },
			drums: { gain: 1, kit: [slot(['kick'], [-1, 2], [0.6, 0.9], [0.9, 1]), slot(['snare'], [-2, 1], [0.6, 0.9], [0.75, 0.9]), slot(['shaker'], [-1, 2], [0.3, 0.5], [0.22, 0.34]), slot(['closed'], [-1, 1], [0.2, 0.4], [0.32, 0.45])],
				grooves: [{ k: 'x...x.x.x...x.x.', s: BACK, p: 'l.l.l.l.l.l.l.l.', h: 'h.l.h.l.h.l.h.l.' }, { k: 'x.x...x.x.x...x.', s: BACK, p: '', h: 'hlhlhlhlhlhlhlhl' }, { k: 'x.......x.x.....', s: BACK, p: '..l...l...l...l.', h: 'h.h.h.h.h.h.h.h.' }] },
			drift: { chance: 1, sounds: ['wall3'], progression: 'random' },
			intro: { chance: 0.6, kinds: ['tune', 'building'] },
		} },
};
// Set by levels.py's solve, from measured renders
export const CANDS_DB: Record<string, number> = { fuzz1: -4.5, fuzz2: -5.5, fuzz3: -4.5 };
export const CANDS_DRIFT: Record<string, number> = { fuzz1: 0.34, fuzz2: 0.22, fuzz3: 0.4 };
