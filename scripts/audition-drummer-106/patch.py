# patch.py COPY: the copy's export plays what `window.__aud` says: { kit: 'real' | 'code' (loaded into window.__kits), style } for the
# drummer, { sweep } for a sweep (drummer.ts, sweeps.ts), { only: 'drums' } for the drums alone
import sys, shutil, os
C = sys.argv[1]; H = os.path.dirname(os.path.abspath(__file__))
for f in ('drummer.ts', 'sweeps.ts'): shutil.copy(f'{H}/{f}', f'{C}/src/audio/{f}')
p = C + '/src/audio/export/scheduleStepSequencer.ts'; s = open(p).read()
def sub(a, b):
    global s; assert s.count(a) == 1, (s.count(a), a); s = s.replace(a, b)
sub('import { soundBuffer } from "../drumKit";', 'import { soundBuffer } from "../drumKit";\nimport { createDrummer, drummerBar } from "../drummer";\nimport { laySweep } from "../sweeps";')
sub("	masterGain.connect(ctx.destination);\n", """	const aud: any = (globalThis as any).__aud ?? {}, barsS = state.stepsCount * (60 / state.bpm / 4), swept = aud.sweep && !state.machine && (state.part ?? 'mix') === 'mix';
	(swept ? laySweep(ctx, { ...aud.sweep, from: t0 + aud.sweep.fromBar * barsS, drop: t0 + aud.sweep.dropBar * barsS, beat: barsS / 4 }, masterGain, ctx.destination) : masterGain).connect(ctx.destination);
""")
sub("		const sounding: (DrumSounding | null)[] = Array(DRUM_SLOTS).fill(null);\n", """		const sounding: (DrumSounding | null)[] = Array(DRUM_SLOTS).fill(null);
		const drummer = aud.kit ? createDrummer(ctx, (globalThis as any).__kits[aud.kit], aud.style, drumsBus) : null;
""")
sub("				const sl = d.slots[hit.slot], buffer = buffers[hit.slot];\n", "				const sl = d.slots[hit.slot], buffer = buffers[hit.slot];\n				if (drummer && hit.slot !== 2) continue;\n")
a = "			const barStart = t0 + bar * state.stepsCount * stepDuration;\n			for (const hit of feltDrums("
sub(a, a.replace("			for (const", "			if (drummer) for (const h of drummerBar(rows, muted, state.stepsCount, barStart, stepDuration, clamp01(state.swing), bar, aud.style)) drummer(h, bar);\n			for (const"))
open(p, 'w').write(s)
