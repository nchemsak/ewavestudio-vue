#!/bin/bash
# build.sh COPY: a copy of the app (a folder that isn't there yet) with this audition's guitars and kinds and
# the `?flavor=` switch in it, built into COPY/dist. The app itself isn't touched.
set -e
HERE=$(cd "$(dirname "$0")" && pwd); ROOT=$(cd "$HERE/../.." && pwd); C=$1
if [ ! -d "$C" ]; then
	mkdir -p "$C"
	(cd "$ROOT" && tar cf - --exclude=node_modules --exclude=dist --exclude=.git --exclude=scripts .) | tar xf - -C "$C"
	ln -s "$ROOT/node_modules" "$C/node_modules"
	python3 - "$C" <<'PY'
import sys
R = sys.argv[1] + '/src/'
def edit(p, *pairs):
    s = open(R + p).read()
    for a, b in pairs:
        assert s.count(a) == 1, (p, a, s.count(a)); s = s.replace(a, b)
    open(R + p, 'w').write(s)
# Wall: a sound of Drift's (`body`, saved with it)
edit('audio/drift.ts', ("	spinShape: SpinShape;\n	spinLength: SpinLength;\n};", "	spinShape: SpinShape;\n	spinLength: SpinLength;\n	body?: string;\n};"))
edit('lib/machines/drift.ts', ("'spinShape', 'spinLength'];", "'spinShape', 'spinLength', 'body'];"), ("	spinShape: 'spin', spinLength: 2,\n};", "	spinShape: 'spin', spinLength: 2, body: 'swarm',\n};"),
     ("		d.spinLength = clampSpinLength(snd.spinLength ?? DRIFT_DEFAULTS.spinLength);", "		d.spinLength = clampSpinLength(snd.spinLength ?? DRIFT_DEFAULTS.spinLength);\n		d.body = typeof snd.body === 'string' ? snd.body : 'swarm';"))
W = lambda n: "	{ id: 'wall%d', label: 'Wall %d', description: 'Wall', sound: s(3, 0.2, 0.5, 1, 6000, 0.25, 0.25, NONE, { voicing: '%s', body: 'wall%d' } as any) },\n" % (n, n, ('lowroot', 'lowroot', 'open')[n - 1], n)
edit('lib/machines/driftPresets.ts', ("export const DRIFT_SOUNDS: readonly DriftSoundPreset[] = [\n", "export const DRIFT_SOUNDS: readonly DriftSoundPreset[] = [\n" + W(1) + W(2) + W(3)))
edit('audio/export/scheduleStepSequencer.ts',
     ('import { spinBarEnvelopes,', 'import { isRing, laySwell, layWall, playRing, RING_MAX_S, WALLS, type WallKind } from "../guitar";\nimport { spinBarEnvelopes,'),
     ("		const wander = runs.map(() =>", "		const body = (d.voice as any).body as string | undefined;\n		if (body && body in WALLS) {\n			const swell = ctx.createGain();\n			swell.connect(filter);\n			laySwell(body as WallKind, swell.gain, bars, t0, barS, stepDuration);\n			layWall(ctx, body as WallKind, runs, bars, { t0, barS, stepS: stepDuration, end: t0 + bars * barS + (d.loop ? 0 : 0.02), swing: clamp01(state.swing), attackS: 0.004, releaseS: Math.min(releaseS, 0.25) }, swell);\n		}\n		const wander = runs.map(() =>"),
     ("			if (run.start !== bar) return;\n			const note = playDriftNote", "			if (run.start !== bar || (body && body in WALLS)) return;\n			const note = playDriftNote"),
     ("			const felt = feltSynth(state.feel ?? 0, bar, stepIndex, stepDuration); // Feel (item 87), as live\n", """			const felt = feltSynth(state.feel ?? 0, bar, stepIndex, stepDuration); // Feel (item 87), as live
			if (isRing(wave)) {
				let gap = 1;
				for (; gap < 128; gap++) {
					const s = stepIndex + gap, b2 = bar + Math.floor(s / state.stepsCount);
					if (b2 >= bars || heardPattern(b2).active[s % state.stepsCount]) break;
				}
				playRing(ctx, wave, { freq, time: t + felt.late, end: Math.min(t + RING_MAX_S, t + gap * stepDuration), amp: baseVel * barMix(bar).rhythm.level * felt.gain, slideFromHz: slideFrom }, noteWiring.toneOut);
				continue;
			}
"""))
edit('audio/waves.ts', ("'organ', 'hollow', 'glass'] as const;", "'organ', 'hollow', 'glass', 'ring1', 'ring2', 'ring3'] as const;"), ("organ: 'Organ', hollow: 'Hollow', glass: 'Glass',\n", "organ: 'Organ', hollow: 'Hollow', glass: 'Glass', ring1: 'Ring 1', ring2: 'Ring 2', ring3: 'Ring 3',\n"))
edit('lib/styles/recipes.ts', ("export * from './roll';", "import { CANDS, CANDS_DB, CANDS_DRIFT } from './cands';\nexport * from './roll';"),
     ("export const RECIPES: Readonly<Record<string, FlavorRecipe>> = {", "export const RECIPES: Readonly<Record<string, FlavorRecipe>> = {\n	...CANDS,"),
     ("export const LEVEL_DB: Readonly<Record<string, number>> = {", "export const LEVEL_DB: Readonly<Record<string, number>> = {\n	...CANDS_DB,"),
     ("export const DRIFT_LEVEL: Readonly<Record<string, number>> = {", "export const DRIFT_LEVEL: Readonly<Record<string, number>> = {\n	...CANDS_DRIFT,"),
     ("	return style ? flavor(pickKind(style.flavors, r), r) : null;",
      "	const f = new URLSearchParams(globalThis.location?.search ?? '').get('flavor'), got = style ? pickOne(style.flavors, r) : null;\n	return got ? flavor(style!.flavors.find((x) => x.id === f) ?? got, r) : null;"))
edit('lib/styles/styles.ts', ("		{ id: 'daydream-gaze', name: 'Gaze' },", "".join("		{ id: 'fuzz%d', name: 'Fuzz %d' },\n" % (n, n) for n in (1, 2, 3)) + "		{ id: 'daydream-gaze', name: 'Gaze' },"))
PY
fi
cp "$HERE/cands.ts" "$C/src/lib/styles/cands.ts"; cp "$HERE/guitar.ts" "$C/src/audio/guitar.ts"
cd "$C" && node node_modules/vite/bin/vite.js build 2>&1 | grep -E "error|Error|built in"
