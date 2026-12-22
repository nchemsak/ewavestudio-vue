// src/audio/idlePath.ts
// A stretch of the live graph that takes part only while it's used ("Smooth playback": an older
// iPad's sound crackled). A pedal that's off was round the sound but still in the graph, its
// input fed and its output at a gain of 0, so the audio thread worked it out for nothing: in
// WebKit the reverb's convolver alone took 8–12 % of a computer's core, fed silence or not.
// Safari's audio thread has 2.9 ms for each block of sound and gives a page no longer buffer,
// so whatever it's spared is what keeps the sound whole. docs/engine.md, "Smooth playback".
//
// use(): it joins now, before its fade in starts (a bar line's changes are set about 100 ms ahead).
// rest(at, tail): from `at` (audio time) nothing goes in; once its tail has died away, `tail`
// seconds on, it leaves, so nothing is cut and nothing old is left in it to come out later. The
// times are the audio clock's: with the context suspended the tail waits, and so does this.

export type IdlePath = {
	use(): void;
	rest(at: number, tail: number): void;
	joined(): boolean;
};

export function createIdlePath(ctx: { readonly currentTime: number }, join: () => void, leave: () => void, joined = false): IdlePath {
	let on = false;
	let timer: ReturnType<typeof setTimeout> | null = null;
	const clear = () => { if (timer) { clearTimeout(timer); timer = null; } };
	const use = () => {
		clear();
		if (on) return;
		on = true;
		join();
	};
	const rest = (at: number, tail: number) => {
		if (!on || timer) return; // at rest already, or on its way: from when it was first told
		const end = Math.max(at, ctx.currentTime) + tail;
		const check = () => {
			timer = null;
			const left = end - ctx.currentTime;
			if (left > 0.005) { timer = setTimeout(check, Math.max(50, left * 1000)); return; }
			on = false;
			leave();
		};
		timer = setTimeout(check, Math.max(0, (end - ctx.currentTime) * 1000));
	};
	if (joined) use();
	return { use, rest, joined: () => on };
}
