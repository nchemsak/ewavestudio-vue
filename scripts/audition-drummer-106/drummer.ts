// The listening page's drummer (item 106), put in a copy of the app as src/audio/drummer.ts (patch.py). The pattern stays
// the song's: its kick, snare and hat rows are what's played, by a hand: each hit a take as hard as the hit (never the
// same one twice running), soft snares between, now and then a kick moved, a turn at the end of four bars, a fill at the
// end of eight. All of it from the bar's number, so it's the same each time. The pattern's third row plays as it does now.
import { playDrumHit, drumHitsForBar, type DrumRow } from './drums';

export type Take = { close: AudioBuffer; room: AudioBuffer; hard: number };
export type Kit = Record<string, Take[]>; // soft to hard
export type Style = {
	busy: number;            // 0-1: how much it plays between the pattern's hits
	late: number;            // ms the snare sits behind the beat (under 0: ahead)
	loose: number;           // ms its hands are apart from the grid, as a rule
	tune: number;            // semitones, the whole kit: a break sped up, or slowed down
	room: number;            // the room, beside the close microphones
	crunch: number;          // 0-1: driven, as a break off a record is
	top: number;             // Hz: the highs cut above it (a dusty record)
	snare?: 'snare' | 'rim' | 'rimshot';
	ride?: boolean;          // bars 5-8 of eight on the ride
	half?: boolean;          // the hats half open
	eighths?: boolean;       // soft hats between, where the pattern has only the beats
	breaks?: boolean;        // a break's own moves: a doubled kick, the fourth bar's last snare late
	fills: 'quick' | 'slow' | 'toms';
	hats?: number;           // their level (1)
	kick?: number;
	gain: number;            // the whole drummer's, to be as loud as the drums it plays instead of
};
type Hit = { drum: string; time: number; vel: number; step: number };

let seed = 0; // (the pattern's own: two songs don't get the same fill in the same bar)
const roll = (bar: number, step: number, salt: number): number => {
	let h = Math.imul(bar + 1 + seed * 97, 374761393) ^ Math.imul(step + 1, 668265263) ^ Math.imul(salt + 1, 2246822519);
	h = Math.imul(h ^ (h >>> 13), 1274126177); h = Math.imul(h ^ (h >>> 16), 2654435761 | 0); return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
};
const bell = (b: number, s: number, k: number) => (roll(b, s, k) + roll(b, s, k + 50) + roll(b, s, k + 100) - 1.5) * 1.6; // about -1 to 1

// Fills: [step, drum, how hard]; what the pattern has from the first step on makes way
const FILLS: Record<Style['fills'], [number, string, number][][]> = {
	quick: [
		[[10, 'snare', .55], [11, 'snare', .8], [12, 'kick', .9], [13, 'snare', .9], [14, 'kick', .8], [14.5, 'snare', .4], [15, 'snare', .95]],
		[[8, 'snare', .7], [9, 'snare', .35], [10, 'kick', .95], [11, 'snare', .85], [12, 'snare', .4], [13, 'snare', .9], [14, 'kick', .9], [15, 'snare', 1]],
		[[12, 'snare', .9], [12.5, 'snare', .35], [13, 'snare', .5], [13.5, 'snare', .55], [14, 'snare', .7], [14.5, 'snare', .8], [15, 'snare', 1]],
	],
	slow: [
		[[13, 'snare', .4], [14, 'snare', .75], [14.5, 'snare', .35], [15, 'kick', .8], [15, 'open', .7]],
		[[11, 'snare', .3], [12, 'snare', .95], [13.33, 'snare', .5], [14, 'hitom', .8], [15, 'tom', .9], [15, 'kick', .6]],
		[[12, 'snare', 1], [14, 'kick', .9], [14, 'open', .8], [15, 'snare', .25], [15.5, 'snare', .4]],
	],
	toms: [
		[[8, 'snare', .8], [9, 'snare', .6], [10, 'snare', .9], [11, 'hitom', .7], [12, 'hitom', .95], [13, 'hitom', .7], [14, 'tom', 1], [15, 'tom', .8], [8, 'kick', .9], [12, 'kick', .9]],
		[[12, 'hitom', .95], [13, 'hitom', .7], [14, 'tom', 1], [15, 'tom', .85], [12, 'kick', .9], [14, 'kick', .9]],
		[[10, 'snare', .7], [11, 'snare', .7], [12, 'snare', .95], [13, 'tom', .7], [14, 'tom', .95], [15, 'snare', 1], [14, 'kick', .9]],
	],
};
const GHOSTS: Record<number, number> = { 1: .3, 3: .35, 6: .25, 7: .7, 9: .75, 11: .35, 14: .2, 15: .6 }; // where a hand falls between the beats

/** Bar `bar` as the drummer plays it */
export function drummerBar(rows: DrumRow[], muted: boolean[], n: number, barStart: number, stepS: number, swing: number, bar: number, st: Style): Hit[] {
	const at = (step: number) => { const i = Math.floor(step); return barStart + step * stepS + (i % 2 ? swing * stepS * (1 - (step - i)) * .66 : (step - i) * swing * stepS * .66); };
	const frame = drumHitsForBar(rows, muted.map((m, i) => m || i === 2), n, barStart, stepS, swing, bar);
	const main = st.snare ?? 'snare', out: Hit[] = []; seed = rows.slice(0, 2).reduce((a, r, k) => r.steps.reduce((b, on, i) => b + (on ? (i + 1) * (k ? 3 : 7) : 0), a), 0);
	const put = (drum: string, step: number, vel: number, time = at(step)) => out.push({ drum, step, vel, time });
	const phrase = bar % 8, fill = phrase === 7 ? FILLS[st.fills][Math.floor(roll(bar, 0, 9) * 3)] : null, from = fill ? Math.min(...fill.map((f) => f[0])) : 99;
	const turn = phrase === 3 || (phrase === 5 && roll(bar, 0, 10) < st.busy * .6) ? 1 + Math.floor(roll(bar, 0, 11) * 3) : 0;
	const kicks = new Set(frame.filter((h) => h.slot === 0).map((h) => h.step)), snares = new Set(frame.filter((h) => h.slot === 1 && h.vel > .45).map((h) => h.step));
	// A kick moved or added, some bars
	const extra = [14, 11, 3, 7, 9].filter((s) => !kicks.has(s) && !kicks.has(s + 1) && !snares.has(s));
	const moved = phrase > 0 && roll(bar, 1, 12) < st.busy * (phrase % 2 ? .9 : .45) ? extra[Math.floor(roll(bar, 2, 12) * Math.min(3, extra.length))] : undefined;
	const late = !!st.breaks && phrase === 3 && snares.has(12) && !kicks.has(14), double = !!st.breaks && (phrase % 4 === 1 || (phrase % 4 === 2 && roll(bar, 3, 16) < .4)) && !kicks.has(2);
	if (double) put('kick', 2, .8);
	for (const h of frame) {
		if (h.step >= from || (late && h.slot === 1 && h.step > 10)) continue;
		if (h.slot === 0) {
			const off = h.step % 4 !== 0;
			put('kick', h.step, h.vel * (h.step === 0 ? 1 : off ? .82 : .92) * (1 + .07 * bell(bar, h.step, 1)), h.time);
		} else if (h.slot === 1) {
			const loud = h.vel > .8;
			put(loud && main === 'snare' && st.crunch > .5 && roll(bar, h.step, 13) < .3 ? 'rimshot' : main, h.step, loud ? .95 + .07 * bell(bar, h.step, 2) : Math.min(h.vel, .6) * (.55 + .25 * roll(bar, h.step, 2)), h.time);
		} else if (h.slot === 3) {
			const beat = h.step % 4 === 0 ? 1 : h.step % 2 === 0 ? .74 : .46;
			const wave = 1 + .1 * Math.sin((bar * n + h.step) / 11); // (the hand swells and eases over the bars)
			const open = (turn === 1 && h.step === 14 && !late) || (h.step % 4 === 2 && roll(bar, h.step, 14) < st.busy * .08);
			put(open ? 'open' : st.ride && phrase >= 4 ? 'ride' : st.half ? 'half' : 'closed', h.step, (.45 * h.vel + .55 * beat) * wave * (1 + .16 * bell(bar, h.step, 3)) * (snares.has(h.step) ? .85 : 1), h.time);
		}
	}
	if (late) { put('snare', 14, .95); if (!kicks.has(11)) put('kick', 11, .75); }
	if (st.eighths) for (const s of [2, 6, 10, 14]) if (s < from && !out.some((h) => h.step === s && /closed|half|ride|open/.test(h.drum))) put(st.ride && phrase >= 4 ? 'ride' : st.half ? 'half' : 'closed', s, .5 * (1 + .15 * bell(bar, s, 3)));
	if (moved !== undefined && moved < from) put('kick', moved, .62 + .12 * roll(bar, moved, 15));
	// The soft snares between, more of them as the phrase goes on
	for (const [s, p] of Object.entries(GHOSTS)) {
		const step = Number(s);
		if (step >= from || step >= n || snares.has(step) || out.some((h) => h.step === step && h.drum !== 'closed' && h.drum !== 'ride' && h.drum !== 'half')) continue;
		const near = snares.has(step + 1) || snares.has(step - 1) ? .5 : 1;
		if (roll(bar, step, 4) >= p * st.busy * near * (.75 + .1 * (phrase % 4))) continue;
		const v = .1 + .14 * roll(bar, step, 5); put('snare', step, v);
		if (roll(bar, step, 6) < .22 * st.busy) put('snare', step + .5, v * 1.25); // a drag
	}
	if (turn === 2 && !late && from > 15) { put('snare', 14, .32); put('snare', 15, .6); }
	if (turn === 3 && !late && from > 15 && !kicks.has(15)) { put('kick', 15, .7); put('snare', 13, .28); }
	for (const [step, drum, vel] of fill ?? []) put(drum === 'snare' ? 'snare' : drum, step, vel * (1 + .06 * bell(bar, Math.floor(step * 2), 7)));
	// The hands and the foot, a little off the grid
	return out.map((h) => ({ ...h, vel: Math.min(1, Math.max(.05, h.vel)), time: Math.max(barStart - .002, h.time + (st.loose * bell(bar, Math.floor(h.step * 2), h.drum.charCodeAt(0)) + (h.drum === 'snare' || h.drum === 'rim' || h.drum === 'rimshot' ? st.late : h.drum === 'kick' ? 0 : st.late * .35)) / 1000) }))
		.sort((a, b) => a.time - b.time);
}

// How loud each drum is beside the others, every take being as loud as the next
const LEVELS: Record<string, number> = { kick: 1, snare: .85, rimshot: .85, rim: .6, closed: .2, half: .24, open: .26, ride: .2, tom: .8, hitom: .75 };
const ROOMS: Record<string, number> = { kick: .55, closed: .7, half: .7, open: .7, ride: .7 };
const G = .055; // a hard snare then peaks at about 0.8

export function createDrummer(ctx: BaseAudioContext, kit: Kit, st: Style, out: AudioNode) {
	const bus = ctx.createGain(), crunch = ctx.createWaveShaper(), top = ctx.createBiquadFilter(), level = ctx.createGain();
	const d = 1 + 5 * st.crunch, c = new Float32Array(2049);
	for (let i = 0; i < c.length; i++) { const x = (i - 1024) / 1024 * 3; c[i] = st.crunch ? Math.tanh(d * x * .8) / Math.sqrt(d) : x; }
	crunch.curve = c; const pre = ctx.createGain(); pre.gain.value = 1 / 3; // (the curve covers -3 to 3)
	top.type = 'lowpass'; top.frequency.value = Math.min(st.top, ctx.sampleRate * .45); top.Q.value = .5;
	level.gain.value = st.gain;
	bus.connect(pre).connect(crunch).connect(top).connect(level).connect(out);
	const last: Record<string, number> = {}; let hat: { g: GainNode; end: number } | null = null, count = 0;
	return (h: Hit, bar: number) => {
		const takes = kit[h.drum]; if (!takes?.length) return;
		const want = 20 * Math.log10(h.vel) * 1.25; // a soft hit's take is a softer one still
		const near = takes.map((t, i) => ({ i, d: Math.abs(t.hard - want) })).sort((a, b) => a.d - b.d).slice(0, 4).filter((x, j) => x.i !== last[h.drum] && (j < 2 || x.d < 5));
		const i = near[Math.floor(roll(bar, Math.floor(h.step * 2), 20 + count++ % 7) * near.length)]?.i ?? 0; last[h.drum] = i;
		const rate = 2 ** ((st.tune + .12 * bell(bar, Math.floor(h.step * 2), 8)) / 12), amp = G * h.vel * LEVELS[h.drum] * (/closed|half|open|ride/.test(h.drum) ? st.hats ?? 1 : h.drum === 'kick' ? st.kick ?? 1 : 1);
		const g = ctx.createGain(); g.gain.value = amp; g.connect(bus);
		for (const [b, v] of [[takes[i].close, 1], [takes[i].room, st.room * (ROOMS[h.drum] ?? 1)]] as [AudioBuffer, number][]) {
			const s = ctx.createBufferSource(), a = ctx.createGain(); s.buffer = b; s.playbackRate.value = rate; a.gain.value = v; s.connect(a).connect(g); s.start(Math.max(0, h.time));
		}
		if (/closed|half|open/.test(h.drum)) { // one pair of hats
			if (hat && hat.end > h.time) { hat.g.gain.setValueAtTime(hat.g.gain.value, h.time); hat.g.gain.linearRampToValueAtTime(0, h.time + .025); }
			hat = { g, end: h.time + 1.6 };
		}
	};
}
export { playDrumHit };
