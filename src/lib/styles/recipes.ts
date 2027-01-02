// src/lib/styles/recipes.ts
// The styles' flavours (the plan's item 64; docs/patterns.md, "Styles"): a recipe each (roll.ts
// says what one holds and rolls in it), by the flavour's id in styles.ts's STYLES. Written fresh
// in each genre's way: no real track's tune, no real game's music or name. A chunk of its own,
// loaded when a style is first picked (styles.ts's loadRecipes). Pure (no Vue).

import type { BassRecipe, ChopRecipe, DriftRecipe, DrumSlotRecipe, DrumsRecipe, Groove, Range, StyleRecipe, SynthPatternRecipe, SynthRecipe } from './roll';
import type { Wave } from '../../audio/waves';
import type { KitId } from '../../audio/drums';
import { ALL_STYLES, flavorsOf, styleById, STYLES, type StyleName } from './styles';
import type { AmbientRecipe } from '../patterns/songAmbience';
import { SONG_OWNS, SOON, type SongLayoutRecipe } from '../patterns/songParts';
import type { BassLine } from '../patterns/partKinds';

export * from './roll';
export { OPENINGS } from './openings';

// (`from`: the four flavours a Mash-up took its instruments from, by name)
export type FlavorRecipe = { description: string; recipe: StyleRecipe; from?: Record<StylePart, string> };

// A Drums slot: the sounds it picks from (one, evenly), its Tune, Decay and Level. Since item 68 the
// Crack (a snare with a sharp crack) is one of the snares in the flavours that want a crack:
// Outrun, Night drive, Industrial, Liquid, Neuro, Jungle, Synth-pop, Hyperpop, Trap, Dark trap,
// Boss battle (not the lo-fi ones, nor Witch house's slow, low snare)
const slot = (sounds: readonly KitId[], tune: [number, number], decay: [number, number], level: [number, number]): DrumSlotRecipe =>
	({ sounds, tune, decay, level });
const HATS16 = 'hlhlhlhlhlhlhlhl';
const HATS8 = 'h.h.h.h.h.h.h.h.';
const OFFBEAT = '..h...h...h...h.';
const FOUR = 'x...x...x...x...';
const BACKBEAT = '....x.......x...';

// Item 87's layouts (song.ts's SongLayoutRecipe: each time round the form, its bars a chord):
// chords of two bars, now and then four, in about 40 bars; a short song of 24 to 34; chords of four
// all through, for the fast ones
const TWO_BAR_CHORDS: SongLayoutRecipe = { speeds: [[2, 4, 2, 2], [2, 4, 2], [2, 4], [2, 2]], bars: [32, 48] };
// Fuzz's (item 95): the room it's all in, and the Synth's part, one of the guitar's long notes, its
// filter out of the way (the guitar has a speaker of its own)
const WASH: SynthRecipe['reverb'] = { chance: 1, mix: [0.42, 0.5], decay: [2.6, 3], tone: [0.3, 0.45] };
const LONG_NOTE = { attack: [2, 4], decay: [1200, 1600], cutoff: [10000, 12000], res: [0.5, 0.7] } satisfies Partial<SynthRecipe>;
const SHORT_SONG: SongLayoutRecipe = { speeds: [[2, 2, 2, 2], [2, 2, 2], [2, 2], [2, 1]], bars: [22, 34] };
const LONG_CHORDS: SongLayoutRecipe = { speeds: [[4, 4, 4, 4], [4, 4, 4], [4, 4]], bars: [44, 64] };
// Drum and bass's own new bass lines (item 119): "some sort of bass pattern that shows up in jungle songs that sounds
// silly" was the walk any style's song could have, root, 3rd, 5th, 6th, 5th on the beats
const LONG_LINES: readonly BassLine[] = ['deep', 'climb'];
// Slipstream's and Undertow's bass (item 94): one long, very low note at a time
const DEEP_BASS = { waves: ['saw'], sub: [0.9, 1], cutoff: [80, 150], res: [0, 0.1], env: [0, 0.4], decay: [1800, 2000], accent: [0.1, 0.3], slide: [140, 240] } satisfies Partial<BassRecipe>;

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
			sweep: 'boom', // (item 113, by ear)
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
			drift: { chance: 0.9, sounds: ['strings', 'haze', 'tide', 'strum'], own: { strum: { level: 0.189 } }, cutoff: [1200, 3000], progression: 'random' },
		} },
	'synthwave-night': { description: 'Darker and slower: a pulse wave breathing through its width on tape, a sub bass, a gated snare, a dark pad.',
		recipe: {
			pump: [0.55, 0.65], // (item 113, by ear)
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
			drift: { chance: 1, sounds: ['strings', 'haze'], own: { haze: { cutoff: 1700, level: 0.373 } }, cutoff: [2000, 4000], progression: 'random' },
		} },

	// House
	'house-deep': { description: 'Deep house: organ stabs on the off-beats, a round bass between the kicks, claps, open hats, everything but the drums pumping with the kick, a little swing.',
		recipe: {
			pump: [0.8, 0.9], // (item 105: a lot)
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
			sweep: 'boom',
			pump: [0.4, 0.5], // (a little)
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
	'trance-uplifting': { description: 'Uplifting trance: a wide supersaw arpeggio in sixteenths, a rolling bass between the kicks, a chopped pad, all of it pumping with the kick, a long build.',
		recipe: {
			sweep: 'boom', // (item 106, by ear)
			pump: [0.6, 0.7], // (the maintainer's yes, PR 228: between a lot and a little, so its fast arpeggio is still heard)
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
			sweep: ['both', 'boom'],
			pump: [0.65, 0.75],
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
	'dnb-liquid': { description: 'Liquid drum and bass: a fast two-step break, a long, wide bass that churns slowly, soft keys and strings over it.',
		recipe: {
			drummer: { style: 'rolling', kit: 'recorded', solos: ['open'] }, // (item 106, the maintainer's picks by ear, here and below; the solos item 113's)
			tempo: [170, 176], swing: [0, 0], scale: 'dorian', lines: LONG_LINES, forms: ['four', 'canon', 'climax', 'two'],
			synth: { waves: ['sine', 'organ', 'glass'], decay: [300, 700], cutoff: [1500, 4000], res: [0.5, 1],
				reverb: { chance: 1, mix: [0.25, 0.35], decay: [2, 3] },
				delay: { chance: 0.7, divisions: ['1/8.', '1/4'], mix: [0.2, 0.3], pingPong: 0.6 },
				tape: { chance: 0.3, age: [0.1, 0.3], wobble: [0.1, 0.3] } },
			synthPattern: { rhythms: ['x.....x...x.....', 'x.......x..x....', 'x..x......x.....', '..x...x.....x...'], notes: 'line', span: [0, 9], vel: [0.55, 0.75] },
			bass: { move: { sounds: ['churn'], speeds: ['2/1', '2/1', '1/1'], depth: [0.8, 0.95] }, waves: ['saw'], sub: [0.8, 1], cutoff: [100, 220], res: [0.1, 0.3], env: [0.5, 1.5], decay: [600, 1200], accent: [0.2, 0.4], slide: [80, 150],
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
	'dnb-jungle': { description: 'Jungle: a chopped break with ghost snares and rolls, a deep bass that wobbles, dub organ stabs echoing on the off-beats.',
		recipe: {
			drummer: { style: 'breaks', kit: 'recorded', solos: ['open', 'round'] },
			sweep: ['both', 'boom'], // (item 113, by ear, here and below)
			tempo: [160, 168], swing: [0, 0], scale: 'dorian', lines: LONG_LINES, forms: ['two', 'four', 'call'],
			synth: { waves: ['organ', 'hollow'], decay: [100, 220], cutoff: [1500, 4000], res: [0.5, 1.5],
				reverb: { chance: 0.8, mix: [0.2, 0.3], decay: [1.5, 2.5] },
				delay: { chance: 0.8, divisions: ['1/8.', '1/4'], mix: [0.25, 0.35] } },
			synthPattern: { rhythms: ['..x...x...x...x.', '......x.......x.', '..x.....x.x.....'], notes: 'root', degrees: [7, 4, 2], vel: [0.6, 0.8] },
			bass: { move: { sounds: ['wobble'], speeds: ['1/2'], depth: [0.7, 0.85] }, waves: ['saw'], sub: [0.9, 1], cutoff: [90, 160], res: [0.3, 0.45], env: [0.3, 0.8], decay: [400, 900], accent: [0.2, 0.4], slide: [80, 140],
				rhythms: ['x-----x-..x-----', 'x-------x--s-x--', 'x--x------x-----'] },
			drums: { kit: [slot(['kick', 'round'], [0, 3], [0.4, 0.7], [0.85, 1]), slot(['snare', 'crack'], [1, 4], [0.4, 0.7], [0.75, 0.9]),
				slot(['conga', 'tom', 'wood'], [-2, 3], [0.3, 0.6], [0.4, 0.6]), slot(['closed', 'shaker'], [0, 2], [0.1, 0.3], [0.35, 0.5])],
				grooves: [{ k: 'x.........x..x..', s: '....x..g.g..x..g', p: '..l.....l...l...', h: 'h2h.h.h.h2h.h.h.' },
					{ k: 'x.x.......x.....', s: '....x.......x2..', p: '.....l.....l....', h: 'hlhlhlh2hlhlhlhl' },
					{ k: 'x.........x.x...', s: '....x..x.g..x...', p: '', h: 'h.hlh.hlh.hlh.h3' }] },
			drift: { chance: 0.7, sounds: ['haze', 'strings'], progression: 'random' },
		} },

	// Glitch (IDM & glitch until item 76)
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

	// Synth-pop & hyperpop (until item 76; now Synthwave & synth-pop and Glitch)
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
			drift: { chance: 0.8, sounds: ['strings', 'pump'], own: { pump: { cutoff: 2600, level: 0.316 } }, cutoff: [2500, 5000], progression: 'random' },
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
			drummer: { style: 'dusty', kit: 'recorded', solos: ['open', 'round'] },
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
	'game-boss': { description: 'The final fight: a driving minor riff in sixteenths, a pounding bass, a double kick, crashes, the drive on.',
		recipe: {
			tempo: [150, 168], swing: [0, 0], scale: 'naturalMinor', forms: ['andalusian', 'minorloop', 'four', 'cadence'],
			synth: { waves: ['sawtooth', 'square'], decay: [100, 200], cutoff: [2000, 5000], res: [1, 2.5],
				unison: { chance: 0.5, voices: [2], detune: [8, 14], spread: [40, 60] },
				drive: { chance: 0.7, amount: [0.25, 0.4], mix: [0.2, 0.3], crush: 0.3 },
				reverb: { chance: 0.5, mix: [0.1, 0.2], decay: [1, 2] } },
			synthPattern: { rhythms: ['xxxxxxxxxxxxxxxx', 'x.xxx.xxx.xxx.xx', 'xx.xx.xx.xx.xx.x'], notes: 'riff', degrees: [0, 7, 1, 3, 4, 5], vel: [0.6, 0.8] },
			// (item 113, by ear: its gain is what it was heard at, 1.67 × the plain saw's)
			bass: { move: { sounds: ['churn'], speeds: ['1/1'], depth: [0.85, 0.95] }, gain: 1.67, waves: ['saw'], sub: [0.5, 0.8], cutoff: [250, 500], res: [0.3, 0.5], env: [1.5, 2.5], decay: [190, 250], accent: [0.3, 0.5], slide: [30, 60],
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
	// (in Ambient since item 87, as it was but for two things the song the maintainer liked had: Drift in every
	// song, as Ambient's others, not in half; and a chord two bars long, as any slow song's, where theirs are four)
	'beach-dub': { description: 'Dub: a slow one drop under echoes that go on and on, a deep sub, stabs vanishing into the reverb, Drift\'s long chords under them, the mix braking at each change.',
		recipe: {
			tempo: [66, 78], swing: [0.05, 0.15], scale: 'naturalMinor', forms: ['two', 'minorloop', 'four'], layout: SOON,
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
			drift: { chance: 1, sounds: ['tide', 'haze'], cutoff: [500, 1200], progression: 'random' },
		} },

	// Boss battle (item 76): Chip boss (Chiptune made a minor boss fight), Final boss
	'game-final': { description: 'Final boss: an epic half-time march, a wide saw riff on the darkest notes, toms, crashes, strings struck every bar.',
		recipe: {
			sweep: ['both', 'boom'],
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

	// Item 87's: the kinds the musician of the review after PR 206 wrote, for the maintainer to hear
	// (scripts/audition-kinds-87). Their rows, turns, Chop and intros are in the recipe itself
	'horror-soundtrack': { description: 'Soundtrack: almost nothing, very slowly growing into something huge: strings swelling, one deep note, a drum far away, wind all through.',
		recipe: {
			tempo: [54, 66], swing: [0, 0], scale: 'naturalMinor', scales: ['harmonicMinor'], forms: ['swell'],
			synth: { waves: ['organ', 'hollow'], attack: [80, 250], decay: [1200, 2000], cutoff: [900, 2400], res: [0.5, 1],
				unison: { chance: 0.5, voices: [2, 3], detune: [6, 14], spread: [40, 80] },
				lfo: { chance: 0.6, target: 'filter', depth: [300, 800], divisions: ['4/1', '2/1'] },
				reverb: { chance: 1, mix: [0.42, 0.5], decay: [3, 3], reverse: 0.7 } },
			synthPattern: { rhythms: ['x.........x.....', 'x.......x.......', 'x...........x...', 'x.....x.....x...'], notes: 'riff', degrees: [4, 5, 2, 7, 5], vel: [0.45, 0.65] },
			bass: { gain: 0.8, waves: ['saw'], sub: [0.95, 1], cutoff: [60, 100], res: [0, 0.1], env: [0, 0.2], decay: [2000, 2000], accent: [0.1, 0.2], slide: [200, 300],
				rhythms: ['x---------------'], vel: [0.6, 0.7] },
			drums: { kit: [slot(['sub', 'round'], [-7, -4], [0.9, 1], [0.85, 1]), slot(['tom'], [-6, -3], [0.8, 1], [0.6, 0.75]),
				slot(['tom'], [-12, -9], [0.9, 1], [0.7, 0.85]), slot(['sizzle', 'crash'], [-5, -2], [1, 1], [0.3, 0.4])],
				grooves: [{ k: 'x...............', s: '............x.x.', p: 'x.....l...h.....', h: 'e...............' },
					{ k: 'o.......u.......', s: '...........h..x.', p: 'x.......l.l.....', h: 'e...............' },
					{ k: 'x.........u.....', s: '......h.......h.', p: 'x...l...x...l...', h: 'c...............' }] },
			drift: { chance: 1, sounds: ['strings', 'tide'], cutoff: [600, 1800], more: { attack: 3, release: 3 }, progression: 'random',
				motion: { shape: 'sweep', rates: [8, 16], depth: [0.4, 0.6] } },
			intro: { chance: 1, sounds: [null] },
			ambient: { chance: 1, through: 1, sounds: [['wind']] },
		} },
	'horror-dungeon': { description: 'Dungeon: a slow march down the stairs, an old organ tune on worn tape, low strings, a big stone room.',
		recipe: {
			tempo: [62, 80], swing: [0, 0], scale: 'naturalMinor', scales: ['dorian', 'harmonicMinor', 'phrygian'], keeps: ['bass', 'beat'], forms: ['andalusian', 'minorloop', 'aaba', 'canon'],
			synth: { waves: ['organ', 'square', 'hollow'], attack: [5, 20], decay: [450, 900], cutoff: [1000, 2600], res: [0.5, 1.5],
				tape: { chance: 1, age: [0.4, 0.65], wobble: [0.3, 0.5], vinyl: 0.3 },
				reverb: { chance: 1, mix: [0.35, 0.45], decay: [2.5, 3] } },
			synthPattern: { rhythms: ['x...x.x.x...x...', 'x..x..x.x...x...', 'x...x...x.x.x...', 'x.x.x...x...x.x.'], notes: 'arp', vel: [0.7, 0.9],
				arps: [[0, 2, 1, 0, 4, 2], [4, 3, 2, 0, 1, 2], [0, 4, 3, 2, 3, 1], [7, 6, 4, 5, 3, 4], [2, 3, 4, 2, 0, 1], [0, 1, 2, 4, 5, 4]] },
			bass: { gain: 0.7, waves: ['saw', 'square'], sub: [0.5, 0.8], cutoff: [180, 400], res: [0, 0.2], env: [0.2, 0.8], decay: [350, 700], accent: [0.2, 0.4], slide: [60, 120],
				rhythms: ['x...f...x...f...', 'x...f...x...o...', 'x-..f-..x-..l-..'], vel: [0.65, 0.8] },
			drums: { gain: 0.8, kit: [slot(['round', 'kick'], [-5, -2], [0.7, 1], [0.8, 0.95]), slot(['snare'], [-7, -4], [0.5, 0.8], [0.3, 0.45]),
				slot(['tom'], [-6, -2], [0.6, 0.9], [0.55, 0.7]), slot(['shaker'], [-4, -1], [0.2, 0.4], [0.15, 0.25])],
				grooves: [{ k: 'x.......x.......', s: '', p: '....l.....l.l.l.', h: '' }, { k: 'x.......x.....x.', s: '....l..g....l.gg', p: '....h.......h...', h: '' },
					{ k: 'x...x...x...x...', s: '......g.......g.', p: '..........l.l.l.', h: '' }] },
			drift: { chance: 1, sounds: ['strings', 'haze'], cutoff: [500, 1400], more: { octave: -1 }, progression: 'random', motion: { shape: 'wander', rates: [8], depth: [0.2, 0.35] } },
			intro: { chance: 0.7 },
			ambient: { chance: 0.5, sounds: [['wind'], ['rain']] },
		} },
	'daydream-pop': { description: 'Dream pop: a plain, steady beat, the bass in eighths, ringing arpeggios bouncing from side to side, wide strings behind.',
		recipe: {
			drummer: { style: 'steady', kit: 'made' },
			tempo: [96, 112], swing: [0, 0], scale: 'major', scales: ['mixolydian'], forms: ['four', 'doowop', 'aaba', 'canon', 'three'],
			synth: { waves: ['triangle', 'triangle', 'glass'], attack: [2, 8], decay: [250, 400], cutoff: [2500, 6000], res: [0.5, 1],
				unison: { chance: 1, voices: [2, 3], detune: [6, 14], spread: [50, 90] },
				delay: { chance: 1, divisions: ['1/8.'], mix: [0.28, 0.38], pingPong: 1 },
				reverb: { chance: 1, mix: [0.32, 0.42], decay: [2.5, 3] },
				tape: { chance: 0.3, age: [0.1, 0.25], wobble: [0.1, 0.25] } },
			synthPattern: { rhythms: ['x.x.x.x.x.x.x.x.', 'x.xxx.x.x.xxx.x.', 'x.x.x.xxx.x.x.x.', 'xx.xx.x.xx.xx.x.'], notes: 'arp', vel: [0.65, 0.85], turn: 0.4,
				arps: [[0, 4, 7, 9], [0, 2, 4, 7, 4, 2], [0, 4, 8, 7], [7, 4, 2, 4], [0, 4, 7, 11], [4, 7, 9, 7]] },
			bass: { waves: ['saw'], sub: [0.4, 0.7], cutoff: [250, 600], res: [0.1, 0.25], env: [0.5, 1.5], decay: [180, 320], accent: [0.2, 0.4], slide: [40, 80],
				rhythms: ['x.x.x.x.x.x.x.x.', 'x.x.x.x.x.x.x.f.', 'x.x.x.x.f.f.x.x.', 'x.x.x.x.x.x.t.f.'], vel: [0.65, 0.85], turn: 0.3 },
			drums: { gain: 0.8, kit: [slot(['kick'], [-2, 1], [0.6, 0.9], [0.8, 0.95]), slot(['snare'], [-2, 1], [0.6, 0.9], [0.65, 0.8]),
				slot(['shaker'], [-1, 2], [0.3, 0.5], [0.2, 0.32]), slot(['closed'], [0, 2], [0.1, 0.25], [0.3, 0.42])],
				grooves: [{ k: 'x.......x.x.....', s: BACKBEAT, p: OFFBEAT.replaceAll('h', 'l'), h: 'h.l.h.l.h.l.h.l.' }, { k: 'x.....x.x.......', s: BACKBEAT, p: '', h: HATS8 },
					{ k: 'x.......xx......', s: BACKBEAT, p: 'l.l.l.l.l.l.l.l.', h: 'h...h...h...h...' }] },
			drift: { chance: 1, sounds: ['strings', 'haze'], cutoff: [1400, 3200], progression: 'random', motion: { shape: 'swell', rates: [4], depth: [0.3, 0.5] } },
			intro: { chance: 0.7, kinds: ['tune', 'building'] },
			ambient: { chance: 0.3, sounds: [['waves']] },
		} },
	'daydream-gaze': { description: 'Gaze: the soft end of shoegaze: one blurred wall of sound, a chord strummed over and over into a long reverb, strings inside it, a plain rock beat far behind.',
		recipe: {
			drummer: { style: 'heavy', kit: 'recorded', level: 0.14, solos: ['open'] }, // (far behind the wall, as its drums are)
			tempo: [84, 104], swing: [0, 0], scale: 'major', scales: ['mixolydian'], forms: ['four', 'rock', 'three', 'canon'],
			// The wall: the Synth strums an open chord on a guitar's own notes (the root, its fifth, the octave,
			// a ninth or a tenth on top), each note ringing over the next six or so, all through one warm overdrive
			// (its Drive low: the pedal adds 20 dB to a quiet note at a third of the way up, so the pads would
			// have to be near silent)
			synth: { waves: ['sawtooth'], attack: [18, 40], decay: [1200, 1600], cutoff: [900, 1900], res: [0.5, 0.7],
				unison: { chance: 1, voices: [3], detune: [8, 14], spread: [80, 100] },
				lfo: { chance: 1, target: 'pitch', depth: [4, 9], divisions: ['2/1', '1/1'] },
				drive: { chance: 1, amount: [0.1, 0.16], mix: [0.35, 0.5], tone: [1600, 2800] },
				reverb: { chance: 1, mix: [0.45, 0.5], decay: [3, 3], tone: [0.25, 0.4] },
				tape: { chance: 0.5, age: [0.2, 0.35], wobble: [0.1, 0.2] } },
			synthPattern: { rhythms: ['x.xxx.xxx.xxx.xx', 'x.xxx.x.x.xxx.x.', 'xxx.xxx.xxx.xxx.'], gain: 0.68, notes: 'arp', octave: -1, vel: [0.6, 0.75],
				arps: [[0, 4, 7, 11, 7, 4], [0, 7, 4, 11, 8, 7], [0, 4, 9, 7, 11, 9], [0, 4, 7, 9, 11, 14, 11, 9]] },
			bass: { gain: 0.44, waves: ['saw'], sub: [0.5, 0.8], cutoff: [250, 500], res: [0, 0.1], env: [0, 0.6], decay: [220, 380], accent: [0.2, 0.4], slide: [40, 80],
				rhythms: ['x.x.x.x.x.x.x.x.', 'x.x.x.x.x.x.f.f.', 'x.xxx.x.x.xxx.x.'], vel: [0.7, 0.85] },
			drums: { gain: 0.23, kit: [slot(['kick'], [-3, 0], [0.7, 1], [0.85, 1]), slot(['snare'], [-4, -1], [0.7, 1], [0.75, 0.9]),
				slot(['tom'], [-5, -1], [0.5, 0.8], [0.55, 0.7]), slot(['closed', 'shaker'], [-3, 0], [0.3, 0.5], [0.25, 0.38])],
				grooves: [{ k: 'x.....x.x.......', s: BACKBEAT, p: '..........eeeee.', h: HATS8 }, { k: 'x.......x.x.....', s: BACKBEAT, p: '', h: 'h.l.h.l.h.l.h.l.' },
					{ k: 'x..x....x.x.....', s: BACKBEAT, p: '............eeee', h: 'x...x...x...x...' }] },
			drift: { chance: 1, sounds: ['strings', 'haze', 'strum'], own: { strum: { level: 0.186 } }, cutoff: [1100, 2200], more: { particle: 0, spread: 1 }, progression: 'random', motion: { shape: 'swell', rates: [4], depth: [0.2, 0.35] } },
			intro: { chance: 0.6, kinds: ['tune', 'building'] },
			ambient: { chance: 0.2, sounds: [['waves'], ['rain']] },
		} },
	// Fuzz (item 95), the heavy end of shoegaze, on the app's guitar (src/audio/guitar.ts): Drift strums, the
	// Synth holds one long note over it. Three versions, all picked by ear.
	// The strummed wall with the arm, mid tempo, big plain drums, the voice over it slow and singing
	'daydream-fuzz': { description: 'Fuzz: a strummed wall of guitar that sags and comes back, big plain drums, one long singing note over it.',
		recipe: {
			drummer: { style: 'heavy', kit: 'recorded', solos: ['open'] },
			tempo: [88, 102], swing: [0, 0], scale: 'major', scales: ['mixolydian', 'naturalMinor'], keeps: ['bass', 'beat', 'tune'], forms: ['four', 'rock', 'three', 'canon', 'climax'],
			synth: { waves: ['gtr-sing'], ...LONG_NOTE, delay: { chance: 0.5, divisions: ['1/4'], mix: [0.1, 0.16], pingPong: 1 }, reverb: WASH, tape: { chance: 0.5, age: [0.12, 0.2], wobble: [0.15, 0.3] } },
			synthPattern: { gain: 0.8, octave: 1, rhythms: ['x.......x.......', 'x...........x...', 'x.....x.........', 'x.......x...x...'], notes: 'line', span: [0, 7], vel: [0.7, 0.85], slides: [1, 2] },
			bass: { gain: 1, waves: ['saw'], sub: [0.7, 1], cutoff: [400, 800], res: [0, 0.1], env: [0, 0.6], decay: [450, 700], accent: [0.2, 0.4], slide: [40, 80],
				rhythms: ['x.x.x.x.x.x.x.x.', 'x.x.x.x.x.x.f.f.', 'x.xxx.x.x.xxx.x.'], vel: [0.75, 0.88] },
			drums: { gain: 1, kit: [slot(['kick'], [-3, 0], [0.7, 1], [0.9, 1]), slot(['snare'], [-4, -1], [0.7, 1], [0.8, 0.95]), slot(['tom'], [-5, -1], [0.5, 0.8], [0.55, 0.7]), slot(['closed', 'shaker'], [-3, 0], [0.3, 0.5], [0.28, 0.4])],
				grooves: [{ k: 'x.....x.x.x.....', s: BACKBEAT, p: '..............ee', h: 'h.l.h.l.h.l.h.l.' }, { k: 'x.......x.x.....', s: BACKBEAT, p: '', h: 'h.h.h.h.h.h.h.h.' }, { k: 'x..x....x.x.....', s: BACKBEAT, p: '............eeee', h: 'x...x...x...x...' }] },
			drift: { chance: 1, sounds: ['strum'], progression: 'random' },
			intro: { chance: 0.6, kinds: ['tune', 'building'] },
		} },
	// Slow and heavy, the wall breathing in backwards, the voice low
	'daydream-fuzz-heavy': { description: 'Fuzz: slow and heavy, each chord swelling out of nothing like a tape run backwards, one low note howling over it.',
		recipe: {
			drummer: { style: 'heavy', kit: 'recorded', solos: ['open'] },
			tempo: [64, 76], swing: [0, 0], scale: 'naturalMinor', scales: ['dorian', 'major'], keeps: ['bass', 'beat'], forms: ['minorloop', 'four', 'two', 'climax'],
			synth: { waves: ['gtr-howl'], ...LONG_NOTE, reverb: WASH, tape: { chance: 0.4, age: [0.15, 0.25], wobble: [0.1, 0.25] } },
			synthPattern: { gain: 0.8, rhythms: ['x...............', 'x.......x.......', 'x.........x.....'], notes: 'line', span: [2, 9], vel: [0.7, 0.85], slides: [1, 1] },
			bass: { gain: 1, waves: ['saw'], sub: [0.6, 0.9], cutoff: [220, 420], res: [0, 0.1], env: [0, 0.5], decay: [700, 1100], accent: [0.2, 0.4], slide: [60, 120],
				rhythms: ['x---x---x---x---', 'x-------x---f---', 'x---x---x---f---'], vel: [0.75, 0.88] },
			drums: { gain: 1, kit: [slot(['kick'], [-5, -2], [0.9, 1.2], [0.95, 1]), slot(['snare'], [-6, -3], [0.9, 1.2], [0.85, 1]), slot(['tom'], [-7, -3], [0.7, 1], [0.6, 0.75]), slot(['open', 'closed'], [-4, -1], [0.5, 0.8], [0.22, 0.32])],
				grooves: [{ k: 'x.....x...x.....', s: BACKBEAT, p: '', h: 'x...x...x...x...' }, { k: 'x..x......x.....', s: BACKBEAT, p: '.............eee', h: 'x...x...x...x...' }, { k: 'x.......x.x.....', s: BACKBEAT, p: '..........e.....', h: 'x.l.x.l.x.l.x.l.' }] },
			drift: { chance: 1, sounds: ['reverse'], progression: 'random' },
			intro: { chance: 0.6, kinds: ['tune', 'building'] },
		} },
	// Fast and bright, brushed sixteenths, a beat that never lets up
	'daydream-fuzz-bright': { description: 'Fuzz: fast and bright, sixteenths brushed until they blur, a beat that never lets up, a clear note that blooms over the top.',
		recipe: {
			drummer: { style: 'steady', kit: 'recorded', solos: ['open'] }, // (fast: the heavy one's slow hand would drag)
			tempo: [116, 130], swing: [0, 0], scale: 'major', scales: ['mixolydian', 'lydian'], keeps: ['bass', 'beat', 'tune'], forms: ['four', 'canon', 'rock', 'aaba', 'climax'],
			synth: { waves: ['gtr-clear'], ...LONG_NOTE, delay: { chance: 1, divisions: ['1/8.', '1/4'], mix: [0.12, 0.2], pingPong: 1 }, reverb: WASH },
			synthPattern: { gain: 0.9, octave: 1, rhythms: ['x.......x.......', 'x.....x.....x...', 'x...x.......x...', 'x...........x...'], notes: 'line', span: [0, 9], vel: [0.65, 0.8], slides: [0, 1] },
			bass: { gain: 1, waves: ['saw'], sub: [0.7, 1], cutoff: [450, 900], res: [0, 0.1], env: [0, 0.6], decay: [380, 600], accent: [0.2, 0.4], slide: [40, 80],
				rhythms: ['x.x.x.x.x.x.x.x.', 'x.x.x.x.x.x.f.f.', 'x.x.x.f.x.x.x.f.'], vel: [0.75, 0.88] },
			drums: { gain: 1, kit: [slot(['kick'], [-1, 2], [0.6, 0.9], [0.9, 1]), slot(['snare'], [-2, 1], [0.6, 0.9], [0.75, 0.9]), slot(['shaker'], [-1, 2], [0.3, 0.5], [0.22, 0.34]), slot(['closed'], [-1, 1], [0.2, 0.4], [0.32, 0.45])],
				grooves: [{ k: 'x...x.x.x...x.x.', s: BACKBEAT, p: 'l.l.l.l.l.l.l.l.', h: 'h.l.h.l.h.l.h.l.' }, { k: 'x.x...x.x.x...x.', s: BACKBEAT, p: '', h: 'hlhlhlhlhlhlhlhl' }, { k: 'x.......x.x.....', s: BACKBEAT, p: '..l...l...l...l.', h: 'h.h.h.h.h.h.h.h.' }] },
			drift: { chance: 1, sounds: ['shimmer'], progression: 'random' },
			intro: { chance: 0.6, kinds: ['tune', 'building'] },
		} },
	'lofi-noir': { description: 'Noir: trip hop at night, slower and darker: a round sub, a trembling organ, a dusty beat, rain on the street all through.',
		recipe: {
			drummer: { style: 'dusty', kit: 'recorded', level: 0.59, solos: ['open', 'round'] },
			tempo: [66, 78], swing: [0.04, 0.1], scale: 'naturalMinor', scales: ['dorian'], keeps: ['bass'], forms: ['two', 'minorloop', 'andalusian', 'blues'],
			synth: { waves: ['organ', 'hollow'], attack: [3, 10], decay: [700, 1300], cutoff: [900, 2200], res: [0.5, 1.2],
				lfo: { chance: 1, target: 'amp', depth: [45, 75], divisions: ['1/8'] },
				reverb: { chance: 1, mix: [0.25, 0.35], decay: [2, 2.6] },
				delay: { chance: 0.3, divisions: ['1/4'], mix: [0.15, 0.22] },
				tape: { chance: 1, age: [0.35, 0.55], wobble: [0.2, 0.4], vinyl: 1 } },
			synthPattern: { rhythms: ['x.......x..x....', 'x.....x...x.....', 'x..x......x.....', 'x.........x..x..'], notes: 'line', span: [-2, 7], vel: [0.5, 0.7] },
			bass: { waves: ['saw'], sub: [0.9, 1], cutoff: [90, 160], res: [0, 0.15], env: [0.2, 0.6], decay: [700, 1200], accent: [0.2, 0.4], slide: [90, 160],
				rhythms: ['x-----..f.x-....', 'x---..x-..f-x---', 'x------.x..x-...', 'x-----.o-~x-....'], vel: [0.7, 0.85], turn: 0.4 },
			drums: { kit: [slot(['kick', 'round'], [-4, -1], [0.7, 1], [0.85, 1]), slot(['snare'], [-5, -2], [0.6, 0.9], [0.8, 0.9]),
				slot(['rim'], [-3, 0], [0.3, 0.6], [0.35, 0.5]), slot(['closed'], [-2, 1], [0.1, 0.3], [0.3, 0.42])],
				grooves: [{ k: 'x.........x..x..', s: '....x..g.g..x..g', p: '..........l.....', h: 'l.l.l.l.l.l.l.l.' }, { k: 'x......x..x.....', s: '....x..g....x.g.', p: '......l.......l.', h: 'h.l.h.l.h.l.hll.' },
					{ k: 'x..x......x.....', s: '....x....g..x..g', p: '.......l........', h: 'l.l.l.l.l.l.l.l.' }],
				chances: [{ row: 'hat', count: [1, 2], pct: 75 }] },
			drift: { chance: 1, sounds: ['strings', 'tide'], cutoff: [500, 1300], more: { octave: -1 }, progression: 'random', motion: { shape: 'wander', rates: [8], depth: [0.2, 0.3] } },
			intro: { chance: 0.9, kinds: ['tune', 'beat'], sounds: ['radio', 'radio', 'vinyl'] },
			chop: { chance: 0.5, cut: ['off'], fill: ['brake'], every: ['change'], depth: [0.9, 1] },
			ambient: { chance: 1, through: 1, sounds: [['rain']] },
		} },
	'trap-drag': { description: 'Drag: witch house slowed down again, a tape running out of power: a low, bending synth, an endless sub, one big clap a bar.',
		recipe: {
			tempo: [54, 64], swing: [0, 0], scale: 'naturalMinor', keeps: ['bass', 'beat'], forms: ['two', 'minorloop', 'andalusian'],
			synth: { waves: ['sawtooth', 'hollow'], attack: [10, 40], decay: [900, 1600], cutoff: [450, 1100], res: [0.5, 2],
				lfo: { chance: 1, target: 'pitch', depth: [14, 32], divisions: ['1/1', '2/1'] },
				tape: { chance: 1, age: [0.5, 0.7], wobble: [0.65, 0.9], vinyl: 1 },
				reverb: { chance: 1, mix: [0.35, 0.45], decay: [2.5, 3], reverse: 1 },
				delay: { chance: 0.3, divisions: ['1/4'], mix: [0.15, 0.25] } },
			synthPattern: { rhythms: ['x.....x...x.....', 'x.......x.......', 'x.....x.....x...', 'x.........x.....'], notes: 'line', span: [-4, 3], octave: -1, vel: [0.5, 0.7], slides: [1, 1] },
			bass: { gain: 0.7, waves: ['saw'], sub: [0.95, 1], cutoff: [70, 120], res: [0, 0.1], env: [0, 0.3], decay: [1800, 2000], accent: [0.2, 0.4], slide: [150, 280],
				rhythms: ['x-------l-~x----', 'x---------~o~x--', 'x---------------', 'x-----x-----~l--'], turn: 0.3 },
			drums: { kit: [slot(['sub', 'round'], [-8, -5], [0.9, 1], [0.9, 1]), slot(['snare'], [-8, -5], [0.8, 1], [0.7, 0.85]),
				slot(['clap'], [-7, -4], [0.8, 1], [0.6, 0.75]), slot(['closed'], [-5, -1], [0.15, 0.35], [0.28, 0.4])],
				grooves: [{ k: 'x.....x...x.....', s: '........x.......', p: '........x.......', h: 'l...l...l...l.2.' }, { k: 'x.........x.....', s: '........x.......', p: '........x.......', h: 'h...l...h...l.l.' },
					{ k: 'x.....x.........', s: '........x.......', p: '........x.....e.', h: 'l.l.l.l.l.l.l.3.' }] },
			drift: { chance: 1, sounds: ['haze', 'tide', 'reverse'], own: { tide: { cutoff: 600, level: 0.236 }, reverse: { level: 0.131 } }, cutoff: [350, 900], more: { octave: -1 }, progression: 'random' },
			intro: { chance: 1, kinds: ['tune', 'beat'], sounds: ['radio', 'vinyl'] },
			chop: { chance: 0.7, cut: ['off'], fill: ['brake'], every: ['change'], depth: [1, 1], most: 3 },
			ambient: { chance: 0.8, sounds: [['rain'], ['wind']] },
		} },
	// Softer witch house (item 91): two of six heard beside today's, which stays as it is. No bell or metal
	// in either: round or low, blurred waves, no FM, drive or crush, a shaker for a hat, no crash (nor a drop,
	// which would put one on a cell). The tape is a young one: its hiss doesn't get quieter with a quiet song
	'trap-swoon': { description: 'Swoon: witch house as a love song slowed right down: a wide, sighing voice that slides from note to note, chords that breathe with the kick.',
		recipe: {
			tempo: [60, 72], swing: [0, 0], scale: 'dorian', scales: ['naturalMinor', 'mixolydian'], forms: ['four', 'canon', 'climax', 'two', 'doowop'], layout: TWO_BAR_CHORDS, soft: true,
			synth: { waves: ['triangle', 'hollow', 'sine'], attack: [20, 55], decay: [700, 1300], cutoff: [1200, 2600], res: [0.5, 0.8],
				unison: { chance: 1, voices: [2, 3], detune: [8, 14], spread: [70, 100] },
				lfo: { chance: 1, target: 'pitch', depth: [5, 11], divisions: ['1/4', '1/2'] },
				reverb: { chance: 1, mix: [0.35, 0.45], decay: [2.5, 3], tone: [0.3, 0.5], reverse: 0.6 },
				delay: { chance: 0.7, divisions: ['1/4', '1/8.'], mix: [0.15, 0.25], pingPong: 0.6 },
				tape: { chance: 0.7, age: [0.18, 0.28], wobble: [0.3, 0.5] } },
			synthPattern: { gain: 1, rhythms: ['x..xx...x..xx...', 'x.xx....x..xx...', 'x..xx.....x.xx..', '..x.xx....x.xx..', 'xx....x.xx....x.'], notes: 'arp', vel: [0.5, 0.7], slides: [3, 4],
				arps: [[7, 8, 7, 4, 5, 4], [4, 5, 4, 2, 3, 2], [2, 4, 3, 1, 2, 0], [7, 6, 4, 6, 5, 2], [4, 7, 6, 4, 5, 4], [9, 8, 7, 6, 5, 4], [0, 2, 4, 4, 3, 2], [4, 3, 2, 6, 5, 4]] },
			bass: { gain: 0.38, waves: ['saw'], sub: [0.9, 1], cutoff: [80, 140], res: [0, 0.1], env: [0, 0.4], decay: [1500, 2000], accent: [0.15, 0.3], slide: [120, 220],
				rhythms: ['x-------..x-----', 'x-----x-~f------', 'x---------~o~x--', 'x-------x---f---'], turn: 0.3 },
			drums: { gain: 0.5, kit: [slot(['sub', 'round'], [-4, -1], [0.7, 1], [0.8, 0.95]), slot(['clap', 'snare'], [-6, -3], [0.7, 1], [0.5, 0.65]),
				slot(['conga'], [-6, -2], [0.4, 0.7], [0.3, 0.42]), slot(['shaker'], [-3, 0], [0.2, 0.4], [0.22, 0.34])],
				grooves: [{ k: 'x.........x.....', s: '........x.......', p: '...l..l......l..', h: '..l...l...l...l.' }, { k: 'x.....x...x.....', s: '........x.......', p: '', h: 'l.l.l.l.l.l.l.l.' }, { k: 'x..x......x.....', s: '........x.......', p: '.....l.......l..', h: '....l.......l...' }] },
			drift: { chance: 1, sounds: ['strings', 'haze'], cutoff: [900, 2000], progression: 'random', pulse: { mode: 'duck', depth: [0.6, 0.8] } },
			intro: { chance: 0.6, kinds: ['tune'] },
			ambient: { chance: 0.4, sounds: [['rain'], ['waves']] },
		} },
	'trap-slowrave': { description: 'Slow rave: witch house from a club anthem played at half speed: its running arpeggio low and blurred, big soft chords, a heavy half-time beat.',
		recipe: {
			pump: [0.8, 0.9], // (a lot)
			tempo: [68, 80], swing: [0, 0], scale: 'naturalMinor', scales: ['dorian'], forms: ['four', 'minorloop', 'canon', 'climax'], layout: TWO_BAR_CHORDS,
			synth: { waves: ['sawtooth', 'triangle', 'hollow'], attack: [6, 16], decay: [260, 480], cutoff: [900, 1700], res: [0.5, 1],
				unison: { chance: 1, voices: [3], detune: [10, 16], spread: [70, 100] },
				lfo: { chance: 1, target: 'filter', depth: [250, 600], divisions: ['4/1', '2/1'] },
				reverb: { chance: 1, mix: [0.3, 0.4], decay: [2.4, 3], tone: [0.2, 0.4], reverse: 0.3 },
				delay: { chance: 0.7, divisions: ['1/8.'], mix: [0.15, 0.25], pingPong: 1 },
				tape: { chance: 0.8, age: [0.18, 0.28], wobble: [0.3, 0.5] } },
			synthPattern: { gain: 1, rhythms: ['x.xxx.xxx.xxx.xx', 'xx.xx.xx.xx.xx.x', 'x.x.x.x.x.x.x.x.', 'x.xx.xx.x.xx.xx.'], notes: 'arp', octave: -1, vel: [0.6, 0.8], accents: 'beats',
				arps: [[0, 4, 7, 9], [0, 2, 4, 7, 4, 2], [7, 4, 2, 0, 2, 4], [0, 7, 4, 9, 7, 4], [0, 4, 7, 4, 9, 7, 11, 9]] },
			bass: { gain: 0.48, waves: ['saw'], sub: [0.9, 1], cutoff: [80, 140], res: [0, 0.1], env: [0, 0.4], decay: [1000, 1600], accent: [0.15, 0.3], slide: [120, 220],
				rhythms: ['x-----x-..x-----', 'x---..x---..x---', 'x-------x-x-----', '..x-..x-..x-..x-'] },
			drums: { gain: 0.46, kit: [slot(['sub', 'round'], [-3, 0], [0.7, 1], [0.85, 1]), slot(['clap'], [-4, -1], [0.7, 1], [0.6, 0.75]),
				slot(['tom'], [-8, -4], [0.6, 0.9], [0.4, 0.55]), slot(['shaker'], [-6, -3], [0.1, 0.25], [0.22, 0.32])],
				grooves: [{ k: 'x.......x.x.....', s: '........x.......', p: '............l.l.', h: '..h...h...h...h.' }, { k: 'x..x......x.....', s: '........x.......', p: '', h: 'l.h.l.h.l.h.l.h.' }, { k: 'x.....x...x.....', s: '........x.......', p: '..............ee', h: 'h.l.h.l.h.l.h.l.' }] },
			drift: { chance: 1, sounds: ['strings', 'tide'], cutoff: [700, 1600], progression: 'random', pulse: { mode: 'duck', depth: [0.4, 0.6] } },
			intro: { chance: 0.7, kinds: ['tune', 'building'] },
			chop: { chance: 0.3, cut: ['off'], fill: ['brake'], every: ['change'], depth: [0.8, 1] },
			ambient: { chance: 0.2, sounds: [['rain']] },
		} },
	'trap-drill': { description: 'Drill: low notes that slide, hats in threes, and a second snare that comes late, a soft, dark tune like a flute\'s over low strings.',
		recipe: {
			tempo: [138, 146], swing: [0, 0], scale: 'naturalMinor', scales: ['harmonicMinor'], keeps: ['bass', 'beat'], forms: ['minorloop', 'two', 'canon', 'four'], layout: TWO_BAR_CHORDS,
			// (a flute's: round waves, a soft start, a little vibrato; no FM, nothing over 2 kHz)
			synth: { waves: ['triangle', 'hollow', 'sine'], attack: [14, 30], decay: [450, 800], cutoff: [900, 1900], res: [0.5, 0.8],
				unison: { chance: 0.4, voices: [2], detune: [5, 9], spread: [40, 70] },
				lfo: { chance: 0.6, target: 'pitch', depth: [4, 8], divisions: ['1/8'] },
				delay: { chance: 0.4, divisions: ['1/8.'], mix: [0.12, 0.2] },
				reverb: { chance: 1, mix: [0.25, 0.35], decay: [1.6, 2.2], tone: [0.25, 0.45] } },
			synthPattern: { gain: 1.25, rhythms: ['x...x.....x.....', 'x.....x...x...x.', 'x..x......x.....', 'x.....x.x.......'], notes: 'riff', degrees: [0, 4, 5, 2, 7], vel: [0.7, 0.9] },
			bass: { gain: 0.8, waves: ['saw'], sub: [0.85, 1], cutoff: [120, 240], res: [0.05, 0.2], env: [0.3, 1], decay: [700, 1300], accent: [0.3, 0.5], slide: [90, 160],
				rhythms: ['x--~o-..x-~f-.o.', 'x-....x--~o-..x.', 'x-..x-~o-...x-~l', 'x---..o-~x-.l-~x'], vel: [0.8, 0.95] },
			drums: { gain: 0.75, kit: [slot(['subclick', 'kick'], [-2, 1], [0.5, 0.8], [0.85, 1]), slot(['crack', 'snare'], [0, 3], [0.5, 0.8], [0.8, 0.95]),
				slot(['rim'], [-1, 2], [0.3, 0.5], [0.35, 0.5]), slot(['closed'], [0, 3], [0.1, 0.3], [0.32, 0.45])],
				grooves: [{ k: 'x..x......x..x..', s: '........o...u...', p: '...l......l.....', h: 'h..h..h.h..3..h.' }, { k: 'x.....x...x..x..', s: '........o...u...', p: '......l.......l.', h: 'h..h..h.h..h..3.' },
					{ k: 'x..x.....x....x.', s: '........o...u...', p: '..l...l.....l...', h: 'h..h..3.h..h..h.' }] },
			drift: { chance: 0.8, sounds: ['strings', 'tide'], cutoff: [700, 1500], progression: 'random' },
			intro: { chance: 0.6, kinds: ['tune'] },
			chop: { chance: 0.5, cut: ['off'], fill: ['stop'], every: ['change'], depth: [0.9, 1] },
		} },
	'trap-sigil': { description: 'Sigil: witch house at trap speed: a dark, blurred tune through a warm overdrive, rolling hats, low toms, a heavy sub, the mix spinning out at a change.',
		recipe: {
			tempo: [140, 158], swing: [0, 0], scale: 'naturalMinor', scales: ['phrygian', 'harmonicMinor'], keeps: ['bass', 'beat'], forms: ['two', 'build', 'four'], layout: SHORT_SONG,
			// (a choir's: detuned, low, a soft start; overdriven, not crushed, whose hard steps ring like metal)
			synth: { waves: ['sawtooth', 'hollow', 'triangle'], attack: [8, 22], decay: [350, 700], cutoff: [650, 1500], res: [0.5, 1],
				unison: { chance: 1, voices: [2, 3], detune: [9, 17], spread: [50, 90] },
				lfo: { chance: 0.4, target: 'pitch', depth: [5, 12], divisions: ['1/2', '1/4'] },
				drive: { chance: 1, amount: [0.09, 0.15], mix: [0.3, 0.4], tone: [1200, 2200] },
				reverb: { chance: 1, mix: [0.3, 0.4], decay: [2.2, 2.8], tone: [0.2, 0.4], reverse: 0.4 } },
			synthPattern: { gain: 0.7, rhythms: ['x..x..x.....r.x.', 'x..x..x.x...r...', 'xx.x..x.....x.r.', 'x..x..r...x..x..'], notes: 'riff', degrees: [0, 2, 4, 5, 7], vel: [0.6, 0.8], climb: 0.5 },
			bass: { gain: 0.36, waves: ['saw', 'square'], sub: [0.8, 1], cutoff: [120, 260], res: [0, 0.1], env: [0.3, 0.8], decay: [900, 1500], accent: [0.3, 0.5], slide: [80, 150],
				rhythms: ['x-----..x----~f-', 'x---..x-~o--..x.', 'x-------..x-~l--'], vel: [0.8, 0.95] },
			drums: { gain: 0.36, kit: [slot(['sub', 'kick'], [-3, 0], [0.6, 0.9], [0.85, 1]), slot(['clap', 'snare'], [-3, 0], [0.5, 0.8], [0.8, 0.95]),
				slot(['tom'], [-9, -5], [0.7, 1], [0.6, 0.75]), slot(['closed'], [-2, 2], [0.1, 0.3], [0.55, 0.7])],
				grooves: [{ k: 'x..x......x.....', s: '........x.......', p: '..............l.', h: 'h.h.h.3.h.h.h.4.' }, { k: 'x.....x...x..x..', s: '........x.......', p: '......l.....l...', h: 'h.h.4.h.h.3.h.h.' },
					{ k: 'x..x......x..x..', s: '........x.....g.', p: '....l.......l.l.', h: 'hhh.hhh.h3h.hhh.' }] },
			drift: { chance: 0.8, sounds: ['tide', 'strings'], cutoff: [500, 1200], more: { octave: -1 }, progression: 'random' },
			intro: { chance: 0.6, kinds: ['tune'], sounds: ['radio', 'tape'] },
			chop: { chance: 0.7, cut: ['off'], fill: ['spin', 'brake'], every: ['change'], depth: [0.9, 1], most: 3 },
			ambient: { chance: 0.3, sounds: [['wind']] },
		} },
	'dnb-halftime': { description: 'Halftime: fast hats but one snare a bar, so it\'s huge and slow at once, a growling bass, a stab of metal.',
		recipe: {
			sweep: 'boom',
			tempo: [168, 174], swing: [0, 0], scale: 'naturalMinor', scales: ['phrygian'], keeps: ['bass', 'beat'], forms: ['build', 'two', 'minorloop', 'four'],
			synth: { waves: ['square', 'pulse', 'sawtooth'], attack: [1, 2], decay: [120, 300], cutoff: [1800, 5000], res: [1, 3],
				fm: { chance: 1, ratios: [1.5, 3.5], index: [3, 7] },
				drive: { chance: 1, amount: [0.2, 0.35], mix: [0.25, 0.35] },
				delay: { chance: 0.4, divisions: ['1/8.', '1/4'], mix: [0.15, 0.25], pingPong: 0.6 },
				reverb: { chance: 1, mix: [0.18, 0.28], decay: [1.2, 1.8] } },
			synthPattern: { rhythms: ['....x...........', '....x.....u.....', '......x.......u.', '..x...........x.'], notes: 'riff', degrees: [5, 1, 7, 4], vel: [0.7, 0.9] },
			bass: { gain: 0.63, waves: ['saw'], sub: [0.4, 0.7], cutoff: [180, 420], res: [0.4, 0.7], env: [2, 3.5], decay: [250, 600], accent: [0.5, 0.8], slide: [60, 120],
				rhythms: ['x--.x-~f..X..o..', 'X--...x-~o..x...', 'x--.x~o-..X...f.', 'X-..x.x-~l..X...'], vel: [0.75, 0.95], turn: 0.3 },
			drums: { gain: 0.63, kit: [slot(['kick', 'subclick'], [-2, 1], [0.5, 0.8], [0.9, 1]), { ...slot(['crack'], [-1, 2], [0.6, 0.9], [0.85, 1]), snap: 1 },
				slot(['rim'], [0, 3], [0.2, 0.5], [0.35, 0.5]), slot(['closed'], [0, 3], [0.1, 0.3], [0.32, 0.45])],
				grooves: [{ k: 'x.....x.........', s: '........x.......', p: '...........g.g..', h: 'h.h.h.2.h.h.h.h.' }, { k: 'x..x......x.....', s: '........x.......', p: '.....g....g.....', h: 'hlhlhlhlhl2lhlhl' },
					{ k: 'x.x...x.........', s: '........x.....g.', p: '...g......g..g..', h: 'h.hlh.h2h.hlh.h.' }] },
			drift: { chance: 0.9, sounds: ['tide', 'haze'], cutoff: [400, 1000], progression: 'random', pulse: { mode: 'duck', depth: [0.5, 0.65] } },
			intro: { chance: 0.6 },
			chop: { chance: 0.5, cut: ['off'], fill: ['stop', 'spin'], every: ['change'], depth: [0.9, 1] },
		} },
	'dnb-minimal': { description: 'Minimal: a rim for a snare, a rolling, churning bass, one short stab echoing across a lot of empty space.',
		recipe: {
			tempo: [172, 176], swing: [0, 0], scale: 'naturalMinor', scales: ['dorian'], lines: LONG_LINES, forms: ['repeat'],
			synth: { waves: ['hollow', 'organ', 'square'], attack: [1, 2], decay: [140, 280], cutoff: [1800, 4500], res: [0.8, 2],
				delay: { chance: 1, divisions: ['1/8.', '1/4'], mix: [0.3, 0.4], pingPong: 1 },
				reverb: { chance: 1, mix: [0.12, 0.2], decay: [1.2, 2] } },
			synthPattern: { rhythms: ['..x...........e.', '......x.........', '..x.......u.....', '..........x.....'], notes: 'root', degrees: [0, 4, 7], vel: [0.9, 1] },
			bass: { move: { sounds: ['churn'], speeds: ['1/1'], depth: [0.7, 0.85] }, waves: ['saw'], sub: [0.95, 1], cutoff: [70, 130], res: [0, 0.15], env: [0, 0.4], decay: [300, 600], accent: [0.2, 0.4], slide: [60, 120],
				rhythms: ['x..x..x...x..x..', 'x..x..x-..x..f..', 'x.x...x..x..x...', 'x..x..x...x-~l-.'], vel: [0.75, 0.95], turn: 0.3 },
			drums: { kit: [slot(['round', 'kick'], [-2, 0], [0.4, 0.6], [0.85, 1]), slot(['rim'], [-1, 2], [0.3, 0.5], [0.7, 0.85]),
				slot(['wood'], [2, 6], [0.05, 0.2], [0.3, 0.42]), slot(['shaker'], [-1, 2], [0.2, 0.4], [0.25, 0.38])],
				grooves: [{ k: 'x.........x.....', s: BACKBEAT, p: '.......g.g......', h: 'l.l.l.l.l.l.l.l.' }, { k: 'x..x......x.....', s: BACKBEAT, p: '......g......g..', h: 'l.lll.l.l.lll.l.' },
					{ k: 'x.........x..x..', s: BACKBEAT, p: '..g....g......g.', h: 'h.l.h.l.h.l.h.l.' }] },
			drift: { chance: 0.5, sounds: ['haze'], cutoff: [400, 900], progression: 'hold', pulse: { mode: 'duck', depth: [0.6, 0.75] } },
		} },
	'club-jersey': { description: 'Jersey: five kicks a bar in a pattern nobody mistakes, claps, a rattle of wood, short chopped notes on top.',
		recipe: {
			sweep: 'boom',
			tempo: [130, 140], swing: [0, 0], scale: 'naturalMinor', scales: ['dorian'], keeps: ['bass', 'beat'], forms: ['four', 'minorloop', 'turnaround', 'two'], layout: TWO_BAR_CHORDS,
			synth: { waves: ['hollow', 'square', 'pulse'], attack: [1, 2], decay: [70, 160], cutoff: [1800, 4500], res: [0.8, 2],
				fm: { chance: 0.5, ratios: [1.5, 2], index: [1.5, 3] },
				drive: { chance: 0.6, amount: [0.15, 0.25], mix: [0.2, 0.3] },
				delay: { chance: 0.3, divisions: ['1/8.'], mix: [0.12, 0.2], pingPong: 0.6 },
				reverb: { chance: 1, mix: [0.15, 0.25], decay: [1.2, 1.8] } },
			synthPattern: { rhythms: ['x.r...x.R...x.r.', 'x...r.x...r.x.x.', 'r.x...R.x...r...', 'x.x.r...x.x.R...'], notes: 'riff', degrees: [0, 2, 4, 7], vel: [0.6, 0.85], climb: 0.3 },
			bass: { waves: ['saw', 'square'], sub: [0.6, 0.9], cutoff: [150, 350], res: [0.1, 0.3], env: [0.5, 1.5], decay: [120, 220], accent: [0.3, 0.5], slide: [40, 80],
				rhythms: ['x...x...x..x..x.', 'x...x...x..x..f.', 'x...x...o..x..x.'], vel: [0.75, 0.9], turn: 0.4 },
			drums: { gain: 0.63, kit: [slot(['kick', 'subclick'], [-1, 1], [0.35, 0.6], [0.9, 1]), slot(['clap'], [-1, 2], [0.5, 0.8], [0.65, 0.8]),
				slot(['wood', 'rim'], [0, 4], [0.1, 0.3], [0.4, 0.55]), slot(['open'], [0, 3], [0.12, 0.3], [0.3, 0.45])],
				grooves: [{ k: 'x...x...x..x..x.', s: BACKBEAT, p: '..3.....3.....3.', h: '..h...h...h...h.' }, { k: 'x...x...x..x..x.', s: BACKBEAT, p: '......2..l....3.', h: '..h...h...h...h.' },
					{ k: 'x...x...x..x..x.', s: '....x.......x..g', p: '..l.2.....l.3...', h: '..h...h...h...h.' }] },
			drift: { chance: 1, sounds: ['pump', 'trance'], cutoff: [1000, 2600], progression: 'random', strike: 0.5 },
			intro: { chance: 0.7, kinds: ['beat', 'building'] },
			chop: { chance: 0.5, cut: ['off', 'skip'], fill: ['stop', 'roll'], every: ['change'], depth: [0.8, 1], in: ['build', 'breakdown'] },
		} },
	'idm-arpstorm': { description: 'Arp storm: notes so fast they become a texture, climbing and falling over three octaves, one still chord to hold on to.',
		recipe: {
			tempo: [150, 300], swing: [0, 0], scale: 'lydian', scales: ['pentMinor', 'major'], keeps: ['bass', 'tune'], forms: ['build', 'two', 'climax'], layout: LONG_CHORDS,
			synth: { waves: ['square', 'triangle', 'pulse'], attack: [1, 1], decay: [80, 170], cutoff: [2500, 7000], res: [0.5, 2],
				lfo: { chance: 0.6, target: 'filter', depth: [400, 1500], divisions: ['4/1', '2/1'] },
				delay: { chance: 1, divisions: ['1/8.', '1/4', '1/8'], mix: [0.22, 0.32], pingPong: 1 },
				reverb: { chance: 1, mix: [0.2, 0.3], decay: [1.6, 2.4] } },
			synthPattern: { rhythms: ['xxrxxxRxxxrxxRxx', 'xrxxRxxrxxxRxrxx', 'xx4xxRxxxrxxx4xx', 'xxxRxxxrxxxRxxxr'], notes: 'arp', climb: 1, vel: [0.6, 0.85],
				arps: [[0, 2, 4, 7, 9, 11, 14, 11, 9, 7, 4, 2], [0, 4, 7, 11, 14, 18, 14, 11, 7, 4], [0, 7, 2, 9, 4, 11, 7, 14], [0, 2, 4, 7, 9, 11, 14, 16, 18, 21]] },
			bass: { gain: 0.63, waves: ['saw'], sub: [0.95, 1], cutoff: [80, 160], res: [0, 0.1], env: [0, 0.3], decay: [2000, 2000], accent: [0.1, 0.3], slide: [100, 200],
				rhythms: ['x---------------'], vel: [0.6, 0.7] },
			drums: { gain: 0.8, kit: [slot(['round', 'sub'], [-3, 0], [0.5, 0.8], [0.8, 0.95]), slot(['rim'], [0, 3], [0.2, 0.4], [0.4, 0.55]),
				slot(['shaker'], [0, 3], [0.2, 0.4], [0.2, 0.32]), slot(['closed'], [0, 3], [0.1, 0.25], [0.22, 0.34])],
				grooves: [{ k: 'x...............', s: '', p: '', h: 'l.l.l.l.l.l.l.l.' }, { k: 'x.......x.......', s: '............g...', p: 'l...l...l...l...', h: '' },
					{ k: 'x.........x.....', s: '........h.......', p: '', h: 'l...l...l...l...' }] },
			drift: { chance: 1, sounds: ['glass'], cutoff: [3000, 7000], progression: 'random' },
			intro: { chance: 0.6, kinds: ['tune'] },
			chop: { chance: 0.8, cut: ['off'], fill: ['spin', 'stop'], every: ['change'], depth: [0.9, 1], most: 3 },
		} },
	'idm-deconstructed': { description: 'Deconstructed: broken kicks, metal, sudden silence, then one enormous chord.',
		recipe: {
			tempo: [138, 150], swing: [0, 0], scale: 'naturalMinor', scales: ['phrygian'], keeps: ['bass', 'beat'], forms: ['build', 'two'], layout: SHORT_SONG,
			synth: { waves: ['square', 'pulse'], attack: [1, 1], decay: [50, 160], cutoff: [2000, 6000], res: [1, 4],
				fm: { chance: 1, ratios: [1.5, 3.5], index: [4, 8] },
				drive: { chance: 1, amount: [0.35, 0.5], mix: [0.35, 0.5], crush: 1 },
				delay: { chance: 0.3, divisions: ['1/16', '1/8.'], mix: [0.15, 0.25] },
				reverb: { chance: 1, mix: [0.2, 0.35], decay: [2, 3] } },
			synthPattern: { gain: 0.8, rhythms: ['..r.......R.....', '..R.....r.......', '......r...R...x.', 'x.........R...r.'], notes: 'riff', degrees: [1, 6, 7, 5], vel: [0.6, 0.9], climb: 0.5 },
			bass: { gain: 0.5, waves: ['saw', 'square'], sub: [0.5, 0.8], cutoff: [200, 600], res: [0.3, 0.6], env: [1, 3], decay: [300, 800], accent: [0.4, 0.7], slide: [80, 160],
				rhythms: ['x--...x-~o......', 'x---......x~o...', 'X--.............', 'x-~l-.....X.....'], vel: [0.8, 0.95] },
			drums: { gain: 0.38, kit: [slot(['subclick', 'kick'], [-3, 0], [0.5, 0.8], [0.9, 1]), { ...slot(['crack'], [-2, 2], [0.6, 1], [0.85, 1]), snap: 1 },
				slot(['pang'], [-3, 3], [0.5, 1], [0.55, 0.7]), slot(['china', 'crash'], [-4, 0], [0.5, 1], [0.4, 0.55])],
				grooves: [{ k: 'x..n..n.......n.', s: '........n.......', p: '....!.....?..?..', h: 'c...............' }, { k: 'x.....n..n..n...', s: '....n.....n.....', p: '..?.....!.....3.', h: '' },
					{ k: 'x.n...n.....n.n.', s: '........n..n....', p: '....?..!.....?..', h: 'c...............' }] },
			drift: { chance: 1, sounds: ['trance', 'strings'], cutoff: [1500, 4000], progression: 'random', in: ['breakdown'] },
			intro: { chance: 0 },
			chop: { chance: 1, cut: ['off'], fill: ['stop', 'brake'], every: ['change'], depth: [1, 1], most: 4 },
		} },
	'ambient-garden': { description: 'Garden: wood, hand drums and a shaker, short plucks that never quite repeat, glassy drops, a stream, rain or crickets through it.',
		recipe: {
			tempo: [76, 96], swing: [0, 0.06], scale: 'pentMajor', scales: ['major'], keeps: ['bass', 'beat'], forms: ['canon', 'two', 'climax', 'call'],
			synth: { waves: ['sine', 'triangle'], attack: [1, 3], decay: [120, 260], cutoff: [2500, 6000], res: [0.5, 1],
				pitchEnv: { chance: 0.4, semis: [2, 5], ms: [10, 30] },
				delay: { chance: 1, divisions: ['1/8.', '1/4.'], mix: [0.28, 0.38], pingPong: 1 },
				reverb: { chance: 1, mix: [0.28, 0.4], decay: [2.2, 3], reverse: 0.6 } },
			synthPattern: { rhythms: ['x..x.x....x..x..', 'x.x..x..x....x..', '..x.x..x..x.x...', 'x....x.x..x...x.'], notes: 'line', span: [0, 9], octave: 1, vel: [0.5, 0.9], turn: 0.5 },
			bass: { gain: 0.63, waves: ['saw'], sub: [0.9, 1], cutoff: [80, 150], res: [0, 0.1], env: [0, 0.4], decay: [900, 1500], accent: [0.1, 0.3], slide: [80, 150],
				rhythms: ['x-------........', 'x-----..l-------', 'x---....x-......'], vel: [0.6, 0.75] },
			drums: { kit: [slot(['round'], [-5, -2], [0.4, 0.7], [0.5, 0.65]), slot(['wood'], [0, 5], [0.1, 0.3], [0.35, 0.5]),
				slot(['conga'], [-2, 3], [0.4, 0.7], [0.35, 0.5]), slot(['shaker'], [-1, 2], [0.2, 0.4], [0.2, 0.3])],
				grooves: [{ k: 'x.......?.......', s: 'x.....?...?.....', p: '...?..?.....?.?.', h: 'l..l..l.l..l..l.' }, { k: 'x...............', s: '..?...!...?.....', p: '....?..?..?..?..', h: 'l.l..l.l.l..l.l.' },
					{ k: 'x.....?.........', s: '....!.....?..?..', p: '..?....?....!...', h: 'l..l..l..l..l.l.' }] },
			drift: { chance: 1, sounds: ['glass', 'haze', 'strings'], own: { haze: { cutoff: 1300, level: 0.193 }, strings: { cutoff: 1500, level: 0.152 } }, progression: 'random' },
			intro: { chance: 0.6, kinds: ['tune', 'beat'] },
			chop: { chance: 0.4, cut: ['scatter'], fill: ['off'], every: ['change'], depth: [0.25, 0.4], in: ['breakdown', 'build'] },
			ambient: { chance: 0.9, through: 0.8, sounds: [['stream'], ['rain'], ['crickets']] },
		} },
	// Item 90: four stranger ways to use the app
	'idm-homemade': { description: 'Homemade: every drum is a hit of the Synth, kept as a drum, in threes, fives and sevens round a low chant.',
		recipe: {
			tempo: [92, 118], swing: [0, 0], scale: 'pentMinor', scales: ['phrygian', 'dorian'], keeps: ['beat', 'bass'], forms: ['call', 'minorloop', 'three', 'rondo', 'four'],
			handmade: [
				{ name: 'Thud', hz: [70, 95], sound: { waves: ['sine', 'triangle'], attack: [1, 1], decay: [200, 380], cutoff: [1200, 3000], res: [0.5, 1], pitchEnv: { chance: 1, semis: [12, 24], ms: [30, 80] } } },
				{ name: 'Tonk', hz: [170, 260], sound: { waves: ['triangle', 'hollow'], attack: [1, 1], decay: [90, 180], cutoff: [1500, 4000], res: [0.5, 2], pitchEnv: { chance: 1, semis: [5, 12], ms: [12, 35] }, fm: { chance: 0.6, ratios: [1.5, 2], index: [0.5, 1.5] } } },
				{ name: 'Tick', hz: [420, 800], sound: { waves: ['triangle', 'square', 'pulse'], attack: [1, 1], decay: [25, 60], cutoff: [1800, 4000], res: [1, 4], pitchEnv: { chance: 0.7, semis: [3, 9], ms: [5, 12] } } },
				{ name: 'Hiss', hz: [900, 1600], sound: { waves: ['sine'], attack: [1, 1], decay: [25, 70], cutoff: [5000, 9000], res: [0.5, 2], noise: { chance: 1, amount: [0.6, 0.9], color: [0.55, 0.9], burst: [15, 50] }, fm: { chance: 0.4, ratios: [3.5], index: [2, 5] } } },
			],
			synth: { waves: ['hollow', 'organ', 'square'], attack: [1, 5], decay: [220, 520], cutoff: [1300, 3200], res: [0.5, 2],
				pitchEnv: { chance: 0.5, semis: [2, 5], ms: [15, 40] },
				delay: { chance: 0.7, divisions: ['1/8.', '1/8'], mix: [0.15, 0.25], pingPong: 0.6 },
				reverb: { chance: 1, mix: [0.18, 0.3], decay: [1.4, 2.4] },
				tape: { chance: 0.3, age: [0.2, 0.4], wobble: [0.2, 0.4] } },
			synthPattern: { rhythms: ['x..x..x.....x...', 'x....x..x.......', '..x..x.....x..x.', 'x......x..x.....', 'x..r......x..r..'], notes: 'riff', degrees: [0, 2, 4, 6], climb: 0.5, vel: [0.88, 1] },
			bass: { waves: ['saw', 'square'], sub: [0.8, 1], cutoff: [90, 200], res: [0, 0.2], env: [0.3, 1], decay: [300, 900], accent: [0.2, 0.4], slide: [60, 120],
				rhythms: ['x.......x.......', 'x-----......x...', 'x....x....x.....', 'x------x-----...'], vel: [0.5, 0.62] },
			drums: { kit: [slot(['round'], [0, 0], [1, 1], [0.75, 0.85]), slot(['conga'], [0, 0], [1, 1], [0.5, 0.6]), slot(['wood'], [0, 0], [1, 1], [0.32, 0.44]), slot(['shaker'], [0, 0], [1, 1], [0.24, 0.34])],
				grooves: [
					{ k: 'x.....x.....x...', s: '...x.....x..h..g', p: 'h..l..h..l..h..l', h: 'l.ll.ll.ll.ll.l.' }, // threes
					{ k: 'x....x....x....x', s: '..x.h..x.h..x.h.', p: '...l.h...l.h...2', h: '..l..l..l..l..l.' }, // fives
					{ k: 'x......x......x.', s: '...x.h....x.h...', p: 'h.l.h.lh.l.h.l.h', h: 'x.ll.l.x.ll.l.x.' }, // sevens
					{ k: 'x.....x...x.....', s: '....h..x.h..x.2.', p: 'l..h..l..h..l.h.', h: '..l...l...l...l.' },
					{ k: 'x..x......x..x..', s: '......x.h.....x3', p: '.l.l.l.h.l.l.l.h', h: 'l...l...l...l...' }] },
			drift: { chance: 0.7, sounds: ['tide', 'haze'], cutoff: [350, 1000], progression: 'hold' },
			intro: { chance: 0.6, kinds: ['beat'] },
			chop: { chance: 0.4, cut: ['off'], fill: ['stop', 'roll'], every: ['change'], depth: [0.8, 1] },
		} },
	'idm-cascade': { description: 'Cascade: every pad lit and each one four quick notes, up and down the chord like water, the beat only in which of them are louder.',
		recipe: {
			tempo: [58, 84], swing: [0, 0], scale: 'major', scales: ['lydian', 'dorian', 'pentMajor', 'naturalMinor'], keeps: ['tune'], forms: ['canon', 'four', 'climax', 'doowop', 'cadence'], layout: TWO_BAR_CHORDS, soft: true,
			synth: { waves: ['triangle', 'sine', 'sine'], attack: [1, 3], decay: [140, 380], cutoff: [1600, 4500], res: [0.5, 1.2],
				lfo: { chance: 0.6, target: 'filter', depth: [300, 1100], divisions: ['2/1', '4/1', '1/1'] },
				delay: { chance: 0.7, divisions: ['1/8.', '1/4'], mix: [0.15, 0.25], pingPong: 1 },
				reverb: { chance: 1, mix: [0.25, 0.38], decay: [2, 3] } },
			synthPattern: { rhythms: ['4444444444444444', '4444444444444444', 'R4R4R4R4R4R4R4R4', '444R444R444R444R', 'r4R4r4R4r4R4r4R4'], notes: 'arp', climb: 'wave', vel: [0.35, 0.55],
				pulse: ['x..x..x...x..x..', 'x.....x.....x...', 'x...x..x..x...x.', 'x.......x.......', 'x..x..x..x..x...'],
				arps: [[0, 2, 4, 7, 9, 11, 14, 16, 18, 16, 14, 11, 9, 7, 4, 2], [0, 4, 7, 11, 14, 11, 7, 4, 2, 7, 9, 14, 16, 14, 9, 7], [14, 11, 9, 7, 4, 2, 0, 2, 4, 7, 9, 11, 14, 16, 14, 11], [0, 2, 4, 7, 4, 7, 9, 11, 9, 11, 14, 16, 14, 11, 7, 4]] },
			bass: { waves: ['saw'], sub: [0.95, 1], cutoff: [80, 150], res: [0, 0.1], env: [0, 0.4], decay: [1500, 2000], accent: [0.1, 0.3], slide: [100, 200],
				rhythms: ['x---------------', 'x---------f-----', 'x-------x-------'], vel: [0.26, 0.32] },
			drums: { kit: [slot(['round', 'sub'], [-3, 0], [0.5, 0.8], [0.7, 0.85]), slot(['rim', 'clap'], [-2, 1], [0.3, 0.6], [0.35, 0.5]), slot(['conga', 'wood'], [-3, 2], [0.4, 0.7], [0.3, 0.45]), slot(['shaker'], [-1, 2], [0.2, 0.4], [0.2, 0.32])],
				grooves: [{ k: 'x.....x.........', s: '', p: '..........l..l..', h: 'l.l.l.l.l.l.l.l.' }, { k: 'x.........x.....', s: '........h.......', p: '', h: 'l2l2l2l2l2l2l2l2' }, { k: 'x...............', s: '', p: '......l...l.....', h: '....l.......l...' }] },
			drift: { chance: 0.7, sounds: ['glass', 'haze', 'strings'], cutoff: [900, 2600], progression: 'random' },
			intro: { chance: 0.5, kinds: ['tune'] },
		} },
	'idm-marbles': { description: 'Marbles: each note is dropped and bounces quicker and quicker until it settles, and some fall back up.',
		recipe: {
			tempo: [88, 116], swing: [0, 0], scale: 'pentMajor', scales: ['pentMinor', 'lydian', 'dorian'], keeps: ['tune'], forms: ['four', 'canon', 'call', 'turnaround', 'minorloop'],
			synth: { waves: ['sine', 'triangle', 'triangle'], attack: [1, 1], decay: [150, 340], cutoff: [2200, 5500], res: [0.5, 1.5],
				pitchEnv: { chance: 1, semis: [2, 7], ms: [5, 18] },
				fm: { chance: 0.3, ratios: [2, 4], index: [0.4, 1.2] },
				delay: { chance: 0.6, divisions: ['1/16T', '1/8.'], mix: [0.1, 0.2], pingPong: 1 },
				reverb: { chance: 1, mix: [0.14, 0.26], decay: [1, 1.8] } },
			synthPattern: { rhythms: ['X....x...x..x.rR', 'X...x..x.xrRX.x4', 'X.....x...x..x.r', 'X..x.xr4X..x.xr4', 'Rr.x..x...X..x.r', 'X...x..x.xrRR4..'], notes: 'bounce', degrees: [0, 2, 4, 7, 9, 11], octave: 1, vel: [0.4, 0.4] },
			bass: { waves: ['square', 'saw'], sub: [0.7, 1], cutoff: [220, 480], res: [0.1, 0.3], env: [0.8, 2], decay: [320, 700], accent: [0.3, 0.5], slide: [30, 70],
				rhythms: ['x.....x...x..x..', 'x.......x...x.xx', 'x...x..x.x......', 'x.........x..x.x'], vel: [0.65, 0.85] },
			drums: { kit: [slot(['round', 'kick'], [-1, 2], [0.3, 0.6], [0.8, 0.95]), slot(['rim', 'clap'], [-1, 3], [0.2, 0.5], [0.45, 0.6]), slot(['wood', 'conga'], [-2, 6], [0.2, 0.5], [0.4, 0.55]), slot(['closed', 'shaker'], [1, 5], [0.05, 0.2], [0.28, 0.4])],
				grooves: [{ k: 'x.......x.......', s: '....h.......h...', p: 'x...h..h.l.l23..', h: '..l...l...l...l.' }, { k: 'x.........x.....', s: '........h.......', p: '..x....h..h.l.23', h: 'l.l.l.l.l.l.l.l.' },
					{ k: 'x....h...l..l...', s: '....h.......h...', p: '......x...h..l.2', h: 'x...h..l.l23....' }, { k: 'x...x...x...x...', s: '....h.......h...', p: 'x..h.l23x..h.l23', h: '..l...l...l...l.' }] },
			drift: { chance: 0.5, sounds: ['glass', 'haze'], cutoff: [900, 2600], progression: 'random' },
			intro: { chance: 0.4, kinds: ['tune', 'beat'] },
		} },
	'idm-phase': { description: 'Phase: the Synth and the Bass play one line together; in each pattern the Bass falls a step further behind, until they meet again.',
		recipe: {
			tempo: [104, 128], swing: [0, 0], scale: 'dorian', scales: ['pentMajor', 'major', 'pentMinor'], keeps: ['tune', 'bass', 'beat'], forms: ['phase'],
			synth: { waves: ['triangle', 'hollow', 'organ'], attack: [1, 4], decay: [110, 240], cutoff: [1200, 3200], res: [0.5, 1.2],
				reverb: { chance: 1, mix: [0.14, 0.24], decay: [1.2, 2] } },
			synthPattern: { rhythms: ['xxx.xx.xxxx.xx.x', 'x.xxx.xxx.xxx.xx', 'xx.xxx.xxx.xxx.x', 'xxxxxxxxxxxxxxxx'].map((x) => x.slice(0, 8) + x.slice(0, 8)), notes: 'arp', cell: 8, arps: [[0, 1, 4, 5, 7, 4, 1, 5], [0, 4, 2, 7, 4, 9, 7, 2], [0, 2, 4, 7, 2, 4, 9, 7], [0, 4, 7, 8, 4, 2, 5, 7]], vel: [0.65, 0.85] },
			bass: { twin: true, waves: ['square', 'saw'], sub: [0.3, 0.6], cutoff: [350, 800], res: [0.05, 0.2], env: [0.5, 1.5], decay: [130, 260], accent: [0.1, 0.2], slide: [30, 60], rhythms: ['x...............'], vel: [0.7, 0.85] },
			drums: { kit: [slot(['round'], [-2, 1], [0.4, 0.6], [0.6, 0.8]), slot(['rim'], [0, 4], [0.1, 0.3], [0.3, 0.45]), slot(['wood'], [0, 5], [0.1, 0.3], [0.35, 0.5]), slot(['shaker'], [0, 3], [0.15, 0.3], [0.2, 0.32])],
				grooves: [{ k: 'x...............', s: '', p: 'x.hx.h.xx.hx.h.x', h: 'l.l.l.l.l.l.l.l.' }, { k: 'x.......x.......', s: '', p: 'x..x..x.x..x..x.', h: 'l.l.l.l.l.l.l.l.' } , { k: 'x.....x...x.....', s: '....h.......h...', p: 'xx.xx.x.xx.xx.x.', h: 'llllllllllllllll' }] },
			drift: { chance: 1, sounds: ['haze', 'strings', 'glass'], cutoff: [600, 1800], progression: 'random' },
			intro: { chance: 0 },
		} },
	// Item 94's two, three versions of each, all kept by ear (the maintainer's note 11 after PR 214: "a mode like that
	// [Arp storm] with a fast moving, smooth sounding arpeggio with a smooth drawn out string bed and spread out,
	// slow 4x4 kick drums. I also like the opposite, a chaotic/fast beat with a slow moving/drawn out bass and strings").
	// Slipstream: a note on every pad, each with a soft start and long enough to run into the next (Arp storm's
	// are short and square), an even kick at 74 to 88 a minute, no loud snare; Drift's strings all through.
	// Undertow: the beat is all rolls, ghosts and hits that come and go (chance, Every), so no two bars are alike;
	// under it one bass note a bar or two, long chords, and a slow voice.
	// Slipstream's first: Arp storm's speed with its edges off: round waves, in
	// long waves up and down two octaves, a deep kick on beats 1 and 3
	'idm-slipstream': { description: 'Slipstream: a fast, silky arpeggio in long waves over wide strings, a deep kick every half bar.',
		recipe: {
			tempo: [148, 164], swing: [0, 0], scale: 'major', scales: ['lydian', 'dorian', 'naturalMinor'], keeps: ['bass', 'beat', 'tune'], forms: ['four', 'canon', 'climax', 'two'], layout: LONG_CHORDS, soft: true,
			synth: { waves: ['triangle', 'sine', 'hollow'], attack: [5, 10], decay: [240, 420], cutoff: [1500, 3000], res: [0.5, 0.8],
				unison: { chance: 1, voices: [2], detune: [5, 9], spread: [80, 100] },
				lfo: { chance: 1, target: 'filter', depth: [300, 900], divisions: ['4/1', '2/1'] },
				delay: { chance: 0.7, divisions: ['1/8.', '1/4'], mix: [0.12, 0.2], pingPong: 1 },
				reverb: { chance: 1, mix: [0.26, 0.36], decay: [2.2, 3], tone: [0.35, 0.55] } },
			synthPattern: { gain: 1, rhythms: ['xxxxxxxxxxxxxxxx'], notes: 'arp', vel: [0.45, 0.6], slides: [2, 4],
				pulse: ['x.......x.......', 'x...x...x...x...', 'x.....x.....x...'],
				arps: [[0, 2, 4, 7, 9, 11, 14, 11, 9, 7, 4, 2, 4, 7, 4, 2], [0, 4, 7, 9, 11, 14, 11, 9, 7, 4, 2, 4, 7, 9, 7, 4], [4, 7, 9, 11, 9, 7, 4, 2, 0, 2, 4, 7, 9, 7, 4, 2], [7, 9, 11, 14, 16, 14, 11, 9, 7, 4, 2, 0, 2, 4, 7, 4]] },
			bass: { ...DEEP_BASS, gain: 0.55, rhythms: ['x---------------', 'x-----------f---', 'x-------l-------'], vel: [0.65, 0.75] },
			drums: { gain: 0.8, kit: [slot(['sub', 'round'], [-4, -1], [0.6, 0.9], [0.85, 0.95]), slot(['rim'], [-3, 0], [0.3, 0.5], [0.3, 0.42]),
				slot(['conga'], [-6, -3], [0.4, 0.7], [0.25, 0.36]), slot(['shaker'], [-3, 0], [0.2, 0.4], [0.2, 0.3])],
				grooves: [{ k: 'x.......x.......', s: '', p: '', h: '....l.......l...' }, { k: 'x.......x.......', s: '............l...', p: '', h: '..l...l...l...l.' }, { k: 'x.......x.......', s: '', p: '......l.......e.', h: 'l...l...l...l...' }] },
			drift: { chance: 1, sounds: ['strings', 'haze'], cutoff: [1300, 2800], progression: 'random' },
			intro: { chance: 0.7, kinds: ['tune'] },
			chop: { chance: 0.35, cut: ['off'], fill: ['climb'], every: ['change'], depth: [0.7, 0.9] },
		} },
	// Its second: a real four to the floor, slow (74 to 88 BPM), and twice as many notes: every pad two quick ones that
	// lead into the next. The closest and warmest, on young tape; the strings breathe with the kick
	'idm-slipstream-silk': { description: 'Slipstream: a slow four to the floor under a rush of soft notes, two to a pad, the strings breathing with the kick.',
		recipe: {
			tempo: [74, 88], swing: [0, 0], scale: 'dorian', scales: ['naturalMinor', 'major', 'mixolydian'], keeps: ['bass', 'beat'], forms: ['four', 'canon', 'minorloop', 'climax', 'doowop'], layout: TWO_BAR_CHORDS, soft: true,
			synth: { waves: ['hollow', 'triangle', 'organ'], attack: [6, 12], decay: [180, 320], cutoff: [1100, 2200], res: [0.5, 0.9],
				unison: { chance: 0.7, voices: [2], detune: [6, 11], spread: [60, 100] },
				lfo: { chance: 1, target: 'filter', depth: [250, 700], divisions: ['2/1', '4/1'] },
				delay: { chance: 0.8, divisions: ['1/8.', '1/8'], mix: [0.14, 0.22], pingPong: 1 },
				reverb: { chance: 1, mix: [0.24, 0.34], decay: [2, 2.8], tone: [0.3, 0.5] },
				tape: { chance: 0.4, age: [0.14, 0.22], wobble: [0.2, 0.35] } },
			synthPattern: { gain: 1, rhythms: ['rrrrrrrrrrrrrrrr', 'rrrrrrxrrrrrrrxr', 'rrxrrrxrrrxrrrxr'], notes: 'arp', climb: 'wave', vel: [0.45, 0.6],
				pulse: ['x...x...x...x...', 'x..x..x..x..x...', 'x.....x...x.....'],
				arps: [[0, 2, 4, 7, 4, 7, 9, 11, 9, 7, 9, 7, 4, 2, 4, 2], [0, 4, 2, 7, 4, 9, 7, 11, 9, 14, 11, 9, 7, 4, 2, 4], [7, 4, 9, 7, 11, 9, 7, 4, 2, 4, 0, 2, 4, 7, 4, 2]] },
			bass: { ...DEEP_BASS, gain: 0.55, rhythms: ['x---------------', 'x-------x-------', 'x---------f-----'], vel: [0.65, 0.75] },
			drums: { gain: 0.75, kit: [slot(['round', 'sub'], [-3, 0], [0.5, 0.8], [0.8, 0.95]), slot(['clap', 'rim'], [-5, -2], [0.4, 0.7], [0.3, 0.42]),
				slot(['conga'], [-5, -2], [0.4, 0.7], [0.25, 0.38]), slot(['shaker'], [-2, 1], [0.2, 0.4], [0.2, 0.3])],
				grooves: [{ k: 'x...x...x...x...', s: '', p: '', h: '..l...l...l...l.' }, { k: 'x...x...x...x...', s: '....l.......l...', p: '', h: '' }, { k: 'x...x...x...x...', s: '', p: '..........l..l..', h: 'l.h.l.h.l.h.l.h.' }] },
			drift: { chance: 1, sounds: ['strings', 'haze'], cutoff: [1100, 2400], progression: 'random', pulse: { mode: 'duck', depth: [0.35, 0.5] } },
			intro: { chance: 0.7, kinds: ['tune', 'building'] },
			chop: { chance: 0.35, cut: ['off'], fill: ['climb'], every: ['change'], depth: [0.7, 0.9] },
		} },
	// Its third, the big one. Three detuned voices, the filter opening over eight or sixteen bars, the
	// strings bright and swelling; the kick every half bar, with a clap far off
	'idm-slipstream-jet': { description: 'Slipstream: a wide, humming arpeggio that opens up over sixteen bars, big bright strings, a heavy kick every half bar.',
		recipe: {
			tempo: [150, 170], swing: [0, 0], scale: 'naturalMinor', scales: ['dorian', 'major'], keeps: ['bass', 'beat', 'tune'], forms: ['climax', 'four', 'minorloop', 'canon', 'build'], layout: LONG_CHORDS,
			synth: { waves: ['sawtooth', 'triangle', 'sawtooth'], attack: [4, 8], decay: [220, 380], cutoff: [1300, 2300], res: [0.5, 1],
				unison: { chance: 1, voices: [3], detune: [8, 14], spread: [80, 100] },
				lfo: { chance: 1, target: 'filter', depth: [500, 1000], divisions: ['8/1', '16/1', '4/1'] },
				delay: { chance: 1, divisions: ['1/8.'], mix: [0.14, 0.22], pingPong: 1 },
				reverb: { chance: 1, mix: [0.25, 0.35], decay: [2.2, 3], tone: [0.35, 0.5] } },
			synthPattern: { gain: 1, rhythms: ['xxxxxxxxxxxxxxxx', 'xxxxxxx.xxxxxxx.'], notes: 'arp', vel: [0.7, 0.88], slides: [1, 3],
				pulse: ['x..x..x..x..x...', 'x...x...x...x...', 'x.....x.....x...'],
				arps: [[0, 4, 7, 9, 7, 4, 7, 11, 9, 7, 9, 14, 11, 9, 7, 4], [0, 7, 4, 7, 9, 7, 11, 7, 14, 7, 11, 7, 9, 7, 4, 7], [0, 2, 4, 7, 9, 7, 9, 11, 14, 11, 9, 7, 9, 7, 4, 2]] },
			bass: { ...DEEP_BASS, gain: 0.42, rhythms: ['x---------------', 'x-------x-------', 'x-----------~o--'], vel: [0.7, 0.8] },
			drums: { gain: 0.6, kit: [slot(['sub', 'round'], [-3, 0], [0.7, 1], [0.9, 1]), slot(['clap'], [-4, -1], [0.7, 1], [0.35, 0.5]),
				slot(['tom'], [-8, -5], [0.6, 0.9], [0.3, 0.42]), slot(['shaker', 'closed'], [-4, -1], [0.1, 0.3], [0.2, 0.3])],
				grooves: [{ k: 'x.......x.......', s: '............l...', p: '', h: 'l.l.l.l.l.l.l.l.' }, { k: 'x.......x.......', s: '....l.......l...', p: '..............e.', h: '..l...l...l...l.' }, { k: 'x.......x.......', s: '', p: '............l.l.', h: '....l.......l...' }] },
			drift: { chance: 1, sounds: ['strings'], cutoff: [1500, 2800], progression: 'random', motion: { shape: 'swell', rates: [4], depth: [0.4, 0.55] } },
			intro: { chance: 0.7, kinds: ['tune', 'building'] },
			chop: { chance: 0.4, cut: ['off'], fill: ['climb'], every: ['change'], depth: [0.8, 1] },
		} },

	// Undertow's first: a drum and bass break that can't sit still
	'idm-undertow': { description: 'Undertow: a frantic chopped break over long, slow strings and one deep note at a time.',
		recipe: {
			tempo: [162, 174], swing: [0, 0], scale: 'naturalMinor', scales: ['dorian', 'major'], keeps: ['bass', 'beat'], forms: ['four', 'climax', 'minorloop', 'canon', 'two'], layout: LONG_CHORDS, soft: true,
			synth: { waves: ['hollow', 'sine', 'triangle'], attack: [40, 90], decay: [900, 1200], cutoff: [1200, 2600], res: [0.5, 0.8],
				unison: { chance: 0.7, voices: [2], detune: [6, 11], spread: [70, 100] },
				lfo: { chance: 0.7, target: 'pitch', depth: [4, 8], divisions: ['1/2', '1/4'] },
				delay: { chance: 0.7, divisions: ['1/4', '1/4.'], mix: [0.15, 0.25], pingPong: 1 },
				reverb: { chance: 1, mix: [0.32, 0.42], decay: [2.5, 3], tone: [0.3, 0.5], reverse: 0.4 } },
			synthPattern: { gain: 1, rhythms: ['x.......x.......', 'x...........x...', 'x.....x.........', 'x...............'], notes: 'line', span: [2, 9], vel: [0.55, 0.7], slides: [1, 1] },
			bass: { ...DEEP_BASS, gain: 0.6, rhythms: ['x---------------', 'x-----------~l--', 'x---------~f----'], vel: [0.7, 0.8] },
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
	// Its second: a machine gone wrong: short dry clicks and pops in rolls, no snare on 2 and 4, the kick wherever it lands
	'idm-undertow-machine': { description: 'Undertow: small dry clicks and pops tumbling over one another, never the same twice, over a slow, wandering haze.',
		recipe: {
			tempo: [146, 160], swing: [0, 0], scale: 'dorian', scales: ['lydian', 'pentMinor', 'naturalMinor'], keeps: ['bass', 'beat'], forms: ['canon', 'four', 'two', 'climax'], layout: LONG_CHORDS, soft: true,
			synth: { waves: ['sine', 'triangle', 'hollow'], attack: [30, 80], decay: [900, 1200], cutoff: [1400, 3000], res: [0.5, 0.8],
				lfo: { chance: 1, target: 'pitch', depth: [6, 12], divisions: ['1/1', '1/2'] },
				delay: { chance: 1, divisions: ['1/4', '1/8.'], mix: [0.2, 0.3], pingPong: 1 },
				reverb: { chance: 1, mix: [0.32, 0.42], decay: [2.5, 3], tone: [0.35, 0.55], reverse: 0.6 } },
			synthPattern: { gain: 1, rhythms: ['x.......x.......', 'x...............', '........x.......', 'x.........x.....'], notes: 'line', span: [2, 11], vel: [0.5, 0.65] },
			bass: { ...DEEP_BASS, gain: 0.6, rhythms: ['x-------------~l', 'x---------------', 'x-------~f------'], vel: [0.7, 0.8] },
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
	// Its third: hands on skins: toms and congas rolling round and round, the darkest and roundest, a big low root under
	// the strings
	'idm-undertow-tide': { description: 'Undertow: hand drums and toms rolling over each other like surf, over big, slow strings and a very deep bass.',
		recipe: {
			tempo: [132, 146], swing: [0, 0.05], scale: 'naturalMinor', scales: ['dorian', 'phrygian', 'major'], keeps: ['bass', 'beat'], forms: ['minorloop', 'four', 'andalusian', 'climax', 'two'], layout: LONG_CHORDS, soft: true,
			synth: { waves: ['organ', 'hollow', 'triangle'], attack: [40, 100], decay: [900, 1200], cutoff: [900, 1900], res: [0.5, 0.8],
				unison: { chance: 1, voices: [2], detune: [7, 12], spread: [70, 100] },
				lfo: { chance: 0.8, target: 'pitch', depth: [4, 9], divisions: ['1/4', '1/2'] },
				reverb: { chance: 1, mix: [0.34, 0.44], decay: [2.6, 3], tone: [0.25, 0.45], reverse: 0.4 } },
			synthPattern: { gain: 1, rhythms: ['x.......x.......', 'x...........x...', 'x...............', 'x.......x...x...'], notes: 'line', span: [0, 7], vel: [0.55, 0.7], slides: [1, 1] },
			bass: { ...DEEP_BASS, gain: 0.6, rhythms: ['x---------------', 'x-----------~f--', 'x-------l-------'], vel: [0.7, 0.8] },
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
	// Item 101's, nine of twenty kept by ear (scripts/audition-songs-101; the maintainer's note 11 after PR 220). A
	// name with two of them has both, as Slipstream has three. Their rows, Chop, intros and weather are in the
	// recipe itself.
	// Cinematic (11a: "a "Soundtrack" type option as a subgenre under Ambient … but not from a "Nightmare" type
	// arrangement/key"). Its first: a sunrise: strings growing from almost nothing, one long tune
	'ambient-cinematic': { description: 'Cinematic: a sunrise in a film: strings growing from almost nothing, one long tune over them, a drum far away.',
		recipe: {
			tempo: [60, 72], swing: [0, 0], scale: 'major', scales: ['lydian', 'mixolydian'], forms: ['swell'], soft: true,
			synth: { waves: ['hollow', 'triangle', 'organ'], attack: [60, 160], decay: [1200, 1500], cutoff: [1600, 3400], res: [0.5, 0.8],
				unison: { chance: 1, voices: [2, 3], detune: [5, 10], spread: [60, 100] },
				lfo: { chance: 0.7, target: 'pitch', depth: [3, 6], divisions: ['1/4', '1/2'] },
				reverb: { chance: 1, mix: [0.38, 0.46], decay: [2.8, 3], tone: [0.4, 0.6] } },
			synthPattern: { rhythms: ['x.......x...x...', 'x.....x.x.......', 'x...x.......x...', 'x.......x.....x.'], notes: 'line', span: [2, 9], vel: [0.6, 0.75], slides: [1, 2] },
			bass: { ...DEEP_BASS, gain: 0.7, rhythms: ['x---------------', 'x-------x-------'], vel: [0.65, 0.75] },
			drums: { gain: 0.9, kit: [slot(['sub'], [-5, -2], [0.9, 1], [0.8, 0.95]), slot(['tom'], [-5, -2], [0.8, 1], [0.5, 0.65]), slot(['tom'], [-10, -7], [0.9, 1], [0.6, 0.75]), slot(['sizzle'], [-3, 0], [1, 1], [0.3, 0.42])],
				grooves: [{ k: 'x...............', s: '..........l.l.h.', p: 'x.......l.......', h: 'e...............' }, { k: 'x.........u.....', s: '............l.h.', p: 'x.....l...h.....', h: 'e...............' }, { k: 'x.......x.......', s: '......l.......h.', p: 'x...l...x...l...', h: 'c...............' }] },
			drift: { chance: 1, sounds: ['strings'], cutoff: [1200, 2600], more: { attack: 2.5, release: 3 }, progression: 'random', motion: { shape: 'swell', rates: [8, 16], depth: [0.4, 0.55] } },
			intro: { chance: 1, sounds: [null] },
		} },
	// Its second: soft keys going round while the chords move under them
	'ambient-cinematic-keys': { description: 'Cinematic: soft keys playing the same few notes over and over while the chords move under them, strings opening, big drums late.',
		recipe: {
			tempo: [74, 88], swing: [0, 0], scale: 'major', scales: ['lydian', 'dorian'], keeps: ['tune'], forms: ['climax', 'canon', 'four', 'cadence', 'aaba'], layout: TWO_BAR_CHORDS, soft: true,
			synth: { waves: ['triangle', 'glass', 'triangle'], attack: [1, 3], decay: [600, 1000], cutoff: [1800, 3600], res: [0.5, 0.7],
				filterEnv: { chance: 1, amount: [0.5, 1.2], ms: [120, 300] },
				delay: { chance: 0.6, divisions: ['1/8.', '1/4'], mix: [0.1, 0.18], pingPong: 1 },
				reverb: { chance: 1, mix: [0.32, 0.42], decay: [2.5, 3], tone: [0.4, 0.6] } },
			synthPattern: { rhythms: ['x.x.x.x.x.x.x.x.', 'xxx.xxx.xxx.xxx.', 'x.xxx.x.x.xxx.x.'], notes: 'arp', vel: [0.45, 0.6], pulse: ['x...x...x...x...', 'x.....x.....x...', 'x.......x.......'],
				arps: [[4, 2, 4, 0], [4, 2, 0, 2], [7, 4, 2, 4], [4, 2, 4, 5], [2, 4, 7, 4]] },
			bass: { ...DEEP_BASS, gain: 0.7, rhythms: ['x---------------', 'x-------x-------', 'x-----------f---'], vel: [0.65, 0.75] },
			drums: { gain: 0.8, kit: [slot(['sub', 'round'], [-4, -1], [0.8, 1], [0.75, 0.9]), slot(['tom'], [-4, -1], [0.7, 1], [0.45, 0.6]), slot(['tom'], [-9, -6], [0.9, 1], [0.5, 0.65]), slot(['shaker'], [-3, 0], [0.2, 0.4], [0.15, 0.25])],
				grooves: [{ k: 'x.......x.......', s: '..............ee', p: '....h.......h...', h: '' }, { k: 'x.......x.....x.', s: '......l.......h.', p: '...........l....', h: 'l.l.l.l.l.l.l.l.' }, { k: 'x...............', s: '........h...h.h.', p: 'x.....h.........', h: '' }] },
			drift: { chance: 1, sounds: ['strings', 'haze'], cutoff: [1000, 2400], more: { attack: 1.5, release: 2.5 }, progression: 'random', motion: { shape: 'sweep', rates: [16], depth: [0.4, 0.6] } },
			intro: { chance: 1, kinds: ['tune'] },
		} },
	// Dubstep (11d). Its first: the deep, empty end, a low growl that wobbles in time
	'club-dubstep': { description: 'Dubstep: half the speed it seems, a lot of empty space, a bass you feel that growls in time, a low synth wobbling over it, echoes going off into the dark.',
		recipe: {
			tempo: [138, 142], swing: [0, 0.08], scale: 'naturalMinor', scales: ['phrygian', 'dorian'], keeps: ['beat', 'bass'], forms: ['two', 'repeat', 'minorloop', 'build'],
			synth: { waves: ['sawtooth', 'square', 'hollow'], attack: [2, 6], decay: [1100, 1500], cutoff: [850, 1400], res: [2, 3.5],
				unison: { chance: 0.6, voices: [2], detune: [6, 12], spread: [40, 80] },
				lfo: { chance: 1, target: 'filter', depth: [650, 1200], divisions: ['1/8', '1/8T', '1/4', '1/4'] },
				delay: { chance: 1, divisions: ['1/4.', '1/8.'], mix: [0.2, 0.3], pingPong: 0.8 },
				reverb: { chance: 1, mix: [0.18, 0.28], decay: [2, 3], tone: [0.2, 0.4] } },
			synthPattern: { octave: -1, rhythms: ['x.....x...x.....', 'x...x.......x...', 'x.....x.......x.', '....x.....x...x.', 'x..x........x...'], notes: 'riff', degrees: [0, 0, 2, 6, 4], vel: [0.9, 1], slides: [1, 1] },
			bass: { move: { sounds: ['growl'], speeds: ['1/4', '1/4', '1/4T'], depth: [0.75, 0.85] }, gain: 0.7, waves: ['saw'], sub: [0.95, 1], cutoff: [70, 120], res: [0, 0.1], env: [0, 0.4], decay: [900, 1600], accent: [0.1, 0.3], slide: [80, 160],
				rhythms: ['x-----....x--~b-', 'x---......x-----', 'x-------..l--~..', 'x--.x-....f--~..'], vel: [0.85, 0.95] },
			drums: { gain: 0.62, kit: [slot(['sub', 'kick'], [-2, 1], [0.5, 0.8], [0.9, 1]), slot(['snare', 'clap'], [-3, 0], [0.7, 1], [0.75, 0.9]), slot(['rim', 'wood'], [-4, 0], [0.2, 0.5], [0.3, 0.45]), slot(['closed', 'shaker'], [-2, 1], [0.1, 0.3], [0.28, 0.4])],
				grooves: [{ k: 'x.....?...o.....', s: '........x.......', p: '...l..l....l..l.', h: 'l..l..l...l..l..' }, { k: 'x.........x..?..', s: '........x......g', p: '......l...l..l..', h: '..l..l.l..l..l.2' }, { k: 'x..x......x.....', s: '........x.......', p: '.....l.......l..', h: 'h.l.l.h.l.l.h.l3' }] },
			drift: { chance: 0.8, sounds: ['tide', 'haze'], cutoff: [400, 1100], progression: 'sway' },
			intro: { chance: 0.8, kinds: ['beat', 'tune'] },
			chop: { chance: 0.5, cut: ['off'], fill: ['stop', 'brake', 'echo'], every: ['change'], depth: [0.9, 1] },
			ambient: { chance: 0.3, sounds: [['rain']] },
		} },
	// Its second: the loud end, a long build and a drop
	'club-dubstep-heavy': { description: 'Dubstep: the loud end of it: a snarling, driven growl, a huge snare on the third beat, a long build and a drop.',
		recipe: {
			sweep: 'both',
			tempo: [140, 150], swing: [0, 0], scale: 'phrygian', scales: ['naturalMinor', 'harmonicMinor'], keeps: ['beat', 'bass'], forms: ['build', 'build', 'two'],
			synth: { waves: ['sawtooth', 'square', 'pulse'], attack: [1, 3], decay: [450, 800], cutoff: [600, 1100], res: [3, 5], pulseWidth: [15, 35],
				fm: { chance: 0.6, ratios: [0.5, 1, 2], index: [1, 3] },
				unison: { chance: 1, voices: [2, 3], detune: [10, 18], spread: [60, 100] },
				lfo: { chance: 1, target: 'filter', depth: [600, 1050], divisions: ['1/8T', '1/8', '1/16', '1/8.'] },
				drive: { chance: 1, amount: [0.2, 0.32], mix: [0.35, 0.5], tone: [2500, 5000] },
				reverb: { chance: 1, mix: [0.1, 0.18], decay: [1.2, 2] } },
			synthPattern: { octave: -1, rhythms: ['x.....x.....x...', 'x...x.....x.x...', 'x..x..x...x.....', 'x.......x..x..x.'], notes: 'riff', degrees: [0, 1, 0, 6, 3], vel: [0.85, 1], slides: [1, 2] },
			bass: { move: { sounds: ['growl'], speeds: ['mix'], depth: [0.9, 1] }, gain: 0.55, waves: ['saw'], sub: [0.9, 1], cutoff: [90, 160], res: [0, 0.1], env: [0.2, 0.8], decay: [600, 1200], accent: [0.2, 0.4], slide: [60, 120],
				rhythms: ['x-----x-....x---', 'x--.x---..x-x---', 'x--x--x---x-----'], vel: [0.85, 0.95] },
			drums: { gain: 0.6, kit: [slot(['kick', 'subclick'], [0, 2], [0.5, 0.8], [0.95, 1]), { ...slot(['crack', 'snare'], [-1, 2], [0.7, 1], [0.9, 1]), snap: 0.6 }, slot(['china', 'tom'], [-3, 0], [0.4, 0.8], [0.35, 0.5]), slot(['closed'], [0, 3], [0.1, 0.25], [0.32, 0.45])],
				grooves: [{ k: 'x.....x...x.....', s: '........x.......', p: 'c.............l.', h: 'h.l.h.l.h.l.h.l3' }, { k: 'x..x......x..x..', s: '........x.....g.', p: 'e...............', h: 'hlhlh.h.hlh2h.hl' }, { k: 'x.........x...x.', s: '........x......2', p: '............l.l.', h: 'h.h.h.h3h.h.h.h.' }] },
			drift: { chance: 0.7, sounds: ['strings', 'trance'], cutoff: [900, 2000], progression: 'sway' },
			intro: { chance: 0.6, kinds: ['tune', 'beat'] },
			chop: { chance: 0.7, cut: ['off'], fill: ['climb', 'stop'], every: ['change'], depth: [0.9, 1] },
		} },
	// UK garage (11d): the skipping beat, from the night bus. (A bright one was left out; hence the id's second word)
	'club-garage-night': { description: 'UK garage: the same skipping beat, heard from the night bus: soft clicks for drums, a blurred voice, a warm low bass, rain far off.',
		recipe: {
			tempo: [128, 136], swing: [0.14, 0.24], scale: 'naturalMinor', scales: ['dorian'], keeps: ['beat', 'bass'], forms: ['minorloop', 'four', 'two', 'canon'], layout: LONG_CHORDS, soft: true,
			synth: { waves: ['hollow', 'sine', 'triangle'], attack: [20, 60], decay: [350, 800], cutoff: [1000, 2200], res: [0.5, 1],
				pitchEnv: { chance: 0.5, semis: [1, 2], ms: [80, 160] },
				unison: { chance: 0.7, voices: [2], detune: [8, 14], spread: [60, 100] },
				delay: { chance: 1, divisions: ['1/8.', '1/4'], mix: [0.2, 0.3], pingPong: 1 },
				reverb: { chance: 1, mix: [0.34, 0.44], decay: [2.5, 3], tone: [0.25, 0.4], reverse: 0.5 },
				tape: { chance: 1, age: [0.25, 0.4], wobble: [0.25, 0.4], vinyl: 0.8 } },
			synthPattern: { rhythms: ['x.....x..x......', '...x..x.......x.', 'x..x.......x....', '......x..x..x...'], notes: 'line', span: [2, 9], vel: [0.6, 0.8], slides: [1, 2] },
			bass: { move: { sounds: ['churn'], speeds: ['1/1', '1/1', '2/1'], depth: [0.7, 0.85] }, ...DEEP_BASS, gain: 0.85, decay: [900, 1500], rhythms: ['x-----..x--~f---', 'x-------....l---', 'x---..x-----~b--'], vel: [0.75, 0.85] },
			drums: { kit: [slot(['round', 'sub'], [-2, 1], [0.35, 0.6], [0.8, 0.95]), slot(['rim', 'wood'], [-3, 0], [0.3, 0.6], [0.6, 0.75]), slot(['wood', 'conga'], [2, 6], [0.1, 0.25], [0.25, 0.38]), slot(['shaker', 'closed'], [-1, 3], [0.1, 0.25], [0.28, 0.4])],
				grooves: [{ k: 'x.........x.....', s: '....x.......x..g', p: '.l....l..l....?.', h: '..hl..hl..hl..hl' }, { k: 'x......?..x.....', s: '....x..g....x...', p: '...l.....l..l...', h: '..h2..h...h...h2' }, { k: 'x.....x...x.....', s: '....x.......x...', p: '......l....l..l.', h: 'l.h.l.hll.h.l.hl' }] },
			drift: { chance: 1, sounds: ['haze', 'strings'], cutoff: [700, 1600], progression: 'random', pulse: { mode: 'duck', depth: [0.4, 0.6] } },
			intro: { chance: 0.8, kinds: ['tune'] },
			ambient: { chance: 0.9, through: 0.8, sounds: [['rain']], distance: [0.5, 0.85] },
		} },
	// Homemade's relatives (11e): drums made of the Synth again, some in tune with the song (HitRecipe's `step`).
	// Kitchen's first: pots, pans, a glass and a whisk, a wooden-spoon tune
	'idm-kitchen': { description: 'Kitchen: pots, pans and glasses, every one made of the Synth and in tune with the song, a wooden-spoon tune over them.',
		recipe: {
			tempo: [96, 116], swing: [0.06, 0.16], scale: 'pentMajor', scales: ['mixolydian', 'major'], keeps: ['beat'], forms: ['call', 'three', 'doowop', 'rondo', 'four'],
			handmade: [
				{ name: 'Pot', hz: [95, 190], step: 0, sound: { waves: ['triangle', 'sine'], attack: [1, 1], decay: [160, 300], cutoff: [900, 2200], res: [0.5, 1], pitchEnv: { chance: 1, semis: [2, 5], ms: [20, 45] } } },
				{ name: 'Pan', hz: [260, 520], step: 4, sound: { waves: ['sine'], attack: [1, 1], decay: [220, 420], cutoff: [2200, 4200], res: [0.5, 0.8], fm: { chance: 1, ratios: [2.7, 1.5], index: [0.6, 1.3] } } },
				{ name: 'Glass', hz: [700, 1400], step: 2, sound: { waves: ['sine'], attack: [1, 1], decay: [260, 520], cutoff: [5000, 9000], res: [0.5, 0.7], fm: { chance: 0.7, ratios: [2.7, 3.5], index: [0.2, 0.6] } } },
				{ name: 'Whisk', hz: [900, 1500], sound: { waves: ['sine'], attack: [1, 4], decay: [30, 70], cutoff: [3500, 6500], res: [0.5, 1], noise: { chance: 1, amount: [0.6, 0.85], color: [0.5, 0.75], burst: [20, 55] } } },
			],
			synth: { waves: ['triangle', 'sine', 'glass'], attack: [1, 2], decay: [120, 260], cutoff: [1800, 4000], res: [0.5, 1],
				filterEnv: { chance: 0.6, amount: [0.6, 1.4], ms: [40, 90] },
				delay: { chance: 0.6, divisions: ['1/8.', '1/8'], mix: [0.12, 0.2], pingPong: 1 },
				reverb: { chance: 1, mix: [0.14, 0.22], decay: [0.8, 1.4], tone: [0.5, 0.7] } },
			synthPattern: { rhythms: ['x..x.x..x..x.x..', 'x.x..x.x..x.x...', '..x.x..x..x.x..x', 'x..r..x...x..r..'], notes: 'line', span: [0, 9], climb: 0.6, vel: [0.8, 1] },
			bass: { waves: ['saw'], sub: [0.85, 1], cutoff: [110, 220], res: [0, 0.2], env: [0.3, 1], decay: [240, 500], accent: [0.2, 0.4], slide: [50, 100],
				rhythms: ['x.....f.x.....o.', 'x..x....f..f....', 'x...f...x..t.f..'], vel: [0.85, 1] },
			drums: { kit: [slot(['round'], [0, 0], [1, 1], [0.75, 0.85]), slot(['conga'], [0, 0], [1, 1], [0.42, 0.55]), slot(['wood'], [0, 0], [1, 1], [0.38, 0.5]), slot(['shaker'], [0, 0], [1, 1], [0.44, 0.56])],
				grooves: [{ k: 'x..x....x..x..l.', s: '....x..l....x.l.', p: '..l...h...l..h..', h: 'l.hll.hll.hll.hl' }, { k: 'x.....x.x.......', s: '....x.l..l..x..2', p: 'l.....l..h....l.', h: '..h.l.h.l.h.l.h.' }, { k: 'x...l..x..x.....', s: '...l..x....l..x.', p: '.....h..l....h..', h: 'h.ll.h.lh.ll.h.l' }] },
			drift: { chance: 0.4, sounds: ['haze'], cutoff: [700, 1500], progression: 'hold' },
			intro: { chance: 0.8, kinds: ['beat'] },
		} },
	// Its second: mostly glasses, filled to different heights
	'idm-kitchen-glass': { description: 'Kitchen: mostly glasses, filled to different heights, ringing round one another over a slow pot of a kick.',
		recipe: {
			tempo: [78, 94], swing: [0, 0.08], scale: 'major', scales: ['lydian', 'pentMajor'], keeps: ['beat'], forms: ['canon', 'four', 'two', 'climax'], layout: TWO_BAR_CHORDS, soft: true,
			handmade: [
				{ name: 'Big pot', hz: [70, 140], step: 0, sound: { waves: ['sine'], attack: [1, 2], decay: [300, 520], cutoff: [600, 1400], res: [0.5, 0.8], pitchEnv: { chance: 1, semis: [2, 4], ms: [25, 60] } } },
				{ name: 'Half-full glass', hz: [440, 880], step: 4, sound: { waves: ['sine'], attack: [1, 1], decay: [500, 900], cutoff: [3500, 7000], res: [0.5, 0.7], fm: { chance: 1, ratios: [2.7], index: [0.2, 0.5] } } },
				{ name: 'Full glass', hz: [330, 660], step: 2, sound: { waves: ['sine', 'triangle'], attack: [1, 2], decay: [450, 800], cutoff: [3000, 6000], res: [0.5, 0.7], fm: { chance: 0.6, ratios: [2.7, 4], index: [0.1, 0.4] } } },
				{ name: 'Spoon', hz: [1100, 1700], sound: { waves: ['triangle'], attack: [1, 1], decay: [15, 35], cutoff: [4000, 7000], res: [0.5, 1.5], pitchEnv: { chance: 1, semis: [3, 7], ms: [4, 9] } } },
			],
			synth: { waves: ['sine', 'hollow', 'triangle'], attack: [8, 30], decay: [500, 1000], cutoff: [1400, 3000], res: [0.5, 0.8],
				lfo: { chance: 0.7, target: 'amp', depth: [20, 40], divisions: ['1/8', '1/8T'] },
				delay: { chance: 0.8, divisions: ['1/4', '1/8.'], mix: [0.15, 0.25], pingPong: 1 },
				reverb: { chance: 1, mix: [0.28, 0.38], decay: [2, 2.8] } },
			synthPattern: { rhythms: ['x.......x.......', 'x.....x.....x...', 'x...........x...', '....x.......x...'], notes: 'line', span: [0, 7], vel: [0.55, 0.75], slides: [0, 1] },
			bass: { ...DEEP_BASS, gain: 0.7, rhythms: ['x-------x-------', 'x-----------f---', 'x-----....l-----'], vel: [0.65, 0.75] },
			drums: { kit: [slot(['round'], [0, 0], [1, 1], [0.75, 0.85]), slot(['conga'], [0, 0], [1, 1], [0.3, 0.42]), slot(['wood'], [0, 0], [1, 1], [0.32, 0.44]), slot(['shaker'], [0, 0], [1, 1], [0.2, 0.3])],
				grooves: [{ k: 'x.......x.......', s: '..x..l....x..l..', p: 'l...h..l.h..l..h', h: '....h.......h...' }, { k: 'x.........x.....', s: 'l..h..l..h..l...', p: '..h..l..h..l..h.', h: '....h..l....h..l' }, { k: 'x.......x..l....', s: '...h...l...h...l', p: '.l...h...l...h..', h: '....h.......h.l.' }] },
			drift: { chance: 0.7, sounds: ['haze', 'strings'], cutoff: [700, 1600], progression: 'random' },
			intro: { chance: 0.7, kinds: ['beat', 'tune'] },
		} },
	// Machine room's first: a huge, slow press, chains and steam
	'idm-machine': { description: 'Machine room: a huge, slow press coming down, chains, steam, and somewhere behind it a long, dark chord.',
		recipe: {
			tempo: [74, 92], swing: [0, 0], scale: 'phrygian', scales: ['naturalMinor', 'harmonicMinor'], keeps: ['beat', 'bass'], forms: ['two', 'minorloop', 'four', 'andalusian'], layout: TWO_BAR_CHORDS,
			handmade: [
				{ name: 'Press', hz: [38, 55], step: 0, sound: { waves: ['sine', 'triangle'], attack: [1, 1], decay: [450, 800], cutoff: [700, 1800], res: [0.5, 1.5], pitchEnv: { chance: 1, semis: [18, 30], ms: [25, 60] }, noise: { chance: 1, amount: [0.25, 0.45], color: [0.1, 0.3], burst: [30, 90] } } },
				{ name: 'Girder', hz: [150, 260], step: 4, sound: { waves: ['triangle'], attack: [1, 1], decay: [280, 520], cutoff: [1200, 2600], res: [0.5, 1.2], fm: { chance: 1, ratios: [1.41, 2.76], index: [2, 4] } } },
				{ name: 'Chain', hz: [500, 900], sound: { waves: ['square', 'triangle'], attack: [1, 1], decay: [40, 90], cutoff: [2000, 3800], res: [1, 3], fm: { chance: 1, ratios: [3.5, 1.41], index: [2, 5] } } },
				{ name: 'Steam', hz: [700, 1200], sound: { waves: ['sine'], attack: [4, 15], decay: [120, 260], cutoff: [2500, 5000], res: [0.5, 1.5], noise: { chance: 1, amount: [0.8, 1], color: [0.35, 0.6], burst: [90, 220] } } },
			],
			synth: { waves: ['square', 'sawtooth', 'hollow'], attack: [2, 10], decay: [500, 1000], cutoff: [400, 900], res: [1, 3],
				lfo: { chance: 0.7, target: 'filter', depth: [250, 700], divisions: ['1/2', '1/4', '1/1'] },
				drive: { chance: 0.6, amount: [0.15, 0.25], mix: [0.25, 0.4], tone: [1500, 3000] },
				delay: { chance: 0.6, divisions: ['1/4.', '1/4'], mix: [0.15, 0.25], pingPong: 1 },
				reverb: { chance: 1, mix: [0.26, 0.36], decay: [2.4, 3], tone: [0.15, 0.35] } },
			synthPattern: { octave: -1, rhythms: ['x.........x.....', 'x.......x.......', 'x.....x.........', '........x...x...'], notes: 'riff', degrees: [0, 1, 0, 4, 3], vel: [0.7, 0.9], slides: [1, 1] },
			bass: { ...DEEP_BASS, gain: 0.6, rhythms: ['x---------------', 'x-------x---~b--', 'x-----------~l--'], vel: [0.7, 0.8] },
			drums: { kit: [slot(['round'], [0, 0], [1, 1], [0.75, 0.85]), slot(['conga'], [0, 0], [1, 1], [0.5, 0.65]), slot(['wood'], [0, 0], [1, 1], [0.26, 0.38]), slot(['shaker'], [0, 0], [1, 1], [0.3, 0.42])],
				grooves: [{ k: 'x.......x.x.....', s: '....x.......x...', p: '..l.l.l...l.l.l3', h: '......h.......h.' }, { k: 'x.....x.........', s: '........x.......', p: 'l..l..l..l..l..l', h: '............h...' }, { k: 'x..x......x.....', s: '....x.......x..g', p: 'h.l.h.l.h.l.h.l3', h: '..h.......h.....' }] },
			drift: { chance: 1, sounds: ['tide'], cutoff: [350, 800], progression: 'hold' },
			intro: { chance: 0.9, kinds: ['beat'] },
			chop: { chance: 0.5, cut: ['off'], fill: ['brake', 'stop'], every: ['change'], depth: [0.9, 1] },
		} },
	// Its second: a conveyor belt at a steady trot
	'idm-machine-belt': { description: 'Machine room: a conveyor belt that won\'t stop: small, even clanks and hisses at a steady trot, a low hum under them.',
		recipe: {
			tempo: [118, 130], swing: [0, 0], scale: 'dorian', scales: ['naturalMinor', 'phrygian'], keeps: ['beat', 'bass'], forms: ['repeat', 'two', 'repeat'],
			handmade: [
				{ name: 'Piston', hz: [48, 70], step: 0, sound: { waves: ['sine'], attack: [1, 1], decay: [180, 300], cutoff: [900, 2200], res: [0.5, 1], pitchEnv: { chance: 1, semis: [14, 24], ms: [18, 40] } } },
				{ name: 'Clank', hz: [220, 400], step: 0, sound: { waves: ['triangle', 'sine'], attack: [1, 1], decay: [120, 240], cutoff: [1800, 3400], res: [0.5, 1.5], fm: { chance: 1, ratios: [1.41, 2.76], index: [1.5, 3] } } },
				{ name: 'Ratchet', hz: [600, 1100], sound: { waves: ['square', 'pulse'], attack: [1, 1], decay: [15, 40], cutoff: [2200, 4500], res: [1, 4] } },
				{ name: 'Valve', hz: [900, 1400], sound: { waves: ['sine'], attack: [1, 3], decay: [40, 90], cutoff: [4000, 7000], res: [0.5, 1.5], noise: { chance: 1, amount: [0.7, 0.9], color: [0.5, 0.75], burst: [30, 80] } } },
			],
			synth: { waves: ['square', 'hollow', 'triangle'], attack: [1, 4], decay: [120, 280], cutoff: [900, 2000], res: [1.5, 3.5],
				lfo: { chance: 1, target: 'filter', depth: [400, 1000], divisions: ['4/1', '8/1', '2/1'] },
				delay: { chance: 1, divisions: ['1/8.', '1/16'], mix: [0.16, 0.26], pingPong: 1 },
				reverb: { chance: 1, mix: [0.18, 0.28], decay: [1.6, 2.4], tone: [0.2, 0.4] } },
			synthPattern: { rhythms: ['x.x.x.x.x.x.x.x.', 'x..x..x..x..x..x', 'x...x.x.x...x.x.'], notes: 'root', degrees: [2, 4, 6], vel: [0.8, 0.95], accents: 'beats15' },
			bass: { waves: ['saw', 'square'], sub: [0.7, 0.95], cutoff: [140, 280], res: [0.1, 0.3], env: [0.4, 1.2], decay: [160, 300], accent: [0.2, 0.5], slide: [40, 80],
				rhythms: ['x.x.x.x.x.x.x.x.', '..x...x...x...x.', 'x.xx..x.x.xx..b.'], vel: [0.9, 1] },
			drums: { kit: [slot(['round'], [0, 0], [1, 1], [0.95, 1]), slot(['conga'], [0, 0], [1, 1], [0.5, 0.62]), slot(['wood'], [0, 0], [1, 1], [0.32, 0.42]), slot(['shaker'], [0, 0], [1, 1], [0.36, 0.46])],
				grooves: [{ k: FOUR, s: '......x.......x.', p: 'l2l.l2l.l2l.l2l.', h: '..h...h...h...h.' }, { k: FOUR, s: '...x..x....x..x.', p: '..l.l.l...l.l.l3', h: '....h.......h...' }, { k: 'x...x...x...x.?.', s: '..x.......x..x..', p: 'l.l.l.l.l.l.l.l.', h: '..h...h...h..hh.' }] },
			drift: { chance: 0.8, sounds: ['tide', 'haze'], cutoff: [400, 1000], progression: 'hold' },
			intro: { chance: 0.9, kinds: ['beat', 'building'] },
			chop: { chance: 0.5, cut: ['off', 'skip'], fill: ['stop', 'climb'], every: ['change'], depth: [0.6, 0.9], in: ['build', 'breakdown'] },
		} },
	// Chase, in Nightmare where Dungeon was: hiding, holding your breath. (The running one was left out)
	'horror-chase-hide': { description: 'Chase: holding your breath: a clock, little plucked footsteps, long gaps, and then something bangs.',
		recipe: {
			tempo: [100, 116], swing: [0, 0.05], scale: 'naturalMinor', scales: ['harmonicMinor', 'phrygian'], keeps: ['beat'], forms: ['two', 'aaba', 'call', 'rondo'],
			synth: { waves: ['triangle', 'pulse', 'hollow'], attack: [1, 2], decay: [60, 130], cutoff: [1200, 2600], res: [0.5, 1.5], pulseWidth: [30, 50],
				filterEnv: { chance: 1, amount: [0.8, 1.6], ms: [30, 80] },
				delay: { chance: 0.6, divisions: ['1/4.', '1/8.'], mix: [0.12, 0.2], pingPong: 1 },
				reverb: { chance: 1, mix: [0.22, 0.32], decay: [2, 2.8], tone: [0.25, 0.45] } },
			synthPattern: { rhythms: ['x.x...x.x.......', 'x..x..x.....x.x.', 'x.x.x.......x...', '..x.x...x.x.x...'], notes: 'arp', vel: [0.85, 1],
				arps: [[0, 2, 4, 5, 4, 2], [7, 6, 4, 5, 2, 1], [0, 1, 2, 4, 6, 5], [4, 5, 4, 2, 1, 0]] },
			bass: { gain: 0.8, waves: ['saw'], sub: [0.85, 1], cutoff: [90, 180], res: [0, 0.1], env: [0, 0.5], decay: [500, 1000], accent: [0.2, 0.5], slide: [80, 160],
				rhythms: ['x...........b...', 'x-----..........', 'x.......x.....l.'], vel: [0.75, 0.9] },
			drums: { gain: 0.55, kit: [slot(['sub', 'round'], [-4, -1], [0.7, 1], [0.8, 0.95]), slot(['wood', 'rim'], [2, 6], [0.05, 0.15], [0.5, 0.62]), slot(['tom'], [-10, -6], [0.8, 1], [0.7, 0.85]), slot(['closed'], [2, 5], [0.05, 0.1], [0.36, 0.48])],
				grooves: [{ k: 'x.x.............', s: 'h.l.h.l.h.l.h.l.', p: '........u.......', h: '' }, { k: 'x.......x.x.....', s: 'h...l...h...l...', p: '..............e.', h: '..l...l...l...l.' }, { k: 'x.x.....x.x.....', s: 'h.l.h.l.h.l.h.l.', p: '......e.....c...', h: '' }] },
			drift: { chance: 1, sounds: ['tide', 'strings'], cutoff: [350, 900], progression: 'hold', motion: { shape: 'swell', rates: [4, 8], depth: [0.4, 0.6] } },
			intro: { chance: 0.8, kinds: ['beat', 'tune'], sounds: [null] },
			chop: { chance: 0.6, cut: ['off'], fill: ['stop'], every: ['change'], depth: [1, 1] },
			ambient: { chance: 0.5, sounds: [['wind']], distance: [0.3, 0.7], breathe: [-0.7, -0.3] },
		} },
	// Item 104's, by ear (the maintainer's notes 11 and 13 after PR 224; scripts/audition-notes-224), each as it was heard.
	// Downtempo, in Lofi, nearer Noir and Trip hop than Lofi: a dusty break and a bass that sings
	'lofi-downtempo': { description: 'Downtempo: a dusty, unhurried break, a round bass line that sings, electric keys echoing, warm chords behind.',
		recipe: {
			drummer: { style: 'lazy', kit: 'recorded', solos: ['open', 'round'] },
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
	// Its second, "Desk lamp": almost nothing, for working at night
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
	// Afro house, in Club (heard as "Drum circle: Dance floor")
	'club-afro': { description: 'Afro house: four on the floor under rolling congas and calling toms, a wooden riff, the bass between the kicks.',
		recipe: {
			pump: [0.45, 0.55],
			tempo: [120, 124], swing: [0.04, 0.1], scale: 'phrygian', scales: ['pentMinor'], keeps: ['beat', 'bass'], forms: ['repeat', 'two', 'build'], layout: TWO_BAR_CHORDS,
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
			drift: { chance: 0.7, sounds: ['haze', 'tide'], cutoff: [400, 900], progression: 'hold' },
			intro: { chance: 1, kinds: ['beat'] },
			chop: { chance: 0.5, cut: ['off'], fill: ['stop', 'echo'], every: ['change'], depth: [0.9, 1] },
		} },
	// Ritual, in Ambient (heard as "Drum circle: Slow ritual"): its drums are the tune, so it keeps its breaks (see SOFT)
	'ambient-ritual': { description: 'Ritual: huge, slow drums in a valley, a droning voice that opens and closes, sticks answering from far off.',
		recipe: {
			tempo: [78, 88], swing: [0, 0], scale: 'phrygian', scales: ['pentMinor'], keeps: ['beat'], forms: ['two', 'repeat', 'swell'], layout: TWO_BAR_CHORDS,
			synth: { waves: ['sawtooth', 'hollow'], attack: [40, 90], decay: [1200, 1500], cutoff: [320, 620], res: [3, 5], unison: { chance: 1, voices: [2], detune: [5, 10], spread: [40, 70] },
				lfo: { chance: 1, target: 'filter', depth: [260, 480], divisions: ['1/8T', '1/8', '1/4'] },
				reverb: { chance: 1, mix: [0.28, 0.36], decay: [2.6, 3], tone: [0.25, 0.4] } },
			synthPattern: { octave: -1, rhythms: ['x.......x.......', 'x.........x.....', 'x.......x..x....'], notes: 'root', degrees: [0, 1, 4], vel: [0.7, 0.85], slides: [0, 1] },
			bass: { gain: 0.6, waves: ['saw'], sub: [1, 1], cutoff: [70, 110], res: [0, 0.1], env: [0, 0.4], decay: [1500, 2000], accent: [0.1, 0.2], slide: [140, 240], rhythms: ['x---------------', 'x-------x-------'], vel: [0.7, 0.8] },
			drums: { kit: [slot(['sub', 'round'], [-5, -2], [0.9, 1], [0.9, 1]), slot(['tom'], [-4, 0], [0.8, 1], [0.7, 0.85]), slot(['tom'], [-10, -7], [0.9, 1], [0.75, 0.9]), slot(['wood', 'rim'], [-3, 2], [0.3, 0.6], [0.3, 0.42])],
				grooves: [
					{ k: 'x.....x...x.....', s: '...h..h.l..h..hx', p: 'x.......x.....l.', h: '..l..h....l..h.2' },
					{ k: 'x..x......x.....', s: '......h.h...x.h3', p: 'x.....l.x.......', h: '.h..l....h..l.l.' },
					{ k: 'x.......x..x....', s: 'l.h..l.h..x.l.hx', p: 'x...l...x.....x.', h: '....h..l....h..l' }] },
			drift: { chance: 1, sounds: ['tide'], cutoff: [260, 600], progression: 'hold' },
			intro: { chance: 1, kinds: ['beat', 'tune'] },
			ambient: { chance: 0.6, sounds: [['wind'], ['crickets']], distance: [0.3, 0.7] },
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
	// Item 76's, measured on pattern A (8 bars, three songs each) beside nine of the flavours above
	// (their median −20.8 dB RMS), then rolled again with the trims and Drift's Level in
	'horror-haunted': -8, 'underwater-deep': -6, 'idm-wonky': -5, 'underwater-lagoon': -5,
	'game-final': -4, 'game-chip': -1.5, 'beach-dub': -1.5,
	// Item 87's, the same way (their recipes hold a balance of their own first: a part's `gain`)
	'idm-cascade': -6.5,
	'daydream-gaze': -3, 'trap-sigil': -3.5, 'idm-deconstructed': -8, 'dnb-halftime': -7.5, 'trap-drag': -6.5,
	'horror-soundtrack': -6, 'trap-drill': -4.5, 'lofi-noir': -3.5, 'club-jersey': -3.5, 'horror-dungeon': -2.5, 'idm-mashup': -1.5,
	'idm-undertow-machine': -1, 'idm-undertow-tide': -2, // (item 94)
	'daydream-fuzz': -4.5, 'daydream-fuzz-heavy': -5.5, 'daydream-fuzz-bright': -4.5, // (item 95)
	// Item 101's, the same way, after a balance of each recipe's own (scripts/audition-songs-101)
	'ambient-cinematic': -4, 'ambient-cinematic-keys': -3.5, 'club-dubstep': -1, 'club-dubstep-heavy': -8, 'club-garage-night': -4,
	'idm-kitchen-glass': -2.5, 'idm-machine': -3.5,
	'ambient-ritual': -1.5, 'lofi-downtempo-desk': -2, // (item 104)
};

// Drift under the others (item 69, the maintainer's 13a; picked by ear, A: "3 dB under the
// loudest"): Drift's Level in the rail, which Roll a song sets in each flavour, so its loud
// moments sit 3 dB under the loudest other instrument's. Measured on the app's own renders:
// three songs rolled in each flavour (scripts/audition-roll-song/roll.cjs), pattern A's stems
// for 8 bars at Drift's Level 0.6, each stem's loud moments (the 90th percentile of 400 ms
// K-weighted windows, measure.py); the median of the songs Drift played in (Neuro's and
// Industrial's, where it plays one roll in five, with its chord held). At 0.6 Drift was 1–9 dB
// over the loudest other in most flavours (Witch house, Float and Jungle the most). Where it was
// that far under already, none: 0.6 (roll.ts's DRIFT_FULL; never louder than it was): Acid, Neuro and
// Industrial; Chiptune never plays it.
export const DRIFT_LEVEL: Readonly<Record<string, number>> = {
	'idm-homemade': 0.22, 'idm-cascade': 0.17, 'idm-marbles': 0.34, 'idm-phase': 0.26,
	'ambient-float': 0.18, 'ambient-pulse': 0.26, 'ambient-bells': 0.26, 'synthwave-outrun': 0.3,
	'synthwave-night': 0.25, 'synthwave-sunset': 0.31, 'house-deep': 0.54, 'techno-driving': 0.47,
	'techno-hypnotic': 0.47, 'trance-uplifting': 0.38, 'trance-progressive': 0.45, 'dnb-liquid': 0.23,
	'dnb-jungle': 0.18, 'idm-warm': 0.21, 'pop-synthpop': 0.35, 'pop-hyperpop': 0.21,
	'trap-trap': 0.19, 'trap-witch': 0.19, 'trap-dark': 0.34, 'lofi-lofi': 0.24,
	'lofi-triphop': 0.25, 'lofi-chill': 0.23, 'game-boss': 0.45,
	// Item 76's, the same way, with their trims in (Drift isn't trimmed, so a trim puts it further
	// over): Wonky's from its one song with Drift; Chip boss never plays it
	'idm-cutup': 0.4, 'idm-clockwork': 0.33, 'idm-wonky': 0.37, 'horror-haunted': 0.23,
	'horror-dream': 0.27, 'beach-reggae': 0.31, 'game-final': 0.29,
	'underwater-lagoon': 0.31, 'underwater-deep': 0.18,
	// Dub's, 0.41 until item 87, when Drift came to play in all its songs: measured again on eight, its
	// loud moments 2.5 dB under the bass, as in the song the maintainer liked
	'beach-dub': 0.31,
	// Item 87's. Soundtrack's strings are its lead, Gaze's half of its wall: level with the loudest
	'horror-soundtrack': 0.34, 'horror-dungeon': 0.22, 'daydream-pop': 0.25, 'daydream-gaze': 0.22, 'lofi-noir': 0.25,
	'trap-drag': 0.21, 'trap-drill': 0.23, 'trap-sigil': 0.29, 'dnb-halftime': 0.28, 'dnb-minimal': 0.3, 'club-jersey': 0.34,
	'idm-arpstorm': 0.24, 'ambient-garden': 0.27,
	'trap-swoon': 0.22, 'trap-slowrave': 0.22, // (item 91)
	// Item 94's: the strings a little nearer than 3 dB under the loudest, as they're half the idea
	'idm-slipstream': 0.26, 'idm-slipstream-silk': 0.38, 'idm-slipstream-jet': 0.27,
	'idm-undertow': 0.34, 'idm-undertow-machine': 0.3, 'idm-undertow-tide': 0.5,
	// Item 95's: the strummed guitar, level with the loudest
	'daydream-fuzz': 0.34, 'daydream-fuzz-heavy': 0.22, 'daydream-fuzz-bright': 0.4,
	// Item 101's kinds. (The newer sounds in the older kinds have a Level each, in their recipe's `own`)
	'ambient-cinematic': 0.23, 'ambient-cinematic-keys': 0.21, 'club-dubstep': 0.23, 'club-dubstep-heavy': 0.34, 'club-garage-night': 0.26,
	'idm-kitchen': 0.21, 'idm-kitchen-glass': 0.24, 'idm-machine': 0.2, 'idm-machine-belt': 0.38, 'horror-chase-hide': 0.22,
	'lofi-downtempo': 0.3, 'lofi-downtempo-desk': 0.29, 'club-afro': 0.2, 'ambient-ritual': 0.24, // (item 104)
};

/** A flavour's recipe with its trim on the Synth's and Bass's velocities and the Drums' levels,
 * and Drift's Level (item 69) */
export function trimmedRecipe(id: string, rc: StyleRecipe): StyleRecipe {
	const db = LEVEL_DB[id] ?? 0, level = DRIFT_LEVEL[id];
	const out = level == null ? rc : { ...rc, drift: { ...rc.drift, level } };
	if (!db) return out;
	// (times a part's own gain, where a recipe has one for its balance)
	const trim = <T extends { gain?: number }>(part: T): T => ({ ...part, gain: (part.gain ?? 1) * 10 ** (db / 20) });
	return { ...out, synthPattern: trim(rc.synthPattern), bass: rc.bass && trim(rc.bass), drums: rc.drums && trim(rc.drums) };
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
	beach: { synthPattern: { accents: 'all' }, bass: { ties: [0, 1] }, drums: { ghosts: { at: [7, 15, 3], count: [1, 2] } } },
	underwater: { synthPattern: { slides: [1, 2], slidesUp: true }, drift: { motion: { shape: 'sweep', rates: [8], depth: [0.25, 0.35] } } },
	// Item 87's, 91's, 101's and 104's write their own in their recipes, not their group's
	'horror-soundtrack': {}, 'horror-dungeon': {}, 'lofi-noir': {}, 'trap-drag': {}, 'trap-drill': {}, 'trap-sigil': {}, 'trap-swoon': {}, 'trap-slowrave': {}, 'dnb-halftime': {}, 'dnb-minimal': {}, 'ambient-garden': {},
	'ambient-cinematic': {}, 'ambient-cinematic-keys': {}, 'horror-chase-hide': {},
	'lofi-downtempo': {}, 'lofi-downtempo-desk': {}, 'club-afro': {}, 'ambient-ritual': {},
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
// - Chop (item 65) as an emphasis (item 75's marks; roll.ts's styleChopSong()): a fill at two of
//   the song's turning points at most (the drop, into a breakdown, the intro's end...), or a cut in
//   its build alone (`in`), in some songs (the maintainer, after the audition: "not as an overused
//   effect that repeats 10x per song");
// - the snare's Snap (item 68); Drift's chords struck every bar (Strike, item 43);
// - how often a song opens with an intro (item 70), and which.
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
const CLUB_CHOP: ChopRecipe = { chance: 0.5, cut: ['off', 'off', 'trance'], fill: ['stop', 'brake', 'roll'], every: ['change'], depth: [0.8, 1], in: ['build'] };
const CLUB_INTRO: StyleRecipe['intro'] = { chance: 0.9, kinds: ['beat', 'building'] };
const CLUB: More = { turn: 0.4, bassTurn: 0.5, intro: CLUB_INTRO, chop: CLUB_CHOP };
export const MORE: Readonly<Record<string, More>> = {
	'ambient-float': { rhythms: ['x...x.......x...', 'x.........x.....'], intro: { chance: 0.6, kinds: ['tune'] } },
	'ambient-pulse': { rhythms: ['x.x.x.x.x..x.x..', 'x..x..x..x..x.x.'], grooves: [{ k: 'x.....x.x.......', s: '', p: 'l.l.l.l.l.l.l.l.', h: '' }],
		intro: { chance: 0.6, kinds: ['tune', 'beat'] } },
	'ambient-bells': { rhythms: ['x.....x.....x...', 'x...x...........'], intro: { chance: 0.6, kinds: ['tune'] } },
	'synthwave-outrun': { rhythms: ['x.xxx.xxx.xxx.x.', 'xxx.xxx.xxx.xxx.'], bassRhythms: ['xxoxxxoxxxoxxxox'], turn: 0.5, bassTurn: 0.4,
		chop: FILLS_AT_CHANGE(0.2, ['roll', 'stop']) },
	'synthwave-night': { rhythms: ['x..x..x...x..x..', 'x.x..x..x.x..x..'], bassRhythms: ['x.xx.xx.x.xx.xx.'], turn: 0.5, bassTurn: 0.4,
		chop: FILLS_AT_CHANGE(0.2, ['stop', 'brake']) },
	'synthwave-sunset': { rhythms: ['x.x...x...x.x.x.', '..x.x...x.x.x...'], waves: ['pulse'], turn: 0.6, bassTurn: 0.4 },
	'pop-synthpop': { rhythms: ['x.xx.x.xx.x..x..', 'x...x.xxx...x.x.'], bassRhythms: ['x.xox.xox.xox.xo'], turn: 0.6, bassTurn: 0.5, snap: 0.5,
		chop: FILLS_AT_CHANGE(0.2, ['roll']) },
	'house-deep': { rhythms: ['..x..x....x..x..', 'x..x..x.....x...'], bassRhythms: ['..x...xo..x...x.'], ...CLUB },
	'house-acid': { bassRhythms: ['xzxXoxXsx.oXxsxX', 'Xx.xXo.sXx.xzxXo'], ...CLUB },
	'techno-driving': { rhythms: ['x.....x...x.....', '..x..x...x..x...'], bassRhythms: ['.x.x.xxx.x.x.xxx'], ...CLUB, snap: 0.5, chop: { ...CLUB_CHOP, fill: ['stop', 'brake', 'roll', 'climb'] } },
	'techno-hypnotic': { rhythms: ['x....x....x....x', 'x..x...x..x...x.'], ...CLUB, turn: 0.2 },
	'techno-industrial': { rhythms: ['x.xx.x..x.xx.x..', 'xxx.xxx.xxx.xxx.'], ...CLUB, snap: 0.5 },
	'trance-uplifting': { rhythms: ['x.xxx.xxx.xxx.xx', 'xx.xx.xx.xx.xx.x'], ...CLUB, strike: 0.3, chop: { ...CLUB_CHOP, fill: ['climb', 'climb', 'roll', 'stop'] } },
	'trance-progressive': { rhythms: ['x..x..x..x..x.x.', '.xx.x..x.xx.x..x'], ...CLUB },
	'dnb-liquid': { rhythms: ['x.....x.x.......', '..x.......x..x..'], bassRhythms: ['x-------x-s-..f-'], turn: 0.4, bassTurn: 0.4, snap: 0.5,
		chop: FILLS_AT_CHANGE(0.4, ['stop', 'roll']) },
	'dnb-neuro': { rhythms: ['x..x..x...x..x..', '..x.....x.x.....'], bassRhythms: ['X..x.sX...x.X...'], bassTurn: 0.4, snap: 0.5,
		chop: FILLS_AT_CHANGE(0.4, ['stop', 'roll']) },
	'dnb-jungle': { rhythms: ['x.....x...x...x.'], grooves: [{ k: 'x.........x...x.', s: '....x..x.x..x..g', p: '..l.....l.......', h: 'h2h.h.h2h.h.h.h.' }],
		turn: 0.3, bassTurn: 0.4, snap: 0.5, chop: FILLS_AT_CHANGE(0.4, ['stop', 'roll']) },
	'idm-warm': { rhythms: ['x.x..x..x.x..x..', 'x..x..x...x..x..'], grooves: [{ k: 'x.....x..x......', s: '....l.......l...', p: 'l..l..l..l..l...', h: 'l.l.l.l.l.l.l.l.' }] },
	// Cut-up is Chop's flavour: its scatter all through, a spin every 8 bars in half its songs
	'idm-cutup': { chop: { chance: 1, cut: ['scatter'], fill: ['off', 'spin'], every: [8], depth: [0.6, 0.9] } },
	'idm-wonky': { turn: 0.4 },
	'idm-clockwork': { turn: 0.7, bassTurn: 0.5 },
	'pop-hyperpop': { rhythms: ['xxx.xxx.xxx.xx.x'], bassRhythms: ['x--x--x-..s-x---'],
		chop: { chance: 0.4, cut: ['off', 'off', 'scatter', 'spread'], fill: ['roll', 'spin', 'climb'], every: ['change'], depth: [0.6, 0.9], in: ['build', 'breakdown'] } },
	'trap-trap': { rhythms: ['x.....x.x...x...', 'x..x......x..x..'], bassRhythms: ['x-------x--s-x--'], bassTurn: 0.5, chop: FILLS_AT_CHANGE(0.3, ['stop']) },
	'trap-witch': { rhythms: ['x...........x...'], bassTurn: 0.3, chop: FILLS_AT_CHANGE(0.25, ['stop']) },
	'trap-dark': { rhythms: ['x.x.x...x.x.x...', 'x..x.x..x..x.x..'], bassTurn: 0.5, chop: FILLS_AT_CHANGE(0.3, ['stop']) },
	'lofi-lofi': { rhythms: ['x...x..x..x.....', '..x...x...x.x...'], bassRhythms: ['x..x..x.....t.f.'], turn: 0.4, bassTurn: 0.5,
		chop: FILLS_AT_CHANGE(0.25, ['brake', 'stop']) },
	'lofi-triphop': { rhythms: ['x.........x.....', 'x...x.......x...'], bassTurn: 0.4, chop: FILLS_AT_CHANGE(0.25, ['brake', 'half']) },
	'lofi-chill': { rhythms: ['x.x...x.x...x.x.', 'x..x.x...x..x...'], bassRhythms: ['x.x.t...f.f.t...'], turn: 0.5, bassTurn: 0.5 },
	'horror-haunted': { intro: { chance: 0.7 }, chop: FILLS_AT_CHANGE(0.3, ['stop']) },
	'horror-dream': { intro: { chance: 0.7, kinds: ['tune'] } },
	'beach-reggae': { turn: 0.3, bassTurn: 0.5 },
	'beach-dub': { bassTurn: 0.4, intro: { chance: 0.7, kinds: ['beat'] }, chop: FILLS_AT_CHANGE(0.4, ['brake', 'echo', 'echo']) },
	'game-boss': { rhythms: ['xx.xxx.xxx.xxx.x', 'x.xx.xx.x.xx.xxx'], bassRhythms: ['xxxoxxxoxxxoxxxo'], turn: 0.5, bassTurn: 0.4, snap: 0.4,
		chop: FILLS_AT_CHANGE(0.3, ['stop', 'brake']) },
	'game-chip': { turn: 0.5, bassTurn: 0.4 },
	'game-final': { bassTurn: 0.3, snap: 0.5, strike: 0.9, chop: FILLS_AT_CHANGE(0.5, ['stop', 'brake']) },
	'underwater-lagoon': { turn: 0.4, bassTurn: 0.3, intro: { chance: 0.5 } },
	'underwater-deep': { intro: { chance: 0.5 } },
};
// The ambient sounds under some songs of the styles whose place has one (item 82; songAmbience.ts
// says where in the song). The others have none, but for what item 101's say in their recipe. Far away, or in and
// out with the bar (Near–Far and Breathe), in some songs since item 101: the maintainer's note 1 after PR 220, newer
// features used where they suit; likewise Climb, Echo out and Half speed in the fills above.
const RAIN = ['rain'] as const, WAVES = ['waves'] as const, CRICKETS = ['crickets'] as const, WIND = ['wind'] as const;
// (Item 118: four more, each in the kind of song it was heard under, the stream in Garden's own recipe. Thunder is in none since: it left the keys)
const COYOTES = ['coyotes'] as const, BIRDS = ['birds'] as const, TRAIN = ['train'] as const;
export const AMBIENT: Readonly<Record<string, AmbientRecipe>> = {
	'ambient-float': { chance: 0.6, sounds: [RAIN, WIND, WAVES, COYOTES] },
	'ambient-pulse': { chance: 0.4, sounds: [RAIN, CRICKETS, WIND] },
	'ambient-bells': { chance: 0.6, sounds: [WIND, CRICKETS, RAIN] },
	'synthwave-night': { chance: 0.4, sounds: [CRICKETS, RAIN] },
	'synthwave-sunset': { chance: 0.4, sounds: [WAVES, CRICKETS], distance: [0.2, 0.4], breathe: [-0.8, -0.6], moved: { of: 'waves', chance: 0.6 } }, // (item 101: by ear)
	'dnb-liquid': { chance: 0.3, sounds: [RAIN] },
	'idm-warm': { chance: 0.3, sounds: [RAIN, CRICKETS] },
	'trap-witch': { chance: 0.4, sounds: [WIND, RAIN] },
	'trap-dark': { chance: 0.3, sounds: [RAIN] },
	'lofi-lofi': { chance: 0.6, sounds: [RAIN, RAIN, CRICKETS], distance: [0.65, 0.85], moved: { of: 'rain', chance: 0.6 } }, // (item 101: by ear)
	'lofi-triphop': { chance: 0.4, sounds: [RAIN, TRAIN], distance: [0.6, 0.8], moved: { of: 'rain', chance: 0.4 } },
	'lofi-chill': { chance: 0.5, sounds: [RAIN, WAVES, CRICKETS] },
	'horror-haunted': { chance: 0.7, sounds: [WIND, WIND, RAIN] },
	'horror-dream': { chance: 0.5, sounds: [WIND, CRICKETS, BIRDS] },
	'beach-reggae': { chance: 0.7, sounds: [WAVES] },
	'beach-dub': { chance: 0.6, sounds: [WAVES, WAVES, CRICKETS], distance: [0.2, 0.4], breathe: [-0.8, -0.6], moved: { of: 'waves', chance: 0.5 } },
	'game-final': { chance: 0.3, sounds: [WIND] },
	'underwater-lagoon': { chance: 0.4, sounds: [WAVES] },
};

/** A flavour's recipe with round 3's additions (MORE) and its ambient sounds */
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
		...(AMBIENT[flavorId] ? { ambient: AMBIENT[flavorId] } : {}),
	};
}

// More in every flavour END

// Choosing START

/** What a die rolls: a machine's sound or pattern (Bass and Drums rest in some flavours) */
export type StylePart = 'synth' | 'bass' | 'drums' | 'drift';
export type Flavor = StyleName & FlavorRecipe;
const flavor = (f: StyleName, r: () => number = Math.random): Flavor => (f.id === MASH_UP ? { ...f, ...mashUp(r) }
	: { ...f, description: RECIPES[f.id]!.description, recipe: { ...trimmedRecipe(f.id, withMore(f.id, withRows(f.id, RECIPES[f.id]!.recipe))), feel: styleFeel(f.id), ...(SOFT.test(f.id) ? { soft: true } : {}) } });
// Where nothing stops dead (item 90: no breaks in their songs)
// (Fuzz isn't, nor Ritual, whose drums are the tune: items 95 and 104's songs, as the maintainer heard and kept them)
const SOFT = /^(ambient(?!-ritual)|daydream(?!-fuzz)|underwater|horror-dream|horror-soundtrack|idm-warm|idm-cascade)/;
const hasPart = (f: Flavor, part: StylePart) => (part === 'bass' ? !!f.recipe.bass : part === 'drums' ? !!f.recipe.drums : true);
const pickOne = <T,>(list: readonly T[], r: () => number): T => list[Math.min(list.length - 1, Math.floor(r() * list.length))]!;
// One of a style's kinds, each name as likely as another: Slipstream and Undertow (item 94) have three
// versions each under one name, and which one is a second throw
const pickKind = <T extends StyleName>(list: readonly T[], r: () => number): T => {
	const name = pickOne([...new Set(list.map((f) => f.name))], r), of = list.filter((f) => f.name === name);
	return of.length > 1 ? pickOne(of, r) : of[0]!;
};

/**
 * Mash-up (item 87): no sounds of its own; the drums from one style's flavour, the Bass from
 * another's, the Synth from a third's and Drift from a fourth's, in one key. The drums' set the
 * tempo, the swing, Feel, Chop and the intro; the Synth's the scale, the form and the pedals;
 * Drift's the ambient sounds. Mixed anew each time it's asked for, so each die in it rolls in
 * whatever style comes.
 */
export const MASH_UP = 'idm-mashup';
export function mashUp(r: () => number): FlavorRecipe {
	const left = STYLES.filter((s) => s.id !== 'idm');
	const take = (part: StylePart): Flavor => {
		const has = (f: Flavor) => (part === 'drift' ? f.recipe.drift.chance > 0 : hasPart(f, part));
		const style = pickOne(left.filter((s) => s.flavors.some((f) => has(flavor(f, r)))), r);
		left.splice(left.indexOf(style), 1);
		return pickKind(style.flavors.map((f) => flavor(f, r)).filter(has), r);
	};
	const drums = take('drums'), bass = take('bass'), synth = take('synth'), drift = take('drift');
	const { tempo, swing, feel, chop, intro, layout } = drums.recipe, { scale, scales, forms, synth: sound, synthPattern } = synth.recipe;
	const lines = bass.recipe.lines;
	const keeps = SONG_OWNS.filter((x) => ({ beat: drums, bass, tune: synth })[x].recipe.keeps?.includes(x));
	// One trim for the three (each flavour's own keeps its parts level with one another, not with another's)
	const db = [drums, bass, synth].reduce((a, f) => a + (LEVEL_DB[f.id] ?? 0), 0) / 3 + LEVEL_DB[MASH_UP]!;
	const own = (f: Flavor) => 10 ** ((db - (LEVEL_DB[f.id] ?? 0)) / 20);
	const level = <T extends { gain?: number }>(p: T, f: Flavor): T => ({ ...p, gain: (p.gain ?? 1) * own(f) });
	return {
		description: 'Mash-up: the drums, the bass, the synth and Drift each from a different style, in one key.',
		from: { drums: drums.name, bass: bass.name, synth: synth.name, drift: drift.name },
		recipe: { tempo, swing, feel, chop, intro, layout, keeps, ...(lines ? { lines } : {}), scale, scales, forms, synth: sound, synthPattern: level(synthPattern, synth),
			bass: level(bass.recipe.bass!, bass), drums: level(drums.recipe.drums!, drums),
			drift: { ...drift.recipe.drift, chance: 1, level: drift.recipe.drift.level ?? 0.3 }, ambient: drift.recipe.ambient },
	};
}

// Feel (item 87, src/audio/feel.ts) in each style's songs, 0 (Tight) to 1 (Loose), by a flavour's id or
// its first word: loose for Lofi, looser than the beat for a break or a dream, nearly tight in a
// club, none for a machine's music (Boss battle, Clockwork, Arp storm), nor for Slipstream and Undertow, as
// they were heard
const FEEL: Readonly<Record<string, number>> = {
	lofi: 0.8, 'idm-wonky': 0.8, 'beach-dub': 0.6, 'dnb-jungle': 0.6, dnb: 0.4, ambient: 0.4, daydream: 0.4, horror: 0.4, 'idm-warm': 0.4,
	trap: 0.3, underwater: 0.3, synthwave: 0.2, pop: 0.2, club: 0.15, house: 0.15, techno: 0.15, trance: 0.15, 'idm-cutup': 0.15, 'idm-deconstructed': 0.15,
	'trap-swoon': 0, 'trap-slowrave': 0, // (item 91: as the maintainer heard and kept them)
	'daydream-fuzz': 0, 'daydream-fuzz-heavy': 0, 'daydream-fuzz-bright': 0, // (item 95: likewise)
	// (item 101: likewise)
	'ambient-cinematic': 0, 'ambient-cinematic-keys': 0.3, 'club-dubstep': 0, 'club-dubstep-heavy': 0, 'club-garage-night': 0.25,
	'idm-kitchen': 0.3, 'idm-kitchen-glass': 0.3, 'horror-chase-hide': 0,
	'lofi-downtempo': 0.7, 'lofi-downtempo-desk': 0.6, 'club-afro': 0.25, 'ambient-ritual': 0.3, // (item 104: likewise)
};
export const styleFeel = (id: string): number => FEEL[id] ?? FEEL[id.split('-')[0]!] ?? 0;

/** A flavour by its id, one that left the list too (the song's caption; the audition's scripts) */
export function flavorById(id: string | null | undefined): Flavor | null {
	const f = ALL_STYLES.flatMap(flavorsOf).find((x) => x.id === id);
	return f ? flavor(f) : null;
}

/**
 * The flavour a machine's die rolls in: the one last rolled (Roll a song's, or the first die's),
 * so the song keeps its flavour (one that left the list since, too), if it has the part; else one
 * of the style's that has it, at random. None for Any, or when no flavour of the style has the
 * part: the die rolls as without a style.
 */
export function flavorFor(styleId: string, flavorId: string, part: StylePart, r: () => number = Math.random): Flavor | null {
	const style = styleById(styleId);
	if (!style) return null;
	const last = flavorsOf(style).find((f) => f.id === flavorId);
	const kept = last && flavor(last);
	if (kept && hasPart(kept, part)) return kept;
	const some = style.flavors.map((f) => flavor(f, r)).filter((f) => hasPart(f, part));
	return some.length ? pickKind(some, r) : null;
}

/** Roll a song's flavour: one of the style's, at random; none for Any */
export function rollFlavor(styleId: string, r: () => number = Math.random): Flavor | null {
	const style = styleById(styleId);
	return style ? flavor(pickKind(style.flavors, r), r) : null;
}

// Choosing END
