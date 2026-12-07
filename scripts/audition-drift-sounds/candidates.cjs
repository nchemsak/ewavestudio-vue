// Item 41's candidates: eight Drift sounds (today's six and two new ones), each in a few
// versions; the maintainer picks a version of each or drops it, keeping six. A version is the
// whole sound, as a preset sets it (src/lib/machines/driftPresets.ts).
// The maintainer's picks: Strings C, Haze B, Glass B, Tide C, Pump A, Trance B; Choir and Dust
// dropped (the box holds six). Those six are DRIFT_SOUNDS now.
const NONE = ['circle', 4, 0];
const s = (voices, drift, wave, spread, cutoff, attack, release, [motionShape, motionRate, motionDepth] = NONE, more = {}) => ({
	voices, drift, wave, spread, cutoff, attack, release, motionShape, motionRate, motionDepth,
	pulseMode: 'off', pulseDepth: 0.7, octave: 0, voicing: 'close', particle: 0, grain: 'fine', spinShape: 'spin', spinLength: 2, ...more,
});
const STRINGS = [6, 0.35, 0.85, 0.7, 2600, 1, 1, ['swell', 4, 0.5]];
const HAZE = [7, 0.8, 0.4, 1, 1100, 2, 2, ['wander', 8, 0.3]];
const CHOIR = [5, 0.25, 0.2, 0.5, 1500, 0.75, 1.25];
const GLASS = [3, 0.1, 0.05, 0.35, 6000, 0.25, 2];
const TIDE = [6, 0.6, 0.6, 0.9, 700, 3, 3, ['sweep', 8, 0.4]];
const DUST = [4, 1, 0.7, 0.25, 450, 0.5, 0.75, ['circle', 4, 0.25]];
const PUMP = [5, 0.3, 0.8, 0.8, 2400, 0.25, 0.5];
const TRANCE = [6, 0.2, 0.9, 0.9, 3000, 0.25, 0.5];

module.exports = [
	{ id: 'strings', name: 'Strings', today: true,
		what: 'A bright, wide string section, swelling in over a bar, its filter opening with each new chord (Motion: Swell).',
		versions: {
			A: { title: 'A · As it is', note: 'Today\'s Strings: the plates stacked close', sound: s(...STRINGS) },
			B: { title: 'B · Open', note: 'Voicing Open: every other note an octave up, the chord spread over two octaves, as a section\'s parts sit', sound: s(...STRINGS, { voicing: 'open' }) },
			C: { title: 'C · Low root', note: 'Voicing Low root: the chord\'s root doubled an octave under it, a cello under the section', sound: s(...STRINGS, { voicing: 'lowroot' }) },
		} },
	{ id: 'haze', name: 'Haze', today: true,
		what: 'Every voice wandering, as wide as it goes, slow to come and go, the filter wandering too (Motion: Wander, 8 bars).',
		versions: {
			A: { title: 'A · As it is', note: 'Today\'s Haze', sound: s(...HAZE) },
			B: { title: 'B · Fine grains', note: 'Wave ↔ particle at 35 %, Fine: a shimmer of grains through the haze, the chord still there under it', sound: s(...HAZE, { particle: 0.35 }) },
			C: { title: 'C · Higher grains', note: 'Fine at 55 %, an octave up: lighter, more grain than chord, high in the air', sound: s(...HAZE, { particle: 0.55, octave: 1 }) },
		} },
	{ id: 'choir', name: 'Choir', today: true,
		what: 'Soft, round voices close together, like an "oo". It moves nothing today.',
		versions: {
			A: { title: 'A · As it is', note: 'Today\'s Choir', sound: s(...CHOIR) },
			B: { title: 'B · Breathing', note: 'Voicing Open, and Motion Wander over 16 bars at 20 %: the filter and the width drift slowly, like breath', sound: s(...CHOIR, ['wander', 16, 0.2], { voicing: 'open' }) },
			C: { title: 'C · Basses', note: 'Voicing Low root: the basses singing the root an octave under the rest', sound: s(...CHOIR, NONE, { voicing: 'lowroot' }) },
		} },
	{ id: 'glass', name: 'Glass', today: true,
		what: 'Three pure voices, quick in and ringing out, open at the top. It moves nothing today.',
		versions: {
			A: { title: 'A · As it is', note: 'Today\'s Glass', sound: s(...GLASS) },
			B: { title: 'B · Spin', note: 'An octave up, and Drops at 60 %, Spin every bar: a run of drops at each bar line, slowing like a roulette ball, the chord ringing under it', sound: s(...GLASS, NONE, { octave: 1, particle: 0.6, grain: 'drops', spinShape: 'spin', spinLength: 1 }) },
			C: { title: 'C · Bounce', note: 'An octave up, and Drops at 60 %, Bounce every 2 bars: a glass ball dropped, each bounce sooner and softer', sound: s(...GLASS, NONE, { octave: 1, particle: 0.6, grain: 'drops', spinShape: 'bounce', spinLength: 2 }) },
			D: { title: 'D · Rise', note: 'An octave up, and Drops at 60 %, Rise every 2 bars: drops crowding faster and louder into every other bar line', sound: s(...GLASS, NONE, { octave: 1, particle: 0.6, grain: 'drops', spinShape: 'rise', spinLength: 2 }) },
		} },
	{ id: 'tide', name: 'Tide', today: true,
		what: 'Dark and wide, three bars to rise and three to fall, the filter sweeping up and back every 8 bars (Motion: Sweep).',
		versions: {
			A: { title: 'A · As it is', note: 'Today\'s Tide', sound: s(...TIDE) },
			B: { title: 'B · An octave down', note: 'Octave −1: the same tide, deeper', sound: s(...TIDE, { octave: -1 }) },
			C: { title: 'C · Down, the root under', note: 'Octave −1 and Voicing Low root: the chord\'s root doubled an octave under the deeper tide, a sub under the pad', sound: s(...TIDE, { octave: -1, voicing: 'lowroot' }) },
		} },
	{ id: 'dust', name: 'Dust', today: true,
		what: 'A narrow, worn, out-of-tune pad behind a dark filter that circles slowly (Motion: Circle).',
		versions: {
			A: { title: 'A · As it is', note: 'Today\'s Dust', sound: s(...DUST) },
			B: { title: 'B · Specks', note: 'Drops at 50 %, Bounce at each new chord: specks falling and settling on the worn chord', sound: s(...DUST, { particle: 0.5, grain: 'drops', spinShape: 'bounce', spinLength: 'chord' }) },
			C: { title: 'C · Flicker', note: 'Pulse 1/32 at 50 %: the level flickering 32 times a bar, like a worn tape\'s dropouts', sound: s(...DUST, { pulseMode: '1/32', pulseDepth: 0.5 }) },
		} },
	{ id: 'pump', name: 'Pump', today: false,
		what: 'New: a bright pad that pumps, its level ducking at every kick (Pulse: Duck). With slot 1 of the Drums empty it ducks on every beat, so it pumps in the first half of the clip too.',
		versions: {
			A: { title: 'A · Pump', note: 'Duck at 75 %, Voicing Low root: the root under it, a saw-like wave', sound: s(...PUMP, NONE, { pulseMode: 'duck', pulseDepth: 0.75, voicing: 'lowroot' }) },
			B: { title: 'B · Pump, open, sweeping', note: 'Duck at 75 %, Voicing Open, brighter, and Motion Sweep over 8 bars at 25 %: the filter opening and closing across the phrase', sound: s(...PUMP.slice(0, 4), 3200, 0.25, 0.5, ['sweep', 8, 0.25], { pulseMode: 'duck', pulseDepth: 0.75, voicing: 'open', wave: 0.95, voices: 6, spread: 0.9, drift: 0.25 }) },
		} },
	{ id: 'trance', name: 'Trance', today: false,
		what: 'New: a bright, wide chord chopped into a rhythm (Pulse: a gate).',
		versions: {
			A: { title: 'A · 1/16 gate', note: 'Pulse 1/16 at 80 %, Voicing Open: the chord chopped into sixteenths', sound: s(...TRANCE, NONE, { pulseMode: '1/16', pulseDepth: 0.8, voicing: 'open' }) },
			B: { title: 'B · 1/16 gate, sweeping', note: 'As A, but darker (1600 Hz), with Motion Sweep over 4 bars at 50 %: the filter opening and closing under the gate', sound: s(...TRANCE.slice(0, 4), 1600, ...TRANCE.slice(5), ['sweep', 4, 0.5], { pulseMode: '1/16', pulseDepth: 0.8, voicing: 'open' }) },
			C: { title: 'C · 1/8 gate, circling', note: 'Pulse 1/8 at 80 %, close, and Motion Circle over 2 bars at 30 %: slower chops, the filter and the width circling', sound: s(...TRANCE, ['circle', 2, 0.3], { pulseMode: '1/8', pulseDepth: 0.8 }) },
		} },
];
