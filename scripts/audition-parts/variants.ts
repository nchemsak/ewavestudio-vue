// Item 63's audition, the clips' projects: npx tsx variants.ts BASE_DIR OUT_DIR
// From the base projects (base.cjs: Roll a song, seeded), each clip's project file and
// OUT_DIR/clips.json (the page's list). Every clip is its base's sound, key and mix, and its pattern
// A as the app rolled it:
// - Each machine's: A A B B, B the IV chord: today's (A moved to the chord), then the Synth's,
//   the Bass's and the Drums' new parts (src/lib/patterns/parts.ts), one at a time.
// - Whole songs: the Song dice's roll (seeded), today's and with parts that differ, the form
//   round twice (each cell ×2, then ×1).
// - Evolve: A A, then A evolved (3 changes, then 6) twice.
import fs from 'node:fs';
import path from 'node:path';
import { harmonyScale, makeSong, partPcs, rollSong, songDriftFollow, songLayout, songNames, drumKind, type SongPart, type SongPlan } from '../../src/lib/patterns/song';
import { bassOf, drumRowsOf, drumsTrackFrom, emptyChain, emptyRepeats, rhythmOf, type PatternSlot, type PatternTrack } from '../../src/lib/patterns/slots';
import { BASS_LINES, BASS_LINE_NAMES, GROOVES, GROOVE_NAMES, SYNTH_VARIATIONS, SYNTH_VARIATION_NAMES, bassLine, evolve, groove, partKey, varySynth, type BassLine, type DrumRoles, type Groove, type SynthVariation } from '../../src/lib/patterns/parts';
import { BASS_MAX_HZ, BASS_MIN_HZ } from '../../src/audio/bass';
import type { KeyScale } from '../../src/lib/melody/theory';

const [BASE, OUT] = process.argv.slice(2);
fs.mkdirSync(path.join(OUT, 'proj'), { recursive: true });
const PADS: [number, number] = [100, 2000];
const mulberry = (seed: number) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const part = (degree: number, energy: SongPart['energy'] = 'main', more: Partial<SongPart> = {}): SongPart =>
	({ degree, energy, fill: 'none', openHats: false, drumsOut: 'kick', bassHold: false, answerStep: 1, ...more });

type Base = { file: string; j: any; root: string; scale: KeyScale; n: number; a: PatternSlot; kinds: ReturnType<typeof drumKind>[]; roles: DrumRoles; drifting: boolean };
function load(seed: number): Base {
	const j = JSON.parse(fs.readFileSync(path.join(BASE, `base-${seed}.json`), 'utf8'));
	const d = j.data;
	const a = d.patterns.slots[d.patterns.current] as PatternSlot;
	const kinds = d.drums.slots.map((s: { sound: string }) => drumKind(s.sound));
	const find = (k: string, fb: number) => { const i = kinds.indexOf(k); return i >= 0 ? i : fb; };
	const hat = find('hat', 3);
	const roles: DrumRoles = { kick: find('kick', 0), snare: find('snare', 1), hat, open: kinds.findIndex((k: string, i: number) => k === 'open' && i !== hat), perc: kinds.indexOf('perc') >= 0 ? kinds.indexOf('perc') : null };
	const drifting = (d.drift.chords as boolean[][]).slice(0, d.drift.length).some((c) => c.some(Boolean));
	return { file: `base-${seed}`, j, root: d.melody.keyRoot, scale: d.melody.keyScale, n: rhythmOf(a)!.steps.length, a, kinds, roles, drifting };
}

const clips: { id: string; group: string; base: string; title: string; note: string }[] = [];
function write(b: Base, id: string, slots: PatternSlot[], plan: SongPlan, group: string, title: string, note: string) {
	const j = JSON.parse(JSON.stringify(b.j));
	const d = j.data;
	d.patterns.slots = slots;
	d.patterns.current = 0;
	d.patterns.chain = plan.chain;
	d.patterns.chainRepeats = plan.repeats;
	d.patterns.chainOn = true;
	if (b.drifting) {
		const f = songDriftFollow(plan, b.root, b.scale);
		Object.assign(d.drift, { length: f.length, chords: f.chords, follow: true });
		const pulse = slots[0].tracks.find((t) => t.machine === 'drift') as any;
		if (pulse) Object.assign(d.drift.sound, { pulseMode: pulse.pulseMode, pulseDepth: pulse.pulseDepth });
	}
	j.projectId = 'audition-63-' + id;
	j.meta = { ...(j.meta ?? {}), name: id };
	if (!process.env.NOTES_ONLY) fs.writeFileSync(path.join(OUT, 'proj', id + '.json'), JSON.stringify(j));
	clips.push({ id, group, base: b.file, title, note });
}
const ctxOf = (b: Base) => ({ root: b.root, scale: b.scale, n: b.n, padRange: PADS, drumKinds: b.kinds, drifting: b.drifting });
const keyFor = (b: Base, p: SongPart, range: [number, number]) => partKey(b.root, harmonyScale(b.scale), partPcs(p, b.root, b.scale), range[0], range[1]);
const withTrack = (slot: PatternSlot, t: PatternTrack): PatternSlot => ({ tracks: [...slot.tracks.filter((x) => x.machine !== t.machine), t] });

// A A B B
function pairPlan(b: Base, parts: SongPart[]): SongPlan {
	const chain = emptyChain(), repeats = emptyRepeats();
	chain[0] = 0; chain[1] = 1; repeats[0] = 2; repeats[1] = 2;
	return { form: 'four', minor: false, parts, loop: [0, 1], chain, repeats };
}

// Each machine's: the Synth's on two songs whose Synth rings on (bases 2 and 7: decays of 0.6 s;
// base 6's 0.12 s click sits under Drift's chords), the Bass's, Drums' and Evolve on bases 1 and 6
const SYNTH_SEEDS = [2, 7], OTHER_SEEDS = [1, 6];
for (const seed of [...new Set([...SYNTH_SEEDS, ...OTHER_SEEDS])]) {
	const b = load(seed);
	const parts = [part(0), part(3), part(0), part(0)];
	const plan = pairPlan(b, parts);
	const today = makeSong(b.a, plan, ctxOf(b));
	write(b, `${b.file}-today`, today, plan, 'machines', 'Today', 'B is A moved to IV');
	const p = parts[1];
	if (SYNTH_SEEDS.includes(seed)) SYNTH_VARIATIONS.forEach((v: SynthVariation, k) => {
		const t = varySynth(rhythmOf(today[1])!, v, keyFor(b, p, PADS), mulberry(seed * 100 + k));
		write(b, `${b.file}-synth-${v}`, [today[0], withTrack(today[1], t), today[2], today[3]], plan, 'synth', SYNTH_VARIATION_NAMES[v], '');
	});
	if (!OTHER_SEEDS.includes(seed)) continue;
	BASS_LINES.forEach((l: BassLine) => {
		const t = bassLine(bassOf(today[1])!, l, keyFor(b, p, [BASS_MIN_HZ, BASS_MAX_HZ]));
		write(b, `${b.file}-bass-${l}`, [today[0], withTrack(today[1], t), today[2], today[3]], plan, 'bass', BASS_LINE_NAMES[l], '');
	});
	GROOVES.forEach((g: Groove) => {
		if (g === 'toms' && b.roles.perc == null) return;
		const rows = groove(drumRowsOf(today[1], b.n), g, b.roles, b.n);
		write(b, `${b.file}-drums-${g}`, [today[0], withTrack(today[1], drumsTrackFrom(rows)), today[2], today[3]], plan, 'drums', GROOVE_NAMES[g], '');
	});
	// Evolve: A A, A' A'
	for (const changes of [3, 6]) {
		const eparts = [part(0), part(0), part(0), part(0)];
		const eplan = pairPlan(b, eparts);
		const same = makeSong(b.a, eplan, ctxOf(b));
		const e = evolve({ rhythm: rhythmOf(same[1])!, bass: bassOf(same[1])!, drums: drumRowsOf(same[1], b.n) }, changes, keyFor(b, eparts[1], PADS), b.roles, mulberry(seed * 7 + changes));
		let s1 = same[1];
		if (e.rhythm) s1 = withTrack(s1, e.rhythm);
		if (e.bass) s1 = withTrack(s1, e.bass);
		if (e.drums) s1 = withTrack(s1, drumsTrackFrom(e.drums));
		write(b, `${b.file}-evolve-${changes}`, [same[0], s1, same[2], same[3]], eplan, 'evolve', `Evolve, ${changes} changes`, '');
	}
}

// Whole songs: today's and with parts that differ
const songNotes: string[] = [];
for (const seed of [2, 5, 7]) {
	const b = load(seed);
	const r = mulberry(seed * 31);
	const rolled = rollSong(b.scale, r, { drifting: b.drifting });
	const lay = songLayout(rolled.loop, rolled.parts, [[2, 1]]);
	const plan = { ...rolled, ...lay };
	const today = makeSong(b.a, plan, ctxOf(b));
	const names = songNames(plan, b.root, b.scale);
	write(b, `${b.file}-song-today`, today, plan, 'songs', 'Today', `${names.form}, ${names.chords.join(' ')} (A B C D); ${names.bars} bars: ${names.chain}; ${plan.parts.map((p, s) => `${'ABCD'[s]} ${p.energy}`).join(', ')}`);
	// B, C and D (the full ones): a Synth variation each, a different one; one of them a new bass
	// line, another a new groove
	const vr = mulberry(seed * 53);
	const full = [1, 2, 3].filter((s) => ['main', 'answer', 'lift'].includes(plan.parts[s].energy));
	const pool = ['line', 'rhythm', 'response', 'half', 'filled', 'displaced'] as SynthVariation[];
	const shuffled = pool.map((v) => ({ v, k: vr() })).sort((x, y) => x.k - y.k).map((x) => x.v);
	const slots = today.map((s) => ({ tracks: s.tracks.map((t) => JSON.parse(JSON.stringify(t))) }));
	const what: string[] = [];
	full.forEach((s, k) => {
		const p = plan.parts[s];
		const v = shuffled[k];
		let slot = withTrack(slots[s], varySynth(rhythmOf(slots[s])!, v, keyFor(b, p, PADS), vr));
		const did = [SYNTH_VARIATION_NAMES[v]];
		if (k === 0 && bassOf(slot)) { const l = BASS_LINES[Math.floor(vr() * 4)]; slot = withTrack(slot, bassLine(bassOf(slot)!, l, keyFor(b, p, [BASS_MIN_HZ, BASS_MAX_HZ]))); did.push(`bass ${BASS_LINE_NAMES[l]}`); }
		if (k === 1) { const g = GROOVES[Math.floor(vr() * (b.roles.perc == null ? 4 : 5))]; slot = withTrack(slot, drumsTrackFrom(groove(drumRowsOf(slot, b.n), g, b.roles, b.n))); did.push(`drums ${GROOVE_NAMES[g]}`); }
		slots[s] = slot;
		what.push(`${'ABCD'[s]}: ${did.join(', ')}`);
	});
	write(b, `${b.file}-song-new`, slots, plan, 'songs', 'Parts that differ', what.join('; '));
	songNotes.push(`${b.file}: ${plan.form} ${plan.parts.map((p) => `${p.degree}:${p.energy}`).join(' ')} | ${what.join('; ')}`);
}
fs.writeFileSync(path.join(OUT, 'clips.json'), JSON.stringify(clips, null, 1));
console.log(clips.length, 'clips');
console.log(songNotes.join('\n'));
