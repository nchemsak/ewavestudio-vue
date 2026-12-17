import { describe, expect, it } from 'vitest';
import { ANY_STYLE, STYLES, flavorIdFrom, loadRecipes, loadedRecipes, styleIdFrom } from './styles';
import { DRIFT_LEVEL, LEVEL_DB, RECIPES, STYLE_ROWS, flavorById, flavorFor, rollFlavor, trimmedRecipe, withRows } from './recipes';
import { degreeSemis, styleBassPattern, styleBassSound, styleDriftProgression, styleDriftSound, styleDrumKit, styleDrumPattern, styleSynthPattern, styleSynthSound } from './roll';
import { WAVE_IDS } from '../../audio/waves';
import { LFO_DIVISIONS } from '../../audio/lfo';
import { DELAY_DIVISIONS } from '../delaySync';
import { BASS_RANGES } from '../../audio/bass';
import { DRUM_RANGES, KIT_IDS } from '../../audio/drums';
import { DRIFT_RANGES } from '../../audio/drift';
import { DRIFT_SOUNDS } from '../machines/driftPresets';
import { SONG_FORMS, STYLE_ONLY_FORMS, isMinorScale, rollSong, songForms } from '../patterns/song';
import { SCALES } from '../melody/theory';

// A seeded roll (mulberry32)
function seeded(seed: number) {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}
const within = (v: number, [lo, hi]: readonly [number, number]) => v >= lo - 1e-9 && v <= hi + 1e-9;
const FLAVORS = STYLES.flatMap((s) => s.flavors).map((f) => flavorById(f.id)!);
const GRID = /^[.xXgrR]{16}$/, BASS_GRID = /^[.xXoOfFlLtTbB?sSzZ-]{16}$/, DRUM_GRID = /^([.xXhlgc e234]{16})?$/;

describe('Styles for Roll a song (item 64)', () => {
	it('has eleven styles, the 28 flavours the maintainer kept, a recipe each', () => {
		expect(STYLES).toHaveLength(11);
		const ids = FLAVORS.map((f) => f.id);
		expect(ids).toHaveLength(28);
		expect(new Set(ids).size).toBe(ids.length);
		for (const s of STYLES) expect(s.flavors.length).toBeGreaterThanOrEqual(1);
		// every flavour named has its recipe, and no recipe is left without a name
		expect(Object.keys(RECIPES).sort()).toEqual([...ids].sort());
		expect(flavorById('house-deep')?.name).toBe('Deep');
		expect(flavorById('house-deep')?.recipe.tempo).toEqual([120, 124]);
		expect(flavorById('house-classic')).toBeNull(); // not kept
		expect(flavorById('nope')).toBeNull();
	});

	it('checks a saved style and flavour: unknown ones load as Any and none', () => {
		expect(styleIdFrom('house')).toBe('house');
		expect(styleIdFrom(undefined)).toBe(ANY_STYLE);
		expect(styleIdFrom('polka')).toBe(ANY_STYLE);
		expect(styleIdFrom(3)).toBe(ANY_STYLE);
		expect(flavorIdFrom('house-acid', 'house')).toBe('house-acid');
		expect(flavorIdFrom('techno-driving', 'house')).toBe(''); // another style's
		expect(flavorIdFrom('house-acid', ANY_STYLE)).toBe('');
		expect(flavorIdFrom(undefined, 'house')).toBe('');
	});

	it('loads the recipes once, as a chunk of their own', async () => {
		const a = loadRecipes(), b = loadRecipes();
		expect(a).toBe(b);
		const m = await a;
		expect(loadedRecipes()).toBe(m);
		expect(m.RECIPES).toBe(RECIPES);
	});

	it('a die keeps to the flavour last rolled, unless it has no such part', () => {
		const r = seeded(5);
		// Any: none (the dice as before)
		expect(flavorFor(ANY_STYLE, '', 'synth', r)).toBeNull();
		expect(rollFlavor(ANY_STYLE, r)).toBeNull();
		// the flavour kept, for every part it has
		for (const part of ['synth', 'bass', 'drums', 'drift'] as const) expect(flavorFor('house', 'house-acid', part, r)?.id).toBe('house-acid');
		// Ambient: only Pulse has drums, so the Drums dice rolls in it; Bells has no Bass either
		expect(flavorFor('ambient', 'ambient-float', 'drums', r)?.id).toBe('ambient-pulse');
		const bass = new Set(Array.from({ length: 40 }, () => flavorFor('ambient', 'ambient-bells', 'bass', r)!.id));
		expect([...bass].sort()).toEqual(['ambient-float', 'ambient-pulse']);
		expect(flavorFor('ambient', 'ambient-float', 'synth', r)?.id).toBe('ambient-float');
		// none kept (or another style's): one of the style's, at random
		const any = new Set(Array.from({ length: 60 }, () => flavorFor('techno', 'house-acid', 'synth', r)!.id));
		expect([...any].sort()).toEqual(['techno-driving', 'techno-hypnotic', 'techno-industrial']);
		// Roll a song: any of the style's
		const rolled = new Set(Array.from({ length: 60 }, () => rollFlavor('synthwave', r)!.id));
		expect(rolled.size).toBe(3);
		expect(rollFlavor('idm', r)?.id).toBe('idm-warm');
	});

	it('writes every rhythm as 16 steps, and its forms are the Song dice\'s', () => {
		for (const f of FLAVORS) {
			const rc = f.recipe;
			for (const g of rc.synthPattern.rhythms) expect(g, f.id).toMatch(GRID);
			for (const g of rc.bass?.rhythms ?? []) expect(g, f.id).toMatch(BASS_GRID);
			for (const g of rc.drums?.grooves ?? []) for (const row of [g.k, g.s, g.p, g.h]) expect(row, f.id).toMatch(DRUM_GRID);
			expect(rc.forms.length, f.id).toBeGreaterThan(0);
			for (const form of rc.forms) expect(SONG_FORMS, f.id).toContain(form);
			// at least one form its own scale's mode allows
			// (or one only a style rolls, Repetitive: item 69)
			expect(rc.forms.some((form) => songForms(isMinorScale(rc.scale)).includes(form) || STYLE_ONLY_FORMS.includes(form)), f.id).toBe(true);
			expect(rc.tempo[0]).toBeLessThanOrEqual(rc.tempo[1]);
			for (const s of rc.drift.sounds) expect(DRIFT_SOUNDS.map((d) => d.id), f.id).toContain(s);
		}
	});

	it('rolls sounds and patterns the app can play, in range', () => {
		const delays = DELAY_DIVISIONS.map((d) => d.label);
		for (const f of FLAVORS) {
			const rc = f.recipe;
			for (let seed = 1; seed <= 40; seed++) {
				const r = seeded(seed * 7919 + f.id.length);
				const p = styleSynthSound(rc.synth, r);
				expect(WAVE_IDS, f.id).toContain(p.wave);
				expect(p.synth?.envelope?.decayMs).toBeGreaterThan(0);
				if (p.synth?.lfo) expect(LFO_DIVISIONS, f.id).toContain(p.synth.lfo.division);
				if (p.fx?.delay) expect(delays, f.id).toContain(p.fx.delay.division);

				const pat = styleSynthPattern(rc.synthPattern, rc.scale, r);
				expect(pat.steps).toHaveLength(16);
				expect(pat.steps.some(Boolean), f.id).toBe(true);
				for (const s of pat.steps) if (s) {
					expect(Number.isInteger(s.note)).toBe(true);
					expect(within(s.vel, [0.1, 1])).toBe(true);
					expect([1, 2, 3]).toContain(s.repeats);
				}

				if (rc.bass) {
					const v = styleBassSound(rc.bass, r);
					for (const k of ['sub', 'cutoff', 'resonance', 'envAmount', 'decayMs', 'accent', 'slideMs'] as const) expect(within(v[k], BASS_RANGES[k]), `${f.id} ${k}`).toBe(true);
					const steps = styleBassPattern(rc.bass, rc.scale, r);
					expect(steps).toHaveLength(16);
					expect(steps.some(Boolean), f.id).toBe(true);
					expect(steps[15]?.tie ?? false).toBe(false);
					expect(steps[15]?.slide ?? false).toBe(false);
					// a tie always holds into a step that plays the same note
					steps.forEach((s, i) => { if (s?.tie) expect(steps[i + 1]?.note, f.id).toBe(s.note); });
				}

				if (rc.drums) {
					const kit = styleDrumKit(rc.drums, r);
					expect(kit).toHaveLength(4);
					for (const s of kit) {
						expect(KIT_IDS).toContain(s.sound);
						expect(within(s.tune, DRUM_RANGES.tune) && within(s.decay, DRUM_RANGES.decay) && within(s.level, DRUM_RANGES.level), f.id).toBe(true);
					}
					const rows = styleDrumPattern(rc.drums, r);
					expect(rows).toHaveLength(4);
					expect(rows.flat().length, f.id).toBeGreaterThan(0);
					for (const h of rows.flat()) expect(within(h[0], [0, 15])).toBe(true);
				}

				const d = styleDriftSound(rc.drift, r);
				expect(within(d.cutoff, DRIFT_RANGES.cutoff), f.id).toBe(true);
				const prog = styleDriftProgression(rc.drift, () => ({ length: 2, bars: [[0, 1, 2], [2, 3, 4]] }), r);
				expect(prog.bars).toHaveLength(prog.length);
				if (rc.drift.chance === 0) expect(prog.bars.flat()).toEqual([]);
				// Drift's own die always plays chords
				expect(styleDriftProgression(rc.drift, () => ({ length: 2, bars: [[0, 1, 2], [2, 3, 4]] }), r, true).bars.flat().length, f.id).toBeGreaterThan(0);
			}
		}
	});

	it('trims the loud flavours: the Synth\'s and Bass\'s velocities and the Drums\' levels, not Drift', () => {
		for (const [id, db] of Object.entries(LEVEL_DB)) {
			expect(RECIPES[id], id).toBeTruthy();
			expect(within(db, [-8, 0]), id).toBe(true);
		}
		expect(Object.values(LEVEL_DB).some((db) => db < 0)).toBe(true);
		// A flavour without a trim is its recipe as written, with its style's rows (item 69; IDM has
		// none) and Drift's Level (item 69)
		expect({ ...flavorById('idm-warm')!.recipe, drift: RECIPES['idm-warm']!.recipe.drift }).toEqual(RECIPES['idm-warm']!.recipe);
		const plain = FLAVORS.find((f) => !LEVEL_DB[f.id] && DRIFT_LEVEL[f.id] == null)!;
		expect(plain.recipe).toEqual(withRows(plain.id.split('-')[0], RECIPES[plain.id]!.recipe));
		for (const f of FLAVORS.filter((x) => LEVEL_DB[x.id])) {
			const raw = withRows(f.id.split('-')[0], RECIPES[f.id]!.recipe), gain = 10 ** (LEVEL_DB[f.id]! / 20);
			expect(trimmedRecipe(f.id, raw)).toEqual(f.recipe);
			expect({ ...f.recipe.drift, level: undefined }).toEqual(raw.drift);
			expect(f.recipe.synth).toEqual(raw.synth);
			// The same roll, trimmed: each velocity and level × the gain, to the hundredth
			const a = styleSynthPattern(raw.synthPattern, raw.scale, seeded(5)), b = styleSynthPattern(f.recipe.synthPattern, raw.scale, seeded(5));
			a.steps.forEach((s, i) => { if (s) expect(Math.abs(b.steps[i]!.vel - s.vel * gain), f.id).toBeLessThanOrEqual(0.0051); else expect(b.steps[i]).toBeNull(); });
			if (raw.bass) {
				const x = styleBassPattern(raw.bass, raw.scale, seeded(6)), y = styleBassPattern(f.recipe.bass!, raw.scale, seeded(6));
				x.forEach((s, i) => { if (s) expect(Math.abs(y[i]!.vel - s.vel * gain), f.id).toBeLessThanOrEqual(0.0051); });
			}
			if (raw.drums) {
				const x = styleDrumKit(raw.drums, seeded(7)), y = styleDrumKit(f.recipe.drums!, seeded(7));
				x.forEach((s, i) => expect(Math.abs(y[i]!.level - s.level * gain), f.id).toBeLessThanOrEqual(0.0051));
			}
		}
	});

	it('sets Drift\'s Level in the flavours where it was over the others (item 69), never above the default', () => {
		expect(Object.keys(DRIFT_LEVEL).length).toBeGreaterThan(0);
		for (const [id, level] of Object.entries(DRIFT_LEVEL)) {
			expect(RECIPES[id], id).toBeTruthy();
			expect(level, id).toBeGreaterThan(0.05);
			expect(level, id).toBeLessThan(0.6);
			expect(flavorById(id)!.recipe.drift.level, id).toBe(level);
		}
		for (const f of FLAVORS.filter((x) => DRIFT_LEVEL[x.id] == null)) expect(f.recipe.drift.level, f.id).toBeUndefined();
	});

	it('keeps its notes in the key: a degree lands on the scale', () => {
		for (const scale of ['major', 'naturalMinor', 'dorian', 'lydian', 'pentMinor', 'pentMajor'] as const) {
			const own = SCALES[scale];
			for (let d = -7; d <= 14; d++) expect(own, `${scale} ${d}`).toContain(((degreeSemis(d, scale) % 12) + 12) % 12);
		}
		expect(degreeSemis(0, 'major')).toBe(0);
		expect(degreeSemis(4, 'major')).toBe(7);
		expect(degreeSemis(7, 'major')).toBe(12);
		expect(degreeSemis(2, 'naturalMinor')).toBe(3);
	});

	it('the Song dice rolls only a style\'s forms, and a roll without them stays as it was', () => {
		for (let seed = 1; seed <= 30; seed++) {
			expect(['two', 'build']).toContain(rollSong('naturalMinor', seeded(seed), { forms: ['two', 'build'] }).form);
			// a form the key's mode doesn't allow is left out (rock is major only)
			expect(rollSong('naturalMinor', seeded(seed), { forms: ['rock', 'minorloop'] }).form).toBe('minorloop');
			// none the mode allows: every form, as without a style
			expect(rollSong('naturalMinor', seeded(seed), { forms: ['rock'] })).toEqual(rollSong('naturalMinor', seeded(seed)));
			expect(rollSong('major', seeded(seed), { forms: [] })).toEqual(rollSong('major', seeded(seed)));
		}
	});
});

describe('The rows each style asks for (item 69)', () => {
	// Forty rolls of each flavour: what its Synth, Bass, Drums and Drift patterns and sounds hold
	const survey = (id: string) => {
		const rc = flavorById(id)!.recipe;
		const out = { accents: new Set<number>(), slides: 0, slidesDown: 0, noise: new Set<number>(), noiseSound: 0, ties: 0, ghosts: new Set<number>(),
			chances: new Set<string>(), every: new Set<string>(), motion: new Set<string>(), pulse: new Set<string>() };
		for (let seed = 1; seed <= 40; seed++) {
			const r = seeded(seed * 7 + id.length);
			const p = styleSynthPattern(rc.synthPattern, rc.scale, r);
			p.steps.forEach((s, i) => {
				if (!s) return;
				if (s.accent) out.accents.add(i);
				if (s.noise) out.noise.add(i);
				if (s.slide) {
					out.slides++;
					const next = p.steps.findIndex((x, j) => j > i && x);
					if (p.steps[next]!.note < s.note) out.slidesDown++;
				}
			});
			if (styleSynthSound(rc.synth, r).synth.noise?.enabled) out.noiseSound++;
			if (rc.bass) out.ties += styleBassPattern(rc.bass, rc.scale, r).filter((s) => s?.tie).length;
			if (rc.drums) styleDrumPattern(rc.drums, r).forEach((row, k) => row.forEach(([i, , x]) => {
				if (x?.ghost && k === 1) out.ghosts.add(i);
				if (x?.chance) out.chances.add(`${k}:${x.chance}`);
				if (x?.every === '2/2') out.every.add(`${k}:${i}`);
			}));
			const v = styleDriftSound(rc.drift, r);
			if (v.motionDepth > 0) out.motion.add(`${v.motionShape} ${v.motionRate}`);
			if (v.pulseMode !== 'off') out.pulse.add(v.pulseMode);
		}
		return out;
	};
	const only = (set: Set<number>, ok: (i: number) => boolean) => [...set].every(ok);
	const flavorsOf = (style: string) => STYLES.find((s) => s.id === style)!.flavors.map((f) => f.id);

	it('every style but IDM has its rows; IDM keeps its grids', () => {
		expect(Object.keys(STYLE_ROWS).sort()).toEqual(STYLES.map((s) => s.id).filter((s) => s !== 'idm').sort());
		const idm = survey('idm-warm');
		// (its grids' own ties and ghosts stay, and its Drift sounds' own Motion)
		expect([idm.slides, idm.noise.size, idm.chances.size, idm.every.size]).toEqual([0, 0, 0, 0]);
	});

	it('the Synth: accents, slides and noise where each style puts them, the sound\'s noise on with them', () => {
		for (const id of flavorsOf('techno')) {
			const s = survey(id);
			expect(s.accents.size, id).toBeGreaterThan(0);
			expect(only(s.accents, (i) => i % 4 >= 2), id).toBe(true);
			expect(s.noise.size, id).toBeGreaterThan(0);
			expect(only(s.noise, (i) => [1, 2, 3, 5, 6, 7, 9, 10, 11, 13, 14, 15].includes(i)), id).toBe(true);
			expect(s.noiseSound, id).toBe(40);
		}
		for (const id of flavorsOf('house')) {
			const s = survey(id);
			expect(s.slides, id).toBeGreaterThan(0);
			// every hit accented: an acid line's 16, a stab's few
			expect(s.accents.size, id).toBeGreaterThanOrEqual(3);
			expect(s.every, id).toContain('2:14');
		}
		for (const id of [...flavorsOf('synthwave'), ...flavorsOf('trance')]) {
			const s = survey(id);
			expect(s.slidesDown, id).toBe(0);
			expect(only(s.accents, (i) => i % 4 === 0 || (id.startsWith('synthwave') && i === 14)), id).toBe(true);
		}
		for (const id of flavorsOf('dnb')) {
			const s = survey(id);
			expect(s.noise.size, id).toBeGreaterThan(0);
			expect(only(s.noise, (i) => Math.abs(i - 4) <= 2 || Math.abs(i - 12) <= 2), id).toBe(true);
			expect(s.noiseSound, id).toBe(40);
		}
		for (const id of flavorsOf('game')) {
			const s = survey(id);
			expect(only(s.noise, (i) => Math.abs(i - 4) <= 1 || Math.abs(i - 12) <= 1), id).toBe(true);
			expect(only(s.accents, (i) => i % 4 === 0), id).toBe(true);
		}
		for (const id of [...flavorsOf('pop'), ...flavorsOf('trap'), ...flavorsOf('lofi')]) expect(survey(id).slides, id).toBeGreaterThan(0);
		// no noise row without the sound's noise, nor the sound's noise without a row (heard nowhere)
		for (const f of FLAVORS) {
			const s = survey(f.id);
			if (s.noise.size) expect(s.noiseSound, f.id).toBe(40);
			else expect(f.recipe.synth.noise, f.id).toBeUndefined();
		}
	});

	it('Bass, the Drums and Drift: ties, ghosts, chances, Every, Motion and Pulse', () => {
		for (const id of [...flavorsOf('trap'), ...flavorsOf('lofi')]) {
			const s = survey(id);
			expect(s.ties, id).toBeGreaterThan(0);
			expect([...s.chances].some((c) => c.endsWith(':75')), id).toBe(true);
		}
		for (const id of [...flavorsOf('lofi'), ...flavorsOf('synthwave'), ...flavorsOf('dnb')]) expect(survey(id).ghosts.size, id).toBeGreaterThan(0);
		expect(survey('lofi-lofi').chances).toContain('0:75'); // a kick that skips
		for (const id of flavorsOf('trance')) {
			const s = survey(id);
			expect([...s.pulse], id).toEqual(['1/16']);
			expect([...s.motion], id).toEqual(['sweep 4']);
		}
		for (const id of flavorsOf('pop')) expect([...survey(id).pulse], id).toEqual(['duck']);
		for (const id of flavorsOf('ambient')) expect([...survey(id).motion], id).toEqual(['wander 8']);
		expect([...survey('synthwave-night').motion]).toEqual(['sweep 8']);
	});
});
