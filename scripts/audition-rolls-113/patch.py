# patch.py COPY: the two solos (solo.ts) in the copy's drummer and export, in the bars `window.__solo = { way, from }` names.
# A fast song (Drum and bass) leaves out the hits between two steps: at 165 BPM they'd be a machine's
import sys, shutil, os
C = sys.argv[1]; shutil.copy(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'solo.ts'), C + '/src/audio/solo.ts')
def put(f, *pairs):
    s = open(C + f).read()
    for a, b in pairs: assert s.count(a) == 1, a; s = s.replace(a, b)
    open(C + f, 'w').write(s)
put('/src/audio/drummer.ts', ("import type { DrumRow } from './drums';", "import { SOLOS } from './solo';\nimport type { DrumRow } from './drums';"),
    ("\tconst beat = n === 16 &&", """\tconst solo = (globalThis as any).__solo as { way: string; from: number } | undefined, sb = solo ? bar - solo.from : -1;
	if (solo && sb >= 0 && sb < 4) return SOLOS[solo.way]![sb]!.filter(([step]) => stepS > .1 || step % 1 === 0).map(([step, drum, vel]) => ({ drum, step, added: true, vel: Math.min(1, vel * (1 + .06 * b(Math.floor(step * 2), 3))), time: Math.max(barStart - .002, at(step) + (how.loose * .8 * b(Math.floor(step * 2), 5) + play.behind * .4) / 1000) })).sort((x, y) => x.time - y.time);
	const beat = n === 16 &&"""))
put('/src/audio/export/scheduleStepSequencer.ts', ("if (!sl || !buffer || (drummer && drummerPart(hit.slot) != null)) continue;", "if (!sl || !buffer || (drummer && drummerPart(hit.slot) != null)) continue;\n\t\t\t\t{ const so = (globalThis as any).__solo; if (so && bar >= so.from && bar < so.from + 4) continue; }"))
