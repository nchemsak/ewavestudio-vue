import { describe, expect, it } from 'vitest';
import { ALL_STYLES, ANY_STYLE, STYLES, flavorIdFrom, flavorsOf, loadRecipes, loadedRecipes, styleById, styleIdFrom } from './styles';
import { AMBIENT, DRIFT_LEVEL, LEVEL_DB, MASH_UP, RECIPES, STYLE_ROWS, flavorById, flavorFor, mashUp, rollFlavor, styleFeel, trimmedRecipe, withMore, withRows } from './recipes';
import { degreeSemis, evenHeld, styleBassPattern, styleBassSound, styleChop, styleChopSong, styleDrift, styleDriftProgression, styleDriftSound, styleDrumKit, styleDrumPattern, styleMadeHits, styleSynthPattern, stylePump, styleSweep, styleSynthSound, type ChopRecipe } from './roll';
import { CHAIN_LENGTH } from '../patterns/slots';
import { CHOP_EVERY, CHOP_FILLS, cutsOffered } from '../machines/chop';
import { WAVE_IDS } from '../../audio/waves';
import { LFO_DIVISIONS } from '../../audio/lfo';
import { DELAY_DIVISIONS } from '../delaySync';
import { BASS_RANGES, bassBarPower } from '../../audio/bass';
import { bassPatternFrom } from '../machines/bassPresets';
import { DRUM_RANGES, KIT_IDS } from '../../audio/drums';
import { DRIFT_RANGES } from '../../audio/drift';
import { GUITAR_WAVES } from '../../audio/guitar';
import { DRIFT_SOUNDS } from '../machines/driftPresets';
import { SONG_FORMS, STYLE_ONLY_FORMS, isMinorScale, remakePart, rollSong, songForms } from '../patterns/song';
import { part, slotPartsFrom } from '../patterns/songParts';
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
// Item 101's kinds, by ear (the maintainer's note 11 after PR 220)
const NEW_101 = ['ambient-cinematic', 'ambient-cinematic-keys', 'club-dubstep', 'club-dubstep-heavy', 'club-garage-night', 'idm-kitchen', 'idm-kitchen-glass', 'idm-machine', 'idm-machine-belt', 'horror-chase-hide'];
// Item 104's, likewise (notes 11 and 13 after PR 224)
const NEW_104 = ['ambient-ritual', 'club-afro', 'lofi-downtempo', 'lofi-downtempo-desk'];
// Item 87's, 91's, 101's and 104's kinds: their rows are in their recipes, not their group's (Dub, Beach's, keeps Beach's)
const OWN_ROWS = ['ambient-garden', 'club-jersey', 'dnb-halftime', 'dnb-minimal', 'idm-arpstorm', 'idm-mashup', 'idm-deconstructed', 'trap-drag',
	'trap-drill', 'trap-sigil', 'trap-swoon', 'trap-slowrave', 'lofi-noir', 'daydream-pop', 'daydream-gaze', 'daydream-fuzz', 'daydream-fuzz-heavy', 'daydream-fuzz-bright', 'horror-soundtrack', 'horror-dungeon', ...NEW_101, ...NEW_104];
// Every flavour a song can be saved in: the list's, and those that left it (item 85), which still roll
// (but Mash-up, whose recipe is another mix each time it's asked for: tested on its own, below)
const IDS = ALL_STYLES.flatMap(flavorsOf).map((f) => f.id);
const FLAVORS = IDS.filter((id) => id !== MASH_UP).map((id) => flavorById(id)!);
const GRID = /^[.xXgrR4ue]{16}$/, BASS_GRID = /^[.xXoOfFlLtTbB?sSzZ~-]{16}$/, DRUM_GRID = /^([.xXhlgc e234nou!?]{16})?$/;

describe('Styles for Roll a song (item 64)', () => {
	it('has eleven styles, the flavours the maintainer kept, a recipe each', () => {
		expect(STYLES).toHaveLength(11);
		const ids = IDS;
		expect(ids).toHaveLength(81);
		expect(new Set(ids).size).toBe(ids.length);
		for (const s of STYLES) expect(s.flavors.length).toBeGreaterThanOrEqual(1);
		// every flavour named has its recipe (but Mash-up, made of the others'), and no recipe is left
		// without a name
		expect(Object.keys(RECIPES).sort()).toEqual(ids.filter((id) => id !== MASH_UP).sort());
		expect(flavorById('house-deep')?.name).toBe('Deep');
		expect(flavorById('house-deep')?.recipe.tempo).toEqual([120, 124]);
		expect(flavorById('house-classic')).toBeNull(); // not kept
		expect(flavorById('nope')).toBeNull();
		for (const gone of ['game-adventure', 'horror-slasher', 'beach-ska', 'underwater-coral']) expect(flavorById(gone), gone).toBeNull();
	});

	it('the list since item 85: Lofi, Daydream, Nightmare and Experimental; Beach and five kinds out of it; item 87\'s sixteen, item 90\'s four and item 91\'s two in; item 94\'s two for three of Experimental\'s; item 101\'s five names for five; item 104\'s three in, two of Fuzz\'s versions out', () => {
		// ids are saved: a renamed style keeps its own (Glitch's, Horror's), only Daydream's is new
		expect(STYLES.map((st) => [st.id, st.name])).toEqual([['ambient', 'Ambient'], ['synthwave', 'Synthwave & synth-pop'], ['club', 'Club'],
			['dnb', 'Drum and bass'], ['idm', 'Experimental'], ['trap', 'Trap & witch house'], ['lofi', 'Lofi'], ['daydream', 'Daydream'],
			['horror', 'Nightmare'], ['game', 'Boss battle'], ['underwater', 'Underwater level']]);
		const of = (id: string) => STYLES.find((st) => st.id === id)!.flavors.map((f) => f.id);
		expect(of('club')).toEqual(['house-deep', 'house-acid', 'techno-driving', 'techno-hypnotic', 'trance-uplifting', 'trance-progressive', 'club-jersey', 'club-dubstep', 'club-dubstep-heavy', 'club-garage-night', 'club-afro']);
		expect(flavorById('trance-uplifting')!.name).toBe('Trance'); // ("Did we lose Trance somewhere along the way?": it was called Uplifting)
		expect(of('ambient')).toEqual(['ambient-float', 'ambient-pulse', 'ambient-garden', 'ambient-cinematic', 'ambient-cinematic-keys', 'ambient-ritual', 'beach-dub']);
		expect(of('synthwave')).toEqual(['synthwave-outrun', 'synthwave-night', 'synthwave-sunset', 'pop-synthpop', 'pop-hyperpop']);
		expect(of('idm')).toEqual(['idm-arpstorm', 'idm-slipstream', 'idm-slipstream-silk', 'idm-slipstream-jet', 'idm-undertow', 'idm-undertow-machine', 'idm-undertow-tide', 'idm-mashup', 'idm-homemade', 'idm-kitchen', 'idm-kitchen-glass', 'idm-machine', 'idm-machine-belt', 'idm-cascade']);
		expect(of('dnb')).toEqual(['dnb-liquid', 'dnb-jungle', 'dnb-halftime', 'dnb-minimal']);
		expect(of('trap')).toEqual(['trap-trap', 'trap-witch', 'trap-swoon', 'trap-slowrave', 'trap-drag', 'trap-drill', 'trap-sigil']);
		expect(of('lofi')).toEqual(['lofi-lofi', 'lofi-triphop', 'lofi-noir', 'lofi-downtempo', 'lofi-downtempo-desk']);
		expect(of('daydream')).toEqual(['horror-dream', 'idm-warm', 'daydream-pop', 'daydream-gaze', 'daydream-fuzz']); // (the two with Howl and Clear left in item 104)
		expect(of('horror')).toEqual(['horror-haunted', 'horror-soundtrack', 'horror-chase-hide']);
		expect(of('underwater')).toEqual(['underwater-lagoon', 'underwater-deep']); // (neither Coral reef was kept)
		expect(of('game')).toEqual(['game-boss', 'game-chip', 'game-final']);
		// a song in one that left still has its name and its recipe
		const left = FLAVORS.map((f) => f.id).filter((id) => !STYLES.some((st) => st.flavors.some((f) => f.id === id)));
		expect(left.sort()).toEqual(['ambient-bells', 'beach-reggae', 'daydream-fuzz-bright', 'daydream-fuzz-heavy', 'dnb-neuro', 'horror-dungeon', 'idm-clockwork', 'idm-cutup', 'idm-deconstructed', 'idm-marbles', 'idm-phase', 'idm-wonky', 'lofi-chill', 'techno-industrial', 'trap-dark']);
		expect(styleById('beach')?.name).toBe('Beach');
		expect(flavorById('lofi-chill')?.name).toBe('Chillhop');
	});

	it('opens an old song in the style it had: a renamed one by its new name, one that left the list as it is', () => {
		// what was saved: the style, its flavour; what it opens as
		const opens = (style: string, flavor: string) => { const id = styleIdFrom(style, flavor); return [id, flavorIdFrom(flavor, id)]; };
		// moved, with the songs saved in them
		expect(opens('idm', 'idm-warm')).toEqual(['daydream', 'idm-warm']);
		expect(opens('idm', 'idm-wonky')).toEqual(['lofi', 'idm-wonky']);
		expect(opens('idm', 'pop-hyperpop')).toEqual(['synthwave', 'pop-hyperpop']);
		expect(opens('pop', 'pop-hyperpop')).toEqual(['synthwave', 'pop-hyperpop']); // from before item 76
		expect(opens('horror', 'horror-dream')).toEqual(['daydream', 'horror-dream']);
		expect(opens('beach', 'beach-dub')).toEqual(['ambient', 'beach-dub']); // (item 87)
		// where they were, under their new names
		expect(opens('idm', 'idm-cutup')).toEqual(['idm', 'idm-cutup']);
		expect(opens('horror', 'horror-haunted')).toEqual(['horror', 'horror-haunted']);
		expect(opens('idm', '')).toEqual(['idm', '']);
		expect(opens('horror', '')).toEqual(['horror', '']);
		// out of the list: kept
		for (const [style, flavor] of [['beach', 'beach-reggae'], ['lofi', 'lofi-chill'], ['trap', 'trap-dark'], ['club', 'techno-industrial'], ['dnb', 'dnb-neuro'],
			['idm', 'idm-cutup'], ['idm', 'idm-clockwork'], ['idm', 'idm-deconstructed'], ['ambient', 'ambient-bells'], ['idm', 'idm-phase'], ['idm', 'idm-marbles'],
			['lofi', 'idm-wonky'], ['horror', 'horror-dungeon'], ['daydream', 'daydream-fuzz-heavy'], ['daydream', 'daydream-fuzz-bright']])
			expect(opens(style!, flavor!)).toEqual([style, flavor]);
		expect(opens('beach', '')).toEqual(['beach', '']);
		expect(opens('techno', 'techno-industrial')).toEqual(['club', 'techno-industrial']); // from before item 76
		// saved again as it opened, it opens the same
		for (const st of ALL_STYLES) for (const f of flavorsOf(st)) expect(opens(st.id, f.id)).toEqual([st.id, f.id]);
	});

	it("a song in a flavour that left the list keeps its dice; Roll a song doesn't pick it", () => {
		const r = seeded(85);
		for (const part of ['synth', 'bass', 'drums', 'drift'] as const) {
			expect(flavorFor('lofi', 'lofi-chill', part, r)?.id).toBe('lofi-chill');
			expect(flavorFor('beach', 'beach-reggae', part, r)?.id).toBe('beach-reggae');
			expect(flavorFor('idm', 'idm-cutup', part, r)?.id).toBe('idm-cutup');
		}
		for (const st of STYLES) {
			const rolled = new Set(Array.from({ length: 150 }, () => rollFlavor(st.id, r)!.id));
			expect([...rolled].sort(), st.id).toEqual(st.flavors.map((f) => f.id).sort());
			const dice = new Set(Array.from({ length: 150 }, () => flavorFor(st.id, '', 'synth', r)!.id));
			for (const f of st.gone ?? []) expect(dice.has(f.id), f.id).toBe(false);
		}
		// Beach, in a song saved in it: its own (Dub joined Ambient in item 87), as the key says
		expect(rollFlavor('beach', r)!.id).toBe('beach-reggae');
	});

	it('checks a saved style and flavour: unknown ones load as Any and none', () => {
		expect(styleIdFrom('club')).toBe('club');
		expect(styleIdFrom('game')).toBe('game'); // Video game, now Boss battle, its id kept
		// a style merged in item 76 opens as the one it joined, its flavour kept
		for (const old of ['house', 'techno', 'trance']) expect(styleIdFrom(old, old + '-x')).toBe('club');
		expect(styleIdFrom('pop', 'pop-synthpop')).toBe('synthwave');
		expect(styleIdFrom('pop')).toBe('synthwave');
		expect(flavorIdFrom('pop-hyperpop', styleIdFrom('pop', 'pop-hyperpop'))).toBe('pop-hyperpop');
		expect(flavorIdFrom('techno-driving', styleIdFrom('techno', 'techno-driving'))).toBe('techno-driving');
		expect(flavorIdFrom('game-adventure', 'game')).toBe(''); // dropped: the style's dice
		expect(styleIdFrom(undefined)).toBe(ANY_STYLE);
		expect(styleIdFrom('polka')).toBe(ANY_STYLE);
		expect(styleIdFrom(3)).toBe(ANY_STYLE);
		expect(flavorIdFrom('house-acid', 'club')).toBe('house-acid');
		expect(flavorIdFrom('techno-driving', 'lofi')).toBe(''); // another style's
		expect(flavorIdFrom('house-acid', ANY_STYLE)).toBe('');
		expect(flavorIdFrom(undefined, 'club')).toBe('');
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
		for (const part of ['synth', 'bass', 'drums', 'drift'] as const) expect(flavorFor('club', 'house-acid', part, r)?.id).toBe('house-acid');
		// Ambient: only Pulse, Garden, Cinematic, Ritual and Dub have drums, so the Drums dice rolls in them; Bells has no Bass either
		const drums = new Set(Array.from({ length: 60 }, () => flavorFor('ambient', 'ambient-float', 'drums', r)!.id));
		expect([...drums].sort()).toEqual(['ambient-cinematic', 'ambient-cinematic-keys', 'ambient-garden', 'ambient-pulse', 'ambient-ritual', 'beach-dub']);
		const bass = new Set(Array.from({ length: 60 }, () => flavorFor('ambient', 'ambient-bells', 'bass', r)!.id));
		expect([...bass].sort()).toEqual(['ambient-cinematic', 'ambient-cinematic-keys', 'ambient-float', 'ambient-garden', 'ambient-pulse', 'ambient-ritual', 'beach-dub']);
		expect(flavorFor('ambient', 'ambient-float', 'synth', r)?.id).toBe('ambient-float');
		// none kept (or another style's): one of the style's, at random
		const any = new Set(Array.from({ length: 60 }, () => flavorFor('dnb', 'house-acid', 'synth', r)!.id));
		expect([...any].sort()).toEqual(['dnb-halftime', 'dnb-jungle', 'dnb-liquid', 'dnb-minimal']);
		// Roll a song: any of the style's
		const rolled = new Set(Array.from({ length: 80 }, () => rollFlavor('synthwave', r)!.id));
		expect(rolled.size).toBe(5);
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

	it('rolls sounds and patterns the app can play, in range (Mash-up\'s too, sixty mixes of it)', () => {
		const delays = DELAY_DIVISIONS.map((d) => d.label);
		const mixes = Array.from({ length: 60 }, (_, i) => ({ id: `${MASH_UP} ${i + 1}`, ...mashUp(seeded(i + 1)) }));
		for (const f of [...FLAVORS, ...mixes]) {
			const rc = f.recipe;
			for (let seed = 1; seed <= (f.id.startsWith(MASH_UP) ? 4 : 40); seed++) {
				const r = seeded(seed * 7919 + f.id.length);
				const p = styleSynthSound(rc.synth, r);
				expect([...WAVE_IDS, ...GUITAR_WAVES], f.id).toContain(p.wave);
				expect(p.synth?.envelope?.decayMs).toBeGreaterThan(0);
				if (p.synth?.lfo) expect(LFO_DIVISIONS, f.id).toContain(p.synth.lfo.division);
				if (p.fx?.delay) expect(delays, f.id).toContain(p.fx.delay.division);

				const pat = styleSynthPattern(rc.synthPattern, rc.scale, r);
				expect(pat.steps).toHaveLength(16);
				expect(pat.steps.some(Boolean), f.id).toBe(true);
				for (const s of pat.steps) if (s) {
					expect(Number.isInteger(s.note)).toBe(true);
					expect(within(s.vel, [0.1, 1])).toBe(true);
					expect([1, 2, 3, 4]).toContain(s.repeats);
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
	}, 20_000); // (about 2 s here, over 2,000 rolls: a busy computer went past the usual 5)

	it('trims the loud flavours: the Synth\'s and Bass\'s velocities and the Drums\' levels, not Drift', () => {
		for (const [id, db] of Object.entries(LEVEL_DB)) {
			expect(id === MASH_UP || RECIPES[id], id).toBeTruthy();
			expect(within(db, [-8, 0]), id).toBe(true);
		}
		expect(Object.values(LEVEL_DB).some((db) => db < 0)).toBe(true);
		// A flavour without a trim is its recipe as written, with its style's rows (item 69; IDM has
		// none), round 3's more (item 76), Drift's Level (item 69), its Feel (item 87) and, in a soft one, no breaks (item 90)
		const soft = (id: string) => (flavorById(id)!.recipe.soft ? { soft: true } : {});
		const warm = { ...withMore('idm-warm', RECIPES['idm-warm']!.recipe), feel: styleFeel('idm-warm'), soft: true };
		expect({ ...flavorById('idm-warm')!.recipe, drift: warm.drift }).toEqual(warm);
		expect(warm.synthPattern.rhythms.length).toBeGreaterThan(RECIPES['idm-warm']!.recipe.synthPattern.rhythms.length);
		const plain = FLAVORS.find((f) => !LEVEL_DB[f.id] && DRIFT_LEVEL[f.id] == null)!;
		expect(plain.recipe).toEqual({ ...withMore(plain.id, withRows(plain.id, RECIPES[plain.id]!.recipe)), feel: styleFeel(plain.id), ...soft(plain.id) });
		for (const f of FLAVORS.filter((x) => LEVEL_DB[x.id])) {
			const raw = withMore(f.id, withRows(f.id, RECIPES[f.id]!.recipe)), gain = 10 ** (LEVEL_DB[f.id]! / 20);
			expect({ ...trimmedRecipe(f.id, raw), feel: styleFeel(f.id), ...soft(f.id) }).toEqual(f.recipe);
			expect({ ...f.recipe.drift, level: undefined }).toEqual(raw.drift);
			expect(f.recipe.synth).toEqual(raw.synth);
			// The same roll, trimmed: each velocity and level × the gain, to the hundredth (with a part's own
			// gain, item 87, the untrimmed one is rounded too)
			const slack = (part: { gain?: number }) => (part.gain ? 0.0101 : 0.0051);
			const a = styleSynthPattern(raw.synthPattern, raw.scale, seeded(5)), b = styleSynthPattern(f.recipe.synthPattern, raw.scale, seeded(5));
			a.steps.forEach((s, i) => { if (s) expect(Math.abs(b.steps[i]!.vel - s.vel * gain), f.id).toBeLessThanOrEqual(slack(raw.synthPattern)); else expect(b.steps[i]).toBeNull(); });
			if (raw.bass) {
				const x = styleBassPattern(raw.bass, raw.scale, seeded(6)), y = styleBassPattern(f.recipe.bass!, raw.scale, seeded(6));
				x.forEach((s, i) => { if (s) expect(Math.abs(y[i]!.vel - s.vel * gain), f.id).toBeLessThanOrEqual(slack(raw.bass!)); });
			}
			if (raw.drums) {
				const x = styleDrumKit(raw.drums, seeded(7)), y = styleDrumKit(f.recipe.drums!, seeded(7));
				x.forEach((s, i) => expect(Math.abs(y[i]!.level - s.level * gain), f.id).toBeLessThanOrEqual(slack(raw.drums!)));
			}
		}
	});

	// Item 109: a held note settles to half its level since, and the trims were made with it at its peak
	it('a rolled bass line with held notes is as loud as it was balanced, and never over full velocity', () => {
		const db = (x: number) => 10 * Math.log10(x);
		let held = 0;
		for (const f of ALL_STYLES.flatMap(flavorsOf).map((x) => flavorById(x.id)!).filter((x) => x?.recipe.bass && !x.recipe.bass.twin)) for (let n = 0; n < 8; n++) {
			const r = seeded(900 + n), rc = f.recipe.bass!, v = styleBassSound(rc, r), line = styleBassPattern(rc, f.recipe.scale, r), tempo = f.recipe.tempo[0];
			const even = evenHeld(line, v, tempo), power = (steps: typeof line, settles?: number) => bassBarPower(v, bassPatternFrom(steps, 55), 16, 15 / tempo, settles);
			if (!line.some((s) => s?.tie || s?.slide)) { expect(even).toBe(line); continue; }
			held++;
			const off = db(power(even) / power(line, 1)), full = Math.max(...even.map((s) => s?.vel ?? 0));
			expect(full, f.id).toBeLessThanOrEqual(1);
			expect(off, f.id).toBeLessThan(0.3);
			// (as loud, unless a note can't be played harder)
			if (full < 1) expect(off, f.id).toBeGreaterThan(-0.3);
			expect(even.map((s) => s && { ...s, vel: 0 })).toEqual(line.map((s) => s && { ...s, vel: 0 }));
		}
		expect(held).toBeGreaterThan(100);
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
	// The flavours of a group: the style they were in before item 76 merged some (the id's first
	// word), whose rows they keep; item 87's have theirs in their recipes
	const inGroup = (group: string) => FLAVORS.map((f) => f.id).filter((id) => id.split('-')[0] === group && !OWN_ROWS.includes(id));

	it('every style but IDM has its rows; IDM keeps its grids', () => {
		// by group (a Club flavour keeps House's, Techno's or Trance's), or a flavour's own
		const groups = [...new Set(FLAVORS.filter((f) => !OWN_ROWS.includes(f.id)).map((f) => f.id.split('-')[0]))];
		expect(Object.keys(STYLE_ROWS).filter((k) => !k.includes('-')).sort()).toEqual(groups.filter((g) => g !== 'idm').sort());
		for (const k of Object.keys(STYLE_ROWS).filter((x) => x.includes('-'))) expect(flavorById(k), k).toBeTruthy();
		// item 87's: none from their group
		for (const id of OWN_ROWS.filter((x) => x !== MASH_UP)) expect(withRows(id, RECIPES[id]!.recipe), id).toEqual(RECIPES[id]!.recipe);
		expect(withRows('game-final', RECIPES['game-final']!.recipe).synthPattern.accents).toBe('beats15'); // its own, not Chip's
		expect(withRows('game-chip', RECIPES['game-chip']!.recipe).synthPattern.accents).toBe('beats');
		const idm = survey('idm-warm');
		// (its grids' own ties and ghosts stay, and its Drift sounds' own Motion)
		expect([idm.slides, idm.noise.size, idm.chances.size, idm.every.size]).toEqual([0, 0, 0, 0]);
	});

	it('the Synth: accents, slides and noise where each style puts them, the sound\'s noise on with them', () => {
		for (const id of inGroup('techno')) {
			const s = survey(id);
			expect(s.accents.size, id).toBeGreaterThan(0);
			expect(only(s.accents, (i) => i % 4 >= 2), id).toBe(true);
			expect(s.noise.size, id).toBeGreaterThan(0);
			expect(only(s.noise, (i) => [1, 2, 3, 5, 6, 7, 9, 10, 11, 13, 14, 15].includes(i)), id).toBe(true);
			expect(s.noiseSound, id).toBe(40);
		}
		for (const id of inGroup('house')) {
			const s = survey(id);
			expect(s.slides, id).toBeGreaterThan(0);
			// every hit accented: an acid line's 16, a stab's few
			expect(s.accents.size, id).toBeGreaterThanOrEqual(3);
			expect(s.every, id).toContain('2:14');
		}
		for (const id of [...inGroup('synthwave'), ...inGroup('trance')]) {
			const s = survey(id);
			expect(s.slidesDown, id).toBe(0);
			expect(only(s.accents, (i) => i % 4 === 0 || (id.startsWith('synthwave') && i === 14)), id).toBe(true);
		}
		for (const id of inGroup('dnb')) {
			const s = survey(id);
			expect(s.noise.size, id).toBeGreaterThan(0);
			expect(only(s.noise, (i) => Math.abs(i - 4) <= 2 || Math.abs(i - 12) <= 2), id).toBe(true);
			expect(s.noiseSound, id).toBe(40);
		}
		for (const id of inGroup('game').filter((x) => x !== 'game-final')) {
			const s = survey(id);
			expect(only(s.noise, (i) => Math.abs(i - 4) <= 1 || Math.abs(i - 12) <= 1), id).toBe(true);
			expect(only(s.accents, (i) => i % 4 === 0), id).toBe(true);
		}
		for (const id of [...inGroup('pop'), ...inGroup('trap'), ...inGroup('lofi')]) expect(survey(id).slides, id).toBeGreaterThan(0);
		// no noise row without the sound's noise, nor the sound's noise without a row (heard nowhere)
		for (const f of FLAVORS) {
			const s = survey(f.id);
			if (s.noise.size) expect(s.noiseSound, f.id).toBe(40);
			else expect(f.recipe.synth.noise, f.id).toBeUndefined();
		}
	});

	it('Bass, the Drums and Drift: ties, ghosts, chances, Every, Motion and Pulse', () => {
		for (const id of [...inGroup('trap'), ...inGroup('lofi')]) {
			const s = survey(id);
			expect(s.ties, id).toBeGreaterThan(0);
			expect([...s.chances].some((c) => c.endsWith(':75')), id).toBe(true);
		}
		for (const id of [...inGroup('lofi'), ...inGroup('synthwave'), ...inGroup('dnb')]) expect(survey(id).ghosts.size, id).toBeGreaterThan(0);
		expect(survey('lofi-lofi').chances).toContain('0:75'); // a kick that skips
		for (const id of inGroup('trance')) {
			const s = survey(id);
			expect([...s.pulse], id).toEqual(['1/16']);
			expect([...s.motion], id).toEqual(['sweep 4']);
		}
		for (const id of inGroup('pop')) expect([...survey(id).pulse], id).toEqual(['duck']);
		for (const id of inGroup('ambient')) expect([...survey(id).motion], id).toEqual(['wander 8']);
		expect([...survey('synthwave-night').motion]).toEqual(['sweep 8']);
	});
});

describe('Round 3 (item 76): what items 68–75 made, in the rolls', () => {
	const rolls = (n: number, f: (r: () => number, seed: number) => void) => { for (let seed = 1; seed <= n; seed++) f(seeded(seed * 31), seed); };

	it('a turn: a note or two on the bar\'s last steps, on the 4th bar of 4 alone, in some rolls', () => {
		const rc = flavorById('idm-clockwork')!.recipe;
		let synth = 0, bass = 0;
		rolls(60, (r) => {
			const p = styleSynthPattern(rc.synthPattern, rc.scale, r);
			const turn = p.steps.flatMap((x, i) => (x?.every === '4/4' ? [i] : []));
			if (turn.length) synth++;
			expect(turn.length).toBeLessThanOrEqual(2);
			for (const i of turn) expect([13, 14, 15]).toContain(i);
			expect(p.steps.every((x) => !x?.every || x.every === '4/4')).toBe(true);
			const b = styleBassPattern(rc.bass!, rc.scale, r);
			const bt = b.flatMap((x, i) => (x?.every === '4/4' ? [i] : []));
			if (bt.length) bass++;
			for (const i of bt) expect([13, 14, 15]).toContain(i);
			// nothing slides or ties into a turn (it plays one bar in four)
			for (const i of bt) expect(b[i - 1]?.slide || b[i - 1]?.tie || false).toBe(false);
			for (const i of turn) expect(p.steps[i - 1]?.slide ?? false).toBe(false);
		});
		// Clockwork's chances: 0.7 and 0.5 (some rolls, not all)
		expect(synth).toBeGreaterThan(20);
		expect(synth).toBeLessThan(60);
		expect(bass).toBeGreaterThan(10);
		expect(bass).toBeLessThan(60);
		// none where a flavour has no turn
		const warm = flavorById('idm-warm')!.recipe;
		rolls(30, (r) => expect(styleSynthPattern(warm.synthPattern, warm.scale, r).steps.some((x) => x?.every)).toBe(false));
	});

	it('the snare\'s Snap in some rolls of the flavours that have it, never in the others', () => {
		let snaps = 0;
		rolls(60, (r) => {
			const kit = styleDrumKit(flavorById('dnb-liquid')!.recipe.drums!, r);
			if (kit[1].snap) snaps++;
			expect(kit.filter((x) => x.snap).length).toBeLessThanOrEqual(1);
		});
		expect(snaps).toBeGreaterThan(10);
		expect(snaps).toBeLessThan(60);
		rolls(30, (r) => expect(styleDrumKit(flavorById('lofi-lofi')!.recipe.drums!, r).some((x) => x.snap)).toBe(false));
	});

	it('Drift\'s Strike and an intro\'s chance where a flavour asks for them', () => {
		expect(flavorById('game-final')!.recipe.drift.strike).toBeGreaterThan(0.5);
		expect(flavorById('lofi-lofi')!.recipe.drift.strike).toBeUndefined();
		expect(flavorById('house-deep')!.recipe.intro).toEqual({ chance: 0.9, kinds: ['beat', 'building'] });
		for (const f of FLAVORS) {
			const i = f.recipe.intro;
			if (i) expect(within(i.chance, [0, 1]), f.id).toBe(true);
			const c = f.recipe.chop;
			if (!c) continue;
			for (const x of c.cut) expect(cutsOffered('off'), f.id).toContain(x); // never the two plain gates (item 115)
			for (const x of c.fill) expect(CHOP_FILLS, f.id).toContain(x);
			for (const x of c.every) expect(CHOP_EVERY, f.id).toContain(x);
			expect(within(c.chance, [0, 1]), f.id).toBe(true);
			// an emphasis (the maintainer, after the audition): in some songs, not all, but Cut-up's; in
			// most of Drag's, Sigil's, Arp storm's and Deconstructed's, a fill at two to four
			// changes (item 87, kept as the maintainer heard them), and the loud Dubstep's and Chase's (item 101, likewise)
			if (!['idm-cutup', 'trap-drag', 'trap-sigil', 'idm-arpstorm', 'idm-deconstructed', 'club-dubstep-heavy', 'horror-chase-hide'].includes(f.id)) expect(c.chance, f.id).toBeLessThanOrEqual(0.5);
			else if (f.id !== 'idm-cutup') expect([c.cut, within(c.most ?? 2, [2, 4])], f.id).toEqual([['off'], true]);
		}
	});

	it('a drummer, its solos and a sweep in the kinds they were picked for by ear (items 106 and 113)', () => {
		const of = (k: 'drummer' | 'sweep') => Object.fromEntries(FLAVORS.filter((f) => f.recipe[k]).map((f) => [f.id, f.recipe[k]]));
		const real = (style: string, solos: string[], level?: number) => ({ style, kit: 'recorded', ...(level ? { level } : {}), solos });
		const both = ['open', 'round'], open = ['open'];
		expect(of('drummer')).toEqual({ 'dnb-jungle': real('breaks', both), 'dnb-liquid': real('rolling', open), 'lofi-triphop': real('dusty', both), 'lofi-downtempo': real('lazy', both),
			'lofi-noir': real('dusty', both, 0.59), 'daydream-gaze': real('heavy', open, 0.14),
			'daydream-pop': { style: 'steady', kit: 'made' }, 'daydream-fuzz': real('heavy', open), 'daydream-fuzz-heavy': real('heavy', open), 'daydream-fuzz-bright': real('steady', open) });
		expect(of('sweep')).toEqual({ 'trance-uplifting': 'boom', 'club-dubstep-heavy': 'both', 'dnb-halftime': 'boom', 'techno-driving': 'boom',
			'trance-progressive': ['both', 'boom'], 'dnb-jungle': ['both', 'boom'], 'game-final': ['both', 'boom'], 'synthwave-outrun': 'boom', 'club-jersey': 'boom' });
		// Each song one of its kind's; a kind without one, as every song starts
		const sweeps = (id: string) => new Set(Array.from({ length: 40 }, (_, i) => JSON.stringify(styleSweep(flavorById(id)!.recipe, seeded(i * 11 + 1)))));
		expect([...sweeps('dnb-jungle')].sort()).toEqual(['{"sound":"boom"}', '{"sound":"both"}']);
		expect([...sweeps('club-jersey')]).toEqual(['{"sound":"boom"}']);
		expect([...sweeps('house-deep')]).toEqual(['{}']);
		// (a drummer needs its three drums to play)
		for (const f of FLAVORS.filter((x) => x.recipe.drummer)) expect(f.recipe.drums, f.id).toBeTruthy();
	});
	it('a bass that moves, and Pump, in the kinds the maintainer picked by ear (items 105 and 113)', () => {
		const moves = Object.fromEntries(FLAVORS.filter((f) => f.recipe.bass?.move).map((f) => [f.id, f.recipe.bass!.move!.sounds.join()]));
		expect(moves).toEqual({
			'dnb-liquid': 'churn', 'dnb-jungle': 'wobble', 'dnb-minimal': 'churn', 'club-dubstep': 'growl', 'club-dubstep-heavy': 'growl', 'club-garage-night': 'churn', 'game-boss': 'churn',
		});
		for (const f of FLAVORS) rolls(8, (r) => {
			if (!f.recipe.bass) return;
			const v = styleBassSound(f.recipe.bass, r), m = f.recipe.bass.move;
			expect(v.move ?? 'off', f.id).toBe(m ? m.sounds[0] : 'off');
			if (m) expect([v.wave, m.speeds.includes(v.moveSpeed!), within(v.moveDepth!, m.depth)], f.id).toEqual(['saw', true, true]);
		});
		const amounts = Object.fromEntries(FLAVORS.filter((f) => f.recipe.pump).map((f) => [f.id, f.recipe.pump]));
		expect(amounts).toEqual({ 'house-deep': [0.8, 0.9], 'techno-driving': [0.4, 0.5], 'trance-uplifting': [0.6, 0.7], 'trap-slowrave': [0.8, 0.9],
			'trance-progressive': [0.65, 0.75], 'club-afro': [0.45, 0.55], 'synthwave-night': [0.55, 0.65] });
		for (const f of FLAVORS) {
			const p = stylePump(f.recipe, seeded(3));
			expect(p.enabled, f.id).toBe(!!f.recipe.pump);
			if (f.recipe.pump) {
				expect(within(p.amount, f.recipe.pump)).toBe(true);
				expect(f.recipe.drums, f.id).toBeTruthy(); // it needs a kick
			}
		}
	});

	it("drum and bass's songs have its own new bass lines, long notes, not the other styles' (item 119)", () => {
		for (const id of ['dnb-liquid', 'dnb-jungle', 'dnb-minimal']) {
			const rc = RECIPES[id]!.recipe, lines = new Set<string>();
			expect(rc.lines, id).toEqual(['deep', 'climb']);
			for (let seed = 1; seed <= 150; seed++) {
				const plan = rollSong('dorian', seeded(seed), { forms: rc.forms, lines: rc.lines, arrange: true, changing: true });
				for (const p of plan.parts) if (p?.bassLine) lines.add(p.bassLine);
				const again = remakePart(part(4, 'main'), seeded(seed), { lines: rc.lines });
				if (again.bassLine) lines.add(again.bassLine);
			}
			expect([...lines].sort(), id).toEqual(['climb', 'deep']);
		}
		// saved with the slot's place, for the pattern die
		expect(slotPartsFrom([{ ...part(4, 'main'), bassLine: 'deep' }])[0]?.bassLine).toBe('deep');
		// A style without a list has the four it had
		const others = new Set(Array.from({ length: 300 }, (_, i) => rollSong('dorian', seeded(i + 1), { arrange: true })).flatMap((p) => p.parts.flatMap((x) => (x?.bassLine ? [x.bassLine] : []))));
		expect([...others].sort()).toEqual(['octaves', 'offbeat', 'tresillo', 'walk']);
	});

	it('Chop in a style: on in some rolls, off in the others', () => {
		const club = flavorById('house-deep')!.recipe.chop!;
		let on = 0;
		rolls(60, (r) => {
			const c = styleChop(club, r);
			if (!c) return;
			on++;
			expect(c.enabled).toBe(true);
			expect(club.cut).toContain(c.cut);
			expect(club.fill).toContain(c.fill);
			expect(within(c.depth, club.depth)).toBe(true);
		});
		expect(on).toBeGreaterThan(15);
		expect(on).toBeLessThan(45);
		expect(styleChop(undefined, seeded(1))).toBeNull(); // off, its knobs left as they are
		expect(styleChop(flavorById('idm-cutup')!.recipe.chop, seeded(1))).toMatchObject({ enabled: true, cut: 'scatter', every: 8 });
	});

	it('Chop as an emphasis: a fill at two of the song\'s turning points at most, a Cut in its build alone', () => {
		const fills: ChopRecipe = { chance: 1, cut: ['off'], fill: ['stop'], every: ['change'], depth: [1, 1] };
		const part = (energy: string, fill = 'none') => ({ energy, fill }) as any;
		const cells = (list: (number | null)[]) => [...list, ...Array(CHAIN_LENGTH - list.length).fill(null)];
		// E (intro) A A B C (breakdown) D (build) A: the build's end (the drop) and the bar into the
		// breakdown first, then the intro's end; never a cell the same pattern follows
		const parts = [part('main'), part('answer'), part('breakdown'), part('build'), part('intro'), null];
		const chain = cells([4, 0, 0, 1, 2, 3, 0]);
		const reps = [4, 4, 4, 4, 4, 2, 4, ...Array(9).fill(1)];
		const marked = (m: boolean[]) => m.flatMap((x, i) => (x ? [i] : []));
		rolls(20, (r) => {
			const c = styleChopSong(fills, 'off', chain, reps, parts, r);
			expect(c.cut).toBe('off');
			expect(marked(c.marks)).toEqual([3, 5]);
			expect(marked(styleChopSong({ ...fills, most: 3 }, 'off', chain, reps, parts, r).marks)).toEqual([0, 3, 5]);
		});
		// A song of four parts ×4 then ×2, D's fill on its last bar: D's two cells; a song of one
		// pattern: its end
		const four = [part('main'), part('answer'), part('lift'), part('main', 'snare'), null, null];
		expect(marked(styleChopSong(fills, 'off', cells([0, 1, 2, 3, 0, 1, 2, 3]), [4, 4, 4, 4, 2, 2, 2, 2], four, seeded(3)).marks)).toEqual([3, 7]);
		expect(marked(styleChopSong(fills, 'off', cells([0]), [8], four, seeded(3)).marks)).toEqual([0]);
		// many rolled songs: never more than two marks
		rolls(40, (r) => {
			const q = rollSong('naturalMinor', r);
			expect(marked(styleChopSong(fills, 'off', q.chain, q.repeats, q.parts, r).marks).length).toBeLessThanOrEqual(2);
		});
		// A Cut in the build: its cells alone; a song without one, the fills as above
		const cut: ChopRecipe = { ...fills, cut: ['trance'], in: ['build'] };
		expect(styleChopSong(cut, 'trance', chain, reps, parts, seeded(4))).toEqual({ marks: chain.map((s) => s === 3), cut: 'trance' });
		expect(styleChopSong(cut, 'trance', cells([0, 1, 2, 3, 0, 1, 2, 3]), [4, 4, 4, 4, 2, 2, 2, 2], four, seeded(4)).cut).toBe('off');
		// a Cut without `in` (Cut-up): all through, no marks
		expect(styleChopSong({ ...fills, cut: ['scatter'] }, 'scatter', chain, reps, parts, seeded(4))).toEqual({ marks: Array(CHAIN_LENGTH).fill(false), cut: 'scatter' });
	});
});

describe('Dub in Ambient (item 87)', () => {
	it("changes chord every two bars, as a slow song does; Ambient's others hold theirs for four", () => {
		// (a rolled song's as the app asks for it: Ambient's own tempo says nothing about its chords)
		const held = (id: string) => {
			const rc = flavorById(id)!.recipe, count = { two: 0, four: 0 };
			for (let seed = 1; seed <= 200; seed++) {
				const p = rollSong('naturalMinor', seeded(seed), { drifting: true, changing: true, forms: rc.forms, intro: rc.intro, layout: rc.layout, keeps: rc.keeps });
				p.chain.forEach((slot, i) => { if (slot != null && p.parts[slot]?.energy === 'main') count[p.repeats[i]! > 2 ? 'four' : 'two']++; });
			}
			return count.four / (count.two + count.four);
		};
		expect(held('beach-dub')).toBe(0);
		for (const id of ['ambient-float', 'ambient-pulse', 'ambient-bells', 'ambient-garden']) expect(held(id), id).toBeGreaterThan(0.3);
	});

	it("has Drift in every song, as Ambient's others do (it played in half of Beach's)", () => {
		expect(flavorById('beach-dub')!.recipe.drift!.chance).toBe(1);
		for (const f of STYLES.find((st) => st.id === 'ambient')!.flavors) expect(flavorById(f.id)!.recipe.drift!.chance, f.id).toBeGreaterThanOrEqual(0.9);
	});
});

// Item 91 (the maintainer: "I still want to keep how it currently is, just add some additional … variations …
// Keep most harsh sounds like bells and metallic out"; kept by ear: Swoon and Slow rave)
describe('Softer witch house (item 91)', () => {
	const SOFTER = ['trap-swoon', 'trap-slowrave'];

	it('has no bell and no metal in it: round or blurred waves, no FM, drive or crusher, no cymbal nor hat, a quiet tape', () => {
		const metal = ['closed', 'open', 'metal', 'hat', 'crash', 'china', 'pang', 'sizzle', 'crack'];
		for (const id of SOFTER) {
			const rc = flavorById(id)!.recipe;
			expect(rc.synth.waves, id).not.toContain('glass');
			for (const k of ['fm', 'drive', 'noise'] as const) expect(rc.synth[k], `${id} ${k}`).toBeUndefined();
			expect(rc.synth.cutoff[1], id).toBeLessThanOrEqual(2600);
			expect(rc.synth.tape!.age[1], id).toBeLessThan(0.3);
			for (const sl of rc.drums!.kit) for (const s of sl.sounds) expect(metal, id).not.toContain(s);
			// (Glass, Pump and Trance are Drift's bright ones)
			for (const s of rc.drift.sounds) expect(['strings', 'haze', 'tide'], id).toContain(s);
		}
	});

	it('never has a drop, whose cell a crash cymbal starts', () => {
		for (const id of SOFTER) {
			const rc = flavorById(id)!.recipe;
			for (const scale of [rc.scale, ...(rc.scales ?? [])]) for (let seed = 1; seed <= 150; seed++) {
				const p = rollSong(scale, seeded(seed), { drifting: true, changing: true, forms: rc.forms, intro: rc.intro, layout: rc.layout, keeps: rc.keeps, soft: rc.soft });
				expect(p.parts.some((x) => x?.energy === 'drop'), `${id} ${scale} ${seed}`).toBe(false);
			}
		}
	});

	it("leaves today's Witch house as it was: its crash, its worn tape, its tempo", () => {
		const rc = flavorById('trap-witch')!.recipe;
		expect(rc.drums!.kit[2]!.sounds).toContain('crash');
		expect(rc.synth.tape!.age).toEqual([0.4, 0.7]);
		expect(styleFeel('trap-witch')).toBe(0.3);
		for (const id of SOFTER) expect(styleFeel(id), id).toBe(0); // as they were heard
	});
});

// Item 94 (the maintainer: "a fast moving, smooth sounding arpeggio with a smooth drawn out string bed and spread
// out, slow 4x4 kick drums. I also like the opposite, a chaotic/fast beat with a slow moving/drawn out bass and
// strings"; three versions of each heard, all six kept)
describe('Slipstream and Undertow (item 94)', () => {
	const SLIP = ['idm-slipstream', 'idm-slipstream-silk', 'idm-slipstream-jet'], UNDER = ['idm-undertow', 'idm-undertow-machine', 'idm-undertow-tide'];
	const rolls = <T,>(id: string, f: (rc: ReturnType<typeof rollFlavor> & object, r: () => number) => T) => Array.from({ length: 60 }, (_, i) => { const r = seeded(i * 13 + 5); return f(flavorById(id)!, r); });

	it('are two names, three versions each: Roll a song picks a name, each as likely as another, then a version', () => {
		const r = seeded(94), names = new Map<string, number>(), ids = new Map<string, number>(), N = 8000;
		for (let i = 0; i < N; i++) { const f = rollFlavor('idm', r)!; names.set(f.name, (names.get(f.name) ?? 0) + 1); ids.set(f.id, (ids.get(f.id) ?? 0) + 1); }
		expect([...names.keys()].sort()).toEqual(['Arp storm', 'Cascade', 'Homemade', 'Kitchen', 'Machine room', 'Mash-up', 'Slipstream', 'Undertow']);
		for (const [name, n] of names) expect(within(n / N, [0.1, 0.15]), name).toBe(true);
		for (const id of [...SLIP, ...UNDER]) expect(within(ids.get(id)! / N, [0.03, 0.054]), id).toBe(true);
		// a song keeps the version it was rolled in, and every die of it rolls in that one
		for (const id of [...SLIP, ...UNDER]) {
			expect(flavorIdFrom(id, 'idm')).toBe(id);
			for (const part of ['synth', 'bass', 'drums', 'drift'] as const) expect(flavorFor('idm', id, part, r)?.id).toBe(id);
		}
	});

	it('Slipstream: notes on nearly every pad with a soft start, an even kick 74 to 88 times a minute, strings under all of it', () => {
		for (const id of SLIP) {
			const kind = flavorById(id)!.recipe;
			for (const { synth, attack, kicks } of rolls(id, ({ recipe: rc }, r) => ({
				attack: styleSynthSound(rc.synth, r).synth.envelope!.attackMs!, synth: styleSynthPattern(rc.synthPattern, rc.scale, r).steps.filter(Boolean).length,
				kicks: styleDrumPattern(rc.drums!, r)[0]!.map(([i]) => i),
			}))) {
				expect(synth, id).toBeGreaterThanOrEqual(14);
				expect(attack, id).toBeGreaterThanOrEqual(4); // ms
				expect(kicks.length, id).toBeGreaterThanOrEqual(2);
				const gap = 16 / kicks.length;
				expect(kicks, id).toEqual(kicks.map((_, k) => k * gap));
				for (const bpm of kind.tempo) expect(within(bpm * kicks.length / 4, [74, 88]), `${id} at ${bpm}`).toBe(true);
			}
			expect([kind.drift.chance, kind.drift.sounds.includes('strings')], id).toEqual([1, true]);
			expect(kind.chop!.fill, id).toEqual(['climb']); // the new fill, into the next part
		}
	});

	it('Undertow: a beat of rolls, ghosts and hits that come and go, over one to four slow notes a bar and long chords', () => {
		for (const id of UNDER) {
			const kind = flavorById(id)!.recipe;
			for (const { hits, odd, slow, bass } of rolls(id, ({ recipe: rc }, r) => {
				const all = styleDrumPattern(rc.drums!, r).flat();
				return { hits: all.length, odd: all.filter(([, , x]) => x?.chance || x?.every || x?.ghost || (x?.repeats ?? 1) > 1).length,
					slow: styleSynthPattern(rc.synthPattern, rc.scale, r).steps.filter(Boolean).length, bass: styleBassPattern(rc.bass!, rc.scale, r).filter((s, i, all) => s && !all[i - 1]?.tie).length }; // (a tied step is the one before held on)
			})) {
				expect(hits, id).toBeGreaterThanOrEqual(24);
				expect(odd / hits, id).toBeGreaterThanOrEqual(0.25);
				expect(within(slow, [1, 4]), `${id}: ${slow} notes`).toBe(true);
				expect(within(bass, [1, 4]), `${id}: ${bass} bass notes`).toBe(true);
			}
			expect(kind.synth.attack[0], id).toBeGreaterThanOrEqual(30);
			expect(kind.drift.chance, id).toBe(1);
		}
	});

	it('keep their beat and their bass through the song: a part that swaps the groove would calm it down', () => {
		for (const id of [...SLIP, ...UNDER]) expect(flavorById(id)!.recipe.keeps, id).toEqual(expect.arrayContaining(['bass', 'beat']));
	});
});

// Item 101 (the maintainer's notes 1 and 11 after PR 220, their picks by ear)
describe('Songs by ear (item 101)', () => {
	const many = <T,>(n: number, f: (r: () => number) => T) => Array.from({ length: n }, (_, i) => f(seeded(i * 17 + 3)));

	it('some songs of five older kinds have a newer Drift sound, as it was heard: its own Motion, filter and Level', () => {
		// (Garden: "doesn't ALWAYS have the same Particle effect on Drift"; Glass in a third of its songs)
		const newer: Record<string, Record<string, number>> = { 'ambient-garden': { haze: 0.193, strings: 0.152 }, 'synthwave-outrun': { strum: 0.189 }, 'synthwave-sunset': { haze: 0.373 },
			'pop-synthpop': { pump: 0.316 }, 'trap-drag': { tide: 0.236, reverse: 0.131 }, 'daydream-gaze': { strum: 0.186 } }; // (Gaze's item 113's)
		for (const [id, sounds] of Object.entries(newer)) {
			const rc = flavorById(id)!.recipe.drift, count = new Map<string, number>();
			expect(Object.fromEntries(Object.entries(rc.own!).map(([k, v]) => [k, v.level])), id).toEqual(sounds);
			for (const k of Object.keys(rc.own!)) expect(rc.sounds, `${id} ${k}`).toContain(k);
			for (const { sound, level } of many(300, (r) => styleDrift(rc, r))) {
				const own = Object.entries(rc.own!).find(([, v]) => v.level === level);
				count.set(own?.[0] ?? 'today', (count.get(own?.[0] ?? 'today') ?? 0) + 1);
				if (!own) { expect(level, id).toBe(DRIFT_LEVEL[id]); continue; }
				const base = DRIFT_SOUNDS.find((s) => s.id === own[0])!.sound;
				// (Synth-pop's pump is every sound's of its own)
				expect({ ...sound, pulseMode: base.pulseMode, pulseDepth: base.pulseDepth }, `${id} ${own[0]}`).toEqual({ ...base, cutoff: own[1].cutoff ?? base.cutoff });
			}
			for (const [k, n] of count) expect(within(n / 300, [1 / rc.sounds.length - 0.1, (rc.sounds.length - Object.keys(sounds).length) / rc.sounds.length + 0.1]), `${id} ${k} ${n}`).toBe(true);
			expect(count.size, id).toBe(Object.keys(sounds).length + 1);
		}
		// the guitars keep their own speaker's filter, and today's sound its recipe's
		expect(styleDrift({ chance: 1, sounds: ['strum'], own: { strum: { level: 0.2 } }, cutoff: [300, 400], progression: 'hold' }, seeded(1)).sound.cutoff).toBe(6000);
		expect(styleDrift({ chance: 1, sounds: ['strum'], cutoff: [300, 400], progression: 'hold' }, seeded(1)).sound.cutoff).toBeLessThanOrEqual(400);
		// left as they were: the maintainer's "Only today's"
		for (const id of ['daydream-pop', 'idm-arpstorm', 'game-final']) expect(flavorById(id)!.recipe.drift.own, id).toBeUndefined();
	});

	it("Kitchen's and Machine room's drums are made of the Synth, the tuned ones on a note of the song's scale", () => {
		for (const id of ['idm-kitchen', 'idm-kitchen-glass', 'idm-machine', 'idm-machine-belt']) {
			const { handmade, scale, scales } = flavorById(id)!.recipe;
			expect(handmade, id).toHaveLength(4);
			expect(handmade!.some((h) => h.step != null), id).toBe(true);
			for (const sc of [scale, ...(scales ?? [])]) for (const rootHz of [110, 146.83, 207.65]) for (const hits of many(5, (r) => styleMadeHits(handmade!, r, { rootHz, scale: sc }))) hits.forEach((h, k) => {
				const { hz, step } = handmade![k]!;
				if (step == null) return expect(within(h.hz, [hz[0] * 0.999, hz[1] * 1.001]), `${id} ${h.name} ${h.hz}`).toBe(true);
				// (in the octave nearest its range, whatever the key: a press never too low to hear)
				expect(Math.abs(Math.log2(h.hz / Math.sqrt(hz[0] * hz[1]))), `${id} ${h.name} ${h.hz}`).toBeLessThanOrEqual(0.501);
				const semis = 12 * Math.log2(h.hz / rootHz), off = semis - Math.round(semis);
				expect(Math.abs(off), `${id} ${h.name}`).toBeLessThan(0.05);
				expect(((Math.round(semis) - degreeSemis(step, sc)) % 12 + 12) % 12, `${id} ${h.name}`).toBe(0);
			});
		}
		// Homemade stays as it was: any note
		expect(flavorById('idm-homemade')!.recipe.handmade!.every((h) => h.step == null)).toBe(true);
	});

	it('Cinematic is slow and bright, its songs never stop dead; Dubstep and UK garage keep their beat', () => {
		for (const id of ['ambient-cinematic', 'ambient-cinematic-keys']) {
			const rc = flavorById(id)!.recipe;
			expect(rc.tempo[1], id).toBeLessThanOrEqual(90);
			for (const s of [rc.scale, ...rc.scales!]) expect(['major', 'lydian', 'mixolydian', 'dorian'], id).toContain(s); // ("not from a "Nightmare" type arrangement/key")
			expect([rc.soft, rc.drift.sounds.includes('strings')], id).toEqual([true, true]);
		}
		for (const id of ['club-dubstep', 'club-dubstep-heavy', 'club-garage-night']) expect(flavorById(id)!.recipe.keeps, id).toEqual(['beat', 'bass']);
		for (const id of NEW_101) expect(flavorIdFrom(id, STYLES.find((st) => st.flavors.some((f) => f.id === id))!.id), id).toBe(id);
	});

	it('Downtempo, Afro house and Ritual (item 104) roll as they were heard: their tempo, their Feel, and where they are', () => {
		const rc = (id: string) => flavorById(id)!.recipe;
		expect(NEW_104.map((id) => [flavorById(id)!.name, rc(id).tempo, rc(id).feel])).toEqual([
			['Ritual', [78, 88], 0.3], ['Afro house', [120, 124], 0.25], ['Downtempo', [86, 94], 0.7], ['Downtempo', [72, 80], 0.6]]);
		// ("they might be better suited for other genres besides experimental")
		expect(NEW_104.map((id) => STYLES.find((st) => st.flavors.some((f) => f.id === id))!.id)).toEqual(['ambient', 'club', 'lofi', 'lofi']);
		// Ritual's drums are its tune: it may stop dead, though Ambient's others don't; Desk lamp never does, its rain always on
		expect(NEW_104.map((id) => !!rc(id).soft)).toEqual([false, false, false, true]);
		expect(rc('lofi-downtempo-desk').ambient).toMatchObject({ chance: 1, sounds: [['rain']] });
		// Four on the floor
		for (const g of rc('club-afro').drums!.grooves) expect([0, 4, 8, 12].every((i) => g.k[i] === 'x')).toBe(true);
		// Nothing Roll a song picks plays Howl or Clear (Sing alone stays: "Keep SING")
		const waves = STYLES.flatMap((st) => st.flavors).filter((f) => f.id !== MASH_UP).flatMap((f) => flavorById(f.id)!.recipe.synth.waves);
		expect(waves).toContain('gtr-sing');
		for (const w of ['gtr-howl', 'gtr-clear']) expect(waves).not.toContain(w);
		for (const id of NEW_104) expect(flavorIdFrom(id, STYLES.find((st) => st.flavors.some((f) => f.id === id))!.id), id).toBe(id);
	});

	it('uses the newer fills and the far, breathing weather where they suit, in some songs', () => {
		const fills = (id: string) => flavorById(id)!.recipe.chop!.fill;
		for (const [id, fill] of [['trance-uplifting', 'climb'], ['techno-driving', 'climb'], ['pop-hyperpop', 'climb'], ['beach-dub', 'echo'], ['club-dubstep', 'echo'], ['lofi-triphop', 'half']] as const) {
			expect(fills(id), id).toContain(fill);
			expect(fills(id).some((f) => f !== fill), id).toBe(true);
		}
		expect(fills('house-deep')).toEqual(['stop', 'brake', 'roll']); // the others as they were
		expect(AMBIENT['lofi-lofi']!.moved).toEqual({ of: 'rain', chance: 0.6 });
		expect(AMBIENT['synthwave-sunset']!.moved).toEqual({ of: 'waves', chance: 0.6 });
	});
});

describe("Mash-up (item 87): each instrument from a different style", () => {
	const mixes = Array.from({ length: 400 }, (_, i) => mashUp(seeded(i + 1)));
	const styleOf = (name: string) => STYLES.filter((st) => st.flavors.some((f) => f.name === name)).map((st) => st.id);

	it('names four kinds, of four styles, none of them Experimental, any kind that has the instrument', () => {
		const seen = { drums: new Set<string>(), bass: new Set<string>(), synth: new Set<string>(), drift: new Set<string>() };
		for (const m of mixes) {
			const names = Object.values(m.from!);
			expect(names).toHaveLength(4);
			const styles = names.map((n) => styleOf(n));
			for (const s of styles) { expect(s.length).toBeGreaterThan(0); expect(s).not.toEqual(['idm']); }
			expect(new Set(styles.map((s) => s[0])).size).toBe(4);
			for (const k of Object.keys(seen) as (keyof typeof seen)[]) seen[k].add(m.from![k]);
		}
		for (const k of Object.keys(seen) as (keyof typeof seen)[]) expect(seen[k].size, k).toBeGreaterThan(25);
	});

	it("has all four instruments, the drums' tempo, the Synth's scale and shape, Drift under the others", () => {
		for (const m of mixes) {
			// (a name can have several versions: the one these came from)
			const rc = m.recipe, of = (name: string, is: (r: typeof rc) => boolean) =>
				FLAVORS.find((f) => f.name === name && STYLES.some((st) => st.flavors.some((x) => x.id === f.id)) && is(f.recipe))!.recipe;
			const like = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
			const drums = of(m.from!.drums, (r) => like(r.drums?.grooves, rc.drums!.grooves)), synth = of(m.from!.synth, (r) => like(r.synth, rc.synth)), bass = of(m.from!.bass, (r) => like(r.bass?.rhythms, rc.bass!.rhythms));
			expect([rc.tempo, rc.swing, rc.feel, rc.chop, rc.intro]).toEqual([drums.tempo, drums.swing, drums.feel, drums.chop, drums.intro]);
			expect([rc.scale, rc.scales, rc.forms, rc.synth]).toEqual([synth.scale, synth.scales, synth.forms, synth.synth]);
			expect([rc.drums!.grooves, rc.bass!.rhythms]).toEqual([drums.drums!.grooves, bass.bass!.rhythms]);
			expect(rc.drift.chance).toBe(1);
			expect(within(rc.drift.level!, [0.1, 0.6])).toBe(true);
			// what a kind keeps goes with the instrument it's about
			expect(rc.keeps!.every((x) => ({ beat: drums, bass, tune: synth })[x].keeps?.includes(x))).toBe(true);
		}
	});

	it("one trim for the three, so none is louder than its own style meant beside another's", () => {
		for (const m of mixes) {
			for (const part of [m.recipe.drums!, m.recipe.bass!, m.recipe.synthPattern]) expect(within(part.gain!, [0.05, 1.2])).toBe(true);
		}
	});
});
