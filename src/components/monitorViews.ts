// src/components/monitorViews.ts
// The machine rail's two small screens (PR 108; the big screen's F1 and F3 until then): the
// oscilloscope and the spectrogram of the output. Each draws on the views' clock (30 times a
// second, src/lib/viewClock.ts; every frame until item 54) and only while something sounds
// (`active()`) and its canvas is on screen; at rest the scope is a flat line and the
// spectrogram keeps what it drew, so the last bars stay to read. Each has a faint graticule, its
// resting picture (item 48): until then both were empty strips until something played, and at a
// first visit the rail's top looked broken. The pure helpers are tested in monitorViews.test.ts.

import { spectrumColour } from '../lib/padColour';
import { everyViewFrame, themeVersion, wakeViews, watchOnScreen } from '../lib/viewClock';

// Helpers START

// The spectrogram's frequency axis: 40 Hz at the bottom to 10 kHz at the top, log (the pads'
// 100–2000 Hz in the middle three fifths; the old screen squeezed the low notes into its
// bottom rows)
export const SPEC_LOW_HZ = 40;
export const SPEC_HIGH_HZ = 10000;
export function specRowHz(y: number, rows: number): number {
	const t = 1 - (y + 0.5) / rows;
	return SPEC_LOW_HZ * Math.pow(SPEC_HIGH_HZ / SPEC_LOW_HZ, t);
}

// Where the scope starts drawing: the first rising zero crossing in the first half, so a
// steady note stands still (as phone mode's tiny scope does)
export function risingZero(samples: ArrayLike<number>): number {
	for (let i = 1; i < samples.length / 2; i++) if (samples[i - 1] < 0 && samples[i] >= 0) return i;
	return 0;
}

// The XY scope (the plan's item 31): the left channel across, the right up, each scaled to its
// own half of the screen (the screen is a wide strip, so a shape is stretched, but a mono sound,
// left = right, is still the rising diagonal and one in opposite phase, which would cancel summed
// to mono, the falling one). Both through one soft curve (tanh), so a quiet sound fills the screen
// and a loud one stays inside it without being clipped flat; the same curve on both axes keeps
// the diagonals where they are.
export const XY_GAIN = 2.5;
const xyCurve = (v: number) => Math.tanh(v * XY_GAIN) / Math.tanh(XY_GAIN);
export function xyPoint(l: number, r: number, W: number, H: number, pad = 3): [number, number] {
	const c = (v: number) => Math.max(-1, Math.min(1, xyCurve(v)));
	return [W / 2 + c(l) * (W / 2 - pad), H / 2 - c(r) * (H / 2 - pad)];
}

// The graticules (item 48), as faint as the XY view's guides. The scope's: seven lines across,
// dividing it in eight, and the half-height lines (the trace at rest is the centre line). The
// spectrogram's: a line at each decade, 100 Hz and 1 kHz, dotted, kept in every column it
// scrolls in, so they run on under the sound.
export const GRID_ALPHA = 0.16;
export const SPEC_GRID_HZ = [100, 1000];
export const SPEC_GRID_EVERY = 3; // a dot every third column
// How fast the spectrogram scrolls: a column (a CSS pixel) every 1/60 s, as when it drew one a
// frame on a 60 Hz screen (item 54 draws it 30 times a second, two columns at a time)
export const SPEC_PX_PER_S = 60;
export function scopeGrid(W: number, H: number): { xs: number[]; ys: number[] } {
	const xs: number[] = [];
	for (let i = 1; i < 8; i++) xs.push(Math.round((i * W) / 8) + 0.5);
	// Half the trace's reach above and below the centre, the same distance each side
	const top = Math.floor(H / 2 - (H / 2 - 3) / 2) + 0.5;
	return { xs, ys: [top, H - top] };
}
/** The spectrogram's row for a frequency (specRowHz's inverse, to the nearest row) */
export function specHzRow(hz: number, rows: number): number {
	const t = Math.log(hz / SPEC_LOW_HZ) / Math.log(SPEC_HIGH_HZ / SPEC_LOW_HZ);
	return Math.round((1 - t) * rows - 0.5);
}

export type ScopeMode = 'wave' | 'xy';
export type StereoScope = { left: AnalyserNode; right: AnalyserNode };

// Helpers END

function fit(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D, keep = false): boolean {
	const W = canvas.clientWidth, H = canvas.clientHeight;
	if (!W || !H) return false;
	const dpr = window.devicePixelRatio || 1;
	const w = Math.round(W * dpr), h = Math.round(H * dpr);
	if (canvas.width !== w || canvas.height !== h) {
		const old = keep && canvas.width && canvas.height ? ctx.getImageData(0, 0, canvas.width, canvas.height) : null;
		canvas.width = w; canvas.height = h;
		if (old) ctx.putImageData(old, w - old.width, 0);
	}
	ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
	return true;
}

const cssVar = (el: Element, name: string, fallback: string) =>
	(getComputedStyle(el).getPropertyValue(name) || fallback).trim();

// The scope: the output's waveform, about 21 ms of it (1024 samples at 48 kHz) from a rising
// zero crossing; or, while `mode()` is 'xy', the left channel against the right (`stereo`), the
// last few frames fading behind the newest. Returns a function that stops it.
export function startScope(canvas: HTMLCanvasElement, analyser: AnalyserNode, active: () => boolean,
	mode: () => ScopeMode = () => 'wave', stereo?: StereoScope): () => void {
	const ctx = canvas.getContext('2d');
	if (!ctx) return () => { };
	const screen = watchOnScreen(canvas);
	let data: Float32Array<ArrayBuffer> | null = null;
	let left: Float32Array<ArrayBuffer> | null = null;
	let right: Float32Array<ArrayBuffer> | null = null;
	let flat = '';
	let theme = -1, bg = '', ink = '';
	// False at rest: the flat line up (or out of sight), nothing to draw until something sounds
	function draw(): boolean | void {
		if (!screen.on()) return false;
		const on = active();
		const W = canvas.clientWidth, H = canvas.clientHeight;
		if (theme !== themeVersion()) {
			theme = themeVersion();
			bg = cssVar(canvas, '--mr-lcd-bg', '#0f141b');
			ink = cssVar(canvas, '--mr-ink', '#c7d6ff');
		}
		const xy = mode() === 'xy' && !!stereo;
		// At rest: one flat line (the XY view: its guides and a dot), drawn again only when the
		// size, the theme or the view changes
		const key = `${W}x${H}|${bg}|${ink}|${window.devicePixelRatio}|${xy}`;
		if (!on && flat === key) return false;
		if (!fit(canvas, ctx!)) return false;
		if (xy) {
			drawXY(on, W, H, bg, ink);
			flat = on ? '' : key;
			return on;
		}
		ctx!.fillStyle = bg;
		ctx!.fillRect(0, 0, W, H);
		drawScopeGrid(W, H, ink);
		ctx!.strokeStyle = ink;
		ctx!.lineWidth = 1.5;
		ctx!.lineJoin = 'round';
		ctx!.beginPath();
		if (!on) {
			ctx!.globalAlpha = 0.4;
			ctx!.moveTo(0, H / 2); ctx!.lineTo(W, H / 2);
			ctx!.stroke();
			ctx!.globalAlpha = 1;
			flat = key;
			return false;
		}
		flat = '';
		if (!data || data.length !== analyser.fftSize) data = new Float32Array(analyser.fftSize);
		analyser.getFloatTimeDomainData(data);
		const start = risingZero(data);
		const n = Math.min(1024, data.length - start);
		for (let i = 0; i < n; i++) {
			const x = (i / (n - 1)) * W;
			const y = H / 2 - Math.max(-1, Math.min(1, data[start + i] * 1.5)) * (H / 2 - 3);
			i ? ctx!.lineTo(x, y) : ctx!.moveTo(x, y);
		}
		ctx!.stroke();
	}
	function drawScopeGrid(W: number, H: number, ink: string) {
		const c = ctx!;
		const { xs, ys } = scopeGrid(W, H);
		c.strokeStyle = ink;
		c.lineWidth = 1;
		c.globalAlpha = GRID_ALPHA;
		c.setLineDash([1, 3]);
		c.beginPath();
		for (const x of xs) { c.moveTo(x, 0); c.lineTo(x, H); }
		for (const y of ys) { c.moveTo(0, y); c.lineTo(W, y); }
		c.stroke();
		c.setLineDash([]);
		c.globalAlpha = 1;
	}
	function drawXY(on: boolean, W: number, H: number, bg: string, ink: string) {
		const c = ctx!;
		// The last frames fade rather than vanish, so a shape builds up as a phosphor screen's does
		c.globalAlpha = on ? 0.45 : 1;
		c.fillStyle = bg;
		c.fillRect(0, 0, W, H);
		c.globalAlpha = 1;
		// The guides: the mono diagonal (rising) and the centre lines, faint
		c.strokeStyle = ink;
		c.lineWidth = 1;
		c.globalAlpha = 0.16;
		c.setLineDash([3, 3]);
		c.beginPath();
		c.moveTo(0, H); c.lineTo(W, 0);
		c.moveTo(W / 2, 0); c.lineTo(W / 2, H);
		c.moveTo(0, H / 2); c.lineTo(W, H / 2);
		c.stroke();
		c.setLineDash([]);
		if (!on) {
			c.globalAlpha = 0.5;
			c.fillStyle = ink;
			c.fillRect(W / 2 - 1.5, H / 2 - 1.5, 3, 3);
			c.globalAlpha = 1;
			return;
		}
		const a = stereo!.left, b = stereo!.right;
		if (!left || left.length !== a.fftSize) left = new Float32Array(a.fftSize);
		if (!right || right.length !== b.fftSize) right = new Float32Array(b.fftSize);
		a.getFloatTimeDomainData(left);
		b.getFloatTimeDomainData(right);
		c.globalAlpha = 0.85;
		c.lineWidth = 1;
		c.lineJoin = 'round';
		c.beginPath();
		const n = Math.min(1024, left.length, right.length);
		for (let i = 0; i < n; i++) {
			const [x, y] = xyPoint(left[i], right[i], W, H);
			i ? c.lineTo(x, y) : c.moveTo(x, y);
		}
		c.stroke();
		c.globalAlpha = 1;
	}
	const stop = everyViewFrame(draw);
	return () => { stop(); screen.stop(); };
}

// The spectrogram: time scrolling left, frequency up (40 Hz–10 kHz, log), each frequency in the
// colour its pad would have, brighter when louder (src/lib/padColour.ts), so a note shows in its
// pad's colour. It scrolls SPEC_PX_PER_S while something sounds; it stops (keeping its picture)
// at rest.
export function startSpectrogram(canvas: HTMLCanvasElement, analyser: AnalyserNode, sampleRate: number,
	active: () => boolean, playing: () => boolean): { stop: () => void; clear: () => void } {
	const ctx = canvas.getContext('2d');
	if (!ctx) return { stop: () => { }, clear: () => { } };
	const screen = watchOnScreen(canvas);
	// Another song (item 109, `clear`): an empty screen, and what still rings of the one before isn't drawn
	let empty = false, ringing = false;
	let bins: Uint8Array<ArrayBuffer> | null = null;
	let bg = '';
	let ink = '';
	let theme = -1;
	let nowBg = '';
	let light = false;
	let column = 0; // columns scrolled, so the graticule's dots keep their places
	let owed = 0; // columns of scrolling due (the time since the last tick, in columns)
	let scrolling = false;
	const colours = new Map<string, string>();
	// The screen's background over columns x0 to x1 (CSS px), with the graticule's dots
	function blank(x0: number, x1: number, H: number) {
		ctx!.fillStyle = bg;
		ctx!.fillRect(x0, 0, x1 - x0, H);
		ctx!.fillStyle = ink;
		ctx!.globalAlpha = GRID_ALPHA;
		const rows = Math.max(1, Math.round(H));
		for (let x = x0; x < x1; x++) {
			if ((x + column) % SPEC_GRID_EVERY) continue; // the same dots as they scroll left
			for (const hz of SPEC_GRID_HZ) ctx!.fillRect(x, specHzRow(hz, rows), 1, 1);
		}
		ctx!.globalAlpha = 1;
	}
	// False at rest (it keeps its picture) or out of sight
	function draw(_now: number, dt: number): boolean | void {
		if (!screen.on()) { scrolling = false; return false; }
		const W = canvas.clientWidth, H = canvas.clientHeight;
		if (theme !== themeVersion()) {
			theme = themeVersion();
			nowBg = cssVar(canvas, '--mr-lcd-bg', '#0f141b');
		}
		const themeChanged = nowBg !== bg;
		if (!active() && !themeChanged && !empty && canvas.width) { scrolling = ringing = false; return false; }
		const before = canvas.width;
		if (!fit(canvas, ctx!, true)) return false;
		const dpr = window.devicePixelRatio || 1;
		if (themeChanged) {
			bg = nowBg;
			ink = cssVar(canvas, '--mr-ink', '#c7d6ff');
			light = cssVar(canvas, '--mr-light', '0') === '1'; // a light screen's colours (Sunrise)
			colours.clear();
			blank(0, W, H);
		} else if (canvas.width > before) {
			// Wider: the picture kept at the right, the room on its left blank (with the graticule)
			blank(0, Math.ceil((canvas.width - before) / dpr), H);
		}
		if (empty) {
			empty = false;
			blank(0, W, H);
		}
		if (!active()) return scrolling = ringing = false;
		if (ringing && !playing()) { scrolling = false; return; }
		ringing = false;
		// Scroll to the left by the time since the last tick (one column as it starts), the new
		// columns at the right
		owed = scrolling ? owed + (dt * SPEC_PX_PER_S) / 1000 : 1;
		scrolling = true;
		const n = Math.max(1, Math.min(Math.floor(W) || 1, Math.floor(owed)));
		owed = Math.max(0, owed - n);
		ctx!.save();
		ctx!.setTransform(1, 0, 0, 1, 0, 0);
		ctx!.drawImage(canvas, n * dpr, 0, canvas.width - n * dpr, canvas.height, 0, 0, canvas.width - n * dpr, canvas.height);
		ctx!.restore();
		const x = W - n;
		column += n;
		blank(x, W, H);
		if (!bins || bins.length !== analyser.frequencyBinCount) bins = new Uint8Array(analyser.frequencyBinCount);
		analyser.getByteFrequencyData(bins);
		const binHz = sampleRate / analyser.fftSize;
		const rows = Math.max(1, Math.round(H));
		for (let y = 0; y < rows; y++) {
			const hz = specRowHz(y, rows);
			const v = bins[Math.min(bins.length - 1, Math.round(hz / binHz))] - 40;
			if (v < 8) continue;
			const level = Math.min(255, Math.round((v * 1.4) / 8) * 8);
			const key = `${Math.round(hz)}|${level}`;
			let c = colours.get(key);
			if (!c) { c = spectrumColour(hz, level, light); colours.set(key, c); }
			ctx!.fillStyle = c;
			ctx!.fillRect(x, y, n, 1);
		}
	}
	const stop = everyViewFrame(draw);
	return { stop: () => { stop(); screen.stop(); }, clear: () => { empty = ringing = true; wakeViews(); } };
}
