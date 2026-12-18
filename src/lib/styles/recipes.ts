// src/lib/styles/recipes.ts
// The styles' flavours (the plan's item 64; docs/patterns.md, "Styles"): a recipe each (roll.ts
// says what one holds and rolls in it), by the flavour's id in styles.ts's STYLES. Written fresh
// in each genre's way: no real track's tune, no real game's music or name. A chunk of its own,
// loaded when a style is first picked (styles.ts's loadRecipes). Pure (no Vue).

import type { BassRecipe, ChopRecipe, DriftRecipe, DrumSlotRecipe, DrumsRecipe, Groove, Range, StyleRecipe, SynthPatternRecipe, SynthRecipe } from './roll';
import type { Wave } from '../../audio/waves';
import type { KitId } from '../../audio/drums';
import { styleById, STYLES, type StyleName } from './styles';

export * from './roll';

export type FlavorRecipe = { description: string; recipe: StyleRecipe };

// A Drums slot: the sounds it picks from (one, evenly), its Tune, Decay and Level. Since item 68 the
// Crack (a snare with a sharp crack) is one of the snares in the flavours that want a crack:
// Outrun, Night drive, Industrial, Liquid, Neuro, Jungle, Synth-pop, Hyperpop, Trap, Dark trap,
// Adventure and Boss battle (not the lo-fi ones, nor Witch house's slow, low snare)
const slot = (sounds: readonly KitId[], tune: [number, number], decay: [number, number], level: [number, number]): DrumSlotRecipe =>
	({ sounds, tune, decay, level });
const HATS16 = 'hlhlhlhlhlhlhlhl';
const HATS8 = 'h.h.h.h.h.h.h.h.';
const OFFBEAT = '..h...h...h...h.';
const FOUR = 'x...x...x...x...';
const BACKBEAT = '....x.......x...';

export const RECIPES: Readonly<Record<string, FlavorRecipe>> = {
	// Ambient
	'ambient-float': { description: 'Slow and weightless: a few soft notes ringing into a long reverb and echo, a held sub, Drift\'s pads; no drums.',
		recipe: {
			tempo: [66, 80], swing: [0, 0], scale: 'major', forms: ['canon', 'climax', 'four', 'aaba'],
			synth: { waves: ['sine', 'glass', 'triangle'], attack: [5, 40], decay: [700, 1200], cutoff: [1500, 4000], res: [0.5, 1.5],
				reverb: { chance: 1, mix: [0.3, 0.45], decay: [2.5, 3], reverse: 0.4 },
				delay: { chance: 0.8, divisions: ['1/4', '1/8.'], mix: [0.25, 0.35], pingPong: 0.7 },
				tape: { chance: 0.3, age: [0.1, 0.3], wobble: [0.2, 0.4] } },
			synthPattern: { rhythms: ['x.......x.......', 'x.....x.....x...', 'x.......x...x...', 'x...........x...', 'x.......x.....x.'], notes: 'line', span: [0, 9], vel: [0.4, 0.6] },
			bass: { waves: ['saw'], sub: [0.85, 1], cutoff: [80, 140], res: [0, 0.1], env: [0, 0.4], decay: [1500, 2000], accent: [0.2, 0.4], slide: [100, 200],
				rhythms: ['x---------------', 'x-------x-------', 'x-----------f---'], vel: [0.6, 0.7] },
			drums: null,
			drift: { chance: 1, sounds: ['haze', 'tide', 'strings'], cutoff: [700, 2000], progression: 'random' },
		} },
	'ambient-pulse': { description: 'A slow heartbeat: a soft kick and shaker under a glassy arpeggio echoing left and right, pads over it.',
		recipe: {
			tempo: [86, 100], swing: [0, 0], scale: 'dorian', forms: ['four', 'two', 'canon', 'call'],
			synth: { waves: ['glass', 'sine', 'triangle'], decay: [250, 600], cutoff: [2000, 5000], res: [0.5, 1.5],
				reverb: { chance: 1, mix: [0.25, 0.35], decay: [2, 3] },
				delay: { chance: 1, divisions: ['1/8.', '1/8', '1/16'], mix: [0.3, 0.4], pingPong: 0.8 },
				tape: { chance: 0.4, age: [0.1, 0.3], wobble: [0.2, 0.4] } },
			synthPattern: { rhythms: ['x.x.x.x.x.x.x.x.', 'x..x..x.x..x..x.', 'x..x.x..x..x.x..'], notes: 'arp', arps: [[0, 4, 7, 9], [0, 2, 4, 7], [7, 4, 2, 0], [0, 4, 9, 7]], vel: [0.45, 0.65] },
			bass: { waves: ['saw'], sub: [0.8, 1], cutoff: [90, 150], res: [0, 0.15], env: [0.2, 0.8], decay: [600, 1200], accent: [0.2, 0.4], slide: [60, 120],
				rhythms: ['x.......x.......', 'x-------x-------'] },
			drums: { kit: [slot(['round', 'sub'], [-4, -1], [0.5, 0.8], [0.6, 0.75]), slot(['rim'], [-2, 2], [0.3, 0.6], [0.3, 0.45]),
				slot(['shaker'], [-2, 2], [0.3, 0.6], [0.3, 0.45]), slot(['closed'], [-2, 2], [0.2, 0.4], [0.25, 0.4])],
				grooves: [{ k: 'x.......x.......', s: '', p: HATS16, h: '' }, { k: FOUR, s: '', p: '..l...l...l...l.', h: 'l.l.l.l.l.l.l.l.' },
					{ k: 'x.......x.......', s: '....l.......l...', p: '', h: OFFBEAT }] },
			drift: { chance: 0.9, sounds: ['glass', 'haze', 'strings'], progression: 'random' },
		} },
	'ambient-bells': { description: 'Bells in a big room: FM bells now and then, some swelling in backwards, Drift\'s glassy drops; no beat.',
		recipe: {
			tempo: [60, 74], swing: [0, 0], scale: 'lydian', forms: ['canon', 'climax', 'aaba', 'four'],
			synth: { waves: ['sine', 'triangle'], attack: [1, 4], decay: [800, 1200], cutoff: [3000, 8000], res: [0.5, 1],
				fm: { chance: 1, ratios: [1.5, 2], index: [1.5, 4.5] },
				reverb: { chance: 1, mix: [0.35, 0.45], decay: [2.5, 3], reverse: 0.5 },
				delay: { chance: 0.7, divisions: ['1/4', '1/8.'], mix: [0.2, 0.3], pingPong: 0.5 } },
			synthPattern: { rhythms: ['x.......x.......', 'x.....x.........', 'x...........x...', 'x.......x.x.....'], notes: 'line', span: [0, 11], octave: 1, vel: [0.45, 0.65] },
			bass: null,
			drums: null,
			drift: { chance: 1, sounds: ['glass', 'haze'], progression: 'random' },
		} },

	// Synthwave
	'synthwave-outrun': { description: 'Night-time driving: a wide saw arpeggio echoing in sixteenths, octave bass in eighths, a big snare on 2 and 4, strings behind.',
		recipe: {
			tempo: [100, 118], swing: [0, 0], scale: 'naturalMinor', forms: ['four', 'minorloop', 'cadence', 'climax'],
			synth: { waves: ['sawtooth', 'pulse'], decay: [140, 280], cutoff: [1800, 4500], res: [0.8, 2.5],
				filterEnv: { chance: 0.7, amount: [1.5, 3], ms: [80, 200] },
				unison: { chance: 0.8, voices: [3], detune: [10, 20], spread: [50, 80] },
				delay: { chance: 0.9, divisions: ['1/8.', '1/16'], mix: [0.18, 0.28], pingPong: 0.5 },
				reverb: { chance: 0.9, mix: [0.15, 0.25], decay: [1.5, 2.5] } },
			synthPattern: { rhythms: ['xxxxxxxxxxxxxxxx', 'x.xxx.xxx.xxx.xx'], notes: 'arp', arps: [[0, 4, 7, 9], [0, 2, 4, 7], [0, 7, 4, 7], [0, 4, 7, 11]], vel: [0.55, 0.75] },
			bass: { waves: ['saw'], sub: [0.4, 0.7], cutoff: [180, 380], res: [0.2, 0.5], env: [1.2, 2.5], decay: [120, 220], accent: [0.4, 0.6], slide: [40, 80],
				rhythms: ['xoxoxoxoxoxoxoxo', 'xxxxxxxxxxxxxxxx', 'x.x.x.x.x.x.x.x.', 'x.xox.xox.xox.xo'], vel: [0.7, 0.85] },
			drums: { kit: [slot(['kick', 'round'], [-2, 0], [0.6, 0.9], [0.85, 1]), slot(['crack', 'snare', 'clap'], [-3, 0], [0.6, 1], [0.7, 0.85]),
				slot(['tom'], [-4, 2], [0.5, 0.8], [0.55, 0.7]), slot(['closed'], [-1, 1], [0.2, 0.4], [0.4, 0.55])],
				grooves: [{ k: FOUR, s: BACKBEAT, p: '............e.ee', h: HATS8 }, { k: 'x.......x.x.....', s: BACKBEAT, p: '.............e.e', h: HATS16 },
					{ k: FOUR, s: BACKBEAT, p: '', h: OFFBEAT }] },
			drift: { chance: 0.9, sounds: ['strings', 'haze', 'tide'], cutoff: [1200, 3000], progression: 'random' },
		} },
	'synthwave-night': { description: 'Darker and slower: a pulse wave breathing through its width on tape, a sub bass, a gated snare, a dark pad.',
		recipe: {
			tempo: [86, 100], swing: [0, 0], scale: 'naturalMinor', forms: ['minorloop', 'four', 'andalusian', 'two'],
			synth: { waves: ['pulse', 'sawtooth'], pulseWidth: [15, 35], decay: [200, 400], cutoff: [900, 2200], res: [1, 3],
				lfo: { chance: 0.7, target: 'pwm', depth: [10, 30], divisions: ['1/2', '1/1'] },
				tape: { chance: 0.7, age: [0.2, 0.45], wobble: [0.2, 0.4] },
				reverb: { chance: 0.8, mix: [0.2, 0.3], decay: [2, 3] },
				delay: { chance: 0.6, divisions: ['1/8.'], mix: [0.2, 0.3] } },
			synthPattern: { rhythms: ['x.x.x.x.x.x.x.x.', 'x..x..x.x..x..x.', 'x.xx.xx.x.xx.xx.'], notes: 'riff', degrees: [0, 2, 4, 7, -3], vel: [0.6, 0.8] },
			bass: { waves: ['saw', 'square'], sub: [0.6, 0.9], cutoff: [150, 300], res: [0.1, 0.4], env: [1, 2], decay: [150, 260], accent: [0.3, 0.5], slide: [40, 80],
				rhythms: ['x.x.x.x.x.x.x.x.', 'xxxxxxxxxxxxxxxx', 'x..x..x.x..x..x.'] },
			drums: { kit: [slot(['kick'], [-3, 0], [0.6, 0.9], [0.85, 1]), slot(['snare', 'crack', 'clap'], [-2, 1], [0.4, 0.7], [0.75, 0.9]),
				slot(['tom', 'rim'], [-3, 2], [0.4, 0.7], [0.5, 0.65]), slot(['closed'], [-1, 1], [0.2, 0.4], [0.35, 0.5])],
				grooves: [{ k: 'x.......x.......', s: BACKBEAT, p: '', h: HATS16 }, { k: 'x.......x..x....', s: BACKBEAT, p: '..............ee', h: HATS8 }] },
			drift: { chance: 0.8, sounds: ['tide', 'haze'], cutoff: [600, 1400], progression: 'random' },
		} },
	'synthwave-sunset': { description: 'Warm and bright: a chorused glassy lead singing a line through a dotted echo, octave bass, claps, a shaker, strings.',
		recipe: {
			tempo: [84, 96], swing: [0, 0], scale: 'major', forms: ['doowop', 'four', 'turnaround', 'climax'],
			synth: { waves: ['glass', 'triangle', 'organ'], decay: [250, 500], cutoff: [2500, 6000], res: [0.5, 1.5],
				unison: { chance: 0.6, voices: [2, 3], detune: [8, 16], spread: [40, 70] },
				delay: { chance: 1, divisions: ['1/8.', '1/4'], mix: [0.25, 0.35], pingPong: 0.6 },
				reverb: { chance: 1, mix: [0.25, 0.35], decay: [2, 3] },
				tape: { chance: 0.4, age: [0.1, 0.3], wobble: [0.15, 0.35] } },
			synthPattern: { rhythms: ['x..x..x...x.x...', 'x.x...x.x...x...', 'x...x.x...x.x.x.'], notes: 'line', span: [0, 9], vel: [0.6, 0.8] },
			bass: { waves: ['saw'], sub: [0.5, 0.8], cutoff: [200, 450], res: [0.1, 0.4], env: [1, 2], decay: [150, 250], accent: [0.3, 0.5], slide: [40, 80],
				rhythms: ['xoxoxoxoxoxoxoxo', 'x.x.x.x.x.x.x.x.', 'x..x..x.x..x..x.'] },
			drums: { kit: [slot(['kick', 'round'], [-2, 0], [0.6, 0.9], [0.85, 1]), slot(['clap', 'snare'], [-2, 1], [0.5, 0.8], [0.65, 0.8]),
				slot(['shaker'], [-2, 2], [0.3, 0.6], [0.3, 0.45]), slot(['closed'], [-1, 1], [0.2, 0.4], [0.35, 0.5])],
				grooves: [{ k: 'x.......x.......', s: BACKBEAT, p: HATS16, h: '' }, { k: FOUR, s: BACKBEAT, p: '', h: OFFBEAT }] },
			drift: { chance: 1, sounds: ['strings'], cutoff: [2000, 4000], progression: 'random' },
		} },

	// House
	'house-deep': { description: 'Deep house: organ stabs on the off-beats, a round bass between the kicks, claps, open hats, a pad pumping with the kick, a little swing.',
		recipe: {
			tempo: [120, 124], swing: [0.1, 0.18], scale: 'dorian', forms: ['repeat'],
			synth: { waves: ['organ', 'sine', 'hollow'], decay: [120, 260], cutoff: [900, 2500], res: [0.5, 1.5],
				filterEnv: { chance: 0.5, amount: [1, 2.5], ms: [60, 160] },
				reverb: { chance: 0.7, mix: [0.15, 0.25], decay: [1.2, 2] },
				delay: { chance: 0.6, divisions: ['1/8.', '1/8'], mix: [0.15, 0.25] } },
			synthPattern: { rhythms: ['..x...x...x...x.', 'x..x..x...x..x..', '..x..x..x..x..x.', 'x..x...x..x.....'], notes: 'riff', degrees: [0, 2, 4, 6], vel: [0.6, 0.8] },
			bass: { waves: ['square', 'saw'], sub: [0.5, 0.8], cutoff: [200, 450], res: [0.2, 0.5], env: [1, 2.5], decay: [140, 240], accent: [0.4, 0.7], slide: [40, 80],
				rhythms: ['..x...x...x...x.', '..x..x....x..x.f', '..xo..x...xo..x.', 'x..x..x...x...f.'] },
			drums: { kit: [slot(['kick', 'round'], [-2, 1], [0.6, 0.9], [0.85, 1]), slot(['clap'], [-2, 2], [0.5, 0.8], [0.6, 0.75]),
				slot(['open', 'shaker'], [-1, 1], [0.3, 0.6], [0.4, 0.55]), slot(['closed'], [-1, 1], [0.15, 0.35], [0.35, 0.5])],
				grooves: [{ k: FOUR, s: BACKBEAT, p: OFFBEAT, h: HATS16 }, { k: FOUR, s: '....x.......x..g', p: OFFBEAT, h: HATS8 },
					{ k: FOUR, s: BACKBEAT, p: '..h..l.h..h...h.', h: 'l.h.l.h.l.h.l.h.' }] },
			drift: { chance: 0.8, sounds: ['pump'], cutoff: [1200, 2600], progression: 'sway' },
		} },
	'house-acid': { description: 'Acid house: a squelchy bass line with accents and slides, the filter ringing, a metallic blip, four on the floor.',
		recipe: {
			tempo: [120, 126], swing: [0.05, 0.12], scale: 'naturalMinor', forms: ['repeat'],
			synth: { waves: ['sine', 'triangle'], decay: [60, 140], cutoff: [2000, 6000], res: [0.5, 1.5],
				fm: { chance: 0.6, ratios: [1.5], index: [2, 5] },
				delay: { chance: 0.7, divisions: ['1/8.', '1/16'], mix: [0.15, 0.25] },
				reverb: { chance: 0.5, mix: [0.12, 0.2], decay: [1, 2] } },
			synthPattern: { rhythms: ['x.....x.........', '...x......x.....', 'x.......x..x....'], notes: 'root', degrees: [7, 4], vel: [0.5, 0.7] },
			bass: { waves: ['saw'], sub: [0.1, 0.3], cutoff: [150, 300], res: [0.75, 0.9], env: [3, 4.5], decay: [180, 280], accent: [0.8, 1], slide: [60, 90],
				rhythms: ['XxsxXo.xsXxoXxzx', 'xXo.sxXxo.XsxoX.', 'Xx.osXx.xoXsx.Ox', 'xxXsoxXxsxXozxXx'], vel: [0.65, 0.8] },
			drums: { kit: [slot(['kick', 'subclick'], [-1, 1], [0.6, 0.9], [0.85, 1]), slot(['clap'], [-1, 2], [0.5, 0.8], [0.55, 0.7]),
				slot(['open'], [-1, 1], [0.3, 0.6], [0.4, 0.55]), slot(['closed'], [-1, 1], [0.15, 0.35], [0.35, 0.5])],
				grooves: [{ k: FOUR, s: BACKBEAT, p: OFFBEAT, h: HATS16 }, { k: FOUR, s: '', p: OFFBEAT, h: HATS8 }] },
			drift: { chance: 0.3, sounds: ['pump'], progression: 'hold' },
		} },

	// Techno
	'techno-driving': { description: 'Driving techno: a rolling bass between heavy kicks, a metallic FM stab echoing, open hats on the off-beats.',
		recipe: {
			tempo: [128, 134], swing: [0, 0.05], scale: 'naturalMinor', forms: ['repeat'],
			synth: { waves: ['sine', 'triangle', 'square'], decay: [60, 160], cutoff: [1500, 4500], res: [1, 3],
				fm: { chance: 1, ratios: [1.5, 2], index: [3, 8] },
				filterEnv: { chance: 0.5, amount: [1, 2.5], ms: [50, 120] },
				delay: { chance: 1, divisions: ['1/8.', '1/16T', '1/8'], mix: [0.25, 0.35], pingPong: 0.6 },
				reverb: { chance: 0.7, mix: [0.15, 0.25], decay: [1.5, 2.5] } },
			synthPattern: { rhythms: ['x.....x.....x...', '...x..x....x..x.', '..x...x.....x...', 'x..x..x...x..x..'], notes: 'root', degrees: [7, 4], vel: [0.5, 0.75] },
			bass: { waves: ['saw', 'square'], sub: [0.5, 0.8], cutoff: [140, 280], res: [0.2, 0.5], env: [1.5, 3], decay: [80, 140], accent: [0.4, 0.6], slide: [30, 60],
				rhythms: ['.xxx.xxx.xxx.xxx', '..x...x...x...x.', '.x.x.x.x.x.x.x.x', '..xx..xx..xx..xx'] },
			drums: { kit: [slot(['subclick', 'sub', 'kick'], [-3, 0], [0.6, 0.9], [0.9, 1]), slot(['clap', 'rim'], [-1, 2], [0.4, 0.7], [0.5, 0.7]),
				slot(['open'], [-1, 1], [0.3, 0.5], [0.4, 0.55]), slot(['closed'], [-1, 2], [0.1, 0.3], [0.35, 0.5])],
				grooves: [{ k: FOUR, s: BACKBEAT, p: OFFBEAT, h: HATS16 }, { k: FOUR, s: '', p: OFFBEAT, h: 'lhlllhlllhlllhll' },
					{ k: 'x...x...x...x..l', s: BACKBEAT, p: '..h...h...h.h.h.', h: HATS8 }] },
			drift: { chance: 0.4, sounds: ['tide'], cutoff: [500, 1200], progression: 'hold' },
		} },
	'techno-hypnotic': { description: 'Hypnotic, minimal: a sine blip in fives and sevens echoing far, a sub on the off-beats, woodblock and rim, little else.',
		recipe: {
			tempo: [122, 128], swing: [0, 0.05], scale: 'dorian', forms: ['repeat'],
			synth: { waves: ['sine', 'triangle'], decay: [80, 200], cutoff: [2000, 6000], res: [0.5, 1.5],
				delay: { chance: 1, divisions: ['1/8.', '1/16T'], mix: [0.3, 0.4], pingPong: 0.8 },
				reverb: { chance: 0.8, mix: [0.2, 0.3], decay: [2, 3] } },
			synthPattern: { rhythms: ['x..x..x..x..x...', 'x.x..x.x..x.x..x', 'x..x.x..x..x.x..'], notes: 'arp', arps: [[0, 7, 4], [0, 4, 7, 4, 0], [0, 9, 7]], vel: [0.45, 0.7] },
			bass: { waves: ['saw'], sub: [0.8, 1], cutoff: [100, 200], res: [0, 0.2], env: [0.5, 1.2], decay: [150, 250], accent: [0.2, 0.4], slide: [40, 80],
				rhythms: ['..x...x...x...x.', '..x..x....x..x..'] },
			drums: { kit: [slot(['sub', 'kick'], [-4, -1], [0.6, 0.9], [0.85, 1]), slot(['rim'], [-1, 3], [0.3, 0.6], [0.4, 0.55]),
				slot(['wood', 'conga', 'shaker'], [-2, 3], [0.3, 0.6], [0.35, 0.55]), slot(['closed'], [-1, 2], [0.1, 0.3], [0.3, 0.45])],
				grooves: [{ k: FOUR, s: '...l..l.....l...', p: 'h..h..h..h..h...', h: OFFBEAT }, { k: FOUR, s: '', p: 'h.h..h.h..h.h..h', h: HATS16 }] },
			drift: { chance: 0.3, sounds: ['haze', 'tide'], cutoff: [400, 900], progression: 'hold' },
		} },
	'techno-industrial': { description: 'Hard and dirty: a distorted, crushed saw stab with noise, a pounding sub kick, claps, a crash, everything through the drive.',
		recipe: {
			tempo: [132, 140], swing: [0, 0], scale: 'naturalMinor', forms: ['repeat'],
			synth: { waves: ['sawtooth', 'square'], decay: [60, 150], cutoff: [1000, 3500], res: [2, 5],
				noise: { chance: 0.6, amount: [0.2, 0.4], color: [0.4, 0.8] },
				drive: { chance: 1, amount: [0.3, 0.45], mix: [0.25, 0.35], crush: 0.6, tone: [2500, 5000] },
				reverb: { chance: 0.6, mix: [0.15, 0.25], decay: [1, 2] },
				delay: { chance: 0.5, divisions: ['1/16', '1/8.'], mix: [0.15, 0.25] } },
			synthPattern: { rhythms: ['x..x..x.x..x..x.', 'x.x.x...x.x.x...', 'xx..x.x.xx..x.x.'], notes: 'root', degrees: [7, 1], vel: [0.6, 0.85] },
			bass: { waves: ['saw'], sub: [0.3, 0.6], cutoff: [180, 400], res: [0.4, 0.7], env: [2, 3.5], decay: [90, 150], accent: [0.6, 0.8], slide: [30, 60],
				rhythms: ['.xxx.xxx.xxx.xxx', '.x.x.x.x.x.x.x.x'] },
			drums: { kit: [slot(['sub', 'kick'], [-5, -2], [0.7, 1], [0.95, 1]), slot(['clap', 'crack', 'snare'], [-1, 2], [0.5, 0.8], [0.7, 0.85]),
				slot(['crash', 'open'], [-2, 1], [0.4, 0.7], [0.35, 0.5]), slot(['closed'], [0, 3], [0.1, 0.3], [0.45, 0.6])],
				grooves: [{ k: FOUR, s: BACKBEAT, p: OFFBEAT, h: 'xhxhxhxhxhxhxhxh' }, { k: 'x...x...x...x.x.', s: '....x..g....x...', p: 'c...............', h: 'hhhhhhhhhhhhhhhh' }] },
			drift: { chance: 0.2, sounds: ['tide'], progression: 'hold' },
		} },

	// Trance
	'trance-uplifting': { description: 'Uplifting trance: a wide supersaw arpeggio in sixteenths, a rolling bass between the kicks, a chopped pad, a long build.',
		recipe: {
			tempo: [136, 140], swing: [0, 0], scale: 'naturalMinor', forms: ['repeat'],
			synth: { waves: ['sawtooth'], decay: [120, 240], cutoff: [2500, 6000], res: [0.8, 2],
				unison: { chance: 1, voices: [3], detune: [14, 25], spread: [60, 85] },
				filterEnv: { chance: 0.5, amount: [1, 2], ms: [80, 160] },
				delay: { chance: 1, divisions: ['1/8.', '1/16'], mix: [0.2, 0.3], pingPong: 0.6 },
				reverb: { chance: 1, mix: [0.25, 0.35], decay: [2, 3] } },
			synthPattern: { rhythms: ['xxxxxxxxxxxxxxxx', 'x.xx.xx.x.xx.xx.'], notes: 'arp', arps: [[0, 2, 4, 7], [0, 4, 7, 9], [7, 4, 2, 0], [0, 4, 7, 4], [0, 2, 4, 9, 7, 4]], vel: [0.55, 0.7] },
			bass: { waves: ['saw'], sub: [0.4, 0.7], cutoff: [250, 500], res: [0.2, 0.4], env: [1, 2], decay: [80, 130], accent: [0.4, 0.6], slide: [30, 60],
				rhythms: ['.xxx.xxx.xxx.xxx', '..x...x...x...x.', '.xx..xx..xx..xx.'] },
			drums: { kit: [slot(['kick', 'subclick'], [-1, 1], [0.6, 0.9], [0.9, 1]), slot(['clap'], [-1, 2], [0.5, 0.8], [0.55, 0.7]),
				slot(['open'], [-1, 1], [0.3, 0.6], [0.45, 0.6]), slot(['closed'], [-1, 2], [0.1, 0.3], [0.35, 0.5])],
				grooves: [{ k: FOUR, s: BACKBEAT, p: OFFBEAT, h: HATS16 }, { k: FOUR, s: '....x.......x..e', p: OFFBEAT, h: HATS8 }] },
			drift: { chance: 0.9, sounds: ['trance', 'strings'], cutoff: [1400, 3500], progression: 'random' },
		} },
	'trance-progressive': { description: 'Progressive: a plucked riff echoing in dotted eighths, a pumping pad, rim and shaker, slower and rounder.',
		recipe: {
			tempo: [126, 132], swing: [0, 0], scale: 'naturalMinor', forms: ['repeat'],
			synth: { waves: ['triangle', 'sawtooth', 'glass'], decay: [90, 180], cutoff: [1800, 4500], res: [0.5, 1.5],
				filterEnv: { chance: 0.6, amount: [1, 2.5], ms: [60, 150] },
				delay: { chance: 1, divisions: ['1/8.'], mix: [0.25, 0.35], pingPong: 0.7 },
				reverb: { chance: 0.9, mix: [0.2, 0.3], decay: [2, 3] } },
			synthPattern: { rhythms: ['x..x..x.x..x..x.', 'x..x..x...x..x..', '..x..x..x..x..x.'], notes: 'riff', degrees: [0, 2, 4, 7, 9], vel: [0.6, 0.8] },
			bass: { waves: ['saw'], sub: [0.5, 0.8], cutoff: [200, 400], res: [0.1, 0.3], env: [1, 2], decay: [100, 170], accent: [0.3, 0.5], slide: [30, 60],
				rhythms: ['..x...x...x...x.', '.xx..xx..xx..xx.', '..xx..xx..xx..xx'] },
			drums: { kit: [slot(['kick'], [-1, 1], [0.6, 0.9], [0.85, 1]), slot(['clap', 'rim'], [-1, 2], [0.4, 0.7], [0.5, 0.65]),
				slot(['shaker', 'open'], [-1, 1], [0.3, 0.6], [0.35, 0.5]), slot(['closed'], [-1, 2], [0.1, 0.3], [0.35, 0.5])],
				grooves: [{ k: FOUR, s: BACKBEAT, p: HATS16, h: OFFBEAT }, { k: FOUR, s: BACKBEAT, p: OFFBEAT, h: HATS16 }] },
			drift: { chance: 0.9, sounds: ['pump', 'strings'], progression: 'random' },
		} },

	// Drum and bass
	'dnb-liquid': { description: 'Liquid drum and bass: a fast two-step break, a long sliding sub bass, soft keys and strings over it.',
		recipe: {
			tempo: [170, 176], swing: [0, 0], scale: 'dorian', forms: ['four', 'canon', 'climax', 'two'],
			synth: { waves: ['sine', 'organ', 'glass'], decay: [300, 700], cutoff: [1500, 4000], res: [0.5, 1],
				reverb: { chance: 1, mix: [0.25, 0.35], decay: [2, 3] },
				delay: { chance: 0.7, divisions: ['1/8.', '1/4'], mix: [0.2, 0.3], pingPong: 0.6 },
				tape: { chance: 0.3, age: [0.1, 0.3], wobble: [0.1, 0.3] } },
			synthPattern: { rhythms: ['x.....x...x.....', 'x.......x..x....', 'x..x......x.....', '..x...x.....x...'], notes: 'line', span: [0, 9], vel: [0.55, 0.75] },
			bass: { waves: ['saw'], sub: [0.8, 1], cutoff: [100, 220], res: [0.1, 0.3], env: [0.5, 1.5], decay: [600, 1200], accent: [0.2, 0.4], slide: [80, 150],
				rhythms: ['x-----x---..x---', 'x---------s-x---', 'x-------x---t---', 'x-----.x--f-----'] },
			drums: { kit: [slot(['kick', 'round'], [-1, 2], [0.4, 0.7], [0.85, 1]), slot(['crack', 'snare'], [0, 3], [0.4, 0.7], [0.75, 0.9]),
				slot(['shaker'], [-1, 2], [0.3, 0.6], [0.3, 0.45]), slot(['closed'], [0, 2], [0.1, 0.3], [0.35, 0.5])],
				grooves: [{ k: 'x.........x.....', s: BACKBEAT, p: HATS16, h: 'h.h.h.h.h.h.hlh.' }, { k: 'x.........xx....', s: '....x..g.g..x...', p: '', h: HATS16 },
					{ k: 'x.x.......x.....', s: '....x.......x..g', p: 'l.l.l.l.l.l.l.l.', h: 'h.hlh.hlh.hlh.hl' }] },
			drift: { chance: 0.9, sounds: ['strings', 'haze'], cutoff: [1200, 3000], progression: 'random' },
		} },
	'dnb-neuro': { description: 'Darker and heavier: a growling bass, a distorted FM stab, a hard snare, a china, little harmony.',
		recipe: {
			tempo: [172, 176], swing: [0, 0], scale: 'naturalMinor', forms: ['build', 'two', 'minorloop'],
			synth: { waves: ['square', 'sawtooth'], decay: [60, 140], cutoff: [1000, 3000], res: [1.5, 3],
				fm: { chance: 0.7, ratios: [1.5, 2], index: [4, 8] },
				drive: { chance: 0.8, amount: [0.25, 0.4], mix: [0.2, 0.3], crush: 0.3 },
				reverb: { chance: 0.6, mix: [0.15, 0.25], decay: [1.2, 2] },
				delay: { chance: 0.5, divisions: ['1/16', '1/8.'], mix: [0.15, 0.25] } },
			synthPattern: { rhythms: ['x.....x...x.....', '...x......x..x..', 'x..x.......x..x.'], notes: 'root', degrees: [7, 1, 4], vel: [0.6, 0.85] },
			bass: { waves: ['saw'], sub: [0.5, 0.8], cutoff: [150, 250], res: [0.6, 0.8], env: [3.5, 4.8], decay: [250, 450], accent: [0.6, 0.8], slide: [40, 80],
				rhythms: ['X.....x.x.s.X...', 'X..x..X...x.s.x.', 'X-..x.X-..x.X..x'] },
			drums: { kit: [slot(['kick', 'subclick'], [0, 2], [0.4, 0.6], [0.9, 1]), slot(['crack', 'snare', 'clap'], [1, 4], [0.4, 0.6], [0.8, 0.95]),
				slot(['china', 'crash'], [-2, 1], [0.4, 0.7], [0.35, 0.5]), slot(['closed'], [0, 2], [0.1, 0.3], [0.35, 0.5])],
				grooves: [{ k: 'x.........x.....', s: BACKBEAT, p: 'c...............', h: HATS16 }, { k: 'x.x.......x...x.', s: BACKBEAT, p: '', h: HATS8 }] },
			drift: { chance: 0.2, sounds: ['tide'], progression: 'hold' },
		} },
	'dnb-jungle': { description: 'Jungle: a chopped break with ghost snares and rolls, a deep sub, dub organ stabs echoing on the off-beats.',
		recipe: {
			tempo: [160, 168], swing: [0, 0], scale: 'dorian', forms: ['two', 'four', 'call'],
			synth: { waves: ['organ', 'hollow'], decay: [100, 220], cutoff: [1500, 4000], res: [0.5, 1.5],
				reverb: { chance: 0.8, mix: [0.2, 0.3], decay: [1.5, 2.5] },
				delay: { chance: 0.8, divisions: ['1/8.', '1/4'], mix: [0.25, 0.35] } },
			synthPattern: { rhythms: ['..x...x...x...x.', '......x.......x.', '..x.....x.x.....'], notes: 'root', degrees: [7, 4, 2], vel: [0.6, 0.8] },
			bass: { waves: ['saw'], sub: [0.9, 1], cutoff: [90, 160], res: [0, 0.2], env: [0.3, 0.8], decay: [400, 900], accent: [0.2, 0.4], slide: [80, 140],
				rhythms: ['x-----x-..x-----', 'x-------x--s-x--', 'x--x------x-----'] },
			drums: { kit: [slot(['kick', 'round'], [0, 3], [0.4, 0.7], [0.85, 1]), slot(['snare', 'crack'], [1, 4], [0.4, 0.7], [0.75, 0.9]),
				slot(['conga', 'tom', 'wood'], [-2, 3], [0.3, 0.6], [0.4, 0.6]), slot(['closed', 'shaker'], [0, 2], [0.1, 0.3], [0.35, 0.5])],
				grooves: [{ k: 'x.........x..x..', s: '....x..g.g..x..g', p: '..l.....l...l...', h: 'h2h.h.h.h2h.h.h.' },
					{ k: 'x.x.......x.....', s: '....x.......x2..', p: '.....l.....l....', h: 'hlhlhlh2hlhlhlhl' },
					{ k: 'x.........x.x...', s: '....x..x.g..x...', p: '', h: 'h.hlh.hlh.hlh.h3' }] },
			drift: { chance: 0.7, sounds: ['haze', 'strings'], progression: 'random' },
		} },

	// IDM & glitch
	'idm-warm': { description: 'Warm and wobbly: bell-like notes in fives and sevens on worn tape, echoing left and right, a soft wooden kit.',
		recipe: {
			tempo: [88, 106], swing: [0.05, 0.15], scale: 'lydian', forms: ['canon', 'rondo', 'call', 'four'],
			synth: { waves: ['glass', 'sine', 'triangle'], decay: [200, 600], cutoff: [2000, 6000], res: [0.5, 1.5],
				fm: { chance: 0.4, ratios: [2], index: [1, 3] },
				tape: { chance: 1, age: [0.3, 0.6], wobble: [0.3, 0.6] },
				delay: { chance: 1, divisions: ['1/8.', '1/16T'], mix: [0.25, 0.35], pingPong: 0.9 },
				reverb: { chance: 0.9, mix: [0.2, 0.3], decay: [2, 3] } },
			synthPattern: { rhythms: ['x..x..x..x..x...', 'x.x..x.x..x.x..x', 'x..x.x..x..x.x..'], notes: 'arp', arps: [[0, 4, 7, 9, 11], [7, 4, 2, 0], [0, 2, 7, 9]], vel: [0.45, 0.7] },
			bass: { waves: ['saw'], sub: [0.7, 1], cutoff: [120, 250], res: [0, 0.2], env: [0.5, 1.5], decay: [300, 600], accent: [0.2, 0.4], slide: [60, 120],
				rhythms: ['x.......x.....f.', 'x-----..x---....'] },
			drums: { kit: [slot(['round'], [-3, 0], [0.4, 0.7], [0.7, 0.85]), slot(['rim'], [-1, 3], [0.3, 0.6], [0.45, 0.6]),
				slot(['wood', 'shaker'], [-2, 3], [0.3, 0.6], [0.35, 0.5]), slot(['closed'], [0, 2], [0.1, 0.25], [0.3, 0.45])],
				grooves: [{ k: 'x......x..x.....', s: '....l.......l..l', p: '..l..l..l..l..l.', h: 'l.lll.l.l.lll.l.' },
					{ k: 'x.....x...x.....', s: '....x.......x...', p: 'l..l..l..l..l...', h: OFFBEAT }] },
			drift: { chance: 0.8, sounds: ['haze', 'glass'], progression: 'random' },
		} },

	// Synth-pop & hyperpop
	'pop-synthpop': { description: 'Synth-pop: a bright square-wave hook in a major key, octave bass in eighths, a snare on 2 and 4, a tom fill, strings.',
		recipe: {
			tempo: [112, 122], swing: [0, 0], scale: 'major', forms: ['doowop', 'four', 'turnaround', 'rock', 'aaba'],
			synth: { waves: ['square', 'pulse', 'sawtooth'], decay: [160, 320], cutoff: [2500, 6000], res: [0.5, 1.5],
				unison: { chance: 0.4, voices: [2], detune: [6, 12], spread: [30, 60] },
				reverb: { chance: 0.8, mix: [0.15, 0.25], decay: [1.5, 2.5] },
				delay: { chance: 0.6, divisions: ['1/8.', '1/8'], mix: [0.15, 0.25] } },
			synthPattern: { rhythms: ['x.x.x.x.x.x.x.x.', 'x..x..x.x.x.x...', 'x.x..x.xx.x..x..'], notes: 'riff', degrees: [0, 2, 4, 5, 7], vel: [0.6, 0.8] },
			bass: { waves: ['saw', 'square'], sub: [0.4, 0.7], cutoff: [250, 550], res: [0.1, 0.3], env: [1, 2], decay: [120, 200], accent: [0.3, 0.5], slide: [40, 80],
				rhythms: ['xoxoxoxoxoxoxoxo', 'x.x.x.x.x.x.x.x.', 'x.x.x.o.x.x.x.o.'] },
			drums: { kit: [slot(['kick'], [-1, 1], [0.6, 0.9], [0.85, 1]), slot(['crack', 'snare', 'clap'], [-1, 2], [0.5, 0.8], [0.7, 0.85]),
				slot(['tom'], [-3, 3], [0.5, 0.8], [0.55, 0.7]), slot(['closed'], [-1, 2], [0.15, 0.35], [0.35, 0.5])],
				grooves: [{ k: 'x.......x.x.....', s: BACKBEAT, p: '............e.ee', h: HATS8 }, { k: FOUR, s: BACKBEAT, p: '', h: HATS16 }] },
			drift: { chance: 0.8, sounds: ['strings'], cutoff: [2500, 5000], progression: 'random' },
		} },
	'pop-hyperpop': { description: 'Hyperpop: a pitched-up, detuned, slightly distorted arpeggio, a sliding 808, hat rolls, fast and sugary.',
		recipe: {
			tempo: [150, 166], swing: [0, 0], scale: 'major', forms: ['four', 'climax', 'two', 'cadence'],
			synth: { waves: ['sawtooth', 'glass', 'square'], decay: [80, 180], cutoff: [3500, 8000], res: [0.5, 2],
				unison: { chance: 0.9, voices: [3], detune: [20, 25], spread: [70, 90] },
				pitchEnv: { chance: 0.4, semis: [12, 24], ms: [15, 40] },
				drive: { chance: 0.5, amount: [0.2, 0.35], mix: [0.15, 0.25], crush: 0.3 },
				reverb: { chance: 0.7, mix: [0.15, 0.25], decay: [1.5, 2.5] } },
			synthPattern: { rhythms: ['xxxxxxxxxxxxxxxx', 'x.xxx.xxx.xxx.xx', 'xx.xx.xx.xx.x.xx'], notes: 'arp', arps: [[0, 4, 7, 11, 9, 7], [7, 9, 11, 14], [0, 7, 9, 4]], octave: 1, vel: [0.55, 0.75] },
			bass: { waves: ['square', 'saw'], sub: [0.8, 1], cutoff: [300, 700], res: [0, 0.2], env: [1.5, 3], decay: [400, 900], accent: [0.5, 0.8], slide: [50, 90],
				rhythms: ['x-----x-..s-x---', 'x--x--s-x-------', 'X-----..x-s-o---'] },
			drums: { kit: [slot(['sub', 'kick'], [0, 4], [0.6, 1], [0.9, 1]), slot(['clap', 'crack', 'snare'], [2, 6], [0.4, 0.7], [0.75, 0.9]),
				slot(['open', 'crash'], [-1, 2], [0.3, 0.6], [0.4, 0.55]), slot(['closed'], [2, 6], [0.1, 0.25], [0.4, 0.55])],
				grooves: [{ k: 'x.....x...x.....', s: BACKBEAT, p: 'c...............', h: 'h.h3h.h.h.h4h.h.' }, { k: 'x.........x..x..', s: '........x.......', p: '', h: 'hlh3hlhlhlh4hlhl' }] },
			drift: { chance: 0.6, sounds: ['strings', 'trance'], cutoff: [3000, 6000], progression: 'random' },
		} },

	// Trap & witch house
	'trap-trap': { description: 'Trap: a long sliding 808, a clap on beat 3 (half time), hats in sixteenths with rolls, a dark bell melody.',
		recipe: {
			tempo: [130, 150], swing: [0, 0], scale: 'naturalMinor', forms: ['four', 'minorloop', 'andalusian', 'two'],
			synth: { waves: ['glass', 'sine', 'triangle'], decay: [300, 800], cutoff: [2000, 6000], res: [0.5, 1.5],
				reverb: { chance: 0.9, mix: [0.2, 0.3], decay: [2, 3] },
				delay: { chance: 0.5, divisions: ['1/8.', '1/4'], mix: [0.15, 0.25] } },
			synthPattern: { rhythms: ['x..x..x...x.x...', 'x.....x...x.....', 'x..x..x.x.......', 'x..x....x..x....'], notes: 'line', span: [-3, 7], vel: [0.55, 0.75] },
			bass: { waves: ['saw', 'square'], sub: [0.9, 1], cutoff: [90, 180], res: [0, 0.15], env: [0.2, 0.8], decay: [900, 1600], accent: [0.3, 0.6], slide: [60, 120],
				rhythms: ['x---------x--s-x', 'x-----..x-----..', 'x-------..s-x---', 'X-----x-..x-s-x-'] },
			drums: { kit: [slot(['sub', 'round'], [-2, 2], [0.6, 1], [0.85, 1]), slot(['clap', 'crack', 'snare'], [0, 4], [0.5, 0.8], [0.8, 0.95]),
				slot(['open'], [-1, 1], [0.3, 0.5], [0.35, 0.5]), slot(['closed'], [0, 3], [0.1, 0.25], [0.4, 0.55])],
				grooves: [{ k: 'x.........x..x..', s: '........x.......', p: '..............l.', h: 'h.h.h.h3h.h.h.h4' },
					{ k: 'x.....x...x.....', s: '........x.......', p: '', h: 'hlhlh3hlhlhlh4hl' },
					{ k: 'x..x......x.....', s: '........x.......', p: '.......l........', h: 'h.h.4.h.h.h.3.h.' }] },
			drift: { chance: 0.5, sounds: ['haze', 'tide'], cutoff: [600, 1500], progression: 'random' },
		} },
	'trap-witch': { description: 'Witch house: slow and murky, a pitched-down wobbling synth on worn tape, droning sub, half-time drums, a crash, backwards reverb.',
		recipe: {
			tempo: [64, 78], swing: [0, 0], scale: 'naturalMinor', forms: ['two', 'minorloop', 'andalusian', 'four'],
			synth: { waves: ['sawtooth', 'hollow', 'organ'], attack: [5, 30], decay: [600, 1200], cutoff: [600, 1600], res: [0.5, 2],
				lfo: { chance: 0.7, target: 'pitch', depth: [8, 25], divisions: ['1/2', '1/1'] },
				tape: { chance: 1, age: [0.4, 0.7], wobble: [0.4, 0.7], vinyl: 0.6 },
				reverb: { chance: 1, mix: [0.3, 0.45], decay: [2.5, 3], reverse: 0.5 },
				delay: { chance: 0.5, divisions: ['1/4'], mix: [0.2, 0.3] } },
			synthPattern: { rhythms: ['x.......x.......', 'x.....x.........', 'x.......x...x...'], notes: 'line', span: [-4, 4], octave: -1, vel: [0.5, 0.7] },
			bass: { waves: ['saw'], sub: [0.9, 1], cutoff: [80, 140], res: [0, 0.1], env: [0, 0.4], decay: [1500, 2000], accent: [0.2, 0.4], slide: [100, 200],
				rhythms: ['x-------x-------', 'x---------------', 'x-----x-----x---'] },
			drums: { kit: [slot(['sub', 'round'], [-6, -3], [0.8, 1], [0.85, 1]), slot(['clap', 'snare'], [-6, -2], [0.7, 1], [0.75, 0.9]),
				slot(['crash', 'china'], [-4, 0], [0.5, 0.9], [0.35, 0.5]), slot(['closed', 'shaker'], [-4, 0], [0.15, 0.35], [0.3, 0.45])],
				grooves: [{ k: 'x.......x.x.....', s: '........x.......', p: 'c...............', h: 'h...h...h...h...' }, { k: 'x.........x.....', s: '........x.......', p: '', h: 'h.h.h.h.h.h.h.h3' }] },
			drift: { chance: 1, sounds: ['haze', 'tide'], cutoff: [500, 1200], more: { octave: -1 }, progression: 'random' },
		} },
	'trap-dark': { description: 'Darker and harder: a distorted square riff on the scale\'s darkest notes, a distorted 808, triplet echoes, hat rolls.',
		recipe: {
			tempo: [136, 148], swing: [0, 0], scale: 'naturalMinor', forms: ['minorloop', 'andalusian', 'four'],
			synth: { waves: ['square', 'pulse', 'sawtooth'], decay: [150, 350], cutoff: [800, 2000], res: [1, 3],
				drive: { chance: 0.8, amount: [0.3, 0.45], mix: [0.2, 0.3], crush: 0.4 },
				reverb: { chance: 0.7, mix: [0.15, 0.25], decay: [1.5, 2.5] },
				delay: { chance: 0.6, divisions: ['1/8T', '1/16T'], mix: [0.15, 0.25] } },
			synthPattern: { rhythms: ['x..x..x...x..x..', 'x.x...x.x...x.x.', 'x..x..x.x..x....'], notes: 'riff', degrees: [0, 1, 3, 4, -2], vel: [0.6, 0.8] },
			bass: { waves: ['square'], sub: [0.8, 1], cutoff: [200, 450], res: [0, 0.2], env: [1, 2.5], decay: [700, 1300], accent: [0.4, 0.7], slide: [50, 100],
				rhythms: ['x---------x-s-x-', 'X-----x-..s-x---'] },
			drums: { kit: [slot(['sub'], [-1, 2], [0.6, 1], [0.9, 1]), slot(['crack', 'snare', 'clap'], [2, 5], [0.4, 0.7], [0.8, 0.95]),
				slot(['open'], [-1, 1], [0.3, 0.5], [0.35, 0.5]), slot(['closed'], [0, 3], [0.1, 0.25], [0.4, 0.55])],
				grooves: [{ k: 'x.........x.x...', s: '........x.......', p: '', h: 'h3h.h.h.h4h.h.3.' }, { k: 'x.....x...x...x.', s: '........x.......', p: '....l...........', h: 'hlhl3lhlhlhl4lhl' }] },
			drift: { chance: 0.3, sounds: ['tide'], progression: 'random' },
		} },

	// Lo-fi hip-hop & trip hop
	'lofi-lofi': { description: 'Lo-fi hip-hop: soft jazzy keys on worn vinyl, a lazy swung boom-bap with ghost snares, a round bass, a dusty pad.',
		recipe: {
			tempo: [72, 88], swing: [0.22, 0.33], scale: 'dorian', forms: ['four', 'turnaround', 'aaba', 'call', 'canon'],
			synth: { waves: ['sine', 'organ', 'hollow', 'triangle'], attack: [1, 10], decay: [300, 700], cutoff: [700, 1800], res: [0.5, 1.5],
				tape: { chance: 1, age: [0.4, 0.7], wobble: [0.3, 0.6], vinyl: 0.7 },
				reverb: { chance: 0.7, mix: [0.15, 0.25], decay: [1.5, 2.5] },
				delay: { chance: 0.4, divisions: ['1/8.', '1/4'], mix: [0.15, 0.25] } },
			synthPattern: { rhythms: ['x..x...x..x.....', 'x.....x.x.......', '..x..x....x..x..', 'x..x..x.....x...'], notes: 'riff', degrees: [0, 2, 4, 6, 8], vel: [0.5, 0.7] },
			bass: { waves: ['square', 'saw'], sub: [0.6, 0.9], cutoff: [200, 420], res: [0.1, 0.3], env: [0.5, 1.5], decay: [250, 500], accent: [0.3, 0.5], slide: [60, 120],
				rhythms: ['x.....x.x...t.f.', 'x.......x..x.f..', 'x..x....x.....b.', 'x-....x.x---..f.'] },
			drums: { kit: [slot(['round', 'kick'], [-3, 0], [0.5, 0.8], [0.85, 1]), slot(['snare', 'rim'], [-3, 1], [0.4, 0.7], [0.7, 0.85]),
				slot(['shaker'], [-2, 1], [0.3, 0.6], [0.3, 0.45]), slot(['closed'], [-2, 1], [0.1, 0.3], [0.35, 0.5])],
				grooves: [{ k: 'x......x..x.....', s: BACKBEAT, p: 'l.l.l.l.l.l.l.l.', h: 'h.h.h.h.h.h.h.hl' }, { k: 'x.......x.x.....', s: '....x..g....x..g', p: '', h: 'h.hlh.hlh.hlh.hl' },
					{ k: 'x..x......x..x..', s: BACKBEAT, p: '..l...l...l...l.', h: HATS8 }] },
			drift: { chance: 0.8, sounds: ['haze', 'strings'], cutoff: [600, 1400], progression: 'random' },
		} },
	'lofi-triphop': { description: 'Trip hop: a slow, heavy break, a deep sliding sub, an eerie wavering synth echoing in quarters, dark pads.',
		recipe: {
			tempo: [80, 94], swing: [0.06, 0.15], scale: 'naturalMinor', forms: ['two', 'minorloop', 'andalusian', 'four'],
			synth: { waves: ['pulse', 'glass', 'sine'], decay: [400, 900], cutoff: [1000, 3000], res: [0.5, 2],
				lfo: { chance: 0.6, target: 'pitch', depth: [5, 15], divisions: ['1/4', '1/8'] },
				delay: { chance: 1, divisions: ['1/4', '1/8.'], mix: [0.25, 0.35], pingPong: 0.3 },
				reverb: { chance: 0.9, mix: [0.25, 0.35], decay: [2, 3] },
				tape: { chance: 0.7, age: [0.3, 0.6], wobble: [0.2, 0.5], vinyl: 0.5 } },
			synthPattern: { rhythms: ['x.......x.......', 'x.....x.........', '..x.......x.....', 'x.......x..x....'], notes: 'line', span: [-2, 7], vel: [0.5, 0.7] },
			bass: { waves: ['saw'], sub: [0.8, 1], cutoff: [100, 200], res: [0, 0.2], env: [0.3, 1], decay: [500, 1000], accent: [0.2, 0.4], slide: [80, 150],
				rhythms: ['x-----.x--..x---', 'x-------x-s-x---', 'x------.x.......'] },
			drums: { kit: [slot(['kick', 'round'], [-4, -1], [0.7, 1], [0.85, 1]), slot(['snare'], [-4, -1], [0.6, 0.9], [0.8, 0.9]),
				slot(['rim', 'shaker'], [-2, 1], [0.3, 0.6], [0.35, 0.5]), slot(['closed'], [-2, 1], [0.1, 0.3], [0.3, 0.45])],
				grooves: [{ k: 'x......x.x.....x', s: BACKBEAT, p: '..l...l...l...l.', h: HATS16 }, { k: 'x.........x.....', s: '....x..g....x...', p: '', h: HATS8 }] },
			drift: { chance: 0.8, sounds: ['tide', 'haze'], cutoff: [500, 1200], progression: 'random' },
		} },
	'lofi-chill': { description: 'Chillhop: brighter keys on light tape, a walking bass, a swung kit with a shaker, warm major chords.',
		recipe: {
			tempo: [86, 96], swing: [0.15, 0.25], scale: 'major', forms: ['turnaround', 'four', 'doowop', 'aaba'],
			synth: { waves: ['organ', 'glass', 'triangle'], decay: [250, 500], cutoff: [1500, 3500], res: [0.5, 1.5],
				tape: { chance: 0.9, age: [0.25, 0.45], wobble: [0.2, 0.4], vinyl: 0.5 },
				reverb: { chance: 0.8, mix: [0.15, 0.25], decay: [1.5, 2.5] },
				delay: { chance: 0.5, divisions: ['1/8.'], mix: [0.15, 0.25] } },
			synthPattern: { rhythms: ['x..x..x...x.x...', 'x.x..x...x..x...', '..x.x..x..x.x...'], notes: 'riff', degrees: [0, 2, 4, 6, 7, 9], vel: [0.5, 0.7] },
			bass: { waves: ['saw', 'square'], sub: [0.5, 0.8], cutoff: [250, 500], res: [0.1, 0.3], env: [0.8, 1.5], decay: [200, 400], accent: [0.3, 0.5], slide: [50, 100],
				rhythms: ['x...t...f...o...', 'x.....x.f...t.f.', 'x..x..f...t...b.'] },
			drums: { kit: [slot(['kick', 'round'], [-2, 0], [0.5, 0.8], [0.85, 1]), slot(['snare', 'rim'], [-2, 1], [0.4, 0.7], [0.65, 0.8]),
				slot(['shaker', 'open'], [-1, 1], [0.3, 0.6], [0.3, 0.45]), slot(['closed'], [-1, 1], [0.1, 0.3], [0.35, 0.5])],
				grooves: [{ k: 'x......x..x.....', s: BACKBEAT, p: HATS16, h: HATS8 }, { k: 'x.......x.x.....', s: '....x..g....x...', p: OFFBEAT, h: HATS8 }] },
			drift: { chance: 0.9, sounds: ['strings', 'haze'], cutoff: [1000, 2500], progression: 'random' },
		} },

	// Boss battle (Video game until item 76)
	'game-chip': { description: 'Chip boss: square-wave arpeggios racing through a minor key, a square bass jumping octaves, a tiny double-time kit, the noise channel snapping.',
		recipe: {
			tempo: [150, 172], swing: [0, 0], scale: 'naturalMinor', forms: ['andalusian', 'minorloop', 'four', 'cadence'],
			synth: { waves: ['square', 'pulse'], pulseWidth: [12, 25], attack: [1, 2], decay: [70, 150], cutoff: [6000, 9000], res: [0, 0.5],
				drive: { chance: 0.5, amount: [0.1, 0.2], mix: [0.15, 0.25], crush: 1, tone: [5000, 8000] },
				reverb: { chance: 0.2, mix: [0.05, 0.1], decay: [0.6, 1] } },
			synthPattern: { rhythms: ['xxxxxxxxxxxxxxxx', 'xxxxxxxxxxxxxxxx', 'x.xxx.xxx.xxx.xx', 'xx.xx.xx.xx.xxxx'], notes: 'arp', arps: [[0, 2, 4, 7], [0, 4, 7, 4], [7, 5, 4, 2], [0, 4, 5, 7], [0, 4, 7, 9, 7, 4], [0, 1, 4, 5]], octave: 1, vel: [0.6, 0.75] },
			bass: { waves: ['square'], sub: [0, 0.2], cutoff: [900, 1800], res: [0, 0.2], env: [0, 0.5], decay: [80, 130], accent: [0.2, 0.4], slide: [30, 60],
				rhythms: ['xoxoxoxoxoxoxoxo', 'x.o.x.o.x.o.x.o.', 'xxoxxxoxxxoxxxox', 'x.x.f.f.x.x.o.o.'] },
			drums: { kit: [slot(['subclick', 'kick'], [4, 8], [0.2, 0.4], [0.8, 0.95]), slot(['snare'], [3, 8], [0.15, 0.35], [0.65, 0.8]),
				slot(['shaker'], [2, 6], [0.1, 0.3], [0.3, 0.45]), slot(['closed'], [4, 10], [0.05, 0.15], [0.35, 0.5])],
				grooves: [{ k: 'x.x.x.x.x.x.x.x.', s: BACKBEAT, p: '', h: HATS8 }, { k: 'x.....x.x.....x.', s: '....x.......x.xx', p: '', h: 'h.hhh.hhh.hhh.hh' },
					{ k: 'x...x..xx...x...', s: '....x.......x...', p: '', h: HATS16 }] },
			drift: { chance: 0, sounds: ['glass'], progression: 'random' },
		} },
	'game-adventure': { description: 'A hero\'s journey: a pulse-wave tune striding along a major scale, a root-and-fifth bass, a marching snare, strings.',
		recipe: {
			tempo: [112, 128], swing: [0, 0], scale: 'major', forms: ['aaba', 'rondo', 'four', 'climax'],
			synth: { waves: ['pulse', 'triangle', 'square'], pulseWidth: [20, 40], decay: [200, 400], cutoff: [3500, 8000], res: [0, 0.8],
				reverb: { chance: 0.7, mix: [0.12, 0.2], decay: [1.2, 2] },
				delay: { chance: 0.3, divisions: ['1/8.'], mix: [0.1, 0.18] } },
			synthPattern: { rhythms: ['x.x.x...x.x.x...', 'x...x.x.x...x...', 'x.xxx.x.x.xxx...', 'x..xx.x.x..xx...'], notes: 'line', span: [0, 9], vel: [0.6, 0.8] },
			bass: { waves: ['square', 'saw'], sub: [0.3, 0.6], cutoff: [400, 900], res: [0, 0.3], env: [0.5, 1.2], decay: [150, 260], accent: [0.2, 0.4], slide: [30, 60],
				rhythms: ['x...f...x...f...', 'x.f.x.f.x.f.x.f.', 'x...l...x...l...'] },
			drums: { kit: [slot(['kick'], [-2, 1], [0.5, 0.8], [0.85, 1]), slot(['crack', 'snare'], [-1, 2], [0.4, 0.7], [0.7, 0.85]),
				slot(['tom', 'crash'], [-3, 2], [0.4, 0.8], [0.45, 0.6]), slot(['closed'], [-1, 2], [0.1, 0.3], [0.35, 0.5])],
				grooves: [{ k: 'x.......x.......', s: '....x..2....x.2.', p: '............e.ee', h: HATS8 }, { k: FOUR, s: '..l.x.l...l.x2..', p: '', h: HATS8 }] },
			drift: { chance: 0.7, sounds: ['strings'], cutoff: [2500, 5000], progression: 'random' },
		} },
	'game-boss': { description: 'The final fight: a driving minor riff in sixteenths, a pounding bass, a double kick, crashes, the drive on.',
		recipe: {
			tempo: [150, 168], swing: [0, 0], scale: 'naturalMinor', forms: ['andalusian', 'minorloop', 'four', 'cadence'],
			synth: { waves: ['sawtooth', 'square'], decay: [100, 200], cutoff: [2000, 5000], res: [1, 2.5],
				unison: { chance: 0.5, voices: [2], detune: [8, 14], spread: [40, 60] },
				drive: { chance: 0.7, amount: [0.25, 0.4], mix: [0.2, 0.3], crush: 0.3 },
				reverb: { chance: 0.5, mix: [0.1, 0.2], decay: [1, 2] } },
			synthPattern: { rhythms: ['xxxxxxxxxxxxxxxx', 'x.xxx.xxx.xxx.xx', 'xx.xx.xx.xx.xx.x'], notes: 'riff', degrees: [0, 7, 1, 3, 4, 5], vel: [0.6, 0.8] },
			bass: { waves: ['saw'], sub: [0.5, 0.8], cutoff: [250, 500], res: [0.3, 0.5], env: [1.5, 2.5], decay: [80, 140], accent: [0.3, 0.5], slide: [30, 60],
				rhythms: ['xxxxxxxxxxxxxxxx', 'xxoxxxoxxxoxxxox', 'x.x.x.x.x.x.x.x.'] },
			drums: { kit: [slot(['kick', 'subclick'], [-1, 2], [0.4, 0.7], [0.9, 1]), slot(['crack', 'snare'], [0, 3], [0.4, 0.7], [0.75, 0.9]),
				slot(['crash', 'china'], [-2, 1], [0.5, 0.8], [0.35, 0.5]), slot(['closed'], [0, 2], [0.1, 0.3], [0.35, 0.5])],
				grooves: [{ k: 'x.x.x.x.x.x.x.x.', s: BACKBEAT, p: 'c...............', h: HATS16 }, { k: 'x...x..xx...x...', s: '....x.......x.22', p: 'c...............', h: HATS8 }] },
			drift: { chance: 0.6, sounds: ['strings', 'tide'], progression: 'random' },
		} },

	// Glitch (item 76: IDM's new flavours, so its rolls don't all sound alike; Hyperpop, above, joins it)
	'idm-cutup': { description: 'Cut-up: a warm broken groove of round FM keys, cut and scattered in time by Chop, spinning at each change.',
		recipe: {
			tempo: [102, 118], swing: [0, 0.08], scale: 'dorian', forms: ['four', 'call', 'canon', 'two'],
			synth: { waves: ['hollow', 'organ', 'glass'], decay: [150, 350], cutoff: [1500, 4500], res: [0.5, 1.5],
				fm: { chance: 0.5, ratios: [2, 3.5], index: [1, 3] },
				delay: { chance: 0.8, divisions: ['1/16T', '1/8.'], mix: [0.2, 0.3], pingPong: 0.7 },
				reverb: { chance: 0.7, mix: [0.15, 0.25], decay: [1.5, 2.5] } },
			synthPattern: { rhythms: ['x..x.x...x.x..x.', 'x.x...xx..x...x.', 'xx...x..x.x..x..', 'x...x.x..xx...x.'], notes: 'riff', degrees: [0, 2, 4, 7, 9], vel: [0.55, 0.75] },
			bass: { waves: ['square', 'saw'], sub: [0.5, 0.8], cutoff: [180, 380], res: [0.2, 0.5], env: [1, 2.5], decay: [120, 240], accent: [0.4, 0.6], slide: [40, 80],
				rhythms: ['x..x....x.x.....', 'x.....x..x..x...', 'x..x..f...x..o..'] },
			drums: { kit: [slot(['round', 'kick'], [-2, 1], [0.4, 0.7], [0.85, 1]), slot(['snare', 'rim', 'clap'], [-1, 3], [0.3, 0.6], [0.7, 0.85]),
				slot(['conga', 'wood'], [-2, 4], [0.3, 0.6], [0.4, 0.55]), slot(['closed'], [0, 3], [0.1, 0.25], [0.35, 0.5])],
				grooves: [{ k: 'x..x......x..x..', s: '....x..x.....x..', p: '..l....l..l.....', h: 'hlh.hlh.hlh.hlh.' },
					{ k: 'x.....x.x.......', s: '....x.......x.x.', p: '.l...l.....l...l', h: HATS8 },
					{ k: 'x..x...x..x.....', s: '....x.......x...', p: '', h: 'h.hh.h.hh.h.hh.h' }] },
			drift: { chance: 0.6, sounds: ['glass', 'haze'], progression: 'random' },
		} },
	'idm-wonky': { description: 'Wonky: heavy swing, a detuned saw bending in and out of tune, a sliding sub, a lazy half-time beat.',
		recipe: {
			tempo: [84, 96], swing: [0.3, 0.42], scale: 'dorian', forms: ['two', 'four', 'call', 'minorloop'],
			synth: { waves: ['sawtooth', 'pulse', 'hollow'], decay: [250, 550], cutoff: [800, 2200], res: [1, 2.5],
				unison: { chance: 0.8, voices: [2, 3], detune: [18, 25], spread: [40, 70] },
				lfo: { chance: 0.9, target: 'pitch', depth: [12, 30], divisions: ['1/4', '1/2', '1/8.'] },
				tape: { chance: 0.6, age: [0.2, 0.4], wobble: [0.3, 0.5] },
				reverb: { chance: 0.6, mix: [0.15, 0.25], decay: [1.5, 2.5] } },
			synthPattern: { rhythms: ['x.....x...x.....', 'x..x......x.x...', '..x...x.x.....x.', 'x.......x..x..x.'], notes: 'line', span: [-3, 7], vel: [0.55, 0.75], slides: [1, 2] },
			bass: { waves: ['saw', 'square'], sub: [0.8, 1], cutoff: [100, 220], res: [0.1, 0.3], env: [0.5, 1.5], decay: [400, 800], accent: [0.3, 0.5], slide: [80, 140],
				rhythms: ['x-----.x-s-..x--', 'x--x------s-x---', 'x-----x-..f-----'], ties: [1, 1] },
			drums: { kit: [slot(['round', 'sub'], [-3, 0], [0.5, 0.8], [0.85, 1]), slot(['clap', 'snare'], [-3, 0], [0.5, 0.8], [0.75, 0.9]),
				slot(['rim', 'shaker'], [-1, 2], [0.3, 0.5], [0.35, 0.5]), slot(['closed'], [-1, 2], [0.1, 0.3], [0.35, 0.5])],
				grooves: [{ k: 'x.....x...x.....', s: '........x.......', p: '..l.......l...l.', h: 'h.hlh.h.hlh.h.hl' },
					{ k: 'x..x......x..x..', s: '........x......g', p: '', h: 'h.h.h.hlh.h.h.hl' }],
				ghosts: { at: [11, 14, 6], count: [1, 2] } },
			drift: { chance: 0.7, sounds: ['haze', 'tide'], cutoff: [600, 1500], progression: 'random' },
		} },
	'idm-clockwork': { description: 'Clockwork: dry ticks and glassy FM bells in threes and fives against the four, the bars never quite the same.',
		recipe: {
			tempo: [110, 126], swing: [0, 0], scale: 'lydian', forms: ['canon', 'rondo', 'four', 'aaba'],
			synth: { waves: ['glass', 'sine'], decay: [80, 220], cutoff: [3000, 8000], res: [0.5, 1.5],
				fm: { chance: 0.9, ratios: [3, 3.5, 4], index: [2, 5] },
				delay: { chance: 0.6, divisions: ['1/16T', '1/16'], mix: [0.12, 0.2] },
				reverb: { chance: 0.6, mix: [0.1, 0.18], decay: [0.8, 1.5] } },
			synthPattern: { rhythms: ['x..x..x..x..x..x', 'x..x..x..x..x...', 'x....x....x....x', 'x.x..x.x..x.x..x'], notes: 'arp', arps: [[0, 4, 7], [0, 2, 4, 7, 9], [9, 7, 4, 2, 0], [0, 7, 4, 11, 9]], octave: 1, vel: [0.45, 0.7] },
			bass: { waves: ['square'], sub: [0.5, 0.8], cutoff: [250, 600], res: [0.1, 0.3], env: [0.8, 1.6], decay: [90, 160], accent: [0.2, 0.4], slide: [30, 60],
				rhythms: ['x....x....x....x', 'x.....x.....x...', 'x....f....o....x'] },
			drums: { kit: [slot(['round', 'subclick'], [-1, 2], [0.2, 0.4], [0.8, 0.95]), slot(['rim'], [0, 4], [0.15, 0.3], [0.5, 0.65]),
				slot(['wood'], [0, 5], [0.1, 0.3], [0.45, 0.6]), slot(['closed'], [2, 6], [0.05, 0.15], [0.35, 0.5])],
				grooves: [{ k: 'x.....x.....x...', s: '....x.......x...', p: 'x....x....x....x', h: 'x.xx.xx.xx.xx.x.' },
					{ k: 'x..x..x.....x...', s: '........x.....x.', p: '..x..x..x..x..x.', h: HATS8 }],
				every: { step: 14, every: '2/2', vel: 0.7 } },
			drift: { chance: 0.4, sounds: ['glass'], progression: 'random' },
		} },

	// Horror (item 76)
	'horror-haunted': { description: 'Haunted: a music box in an empty hall, notes swelling in backwards, a slow heartbeat, a low drone, the crackle of an old record.',
		recipe: {
			tempo: [70, 84], swing: [0, 0], scale: 'naturalMinor', forms: ['minorloop', 'andalusian', 'canon', 'two'],
			synth: { waves: ['glass', 'sine'], attack: [1, 3], decay: [400, 900], cutoff: [3000, 7000], res: [0.5, 1],
				fm: { chance: 0.8, ratios: [3.5, 4], index: [1, 2.5] },
				reverb: { chance: 1, mix: [0.35, 0.45], decay: [2.5, 3], reverse: 0.6 },
				delay: { chance: 0.5, divisions: ['1/4', '1/8.'], mix: [0.15, 0.25], pingPong: 0.5 },
				tape: { chance: 1, age: [0.4, 0.6], wobble: [0.25, 0.45], vinyl: 0.9 } },
			synthPattern: { rhythms: ['x.......x...x...', 'x...x...x.......', 'x.....x.....x...', 'x...x...x...x.x.'], notes: 'line', span: [0, 9], octave: 1, vel: [0.45, 0.65] },
			bass: { waves: ['saw'], sub: [0.9, 1], cutoff: [60, 110], res: [0, 0.1], env: [0, 0.3], decay: [1500, 2000], accent: [0.1, 0.3], slide: [150, 250],
				rhythms: ['x---------------', 'x-------x-------', 'x-----------l---'], vel: [0.55, 0.7] },
			drums: { kit: [slot(['round', 'sub'], [-6, -3], [0.6, 0.9], [0.8, 0.95]), slot(['rim'], [-4, -1], [0.3, 0.6], [0.25, 0.4]),
				slot(['china', 'crash'], [-5, -2], [0.6, 1], [0.3, 0.45]), slot(['shaker'], [-4, -1], [0.2, 0.4], [0.2, 0.3])],
				grooves: [{ k: 'x..x............', s: '', p: 'c...............', h: '' }, { k: 'x..x....x..x....', s: '', p: '', h: '..l.......l.....' },
					{ k: 'x..x............', s: '............l...', p: 'c...............', h: '' }] },
			drift: { chance: 1, sounds: ['haze', 'tide'], cutoff: [400, 1000], progression: 'random' },
		} },
	'horror-slasher': { description: 'Slasher: a relentless minor ostinato leaning on the scale\'s sixth, a pulsing bass, stabbed chords, a crash, the drive on.',
		recipe: {
			tempo: [110, 128], swing: [0, 0], scale: 'naturalMinor', forms: ['minorloop', 'andalusian', 'build', 'two'],
			synth: { waves: ['square', 'sawtooth', 'pulse'], decay: [90, 200], cutoff: [1200, 3000], res: [1.5, 3],
				drive: { chance: 0.6, amount: [0.2, 0.35], mix: [0.15, 0.25] },
				reverb: { chance: 0.8, mix: [0.15, 0.25], decay: [1.5, 2.5] },
				delay: { chance: 0.4, divisions: ['1/8T', '1/16'], mix: [0.12, 0.2] } },
			synthPattern: { rhythms: ['x.x.x.x.x.x.x.x.', 'xxxxxxxxxxxxxxxx', 'x.xx.xx.x.xx.xx.', 'x..x..x.x..x..x.'], notes: 'riff', degrees: [0, 5, 4, 0, 1, 7], vel: [0.6, 0.8] },
			bass: { waves: ['saw'], sub: [0.6, 0.9], cutoff: [140, 280], res: [0.3, 0.6], env: [1.5, 2.5], decay: [90, 160], accent: [0.4, 0.6], slide: [30, 60],
				rhythms: ['x.x.x.x.x.x.x.x.', 'xxxxxxxxxxxxxxxx', 'x.xxx.xxx.xxx.xx'] },
			drums: { kit: [slot(['kick', 'sub'], [-3, 0], [0.5, 0.8], [0.9, 1]), slot(['snare', 'crack', 'clap'], [-2, 1], [0.4, 0.7], [0.75, 0.9]),
				slot(['tom', 'crash'], [-4, 0], [0.5, 0.8], [0.45, 0.6]), slot(['closed'], [-1, 2], [0.1, 0.3], [0.35, 0.5])],
				grooves: [{ k: FOUR, s: BACKBEAT, p: '............e.ee', h: HATS16 }, { k: 'x.....x.x.......', s: BACKBEAT, p: 'c...............', h: HATS8 },
					{ k: 'x.x.....x.x.....', s: '....x.......x...', p: '', h: 'x.x.x.x.x.x.x.x.' }] },
			drift: { chance: 0.9, sounds: ['tide', 'strings'], cutoff: [600, 1500], progression: 'random' },
		} },
	'horror-dream': { description: 'Bad dream: a lullaby on a warped tape, bending out of tune, a clock ticking, a pad that never settles.',
		recipe: {
			tempo: [66, 80], swing: [0, 0.1], scale: 'major', forms: ['canon', 'aaba', 'climax', 'four'],
			synth: { waves: ['triangle', 'glass', 'sine'], attack: [2, 10], decay: [500, 1000], cutoff: [2000, 5000], res: [0.5, 1],
				lfo: { chance: 0.8, target: 'pitch', depth: [10, 25], divisions: ['1/1', '1/2', '2/1'] },
				tape: { chance: 1, age: [0.45, 0.7], wobble: [0.6, 0.85], vinyl: 0.3 },
				reverb: { chance: 1, mix: [0.3, 0.42], decay: [2.5, 3], reverse: 0.4 },
				delay: { chance: 0.5, divisions: ['1/4.', '1/8.'], mix: [0.15, 0.25] } },
			synthPattern: { rhythms: ['x.....x.....x...', 'x..x..x.....x...', 'x.....x...x.x...', 'x...x.x.....x...'], notes: 'line', span: [0, 7], octave: 1, vel: [0.45, 0.6] },
			bass: null,
			drums: { kit: [slot(['round'], [-6, -3], [0.4, 0.7], [0.5, 0.65]), slot(['rim'], [-2, 1], [0.1, 0.25], [0.2, 0.3]),
				slot(['wood'], [2, 6], [0.05, 0.15], [0.3, 0.42]), slot(['shaker'], [-3, 0], [0.1, 0.3], [0.15, 0.25])],
				grooves: [{ k: '', s: '', p: 'x...x...x...x...', h: '' }, { k: 'x...............', s: '', p: 'x...x...x...x...', h: '' },
					{ k: '', s: '', p: 'x.......x.......', h: '....l.......l...' }] },
			drift: { chance: 1, sounds: ['glass', 'haze'], cutoff: [800, 2000], progression: 'random' },
		} },

	// Beach (item 76)
	'beach-ska': { description: 'Ska: an organ skanking on every off-beat, a walking bass, a snare on 2 and 4, fast and bright.',
		recipe: {
			tempo: [132, 150], swing: [0, 0.05], scale: 'major', forms: ['four', 'doowop', 'turnaround', 'rock', 'blues'],
			synth: { waves: ['organ', 'square', 'hollow'], decay: [60, 130], cutoff: [2500, 5500], res: [0.5, 1.5],
				reverb: { chance: 0.7, mix: [0.1, 0.2], decay: [1, 1.8] } },
			synthPattern: { rhythms: ['..x...x...x...x.', '..x...x...x...x.', '..x.x.x...x.x.x.', '..x...x...x..xx.'], notes: 'root', degrees: [0, 2, 4], vel: [0.7, 0.85] },
			bass: { waves: ['saw', 'square'], sub: [0.4, 0.7], cutoff: [250, 550], res: [0.1, 0.3], env: [0.8, 1.6], decay: [140, 240], accent: [0.3, 0.5], slide: [40, 80],
				rhythms: ['x...t...f...o...', 'x.t.f.o.f.t.x.l.', 'x...f...o...f...', 'x.x.t.t.f.f.o.f.'] },
			drums: { kit: [slot(['kick'], [-1, 1], [0.5, 0.8], [0.85, 1]), slot(['snare', 'crack', 'rim'], [0, 3], [0.3, 0.6], [0.7, 0.85]),
				slot(['open', 'shaker'], [-1, 1], [0.3, 0.5], [0.35, 0.5]), slot(['closed'], [0, 2], [0.1, 0.3], [0.35, 0.5])],
				grooves: [{ k: 'x.......x.......', s: BACKBEAT, p: '', h: HATS8 }, { k: FOUR, s: BACKBEAT, p: '..........h.....', h: HATS8 },
					{ k: 'x.....x.x.......', s: '....x.......x.x.', p: '', h: 'h.hlh.h.h.hlh.h.' }] },
			drift: { chance: 0.4, sounds: ['strings', 'pump'], cutoff: [1500, 3500], progression: 'random' },
		} },
	'beach-reggae': { description: 'Reggae: the one drop, kick and rim together on the third beat, an organ skank, a deep round bass that leaves the one free.',
		recipe: {
			tempo: [70, 84], swing: [0.08, 0.18], scale: 'dorian', forms: ['two', 'four', 'call', 'minorloop'],
			synth: { waves: ['organ', 'hollow'], decay: [80, 160], cutoff: [1800, 4000], res: [0.5, 1.2],
				reverb: { chance: 0.8, mix: [0.15, 0.25], decay: [1.5, 2.2] },
				delay: { chance: 0.6, divisions: ['1/8.', '1/4'], mix: [0.15, 0.25] } },
			synthPattern: { rhythms: ['....x.......x...', '..x...x...x...x.', '....x.x.....x.x.', '..x.x...x.x...x.'], notes: 'root', degrees: [0, 2, 4], vel: [0.65, 0.8] },
			bass: { waves: ['saw'], sub: [0.8, 1], cutoff: [120, 240], res: [0, 0.2], env: [0.5, 1.2], decay: [250, 450], accent: [0.2, 0.4], slide: [60, 120],
				rhythms: ['....x..x..f.x...', '..x.x...f..x.t..', 'x-..x.x...f.t...', '....x.x.f-..x...'] },
			drums: { kit: [slot(['round', 'kick'], [-3, 0], [0.5, 0.8], [0.85, 1]), slot(['rim'], [-1, 2], [0.3, 0.5], [0.6, 0.75]),
				slot(['shaker', 'conga'], [-1, 2], [0.3, 0.5], [0.3, 0.45]), slot(['closed'], [-1, 1], [0.1, 0.3], [0.35, 0.5])],
				grooves: [{ k: '........x.......', s: '........x.......', p: '..l...l...l...l.', h: HATS8 },
					{ k: '........x.......', s: '........x.....g.', p: '', h: 'h.hlh.h.h.hlh.h.' },
					{ k: 'x.......x.......', s: '........x.......', p: '.l...l...l...l..', h: HATS8 }] },
			drift: { chance: 0.6, sounds: ['haze', 'strings'], cutoff: [800, 2000], progression: 'random' },
		} },
	'beach-dub': { description: 'Dub: a slow one drop under echoes that go on and on, a deep sub, stabs vanishing into the reverb, the mix braking at each change.',
		recipe: {
			tempo: [66, 78], swing: [0.05, 0.15], scale: 'naturalMinor', forms: ['two', 'minorloop', 'four'],
			synth: { waves: ['organ', 'hollow', 'square'], decay: [80, 180], cutoff: [1200, 3000], res: [0.8, 2],
				delay: { chance: 1, divisions: ['1/8.', '1/4', '1/4.'], mix: [0.35, 0.45], pingPong: 0.6 },
				reverb: { chance: 1, mix: [0.3, 0.4], decay: [2.5, 3] },
				tape: { chance: 0.5, age: [0.2, 0.4], wobble: [0.15, 0.3] } },
			synthPattern: { rhythms: ['....x...........', '....x.......x...', '..........x.....', '....x.....x.....'], notes: 'root', degrees: [0, 4, 7], vel: [0.65, 0.8] },
			bass: { waves: ['saw'], sub: [0.9, 1], cutoff: [80, 150], res: [0, 0.15], env: [0.3, 0.8], decay: [500, 900], accent: [0.2, 0.4], slide: [80, 140],
				rhythms: ['x-...x-.x---....', 'x---..x-..f-x---', '....x---..x-f---'] },
			drums: { kit: [slot(['round', 'sub'], [-5, -2], [0.6, 0.9], [0.85, 1]), slot(['rim'], [-2, 1], [0.3, 0.5], [0.6, 0.75]),
				slot(['shaker'], [-2, 1], [0.3, 0.5], [0.25, 0.4]), slot(['closed'], [-2, 1], [0.1, 0.3], [0.3, 0.45])],
				grooves: [{ k: '........x.......', s: '........x.......', p: '', h: 'h...h...h...h...' },
					{ k: '........x.......', s: '........x.......', p: '..l...l...l...l.', h: '' }] },
			drift: { chance: 0.5, sounds: ['tide', 'haze'], cutoff: [500, 1200], progression: 'random' },
		} },

	// Boss battle (item 76): Chip boss (Chiptune made a minor boss fight), Final boss
	'game-final': { description: 'Final boss: an epic half-time march, a wide saw riff on the darkest notes, toms, crashes, strings struck every bar.',
		recipe: {
			tempo: [140, 156], swing: [0, 0], scale: 'naturalMinor', forms: ['andalusian', 'minorloop', 'cadence', 'build'],
			synth: { waves: ['sawtooth', 'square'], decay: [150, 300], cutoff: [1500, 4000], res: [1, 2.5],
				unison: { chance: 0.9, voices: [3], detune: [12, 22], spread: [60, 85] },
				drive: { chance: 0.5, amount: [0.2, 0.35], mix: [0.15, 0.25] },
				reverb: { chance: 0.9, mix: [0.2, 0.3], decay: [2, 3] } },
			synthPattern: { rhythms: ['x.x.x.x.x.x.x.x.', 'x...x.x.x...x.x.', 'x.xxx.x.x.xxx.x.', 'X..x..X.x..x..x.'], notes: 'riff', degrees: [0, 5, 4, 7, 3], vel: [0.65, 0.85] },
			bass: { waves: ['saw'], sub: [0.6, 0.9], cutoff: [180, 380], res: [0.2, 0.5], env: [1.2, 2.2], decay: [150, 260], accent: [0.4, 0.6], slide: [30, 60],
				rhythms: ['x.x.x.x.x.x.x.x.', 'x...x.x.x...x.x.', 'x-x-x-x-xxxxxxxx'] },
			drums: { kit: [slot(['kick', 'sub'], [-3, 0], [0.6, 0.9], [0.9, 1]), slot(['snare', 'crack'], [-3, 0], [0.6, 0.9], [0.8, 0.95]),
				slot(['tom'], [-5, 0], [0.6, 0.9], [0.6, 0.75]), slot(['crash', 'china'], [-2, 1], [0.6, 0.9], [0.35, 0.5])],
				grooves: [{ k: 'x.....x...x.....', s: '........x.......', p: '............2.33', h: 'c...............' },
					{ k: 'x.x.......x.x...', s: '........x.......', p: '..........x.x.xx', h: 'c.......h.......' },
					{ k: 'x.....x.x.....x.', s: '........x.....x.', p: '....l.......e.ee', h: 'c...............' }] },
			drift: { chance: 1, sounds: ['strings'], cutoff: [1500, 3500], progression: 'random' },
		} },

	// Underwater level (item 76): written fresh, never any game's tune
	'underwater-lagoon': { description: 'Lagoon: gentle glassy arpeggios shimmering in a chorus, echoes drifting left and right, a soft sub, a light shaker.',
		recipe: {
			tempo: [92, 104], swing: [0, 0.08], scale: 'lydian', forms: ['four', 'canon', 'aaba', 'climax'],
			synth: { waves: ['glass', 'sine', 'triangle'], decay: [250, 500], cutoff: [2500, 6000], res: [0.5, 1.2],
				unison: { chance: 0.9, voices: [2, 3], detune: [8, 14], spread: [60, 90] },
				lfo: { chance: 0.5, target: 'filter', depth: [300, 900], divisions: ['1/1', '2/1'] },
				delay: { chance: 1, divisions: ['1/8.', '1/16T'], mix: [0.25, 0.35], pingPong: 1 },
				reverb: { chance: 1, mix: [0.25, 0.35], decay: [2, 3] } },
			synthPattern: { rhythms: ['x.x.x.x.x.x.x.x.', 'x..x..x.x..x..x.', 'x.xx.x.xx.xx.x.x'], notes: 'arp', arps: [[0, 4, 7, 9], [0, 2, 4, 7, 9, 7, 4, 2], [7, 4, 0, 4], [0, 4, 7, 11]], vel: [0.45, 0.65] },
			bass: { waves: ['saw'], sub: [0.8, 1], cutoff: [100, 200], res: [0, 0.2], env: [0.3, 1], decay: [500, 1000], accent: [0.2, 0.4], slide: [60, 120],
				rhythms: ['x.......x.......', 'x.....x...x.....', 'x-------f-------'] },
			drums: { kit: [slot(['round'], [-4, -1], [0.4, 0.7], [0.6, 0.75]), slot(['rim'], [-1, 2], [0.2, 0.4], [0.3, 0.45]),
				slot(['shaker'], [-1, 2], [0.3, 0.5], [0.3, 0.42]), slot(['closed'], [0, 2], [0.1, 0.2], [0.25, 0.38])],
				grooves: [{ k: 'x.......x.......', s: '....l.......l...', p: HATS16, h: '' }, { k: 'x.....x...x.....', s: '', p: 'l.l.l.l.l.l.l.l.', h: OFFBEAT }] },
			drift: { chance: 0.9, sounds: ['haze', 'glass'], cutoff: [900, 2200], progression: 'random' },
		} },
	'underwater-coral': { description: 'Coral reef: bright plucked bells like a marimba or a steel pan, a bouncing bass, congas and a shaker, sunny and busy.',
		recipe: {
			tempo: [100, 116], swing: [0.08, 0.15], scale: 'pentMajor', forms: ['four', 'rondo', 'turnaround', 'doowop'],
			synth: { waves: ['sine', 'triangle'], attack: [1, 2], decay: [150, 350], cutoff: [3000, 7000], res: [0.5, 1],
				fm: { chance: 1, ratios: [4, 1.5, 3], index: [1.5, 3.5] },
				filterEnv: { chance: 0.6, amount: [1, 2], ms: [40, 100] },
				delay: { chance: 0.5, divisions: ['1/8.', '1/16'], mix: [0.12, 0.2] },
				reverb: { chance: 0.8, mix: [0.15, 0.25], decay: [1.2, 2] } },
			synthPattern: { rhythms: ['x.xx.x.xx.x.x.x.', 'x..x..x.x..x..x.', 'x.x.xx.x.x.xx.x.', 'xx.x.x.xx.x.x...'], notes: 'riff', degrees: [0, 1, 2, 4, 5, 7], octave: 1, vel: [0.55, 0.75] },
			bass: { waves: ['square', 'saw'], sub: [0.5, 0.8], cutoff: [250, 500], res: [0.1, 0.3], env: [1, 2], decay: [140, 260], accent: [0.3, 0.5], slide: [40, 80],
				rhythms: ['x..x..x...x..x..', 'x..f..x...x..o..', 'x..x..f.x..x..f.'] },
			drums: { kit: [slot(['round', 'kick'], [-2, 1], [0.4, 0.7], [0.8, 0.95]), slot(['rim', 'clap'], [0, 3], [0.2, 0.5], [0.5, 0.65]),
				slot(['conga'], [-2, 4], [0.3, 0.6], [0.45, 0.6]), slot(['shaker'], [0, 3], [0.2, 0.4], [0.3, 0.45])],
				grooves: [{ k: 'x..x....x..x....', s: '....x.......x...', p: '..l.x..l..l.x...', h: HATS16 },
					{ k: 'x.......x.......', s: '......x.......x.', p: 'l..l..x.l..l..x.', h: HATS8 }] },
			drift: { chance: 0.4, sounds: ['strings', 'glass'], cutoff: [2000, 4000], progression: 'random' },
		} },
	'underwater-deep': { description: 'Deep sea: sonar pings echoing into the dark, a sub you feel more than hear, a slow thud, a cold pad.',
		recipe: {
			tempo: [70, 84], swing: [0, 0], scale: 'naturalMinor', forms: ['two', 'minorloop', 'build', 'canon'],
			synth: { waves: ['sine', 'glass'], attack: [1, 3], decay: [300, 700], cutoff: [2000, 5000], res: [0.5, 1],
				pitchEnv: { chance: 0.4, semis: [2, 5], ms: [20, 60] },
				delay: { chance: 1, divisions: ['1/4', '1/4.', '1/8.'], mix: [0.35, 0.45], pingPong: 0.7 },
				reverb: { chance: 1, mix: [0.35, 0.45], decay: [2.5, 3] } },
			synthPattern: { rhythms: ['x...............', 'x.......x.......', 'x.........x.....', '........x.......'], notes: 'root', degrees: [7, 4, 9], octave: 1, vel: [0.5, 0.7] },
			bass: { waves: ['saw'], sub: [0.95, 1], cutoff: [60, 110], res: [0, 0.1], env: [0, 0.3], decay: [1500, 2000], accent: [0.1, 0.3], slide: [150, 250],
				rhythms: ['x---------------', 'x-------x-------', 'x-------l-------'], vel: [0.6, 0.75] },
			drums: { kit: [slot(['sub', 'round'], [-6, -3], [0.7, 1], [0.75, 0.9]), slot(['rim'], [-4, -1], [0.3, 0.6], [0.2, 0.32]),
				slot(['shaker'], [-4, -1], [0.3, 0.6], [0.15, 0.25]), slot(['closed'], [-3, 0], [0.1, 0.3], [0.15, 0.25])],
				grooves: [{ k: 'x.........x.....', s: '', p: '..l...l...l...l.', h: '' }, { k: 'x.......x.......', s: '............l...', p: '', h: '' }] },
			drift: { chance: 1, sounds: ['tide', 'haze'], cutoff: [300, 800], progression: 'random' },
		} },
};

// Levels START

// Each flavour's trim, in dB (0 where none), so the styles play at about one loudness. Measured
// on the app's own renders (scripts/audition-styles/: three songs rolled in each flavour, the
// mix's RMS over the song, the stems saying which machine was loud); only cuts, the loud ones
// brought towards the middle (−18.5 dB), at most 8 dB. It scales the Synth's and Bass's
// velocities and the Drums' slot levels (roll.ts's `gain`); Drift, whose level is the mixer's,
// isn't trimmed. A trim does about half as much in the loudest (the limiter and the drive pedal
// were squeezing them), so theirs are deeper; the songs came out 10 dB apart, then 6.
export const LEVEL_DB: Readonly<Record<string, number>> = {
	'trap-dark': -8, 'game-boss': -8, 'pop-hyperpop': -8, 'techno-industrial': -8,
	'trap-witch': -6, 'dnb-liquid': -5, 'ambient-float': -5, 'trap-trap': -3.5,
	'dnb-neuro': -2, 'dnb-jungle': -2, 'lofi-triphop': -1.5, 'lofi-chill': -1,
};

// Drift under the others (item 69, the maintainer's 13a; picked by ear, A: "3 dB under the
// loudest"): Drift's Level in the rail, which Roll a song sets in each flavour, so its loud
// moments sit 3 dB under the loudest other instrument's. Measured on the app's own renders:
// three songs rolled in each flavour (scripts/audition-roll-song/roll.cjs), pattern A's stems
// for 8 bars at Drift's Level 0.6, each stem's loud moments (the 90th percentile of 400 ms
// K-weighted windows, measure.py); the median of the songs Drift played in (Neuro's and
// Industrial's, where it plays one roll in five, with its chord held). At 0.6 Drift was 1–9 dB
// over the loudest other in most flavours (Witch house, Float and Jungle the most). Where it was
// that far under already, none: the default, 0.6 (never louder than it was): Acid, Neuro and
// Industrial; Chiptune never plays it.
export const DRIFT_LEVEL: Readonly<Record<string, number>> = {
	'ambient-float': 0.18, 'ambient-pulse': 0.26, 'ambient-bells': 0.26, 'synthwave-outrun': 0.3,
	'synthwave-night': 0.25, 'synthwave-sunset': 0.31, 'house-deep': 0.54, 'techno-driving': 0.47,
	'techno-hypnotic': 0.47, 'trance-uplifting': 0.38, 'trance-progressive': 0.45, 'dnb-liquid': 0.23,
	'dnb-jungle': 0.18, 'idm-warm': 0.21, 'pop-synthpop': 0.35, 'pop-hyperpop': 0.21,
	'trap-trap': 0.19, 'trap-witch': 0.19, 'trap-dark': 0.34, 'lofi-lofi': 0.24,
	'lofi-triphop': 0.25, 'lofi-chill': 0.23, 'game-adventure': 0.35, 'game-boss': 0.45,
};

/** A flavour's recipe with its trim on the Synth's and Bass's velocities and the Drums' levels,
 * and Drift's Level (item 69) */
export function trimmedRecipe(id: string, rc: StyleRecipe): StyleRecipe {
	const db = LEVEL_DB[id] ?? 0, level = DRIFT_LEVEL[id];
	const out = level == null ? rc : { ...rc, drift: { ...rc.drift, level } };
	if (!db) return out;
	const gain = 10 ** (db / 20);
	return { ...out, synthPattern: { ...rc.synthPattern, gain }, bass: rc.bass && { ...rc.bass, gain }, drums: rc.drums && { ...rc.drums, gain } };
}

// Levels END

// The rows START

// The rows each style asks for (item 69: the maintainer picked by ear, one flavour of each style
// auditioned, A "as the genre plays them" or B "more"; scripts/audition-roll-song), put into
// every flavour of the style. Counts are ranges, so each roll picks its own. IDM keeps none (its
// repeats are in its grids); with Any style the plain dice roll as before.
// - Ambient (A): Drift wandering slowly.
// - Synthwave (B): the beats and step 15 accented, a slide up, ghost snares, hats that come and go,
//   Drift sweeping.
// - House (B): every Synth hit accented, slides, an open hat on step 15 every second bar.
// - Techno (A): accents off the beat, a bright tick of noise on the off-beats, hats that come and go.
// - Trance (B): the trance gate (Drift's Pulse in sixteenths, deep), the beats accented, slides up,
//   Drift sweeping.
// - Drum and bass (A): noise on the backbeat's hits (the break's snare), a ghost snare.
// - Synth-pop (A): slides, the beats accented, Drift pumping (Duck).
// - Trap (A): a slide, the 808 held over, hats that come and go.
// - Lo-fi (B): a lazy slide, ghost snares, hats and a kick that skip, the bass held over, Drift
//   wandering like old tape.
// - Video game (A): the chip's noise channel on the backbeat, the beats accented.
// A noise row asks the sound for noise too (its Noise card on, a short burst), as a pattern says
// where noise goes and the sound whether.
// House, techno and trance roll Repetitive songs alone (item 69, `forms: ['repeat']`; the
// maintainer's pick, "One chord, what plays changes"): short cells repeated, one bass line
// through, the parts differing by what plays (src/lib/patterns/song.ts).
type StyleRows = {
	synth?: Partial<SynthRecipe>;
	synthPattern?: Partial<SynthPatternRecipe>;
	bass?: Partial<BassRecipe>;
	drums?: Partial<DrumsRecipe>;
	drift?: Partial<DriftRecipe>;
};
const NOISE = (amount: Range, color: Range, burst: Range): Partial<SynthRecipe> => ({ noise: { chance: 1, amount, color, burst } });
const MAYBE_HATS = (count: Range) => ({ row: 'hat', count, pct: 75 }) as const;
export const STYLE_ROWS: Readonly<Record<string, StyleRows>> = {
	ambient: { drift: { motion: { shape: 'wander', rates: [8], depth: [0.3, 0.4] } } },
	synthwave: { synthPattern: { accents: 'beats15', slides: [1, 1], slidesUp: true },
		drums: { ghosts: { at: [15, 7, 10, 3], count: [1, 2] }, chances: [MAYBE_HATS([2, 3])] },
		drift: { motion: { shape: 'sweep', rates: [8], depth: [0.25, 0.35] } } },
	house: { synthPattern: { accents: 'all', slides: [3, 4] }, drums: { every: { step: 14, every: '2/2', vel: 0.7 } } },
	techno: { synth: NOISE([0.15, 0.25], [0.8, 0.9], [25, 35]), synthPattern: { accents: 'offbeats', noise: 'offbeat' },
		drums: { chances: [MAYBE_HATS([2, 3])] } },
	trance: { synthPattern: { accents: 'beats', slides: [1, 2], slidesUp: true },
		drift: { pulse: { mode: '1/16', depth: [0.8, 0.9] }, motion: { shape: 'sweep', rates: [4], depth: [0.3, 0.4] } } },
	dnb: { synth: NOISE([0.25, 0.35], [0.55, 0.65], [50, 70]), synthPattern: { noise: 'backbeat', noiseNear: 2 },
		drums: { ghosts: { at: [10, 3, 14], count: [1, 1] } } },
	pop: { synthPattern: { accents: 'beats', slides: [1, 2] }, drift: { pulse: { mode: 'duck', depth: [0.55, 0.65] } } },
	trap: { synthPattern: { slides: [1, 1] }, bass: { ties: [1, 1] }, drums: { chances: [MAYBE_HATS([2, 3])] } },
	lofi: { synthPattern: { slides: [1, 1] }, bass: { ties: [1, 2] },
		drums: { ghosts: { at: [7, 15, 10, 3, 6], count: [2, 3] }, chances: [MAYBE_HATS([3, 4]), { row: 'kick', count: [1, 1], pct: 75 }] },
		drift: { motion: { shape: 'wander', rates: [8], depth: [0.2, 0.3] } } },
	game: { synth: NOISE([0.3, 0.4], [0.85, 0.95], [35, 45]), synthPattern: { noise: 'backbeat', accents: 'beats' } },
	// Item 76's: by a flavour's id where it differs from its group's (Final boss isn't a chip tune)
	'game-final': { synthPattern: { accents: 'beats15', slides: [1, 1], slidesUp: true }, drums: { ghosts: { at: [7, 11], count: [0, 1] } } },
	horror: { drift: { motion: { shape: 'wander', rates: [8], depth: [0.3, 0.45] } } },
	'horror-slasher': { synthPattern: { accents: 'beats' }, drums: { chances: [MAYBE_HATS([2, 3])] } },
	beach: { synthPattern: { accents: 'all' }, bass: { ties: [0, 1] }, drums: { ghosts: { at: [7, 15, 3], count: [1, 2] } } },
	underwater: { synthPattern: { slides: [1, 2], slidesUp: true }, drift: { motion: { shape: 'sweep', rates: [8], depth: [0.25, 0.35] } } },
};
/** A flavour's recipe with its rows: its own (by its id), else its group's (the id's first word,
 * the style it was in before item 76 merged some: a Club flavour keeps House's, Techno's or
 * Trance's); a sound's own noise kept, made certain */
export function withRows(flavorId: string, rc: StyleRecipe): StyleRecipe {
	const w = STYLE_ROWS[flavorId] ?? STYLE_ROWS[flavorId.split('-')[0]];
	if (!w) return rc;
	const noise = w.synth?.noise && (rc.synth.noise ? { ...rc.synth.noise, chance: 1 } : w.synth.noise);
	return {
		...rc,
		synth: { ...rc.synth, ...w.synth, ...(noise ? { noise } : {}) },
		synthPattern: { ...rc.synthPattern, ...w.synthPattern },
		bass: rc.bass && { ...rc.bass, ...w.bass },
		drums: rc.drums && { ...rc.drums, ...w.drums },
		drift: { ...rc.drift, ...w.drift },
	};
}

// The rows END

// More in every flavour START

// Round 3 (item 76, notes 21, 23 and 25): more rhythms, riffs and sounds in every flavour (added to
// its own lists, so each roll picks from more), and what items 68–75 made, used where it suits the
// genre, each by its own chance, so not every song has it:
// - a turn (`turn`, `bassTurn`): the Synth or Bass climbing into the next phrase on the 4th bar of
//   4 (Every 4/4, item 75);
// - Chop (item 65) in the song (item 75's marks): fills at each change (cut off), or a cut in the
//   builds and breakdowns alone (`in`);
// - the snare's Snap (item 68); Drift's chords struck every bar (Strike, item 43);
// - how often a song opens with an intro in E (item 70), and which.
type More = {
	waves?: readonly Wave[];
	rhythms?: readonly string[];
	bassRhythms?: readonly string[];
	grooves?: readonly Groove[];
	turn?: number;
	bassTurn?: number;
	snap?: number;          // the snare's slot (2)
	strike?: number;
	intro?: StyleRecipe['intro'];
	chop?: ChopRecipe;
};
const FILLS_AT_CHANGE = (chance: number, fill: ChopRecipe['fill']): ChopRecipe => ({ chance, cut: ['off'], fill, every: ['change'], depth: [0.9, 1] });
const CLUB_CHOP: ChopRecipe = { chance: 0.6, cut: ['off', 'off', 'trance'], fill: ['stop', 'brake', 'roll'], every: ['change'], depth: [0.8, 1], in: ['build', 'breakdown'] };
const CLUB_INTRO: StyleRecipe['intro'] = { chance: 0.9, kinds: ['beat', 'building'] };
const CLUB: More = { turn: 0.4, bassTurn: 0.5, intro: CLUB_INTRO, chop: CLUB_CHOP };
export const MORE: Readonly<Record<string, More>> = {
	'ambient-float': { rhythms: ['x...x.......x...', 'x.........x.....'], intro: { chance: 0.6, kinds: ['tune'] } },
	'ambient-pulse': { rhythms: ['x.x.x.x.x..x.x..', 'x..x..x..x..x.x.'], grooves: [{ k: 'x.....x.x.......', s: '', p: 'l.l.l.l.l.l.l.l.', h: '' }],
		intro: { chance: 0.6, kinds: ['tune', 'beat'] } },
	'ambient-bells': { rhythms: ['x.....x.....x...', 'x...x...........'], intro: { chance: 0.6, kinds: ['tune'] } },
	'synthwave-outrun': { rhythms: ['x.xxx.xxx.xxx.x.', 'xxx.xxx.xxx.xxx.'], bassRhythms: ['xxoxxxoxxxoxxxox'], turn: 0.5, bassTurn: 0.4,
		chop: FILLS_AT_CHANGE(0.25, ['roll', 'stop']) },
	'synthwave-night': { rhythms: ['x..x..x...x..x..', 'x.x..x..x.x..x..'], bassRhythms: ['x.xx.xx.x.xx.xx.'], turn: 0.5, bassTurn: 0.4,
		chop: FILLS_AT_CHANGE(0.25, ['stop', 'brake']) },
	'synthwave-sunset': { rhythms: ['x.x...x...x.x.x.', '..x.x...x.x.x...'], waves: ['pulse'], turn: 0.6, bassTurn: 0.4 },
	'pop-synthpop': { rhythms: ['x.xx.x.xx.x..x..', 'x...x.xxx...x.x.'], bassRhythms: ['x.xox.xox.xox.xo'], turn: 0.6, bassTurn: 0.5, snap: 0.5,
		chop: FILLS_AT_CHANGE(0.25, ['roll']) },
	'house-deep': { rhythms: ['..x..x....x..x..', 'x..x..x.....x...'], bassRhythms: ['..x...xo..x...x.'], ...CLUB },
	'house-acid': { bassRhythms: ['xzxXoxXsx.oXxsxX', 'Xx.xXo.sXx.xzxXo'], ...CLUB },
	'techno-driving': { rhythms: ['x.....x...x.....', '..x..x...x..x...'], bassRhythms: ['.x.x.xxx.x.x.xxx'], ...CLUB, snap: 0.5 },
	'techno-hypnotic': { rhythms: ['x....x....x....x', 'x..x...x..x...x.'], ...CLUB, turn: 0.2 },
	'techno-industrial': { rhythms: ['x.xx.x..x.xx.x..', 'xxx.xxx.xxx.xxx.'], ...CLUB, snap: 0.5 },
	'trance-uplifting': { rhythms: ['x.xxx.xxx.xxx.xx', 'xx.xx.xx.xx.xx.x'], ...CLUB, strike: 0.3 },
	'trance-progressive': { rhythms: ['x..x..x..x..x.x.', '.xx.x..x.xx.x..x'], ...CLUB },
	'dnb-liquid': { rhythms: ['x.....x.x.......', '..x.......x..x..'], bassRhythms: ['x-------x-s-..f-'], turn: 0.4, bassTurn: 0.4, snap: 0.5,
		chop: FILLS_AT_CHANGE(0.5, ['stop', 'roll']) },
	'dnb-neuro': { rhythms: ['x..x..x...x..x..', '..x.....x.x.....'], bassRhythms: ['X..x.sX...x.X...'], bassTurn: 0.4, snap: 0.5,
		chop: FILLS_AT_CHANGE(0.5, ['stop', 'roll']) },
	'dnb-jungle': { rhythms: ['x.....x...x...x.'], grooves: [{ k: 'x.........x...x.', s: '....x..x.x..x..g', p: '..l.....l.......', h: 'h2h.h.h2h.h.h.h.' }],
		turn: 0.3, bassTurn: 0.4, snap: 0.5, chop: FILLS_AT_CHANGE(0.5, ['stop', 'roll']) },
	'idm-warm': { rhythms: ['x.x..x..x.x..x..', 'x..x..x...x..x..'], grooves: [{ k: 'x.....x..x......', s: '....l.......l...', p: 'l..l..l..l..l...', h: 'l.l.l.l.l.l.l.l.' }] },
	'idm-cutup': { chop: { chance: 1, cut: ['scatter'], fill: ['spin', 'roll'], every: ['change', 2], depth: [0.6, 0.9] } },
	'idm-wonky': { turn: 0.4 },
	'idm-clockwork': { turn: 0.7, bassTurn: 0.5 },
	'pop-hyperpop': { rhythms: ['xxx.xxx.xxx.xx.x'], bassRhythms: ['x--x--x-..s-x---'],
		chop: { chance: 0.5, cut: ['scatter', '1/16'], fill: ['roll', 'spin'], every: ['change'], depth: [0.5, 0.8], in: ['lift', 'build', 'answer'] } },
	'trap-trap': { rhythms: ['x.....x.x...x...', 'x..x......x..x..'], bassRhythms: ['x-------x--s-x--'], bassTurn: 0.5, chop: FILLS_AT_CHANGE(0.4, ['stop']) },
	'trap-witch': { rhythms: ['x...........x...'], bassTurn: 0.3, chop: FILLS_AT_CHANGE(0.3, ['stop']) },
	'trap-dark': { rhythms: ['x.x.x...x.x.x...', 'x..x.x..x..x.x..'], bassTurn: 0.5, chop: FILLS_AT_CHANGE(0.4, ['stop']) },
	'lofi-lofi': { rhythms: ['x...x..x..x.....', '..x...x...x.x...'], bassRhythms: ['x..x..x.....t.f.'], turn: 0.4, bassTurn: 0.5,
		chop: FILLS_AT_CHANGE(0.3, ['brake', 'stop']) },
	'lofi-triphop': { rhythms: ['x.........x.....', 'x...x.......x...'], bassTurn: 0.4, chop: FILLS_AT_CHANGE(0.3, ['brake']) },
	'lofi-chill': { rhythms: ['x.x...x.x...x.x.', 'x..x.x...x..x...'], bassRhythms: ['x.x.t...f.f.t...'], turn: 0.5, bassTurn: 0.5 },
	'horror-haunted': { intro: { chance: 0.7 }, chop: FILLS_AT_CHANGE(0.3, ['stop']) },
	'horror-slasher': { intro: { chance: 0.7, kinds: ['beat', 'building'] }, snap: 0.5, strike: 0.6,
		chop: { chance: 0.5, cut: ['off', '1/16'], fill: ['stop'], every: ['change'], depth: [0.8, 1], in: ['breakdown', 'build'] } },
	'horror-dream': { intro: { chance: 0.7, kinds: ['tune'] } },
	'beach-ska': { turn: 0.5, bassTurn: 0.6, snap: 0.5 },
	'beach-reggae': { turn: 0.3, bassTurn: 0.5 },
	'beach-dub': { bassTurn: 0.4, intro: { chance: 0.7, kinds: ['beat'] }, chop: { chance: 0.4, cut: ['off'], fill: ['brake'], every: ['change', 4], depth: [0.9, 1] } },
	'game-boss': { rhythms: ['xx.xxx.xxx.xxx.x', 'x.xx.xx.x.xx.xxx'], bassRhythms: ['xxxoxxxoxxxoxxxo'], turn: 0.5, bassTurn: 0.4, snap: 0.4,
		chop: FILLS_AT_CHANGE(0.4, ['stop', 'brake']) },
	'game-chip': { turn: 0.5, bassTurn: 0.4 },
	'game-final': { bassTurn: 0.3, snap: 0.5, strike: 0.9, chop: FILLS_AT_CHANGE(0.6, ['stop', 'brake']) },
	'game-adventure': { rhythms: ['x.x.x.x.x...x...'], turn: 0.5, bassTurn: 0.4 },
	'underwater-lagoon': { turn: 0.4, bassTurn: 0.3, intro: { chance: 0.5 } },
	'underwater-coral': { turn: 0.5, bassTurn: 0.5, intro: { chance: 0.5 } },
	'underwater-deep': { intro: { chance: 0.5 } },
};
/** A flavour's recipe with round 3's additions (MORE) */
export function withMore(flavorId: string, rc: StyleRecipe): StyleRecipe {
	const m = MORE[flavorId];
	if (!m) return rc;
	const drums = rc.drums && {
		...rc.drums,
		grooves: [...rc.drums.grooves, ...(m.grooves ?? [])],
		kit: rc.drums.kit.map((s, i) => (i === 1 && m.snap ? { ...s, snap: m.snap } : s)) as unknown as DrumsRecipe['kit'],
	};
	return {
		...rc,
		synth: m.waves ? { ...rc.synth, waves: [...rc.synth.waves, ...m.waves] } : rc.synth,
		synthPattern: { ...rc.synthPattern, rhythms: [...rc.synthPattern.rhythms, ...(m.rhythms ?? [])], ...(m.turn ? { turn: m.turn } : {}) },
		bass: rc.bass && { ...rc.bass, rhythms: [...rc.bass.rhythms, ...(m.bassRhythms ?? [])], ...(m.bassTurn ? { turn: m.bassTurn } : {}) },
		drums,
		drift: m.strike ? { ...rc.drift, strike: m.strike } : rc.drift,
		...(m.intro ? { intro: m.intro } : {}),
		...(m.chop ? { chop: m.chop } : {}),
	};
}

// More in every flavour END

// Choosing START

/** What a die rolls: a machine's sound or pattern (Bass and Drums rest in some flavours) */
export type StylePart = 'synth' | 'bass' | 'drums' | 'drift';
export type Flavor = StyleName & FlavorRecipe;
const flavor = (f: StyleName): Flavor => ({ ...f, description: RECIPES[f.id]!.description, recipe: trimmedRecipe(f.id, withMore(f.id, withRows(f.id, RECIPES[f.id]!.recipe))) });
const hasPart = (f: Flavor, part: StylePart) => (part === 'bass' ? !!f.recipe.bass : part === 'drums' ? !!f.recipe.drums : true);
const pickOne = <T,>(list: readonly T[], r: () => number): T => list[Math.min(list.length - 1, Math.floor(r() * list.length))]!;

/** A flavour by its id (the audition's scripts) */
export function flavorById(id: string | null | undefined): Flavor | null {
	const f = STYLES.flatMap((s) => s.flavors).find((x) => x.id === id);
	return f ? flavor(f) : null;
}

/**
 * The flavour a machine's die rolls in: the one last rolled (Roll a song's, or the first die's),
 * so the song keeps its flavour, if it has the part; else one of the style's that has it, at
 * random. None for Any, or when no flavour of the style has the part: the die rolls as without
 * a style.
 */
export function flavorFor(styleId: string, flavorId: string, part: StylePart, r: () => number = Math.random): Flavor | null {
	const style = styleById(styleId);
	if (!style) return null;
	const all = style.flavors.map(flavor);
	const kept = all.find((f) => f.id === flavorId);
	if (kept && hasPart(kept, part)) return kept;
	const some = all.filter((f) => hasPart(f, part));
	return some.length ? pickOne(some, r) : null;
}

/** Roll a song's flavour: one of the style's, at random; none for Any */
export function rollFlavor(styleId: string, r: () => number = Math.random): Flavor | null {
	const style = styleById(styleId);
	return style ? flavor(pickOne(style.flavors, r)) : null;
}

// Choosing END
