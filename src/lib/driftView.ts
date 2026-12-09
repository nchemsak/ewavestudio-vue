// src/lib/driftView.ts
// What the Drift machine's swarm screen draws (pure, unit-tested): each held note of a bar as
// its voices, one line each, at the note's height (log in Hz), spread apart by Spread and
// wandering by Drift, faded in over Attack and out over Release (an envelope, dashed, and the
// lines' own fade). Time runs across: Attack, a bar held, Release.

import { swarmLayout, type DriftVoice } from '../audio/drift';
import { pulseStepEvents, type PulseMode } from '../audio/driftPulse';
import { seededRandom } from './random';

export const VIEW_W = 400;
export const VIEW_H = 150;
// The screen's pitch axis
const LO_HZ = 120, HI_HZ = 700;
// How far apart the voices are drawn at full Spread, and how far they wander at full Drift (px):
// far wider than the cents they are, so they show
const SPREAD_PX = 9;
const DRIFT_PX = 7;

/** The time shown, in bars: Attack, one bar held, Release */
export function viewBars(v: Pick<DriftVoice, 'attack' | 'release'>) {
	const hold = 1;
	return { attack: v.attack, hold, release: v.release, total: v.attack + hold + v.release };
}

/** Where (0..1 across) the fade in ends and the fade out starts */
export function fadeStops(v: Pick<DriftVoice, 'attack' | 'release'>) {
	const b = viewBars(v);
	return { inEnd: b.attack / b.total, outStart: (b.attack + b.hold) / b.total };
}

/** A pitch's height on the screen (y, 0 at the top) */
export function pitchY(hz: number, h = VIEW_H): number {
	const t = Math.log(Math.max(LO_HZ, Math.min(HI_HZ, hz)) / LO_HZ) / Math.log(HI_HZ / LO_HZ);
	return h - 14 - t * (h - 28);
}

/** The level's envelope, dashed on the screen: up over Attack, held, down over Release */
export function envelopePath(v: Pick<DriftVoice, 'attack' | 'release'>, w = VIEW_W, h = VIEW_H): string {
	const { inEnd, outStart } = fadeStops(v);
	const top = 8, bottom = h - 2;
	return `M0 ${bottom} L${(inEnd * w).toFixed(1)} ${top} L${(outStart * w).toFixed(1)} ${top} L${w} ${bottom}`;
}

/** Each voice of each note, a line: `notes` the bar's pitches and their colours */
export function swarmLines(v: DriftVoice, notes: { hz: number; hue: number }[], w = VIEW_W, h = VIEW_H): { d: string; hue: number }[] {
	const n = Math.round(Math.max(3, Math.min(7, v.voices)));
	const lay = swarmLayout(n, v.spread);
	const random = seededRandom(17);
	const out: { d: string; hue: number }[] = [];
	for (const note of notes) {
		const base = pitchY(note.hz, h);
		lay.forEach((l, i) => {
			const phase = random() * Math.PI * 2, cycles = 1 + random() * 2.5;
			const off = (l.pan || 0) * SPREAD_PX;
			const amp = DRIFT_PX * Math.max(0, Math.min(1, v.drift)) * (0.5 + random() * 0.5) * (i % 2 ? -1 : 1);
			let d = '';
			for (let x = 0; x <= w; x += 8) {
				const y = base + off + Math.sin(phase + (x / w) * cycles * Math.PI * 2) * amp;
				d += `${x ? 'L' : 'M'}${x} ${y.toFixed(1)}`;
			}
			out.push({ d, hue: note.hue });
		});
	}
	return out;
}

/**
 * Wave ↔ particle on the screen: each voice's line broken into dots as Particle goes up, as a
 * dash pattern (px on the screen, round caps): none at 0 (a whole line); Fine many small dots
 * close together, Drops fewer, further apart and longer (each a drop's streak)
 */
export function particleDash(v: Pick<DriftVoice, 'particle' | 'grain'>): string | undefined {
	const p = Math.max(0, Math.min(1, v.particle ?? 0));
	if (p <= 0) return undefined;
	const drops = v.grain === 'drops';
	const dot = drops ? 3 : 0.6;   // the dot (or streak) at full Particle
	const gap = drops ? 14 : 4;    // the gap after it
	const r = (x: number) => Math.round(x * 10) / 10;
	return `${r(dot + (1 - p) * 10)} ${r(gap * p)}`;
}

// The rail's Drift row (item 37) START

/** The rail's room round a name in a bar's cell (px): what the cell keeps clear of its edges */
export const RAIL_NAME_PAD = 4;

/**
 * Whether every bar's chord name fits its cell in the rail's Drift row: `width` the row of cells
 * (px), `gap` between them, `textWidth` a name's width in the cells' font. An empty bar shows
 * "·". When one doesn't fit (8 bars: a cell is about 16 px wide at 1600 px, room for "Am" but not
 * "Cmaj9"), the row draws every bar's plates as dashes instead, so the row reads the same way
 * across. Not measured yet (`width` 0): the names.
 */
export function railNamesFit(names: readonly string[], width: number, textWidth: (s: string) => number, gap = 2): boolean {
	if (!names.length || !(width > 0)) return true;
	const cell = (width - gap * (names.length - 1)) / names.length;
	return names.every((n) => textWidth(n || '·') + RAIL_NAME_PAD <= cell);
}

/** A bar's held plates as the rail draws them, lowest first: each plate's colour (a hue) */
export function railBarDots(held: readonly boolean[], hues: readonly number[]): number[] {
	return held.flatMap((on, k) => (on && hues[k] != null ? [hues[k]] : []));
}

// The rail's Drift row END

// Drift's Sound section (item 52, option C of three mockups) START

/**
 * The fades' ruler on the swarm's big screen: 9 bars (Attack up to 4, a bar held, Release up to
 * 4), spaced as the Synth's Envelope card spaces time (the square root: shapeViews.ts' timeX),
 * so a short sound takes more of the screen (in 1 bar and out 1 bar over half of it, not a
 * third) and the ruler never moves. The maintainer's pick of three: 9 even bars left a short
 * sound in a corner; one stretched to the sound (4, 6 or 9 bars) moved under the pointer.
 */
export const FADE_BARS = 9;
const FADE_MIN = 0.25, FADE_MAX = 4;

/** Where `bars` from the sound's start is across a screen `w` wide */
export function fadeX(bars: number, w: number): number {
	return Math.sqrt(Math.max(0, Math.min(FADE_BARS, bars)) / FADE_BARS) * w;
}

/** The bars at `x` across a screen `w` wide (past either edge: its edge) */
export function fadeBarsAt(x: number, w: number): number {
	return Math.max(0, Math.min(1, x / w)) ** 2 * FADE_BARS;
}

/** The fades' corners across a screen `w` wide: the peak (Attack), the bar held's end, the end */
export function fadeCorners(v: Pick<DriftVoice, 'attack' | 'release'>, w: number) {
	return { peak: fadeX(v.attack, w), hold: fadeX(v.attack + 1, w), end: fadeX(v.attack + 1 + v.release, w) };
}

/** The fades' line on the screen (dashed), `top` and `bottom` its levels */
export function fadeLine(v: Pick<DriftVoice, 'attack' | 'release'>, w: number, top: number, bottom: number): string {
	const c = fadeCorners(v, w), f = (x: number) => x.toFixed(1);
	return `M0 ${bottom} L${f(c.peak)} ${top} L${f(c.hold)} ${top} L${f(c.end)} ${bottom}`;
}

/** Where (0..1 of the sound's width on the screen) its fade in ends and its fade out starts */
export function fadeRulerStops(v: Pick<DriftVoice, 'attack' | 'release'>, w = VIEW_W) {
	const c = fadeCorners(v, w);
	return { inEnd: c.peak / c.end, outStart: c.hold / c.end };
}

/** The ruler's bar lines across a screen `w` wide, the first at 0 */
export function fadeBarLines(w: number): number[] {
	return Array.from({ length: FADE_BARS + 1 }, (_, b) => fadeX(b, w));
}

/**
 * A grip dragged to `x`: the peak's sets Attack, the end's Release (from the bar held's end), in
 * quarter bars, 1/4 to 4, as their knobs
 */
export function fadeDragged(grip: 'attack' | 'release', x: number, w: number, attack: number): number {
	const bars = fadeBarsAt(x, w) - (grip === 'release' ? attack + 1 : 0);
	return Math.max(FADE_MIN, Math.min(FADE_MAX, Math.round(bars * 4) / 4));
}

/** The chord's screen: a keyboard C1–B6, so every voicing and octave has its keys */
export const KEYS_LO = 24;
export const KEYS_HI = 95;
const BLACK_KEYS = [1, 3, 6, 8, 10];
const KEY_NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];

/** A pitch's nearest MIDI note */
export const midiOf = (hz: number) => Math.round(69 + 12 * Math.log2(hz / 440));

/** A MIDI note's name, as the Synth's note badge writes it (C♯, E♭...) */
export function keyName(m: number): string {
	return `${KEY_NAMES[((m % 12) + 12) % 12]}${Math.floor(m / 12) - 1}`;
}

export type ChordKey = { m: number; at: number; size: number; black: boolean; hue: number | null };

/**
 * The keyboard's keys along `len` (from its low end): white keys side by side, black ones
 * between them, narrower; each held note's key lit in its colour (a note outside the keyboard on
 * its end key)
 */
export function chordKeys(notes: { hz: number; hue: number }[], len: number): ChordKey[] {
	const lit = new Map<number, number>();
	for (const n of notes) lit.set(Math.max(KEYS_LO, Math.min(KEYS_HI, midiOf(n.hz))), n.hue);
	let whites = 0;
	for (let m = KEYS_LO; m <= KEYS_HI; m++) if (!BLACK_KEYS.includes(m % 12)) whites++;
	const wk = len / whites;
	const out: ChordKey[] = [];
	let wi = 0;
	for (let m = KEYS_LO; m <= KEYS_HI; m++) {
		const black = BLACK_KEYS.includes(m % 12);
		const hue = lit.get(m) ?? null;
		if (black) out.push({ m, at: wi * wk - wk * 0.32, size: wk * 0.64, black, hue });
		else out.push({ m, at: wi++ * wk, size: wk, black, hue });
	}
	return out;
}

/**
 * The held notes' names beside the keyboard, each at its key's middle, then pushed apart so
 * none is nearer the next than `gap` and all stay between 0 and `len`: Open can put two notes a
 * semitone apart (B4 and C5)
 */
export function chordLabels(notes: { hz: number; hue: number }[], len: number, gap: number) {
	const keys = chordKeys(notes, len);
	const at = (m: number) => { const k = keys.find((x) => x.m === m)!; return k.at + k.size / 2; };
	const seen = new Set<number>();
	const out = notes.map((n) => ({ m: midiOf(n.hz), hue: n.hue }))
		.filter((n) => !seen.has(n.m) && seen.add(n.m))
		.sort((a, b) => a.m - b.m)
		.map((n) => ({ ...n, name: keyName(n.m), key: at(Math.max(KEYS_LO, Math.min(KEYS_HI, n.m))), pos: 0 }));
	out.forEach((l, i) => { l.pos = Math.max(l.key, i ? out[i - 1].pos + gap : gap / 2); });
	for (let i = out.length - 1; i >= 0; i--) out[i].pos = Math.min(out[i].pos, i < out.length - 1 ? out[i + 1].pos - gap : len - gap / 2);
	return out;
}

/**
 * Pulse's screen: its gate or duck over a bar, as the engines play it (the same events,
 * src/audio/driftPulse.ts), level up; `hits` Drums' slot 1 (Duck's), `stepS` a step's length
 * (s). The beats' lines and a tick per step, lit at Duck's hits.
 */
export function pulseView(mode: PulseMode, depth: number, hits: readonly boolean[], stepS: number, swing: number, w: number, h: number, len = 16) {
	const top = 6, bottom = h - 6;
	const y = (v: number) => (bottom - v * (bottom - top)).toFixed(1);
	const x = (t: number) => ((t / (len * stepS)) * w).toFixed(1);
	const events = Array.from({ length: len }, (_, i) => pulseStepEvents(mode, depth, i, len, stepS, swing, hits)
		.map((e) => ({ ...e, at: i * stepS + e.at })));
	// From the level the bar ends at, as the pattern loops (a gate's first opens from shut)
	const last = events.flat().at(-1);
	let v = last ? last.v : 1, path = `M0 ${y(v)}`;
	for (const e of events.flat()) {
		const at = x(e.at);
		path += e.set ? ` L${at} ${y(v)} L${at} ${y(e.v)}` : ` L${at} ${y(e.v)}`;
		v = e.v;
	}
	path += ` L${w} ${y(v)}`;
	return {
		path,
		beats: [1, 2, 3].map((b) => (b * w) / 4),
		ticks: Array.from({ length: len }, (_, i) => ({ x: (i * w) / len, w: w / len, on: mode === 'duck' && !!hits[i] })),
	};
}

// Drift's Sound section END
